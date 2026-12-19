import helmet from 'helmet';
import {rateLimit,ipKeyGenerator} from 'express-rate-limit';
import {cfg} from './config.js';
export const headers=helmet({
 contentSecurityPolicy:{useDefaults:false,directives:{defaultSrc:["'self'"],scriptSrc:["'self'"],styleSrc:["'self'","'unsafe-inline'","https://fonts.googleapis.com"],fontSrc:["'self'","https://fonts.gstatic.com"],imgSrc:["'self'","data:","blob:","https://images.unsplash.com"],connectSrc:["'self'"],objectSrc:["'none'"],frameAncestors:["'none'"],baseUri:["'self'"],formAction:["'self'"],...(cfg.prod?{upgradeInsecureRequests:[]}:{})}},
 hsts:cfg.prod?{maxAge:31536000,includeSubDomains:true,preload:true}:false,frameguard:{action:'deny'},referrerPolicy:{policy:'no-referrer'},crossOriginOpenerPolicy:{policy:'same-origin'},crossOriginResourcePolicy:{policy:'same-origin'}});
export const permissions=(req,res,next)=>{res.set('Permissions-Policy','camera=(), microphone=(), geolocation=(), payment=()');res.set('Cache-Control','no-store');next()};
const mk=(windowMs,limit,message)=>rateLimit({windowMs,limit,standardHeaders:true,legacyHeaders:false,message:{error:message||'Too many requests. Please slow down.'}});
export const limits={api:mk(60e3,300),auth:mk(15*60e3,10,'Too many sign-in attempts. Try again later.'),admin:mk(15*60e3,6,'Too many attempts. Try again later.'),
 tryon:rateLimit({windowMs:3600e3,limit:10,standardHeaders:true,legacyHeaders:false,keyGenerator:(req)=>'u'+(req.user?.id||ipKeyGenerator(req.ip)),message:{error:'Try-on request limit reached. Try again in an hour.'}}),
 write:mk(60e3,60)};
