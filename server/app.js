import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import {cfg} from './config.js';
import {headers,permissions,limits} from './security.js';
import {ensureAnon,loadSessions,csrfCheck} from './auth.js';
import {HttpError} from './util.js';
import {r as pub} from './routes/public.js';
import {r as tryon} from './routes/tryon.js';
import {r as admin} from './routes/admin.js';
export const app=express();
app.disable('x-powered-by');app.set('trust proxy',cfg.trustProxy==='0'?false:isNaN(+cfg.trustProxy)?cfg.trustProxy:+cfg.trustProxy);
app.use(headers);
const pubDir=path.resolve('public');
// Admin app (Wix Design System) is served with its own CSP: identical to the site's plus the WDS font CDN for fonts only.
const adminCsp="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' https://static.parastorage.com data:; img-src 'self' data: blob: https://images.unsplash.com; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";
app.get(['/admin','/admin/'],(req,res)=>res.set('Content-Security-Policy',adminCsp).set('Cache-Control','no-store').sendFile(path.join(pubDir,'admin','index.html')));
// Clean product details URLs (/product/<slug>): the page itself loads product data from /api/v1/products/:slug.
app.get('/product/:slug',(req,res)=>res.set('Cache-Control','no-cache').sendFile(path.join(pubDir,'product.html')));
app.use(express.static(pubDir,{index:'index.html',dotfiles:'ignore',maxAge:cfg.prod?'1h':0,setHeaders:r=>r.setHeader('Cache-Control',cfg.prod?'public, max-age=3600':'no-cache')}));

app.use('/api',permissions,limits.api,express.json({limit:'50kb',strict:true}),cookieParser(),ensureAnon,loadSessions,csrfCheck);
app.use('/api/v1/tryon',tryon);app.use('/api/v1/admin',admin);app.use('/api/v1',pub);
app.use('/api',(req,res,next)=>next(new HttpError(404,'Not found')));
app.use((err,req,res,next)=>{ // never leak internals, stack traces, SQL or provider details
 const e=err instanceof HttpError?err:err?.type==='entity.too.large'?new HttpError(413,'Payload too large'):err instanceof SyntaxError&&err.status===400?new HttpError(400,'Malformed JSON'):null;
 if(!e)console.error(JSON.stringify({t:new Date().toISOString(),m:'unhandled',err:String(err?.message||err).slice(0,200),path:req.path}));
 res.status(e?e.status:500).json({error:e?e.message:'Something went wrong',...(e?.code?{code:e.code}:{}),...(e&&e.status===400&&e.code?{detail:e.code}:{})})});
