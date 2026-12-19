import {Router} from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import {z} from 'zod';
import {q,one} from '../db.js';
import {cfg} from '../config.js';
import {wrap,parse,HttpError,E,setting} from '../util.js';
import {requireUser} from '../auth.js';
import {limits} from '../security.js';
import {cleanImage} from '../tryon/image.js';
import {put,get,del,sign,verify} from '../tryon/storage.js';
export const r=Router();
const up=multer({storage:multer.memoryStorage(),limits:{fileSize:10*1024*1024,files:1,fields:6,fieldSize:200}}).single('photo');
const fields=z.object({productId:E.code,size:E.size,consent:z.literal('true'),consentPolicyVersion:z.string().max(20)}).strict();
const UUID=/^[0-9a-f-]{36}$/;
const mine=async(req)=>{if(!UUID.test(req.params.id))throw new HttpError(404,'Not found');const j=await one('SELECT * FROM tryon_sessions WHERE id=? AND user_id=?',[req.params.id,req.user.id]);if(!j)throw new HttpError(404,'Not found');return j}; // owner check in the query: no cross-user access
r.get('/meta',requireUser,wrap(async(req,res)=>{const lim=+await setting('tryon_daily',cfg.tryonDaily),used=(await one("SELECT COUNT(*) n FROM tryon_sessions WHERE user_id=? AND created_at>UTC_TIMESTAMP()-INTERVAL 1 DAY",[req.user.id])).n;
 res.json({consentVersion:cfg.consentVersion,maxMB:10,formats:['JPG','PNG','WEBP'],remainingToday:Math.max(0,lim-used),retentionHours:cfg.retentionH})}));
r.post('/',requireUser,limits.tryon,(req,res,next)=>up(req,res,e=>e?next(e.code==='LIMIT_FILE_SIZE'?new HttpError(413,'Photo is larger than 10 MB.','too_large'):new HttpError(400,'Upload failed')):next()),wrap(async(req,res)=>{
 const b=parse(fields,req.body);if(!req.file)throw new HttpError(400,'Please choose a photo.','no_photo');
 if(b.consentPolicyVersion!==cfg.consentVersion)throw new HttpError(409,'The privacy notice was updated. Please reload and accept it again.','consent_version');
 const p=await one("SELECT id,tryon_enabled,garment_ref FROM products WHERE product_code=? AND status='active'",[b.productId]);
 if(!p||!p.tryon_enabled||!p.garment_ref)throw new HttpError(422,'Virtual Try-On is not available for this product.','tryon_unavailable');
 if(!await one('SELECT id FROM product_variants WHERE product_id=? AND size_label=?',[p.id,b.size]))throw new HttpError(422,'That size does not exist for this product.');
 const lim=+await setting('tryon_daily',cfg.tryonDaily),glim=+await setting('tryon_global',cfg.tryonGlobal);
 if((await one("SELECT COUNT(*) n FROM tryon_sessions WHERE user_id=? AND created_at>UTC_TIMESTAMP()-INTERVAL 1 DAY",[req.user.id])).n>=lim)throw new HttpError(429,`Daily try-on limit (${lim}) reached. Try again tomorrow.`,'quota');
 if((await one("SELECT COUNT(*) n FROM tryon_sessions WHERE created_at>UTC_TIMESTAMP()-INTERVAL 1 DAY")).n>=glim)throw new HttpError(503,'Try-On is busy right now. Please try later.','global_quota');
 if(await one("SELECT id FROM tryon_sessions WHERE user_id=? AND status IN ('queued','processing')",[req.user.id]))throw new HttpError(409,'You already have a preview in progress.','in_progress'); // duplicate-submit / cost protection
 const img=await cleanImage(req.file.buffer),key=await put(img),id=crypto.randomUUID();
 await q('INSERT INTO tryon_sessions(id,user_id,product_id,selected_size,consent_accepted,consent_policy_version,consented_at,source_storage_key,expires_at) VALUES(?,?,?,?,1,?,UTC_TIMESTAMP(),?,?)',[id,req.user.id,p.id,b.size,cfg.consentVersion,key,new Date(Date.now()+cfg.retentionH*36e5)]);
 res.status(202).json({jobId:id,status:'queued',productId:b.productId,size:b.size})}));
r.get('/',requireUser,wrap(async(req,res)=>res.json(await q("SELECT s.id jobId,p.product_code productId,p.name,s.selected_size size,s.status,s.created_at FROM tryon_sessions s JOIN products p ON p.id=s.product_id WHERE s.user_id=? AND s.status<>'deleted' ORDER BY s.created_at DESC LIMIT 20",[req.user.id]))));
r.get('/:id',requireUser,wrap(async(req,res)=>{const j=await mine(req),o={jobId:j.id,status:j.status,size:j.selected_size};
 if(j.status==='completed'){const s=sign(j.id);o.resultUrl=`/api/v1/tryon/${j.id}/result?exp=${s.exp}&sig=${s.sig}`;o.expiresAt=j.expires_at}
 if(j.status==='failed')o.message='We could not generate this preview. Please try again with a clearer photo.';if(j.status==='expired')o.message='This preview has expired and was deleted.';res.json(o)}));
r.get('/:id/result',wrap(async(req,res)=>{ // owner session OR short-lived signed link
 const id=req.params.id;if(!UUID.test(id))throw new HttpError(404,'Not found');
 let j;if(req.user)j=await one('SELECT * FROM tryon_sessions WHERE id=? AND user_id=?',[id,req.user.id]);else if(verify(id,req.query.exp,req.query.sig))j=await one('SELECT * FROM tryon_sessions WHERE id=?',[id]);
 if(!j||j.status!=='completed'||!j.result_storage_key)throw new HttpError(404,'Not found');
 res.set({'Content-Type':'image/jpeg','Cache-Control':'private, no-store','Content-Disposition':'inline; filename="preview.jpg"'}).send(await get(j.result_storage_key))}));
r.delete('/:id',requireUser,limits.write,wrap(async(req,res)=>{const j=await mine(req);await del(j.source_storage_key);await del(j.result_storage_key);
 await q("UPDATE tryon_sessions SET status='deleted',source_storage_key=NULL,result_storage_key=NULL,deleted_at=UTC_TIMESTAMP() WHERE id=?",[j.id]);res.json({ok:true})}));
