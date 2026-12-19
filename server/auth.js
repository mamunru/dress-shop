import crypto from 'node:crypto';
import {promisify} from 'node:util';
import {cfg} from './config.js';
import {q,one} from './db.js';
import {HttpError,sha,hmac,safeEq} from './util.js';
const scrypt=promisify(crypto.scrypt),P={N:32768,r:8,p:1,maxmem:96*1024*1024};
export async function hashPw(pw){const salt=crypto.randomBytes(16),h=await scrypt(pw.normalize('NFKC'),salt,32,P);return `s1$${salt.toString('base64')}$${h.toString('base64')}`}
const DUMMY=await hashPw('dummy-password-for-timing');
export async function verifyPw(pw,stored){const [v,s,h]=(stored||DUMMY).split('$');const salt=Buffer.from(s,'base64'),want=Buffer.from(h,'base64'),got=await scrypt(pw.normalize('NFKC'),salt,32,P);return !!stored&&v==='s1'&&crypto.timingSafeEqual(got,want)}
const KIND={user:{cookie:cfg.prod?'__Host-sid':'sid',ttl:7*864e5,idle:36e5*24},admin:{cookie:cfg.prod?'__Host-asid':'asid',ttl:8*36e5,idle:30*6e4}};
export const copt=(maxAge)=>({httpOnly:true,secure:cfg.prod,sameSite:'strict',path:'/',maxAge});
// Anonymous guest identity (httpOnly cookie) used for guest carts, wishlists and CSRF binding.
export function ensureAnon(req,res,next){let a=req.cookies?.anon;if(!a||!/^[a-f0-9]{32}$/.test(a)){a=crypto.randomBytes(16).toString('hex');req.cookies={...req.cookies,anon:a};res.cookie('anon',a,copt(30*864e5))}next()}
export async function startSession(req,res,kind,subjectId){
 const k=KIND[kind],tok=crypto.randomBytes(32),csrf=crypto.randomBytes(32);
 await q('DELETE FROM sessions WHERE kind=? AND subject_id=? AND expires_at<UTC_TIMESTAMP()',[kind,subjectId]);
 await q('INSERT INTO sessions(id,kind,subject_id,csrf_secret,ip_hash,expires_at) VALUES(?,?,?,?,?,?)',[sha(tok),kind,subjectId,csrf,sha(req.ip||''),new Date(Date.now()+k.ttl)]);
 res.cookie(k.cookie,tok.toString('base64url'),copt(k.ttl));
}
export async function endSession(req,res,kind){const k=KIND[kind],t=req.cookies?.[k.cookie];if(t)await q('DELETE FROM sessions WHERE id=?',[sha(Buffer.from(t,'base64url'))]);res.clearCookie(k.cookie,copt(0))}
export const loadSessions=async(req,res,next)=>{
 try{for(const kind of ['user','admin']){const k=KIND[kind],t=req.cookies?.[k.cookie];if(!t||t.length>64)continue;
  const s=await one('SELECT * FROM sessions WHERE id=? AND kind=?',[sha(Buffer.from(t,'base64url')),kind]);
  if(!s||s.expires_at<new Date()||Date.now()-new Date(s.last_seen).getTime()>k.idle){if(s)await q('DELETE FROM sessions WHERE id=?',[s.id]);continue}
  const tbl=kind=='user'?'users':'admin_users',who=await one(`SELECT id,name,email,status${kind=='admin'?',role':''} FROM ${tbl} WHERE id=?`,[s.subject_id]);
  if(!who||who.status!=='active'){await q('DELETE FROM sessions WHERE id=?',[s.id]);continue}
  if(Date.now()-new Date(s.last_seen).getTime()>6e4)await q('UPDATE sessions SET last_seen=UTC_TIMESTAMP() WHERE id=?',[s.id]);
  req[kind=='user'?'user':'admin']=who;req['sess_'+kind]=s}next()}catch(e){next(e)}};
export const requireUser=(req,res,next)=>req.user?next():next(new HttpError(401,'Please sign in','auth_required'));
export const requireAdmin=(...roles)=>(req,res,next)=>!req.admin?next(new HttpError(401,'Admin sign-in required','auth_required')):roles.length&&!roles.includes(req.admin.role)?next(new HttpError(403,'Not permitted','forbidden')):next();
export async function hasPermission(adminId,key){return !!(await one('SELECT 1 ok FROM admin_user_roles ur JOIN admin_role_permissions rp ON rp.role_id=ur.role_id JOIN admin_permissions p ON p.id=rp.permission_id WHERE ur.admin_user_id=? AND p.permission_key=? LIMIT 1',[adminId,key]))}
export const requirePermission=(...keys)=>async(req,res,next)=>{if(!req.admin)return next(new HttpError(401,'Admin sign-in required','auth_required'));try{for(const key of keys)if(await hasPermission(req.admin.id,key))return next();next(new HttpError(403,'Not permitted','forbidden'))}catch(e){next(e)}};
// CSRF: token = HMAC(secret, session csrf secret | anonymous cookie). Required on every unsafe method, on top of SameSite=Strict + Origin checks.
const bind=(req,kind)=>{const s=req['sess_'+kind];return s?s.csrf_secret.toString('hex'):'anon:'+(req.cookies?.anon||'')};
export const csrfFor=(req)=>hmac(cfg.sessionSecret,bind(req,req.path.startsWith('/api/v1/admin')||req.get('x-area')==='admin'?'admin':'user'));
export function csrfIssue(req,res){res.json({token:hmac(cfg.sessionSecret,bind(req,req.get('x-area')==='admin'?'admin':'user')),area:req.get('x-area')==='admin'?'admin':'user'})}
export function csrfCheck(req,res,next){
 if(['GET','HEAD','OPTIONS'].includes(req.method))return next();
 const o=req.get('origin'),sf=req.get('sec-fetch-site');
 if(o&&o!==cfg.origin)return next(new HttpError(403,'Bad origin','bad_origin'));
 if(sf&&!['same-origin','none'].includes(sf))return next(new HttpError(403,'Cross-site request blocked','cross_site'));
 const want=hmac(cfg.sessionSecret,bind(req,req.originalUrl.startsWith('/api/v1/admin')?'admin':'user')),got=req.get('x-csrf-token')||'';
 return safeEq(want,got)?next():next(new HttpError(403,'Invalid CSRF token','csrf'));
}
// brute-force protection: per-account lockout (5 failures -> 15 min)
export async function lockCheck(row){if(row?.locked_until&&row.locked_until>new Date())throw new HttpError(429,'Too many attempts. Try again later.','locked')}
export async function failLogin(tbl,row){if(!row)return;const n=row.failed_logins+1;await q(`UPDATE ${tbl} SET failed_logins=?,locked_until=? WHERE id=?`,[n>=5?0:n,n>=5?new Date(Date.now()+15*6e4):null,row.id])}
export const okLogin=(tbl,row)=>q(`UPDATE ${tbl} SET failed_logins=0,locked_until=NULL WHERE id=?`,[row.id]);
