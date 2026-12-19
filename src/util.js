import crypto from 'node:crypto';
import {z} from 'zod';
import {q} from './db.js';
export class HttpError extends Error{constructor(status,message,code){super(message);this.status=status;this.code=code}}
export const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
export const parse=(schema,data)=>{const r=schema.safeParse(data);if(!r.success)throw new HttpError(400,'Invalid request',r.error.issues.slice(0,5).map(i=>i.path.join('.')+': '+i.message).join('; '));return r.data};
export const sha=b=>crypto.createHash('sha256').update(b).digest();
export const hmac=(k,v)=>crypto.createHmac('sha256',k).update(v).digest('hex');
export const safeEq=(a,b)=>{const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&crypto.timingSafeEqual(x,y)};
export const audit=(req,action,type,id,detail)=>q('INSERT INTO audit_logs(admin_user_id,action,entity_type,entity_id,detail) VALUES(?,?,?,?,?)',[req.admin.id,action,type,id==null?null:String(id),detail?String(detail).slice(0,255):null]);
export const setting=async(k,d)=>{const r=await q('SELECT v FROM settings WHERE k=?',[k]);return r[0]?r[0].v:String(d)};
export const E={email:z.string().trim().toLowerCase().email().max(190),
 pw:z.string().min(10,'at least 10 characters').max(128).refine(p=>/[a-z]/.test(p)&&/[A-Z]/.test(p)&&/\d/.test(p),'needs upper, lower and a digit'),
 name:z.string().trim().min(1).max(120).regex(/^[^<>]*$/,'invalid characters'),
 size:z.enum(['XS','S','M','L','XL']),code:z.string().regex(/^[A-Z0-9-]{3,40}$/)};
