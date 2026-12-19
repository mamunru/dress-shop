import 'node:process';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
// tiny .env loader (no dependency); real env vars win
try{for(const l of fs.readFileSync(new URL('../.env',import.meta.url),'utf8').split('\n')){const m=l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);if(m&&!(m[1] in process.env))process.env[m[1]]=m[2]}}catch{}
const e=process.env,prod=e.NODE_ENV==='production';
const need=(k,min=1)=>{const v=e[k]||'';if(v.length<min)throw new Error(`Missing/weak env ${k}`);return v};
export const cfg={prod,port:+e.PORT||4000,origin:e.CLIENT_ORIGIN||'http://localhost:4000',trustProxy:e.TRUST_PROXY||'0',
db:{host:e.DB_HOST||'127.0.0.1',port:+e.DB_PORT||3306,database:e.DB_NAME||'fashion_store',user:e.DB_USER||'app',password:e.DB_PASSWORD||''},
sessionSecret:need('SESSION_SECRET',prod?64:16),fileSecret:need('FILE_SIGNING_SECRET',prod?64:16),
falKey:e.FAL_KEY||'',falModel:e.FAL_MODEL||'fal-ai/image-apps-v2/virtual-try-on',falHosts:(e.FAL_RESULT_HOSTS||'fal.media,v3.fal.media').split(','),
consentVersion:e.CONSENT_POLICY_VERSION||'2026-12-01',tryonDaily:+e.TRYON_DAILY_LIMIT||3,tryonGlobal:+e.TRYON_GLOBAL_DAILY_LIMIT||200,retentionH:+e.TRYON_RETENTION_HOURS||24,costPerJob:+e.TRYON_COST_PER_JOB||0.05,
storage:fileURLToPath(new URL('../storage/private/',import.meta.url))};
