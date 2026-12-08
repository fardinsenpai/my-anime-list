import mysql from 'mysql2/promise';
import {readFile} from 'node:fs/promises';
const connection=await mysql.createConnection({host:process.env.DB_HOST||'127.0.0.1',port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||'',database:process.env.DB_NAME||'group8_notifications',dateStrings:true});
await connection.query("SET time_zone = '+00:00'");
await connection.query(await readFile(new URL('./schema.sql',import.meta.url),'utf8'));
const insertIds={notification:'notification_id',booking:'id',offer:'id'};
export const db={
 async exec(sql){for(const statement of sql.split(';').map(s=>s.trim()).filter(Boolean))await connection.query(statement)},
 prepare(sql){return {
 async run(...args){const table=sql.match(/^INSERT INTO (\w+)/i)?.[1];const id=insertIds[table];const [r]=await connection.execute(sql,args);return {lastInsertRowid:id?r.insertId:undefined,changes:r.affectedRows}},
 async all(...args){const [rows]=await connection.execute(sql,args);return rows},
 async get(...args){const [rows]=await connection.execute(sql,args);return rows[0]}
 }}
};
let tail=Promise.resolve();
export function serial(task){const result=tail.then(task);tail=result.catch(()=>{});return result}
