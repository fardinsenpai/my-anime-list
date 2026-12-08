import http from 'node:http';
import {workflows} from './workflows.mjs';
import {db,serial} from './database.mjs';
import {createPush} from './push.mjs';
import {createEmail} from './email.mjs';
import {buildEvent} from './integration.mjs';
const push=await createPush(db);
const email=await createEmail(db);
import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import {categories,defaults,validatePreferences} from '../src/api.js';

const initialize=async id=>{for(const [category] of categories)(await db.prepare('INSERT IGNORE INTO notification_preference(user_id,category) VALUES (?,?)').run(id,category))};
const locked=type=>categories.find(c=>c[0]===type)?.[2]===true;
export async function isAllowed(userId,type){if(!categories.some(c=>c[0]===type))throw Error('Unknown type');await initialize(userId);return locked(type)||Boolean((await db.prepare('SELECT is_enabled FROM notification_preference WHERE user_id=? AND category=?').get(userId,type)).is_enabled)}
export async function send({userId,type,title,message,referenceId=null,data={}}){if(!await isAllowed(userId,type))return {status:'SKIPPED'};const result=(await db.prepare('INSERT INTO notification(user_id,title,message,notification_type,reference_id,is_critical,created_at,data) VALUES(?,?,?,?,?,?,?,?)').run(userId,title,message,type,referenceId,Number(locked(type)),new Date().toISOString(),JSON.stringify(data)));const notificationId=Number(result.lastInsertRowid);(await db.prepare("INSERT INTO notification_log(notification_id,channel,status,attempt_count,last_attempt_at) VALUES(?,'IN_APP','SENT',1,?)").run(notificationId,new Date().toISOString()));await push.enqueue(userId,notificationId);await email.enqueue(userId,notificationId);return {status:'SENT',notificationId}}
const workflow=workflows(db,send);
async function transaction(task){await db.exec('BEGIN');try{const result=await task();await db.exec('COMMIT');return result}catch(e){await db.exec('ROLLBACK');throw e}}
const demo=process.env.DEMO_MODE!=='false';
const secret=process.env.JWT_SECRET||(demo?randomBytes(32).toString('hex'):null);
if(!secret||(!demo&&secret.length<32))throw Error('Set a shared JWT_SECRET of at least 32 characters');
const encode=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const sign=s=>createHmac('sha256',secret).update(s).digest('base64url');
function token(id){const s=encode({alg:'HS256',typ:'JWT'})+'.'+encode({sub:String(id),exp:Math.floor(Date.now()/1000)+3600});return s+'.'+sign(s)}
function authenticate(req){try{const t=req.headers.authorization?.split(' ');if(t?.[0]!=='Bearer')return null;const [h,p,s,...extra]=t[1].split('.');if(extra.length||!s)return null;const expected=Buffer.from(sign(h+'.'+p));const actual=Buffer.from(s);if(expected.length!==actual.length||!timingSafeEqual(expected,actual))return null;const header=JSON.parse(Buffer.from(h,'base64url'));const claim=JSON.parse(Buffer.from(p,'base64url'));const id=Number(claim.sub);if(header.alg!=='HS256'||!Number.isSafeInteger(id)||id<1||!Number.isFinite(claim.exp)||claim.exp<=Date.now()/1000)return null;return id}catch{return null}}
const dto=n=>({notificationId:n.notification_id,title:n.title,message:n.message,notificationType:n.notification_type,referenceId:n.reference_id,isCritical:Boolean(n.is_critical),isRead:Boolean(n.is_read),createdAt:n.created_at,deliveryStatus:n.delivery_status,data:n.data});
if(demo){for(const id of [1,2]){await initialize(id);if(!(await db.prepare('SELECT 1 FROM notification WHERE user_id=?').get(id))){for(const [i,[type,label]] of categories.entries())(await db.prepare('INSERT INTO notification(user_id,title,message,notification_type,is_critical,is_read,created_at) VALUES(?,?,?,?,?,?,?)').run(id,label,'Sample '+label.toLowerCase()+' for your CoU bus trip.',type,Number(locked(type)),Number(i>2),new Date(Date.now()-i*3600000).toISOString()))}}}
const timer=setInterval(()=>{serial(async()=>{await transaction(()=>workflow.jobs());await push.drain();await email.drain()}).catch(e=>console.error('Scheduler:',e.message))},10000);timer.unref();
function validateDemo(input){
 for(const key of ['route','seat','boarding'])if(input[key]!==undefined&&(typeof input[key]!=='string'||!input[key].trim()||input[key].length>(key==='seat'?20:255)))throw Error('Invalid '+key);
 if(input.departure!==undefined&&(!Number.isSafeInteger(input.departure)||input.departure<=Date.now()))throw Error('Departure must be in the future');
 if(input.offerMinutes!==undefined&&(!Number.isInteger(input.offerMinutes)||input.offerMinutes<1||input.offerMinutes>120))throw Error('Invalid offer duration');
 if(input.delayMinutes!==undefined&&(!Number.isInteger(input.delayMinutes)||input.delayMinutes<1||input.delayMinutes>1440))throw Error('Invalid delay');
 return input;
}
function reply(res,status,data){res.writeHead(status,{'Content-Type':'application/json'});res.end(data===undefined?'':JSON.stringify(data))}
async function body(req){let s='';for await(const c of req){s+=c;if(s.length>65536)throw Error('Request body too large')}return JSON.parse(s||'{}')}
const server=http.createServer((req,res)=>{serial(async()=>{try{
 const origin=process.env.FRONTEND_ORIGIN||'http://localhost:5173';
 res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Access-Control-Allow-Methods','GET,PUT,PATCH,POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Authorization,Content-Type');
 if(req.method==='OPTIONS')return reply(res,204);
 const url=new URL(req.url,'http://localhost');const path=url.pathname;const method=req.method;
 if(demo&&path==='/api/demo/login'&&method==='POST')return reply(res,200,{accessToken:token(1)});
 if(path==='/internal/notifications/events'&&method==='POST'){
 const key=process.env.INTERNAL_EVENT_KEY;const supplied=req.headers['x-integration-key'];
 if(!key||key.length<32||typeof supplied!=='string'||Buffer.byteLength(key)!==Buffer.byteLength(supplied)||!timingSafeEqual(Buffer.from(key),Buffer.from(supplied)))return reply(res,403,{error:'Integration authorization required'});
 const input=await body(req);const event=buildEvent(input);
 return reply(res,200,await transaction(async()=>{
 const key='external:'+event.eventId+':'+event.userId;
 if((await db.prepare('SELECT 1 FROM event_key WHERE event_id=?').get(key)))return {status:'DUPLICATE'};
 if(input.email!==undefined){if(typeof input.email!=='string'||input.email.length>254||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email))throw Error('Invalid email');await db.prepare('INSERT INTO notification_contact(user_id,email) VALUES(?,?) ON DUPLICATE KEY UPDATE email=VALUES(email)').run(event.userId,input.email)}
 const result=await send(event);await db.prepare('INSERT INTO event_key VALUES (?)').run(key);return result;
 }));
 }
 const id=authenticate(req);if(!id)return reply(res,401,{error:'Authentication required'});
 await initialize(id);
 if(demo&&path==='/api/demo/state'&&method==='GET')return reply(res,200,await workflow.state(id));
 if(demo&&path==='/api/demo/action'&&method==='POST'){const input=await body(req);try{return reply(res,200,await transaction(()=>workflow.action(id,input.action,input.bookingId,validateDemo(input))))}catch(e){return reply(res,400,{error:e.message})}}
 if(demo&&path==='/api/demo/offer'&&method==='POST'){const input=await body(req);try{return reply(res,200,await transaction(()=>workflow.decide(id,input.offerId,input.decision)))}catch(e){return reply(res,400,{error:e.message})}}
 if(path==='/api/devices/register'&&method==='POST'){const {token,platform}=await body(req);if(typeof token!=='string'||!token||token.length>1024||!/^[\x21-\x7e]+$/.test(token)||!['WEB','ANDROID','IOS'].includes(platform))return reply(res,400,{error:'Invalid device'});(await db.prepare('INSERT INTO device_token(user_id,fcm_token,platform,updated_at) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE user_id=VALUES(user_id),platform=VALUES(platform),updated_at=VALUES(updated_at)').run(id,token,platform,new Date().toISOString()));return reply(res,204)}
 const prefix='/api/notifications';
 if(path===prefix&&method==='GET'){
 const page=Number(url.searchParams.get('page')||0),size=Number(url.searchParams.get('size')||5),type=url.searchParams.get('type');
 if(!Number.isSafeInteger(page)||page<0||!Number.isInteger(size)||size<1||size>100||page>1000000||(type&&!categories.some(c=>c[0]===type)))return reply(res,400,{error:'Invalid filter'});
 let where='user_id=?';const args=[id];if(url.searchParams.get('unreadOnly')==='true')where+=' AND is_read=0';if(type){where+=' AND notification_type=?';args.push(type)}
 const totalElements=(await db.prepare('SELECT count(*) AS count FROM notification WHERE '+where).get(...args)).count;
 const content=(await db.prepare('SELECT * FROM notification WHERE '+where+' ORDER BY created_at DESC,notification_id DESC LIMIT ? OFFSET ?').all(...args,size,page*size)).map(dto);
 return reply(res,200,{content,totalElements,totalPages:Math.ceil(totalElements/size)});
 }
 if(path===prefix+'/unread-count'&&method==='GET')return reply(res,200,(await db.prepare('SELECT count(*) AS count FROM notification WHERE user_id=? AND is_read=0').get(id)));
 if(path===prefix+'/preferences'){
 if(method==='GET'){const rows=(await db.prepare('SELECT * FROM notification_preference WHERE user_id=?').all(id));return reply(res,200,{categories:defaults().map(p=>({...p,enabled:p.locked||Boolean(rows.find(r=>r.category===p.category).is_enabled)})),reminderMinutesBefore:rows.find(r=>r.category==='TRIP_REMINDER').reminder_minutes_before})}
 if(method==='PUT'){const input=await body(req);if(!Array.isArray(input.categories))return reply(res,400,{error:'Categories required'});validatePreferences(input.categories);await db.exec('START TRANSACTION');try{for(const p of input.categories)(await db.prepare('UPDATE notification_preference SET is_enabled=? WHERE user_id=? AND category=?').run(Number(p.enabled),id,p.category));await db.exec('COMMIT')}catch(e){await db.exec('ROLLBACK');throw e}return reply(res,204)}
 }
 if(path===prefix+'/preferences/reminder-time'&&method==='PUT'){const {reminderMinutesBefore:m}=await body(req);if(![15,30,60,120].includes(m))return reply(res,400,{error:'Invalid reminder time'});(await db.prepare("UPDATE notification_preference SET reminder_minutes_before=? WHERE user_id=? AND category='TRIP_REMINDER'").run(m,id));return reply(res,204)}
 const match=path.match(/^\/api\/notifications\/(\d+)(\/read)?$/);
 if(match){const nid=Number(match[1]);if(!Number.isSafeInteger(nid))return reply(res,404);const n=(await db.prepare('SELECT * FROM notification WHERE notification_id=? AND user_id=?').get(nid,id));if(!n)return reply(res,404,{error:'Notification not found'});if(!match[2]&&method==='GET')return reply(res,200,dto(n));if(match[2]&&method==='PATCH'){(await db.prepare('UPDATE notification SET is_read=1 WHERE notification_id=? AND user_id=?').run(nid,id));return reply(res,204)}}
 return reply(res,404,{error:'Not found'});
 }catch(e){console.error(e.message);return reply(res,400,{error:'Invalid request'})}}).catch(e=>{console.error(e.message);if(!res.headersSent)reply(res,500,{error:'Server error'})})});
server.listen(Number(process.env.PORT||8080),'127.0.0.1',()=>console.log('Notification API listening on http://localhost:'+ (process.env.PORT||8080)));
