import {q,one,tx} from '../db.js';
import {cfg} from '../config.js';
import {get,put,del} from './storage.js';
import {provider} from './provider.js';
import {setting} from '../util.js';
const log=(m,x={})=>console.log(JSON.stringify({t:new Date().toISOString(),svc:'tryon-worker',m,...x}));
async function claim(){return tx(async t=>{const [j]=await t.q("SELECT id FROM tryon_sessions WHERE status='queued' AND expires_at>UTC_TIMESTAMP() ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED");
 if(!j)return null;await t.q("UPDATE tryon_sessions SET status='processing',attempts=attempts+1,provider_name=? WHERE id=?",[provider.name,j.id]);return j.id})}
async function run(id){const j=await one('SELECT s.*,p.garment_ref FROM tryon_sessions s JOIN products p ON p.id=s.product_id WHERE s.id=?',[id]);
 try{const out=await provider.generate({person:await get(j.source_storage_key),garment:await get(j.garment_ref)});
  const key=await put(out.image),cost=provider.name==='mock'?0:+await setting('tryon_cost',cfg.costPerJob);
  await q("UPDATE tryon_sessions SET status='completed',result_storage_key=?,provider_request_id=?,est_cost=?,completed_at=UTC_TIMESTAMP(),source_storage_key=NULL WHERE id=?",[key,out.providerRequestId,cost,id]);
  await del(j.source_storage_key); // source photo is removed as soon as the result exists
 }catch(e){log('job error',{id,err:String(e.message).slice(0,120)}); // never log image data or URLs
  const again=j.attempts<2;await q('UPDATE tryon_sessions SET status=?,error_code=? WHERE id=?',[again?'queued':'failed',again?null:'provider_error',id]);if(!again){await del(j.source_storage_key);await q('UPDATE tryon_sessions SET source_storage_key=NULL WHERE id=?',[id])}}}
export function startWorker(){let busy=false;
 setInterval(async()=>{if(busy)return;busy=true;try{let id;while((id=await claim()))await run(id)}catch(e){log('claim error',{err:String(e.message)})}finally{busy=false}},2000);
 setInterval(async()=>{try{ // retention + hygiene
  await q("UPDATE tryon_sessions SET status='failed',error_code='timeout' WHERE status='processing' AND created_at<UTC_TIMESTAMP()-INTERVAL 15 MINUTE");
  const old=await q("SELECT id,source_storage_key s,result_storage_key r FROM tryon_sessions WHERE expires_at<UTC_TIMESTAMP() AND status NOT IN ('expired','deleted') LIMIT 200");
  for(const o of old){await del(o.s);await del(o.r);await q("UPDATE tryon_sessions SET status='expired',source_storage_key=NULL,result_storage_key=NULL,deleted_at=UTC_TIMESTAMP() WHERE id=?",[o.id])}
  await q('DELETE FROM sessions WHERE expires_at<UTC_TIMESTAMP()')}catch(e){log('cleanup error',{err:String(e.message)})}},10*6e4);}
