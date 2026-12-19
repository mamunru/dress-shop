import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import {cfg} from '../config.js';
import {hmac,safeEq} from '../util.js';
await fs.mkdir(cfg.storage,{recursive:true,mode:0o700});
const ok=k=>typeof k==='string'&&/^[a-f0-9]{48}$/.test(k); // keys are random hex: no path traversal possible
export async function put(buf){const k=crypto.randomBytes(24).toString('hex');await fs.writeFile(cfg.storage+k,buf,{mode:0o600,flag:'wx'});return k}
export const get=async k=>{if(!ok(k))throw new Error('bad key');return fs.readFile(cfg.storage+k)};
export const del=async k=>{if(ok(k))await fs.rm(cfg.storage+k,{force:true})};
export const sign=(id,ttl=300)=>{const exp=Math.floor(Date.now()/1e3)+ttl;return {exp,sig:hmac(cfg.fileSecret,id+'.'+exp)}};
export const verify=(id,exp,sig)=>+exp>Date.now()/1e3&&safeEq(hmac(cfg.fileSecret,id+'.'+exp),String(sig));
