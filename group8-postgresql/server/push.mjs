// Optional real Android push channel. Keep service-account credentials outside Git.
export async function createPush(db){
 let messaging=null;
 if(process.env.FCM_ENABLED==='true'){
  const {initializeApp,applicationDefault}=await import('firebase-admin/app');
  const {getMessaging}=await import('firebase-admin/messaging');
  messaging=getMessaging(initializeApp({credential:applicationDefault()}));
 }
 async function enqueue(userId,notificationId){
  if(!messaging)return;
  const devices=await db.prepare("SELECT token_id FROM device_token WHERE user_id=? AND platform='ANDROID'").all(userId);
  for(const d of devices)await db.prepare("INSERT INTO notification_log(notification_id,channel,status,attempt_count,last_attempt_at,device_token_id) VALUES(?,'PUSH','PENDING',0,?,?)").run(notificationId,new Date().toISOString(),d.token_id);
 }
 async function drain(now=Date.now()){
  if(!messaging)return;
  const rows=await db.prepare("SELECT l.*,n.title,n.message,n.notification_type,n.reference_id,n.user_id,d.fcm_token FROM notification_log l JOIN notification n USING(notification_id) LEFT JOIN device_token d ON d.token_id=l.device_token_id AND d.user_id=n.user_id WHERE l.channel='PUSH' AND l.status IN ('PENDING','FAILED') AND l.attempt_count<3 ORDER BY l.log_id LIMIT 20").all();
  for(const r of rows){
   if(r.status==='FAILED'&&now-Date.parse(r.last_attempt_at)<r.attempt_count*30000)continue;
   let status='SENT',error=null;
   try{
    if(!r.fcm_token)throw Object.assign(Error('Device no longer registered'),{code:'messaging/registration-token-not-registered'});
    await messaging.send({token:r.fcm_token,notification:{title:r.title,body:r.message},data:{notificationId:String(r.notification_id),type:r.notification_type,referenceId:String(r.reference_id??'')}});
   }catch(e){
    status='FAILED';error=String(e.code||'Provider error');
    if(['messaging/registration-token-not-registered','messaging/invalid-registration-token'].includes(e.code)){
     if(r.fcm_token)await db.prepare('DELETE FROM device_token WHERE token_id=? AND user_id=? AND fcm_token=?').run(r.device_token_id,r.user_id,r.fcm_token);
    }
   }
   await db.prepare('UPDATE notification_log SET status=?,attempt_count=attempt_count+1,last_attempt_at=?,error_message=? WHERE log_id=?').run(status,new Date().toISOString(),error,r.log_id);
  }
 }
 return {enqueue,drain};
}
