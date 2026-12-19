import sharp from 'sharp';
import {cfg} from '../config.js';
import {cleanImage} from './image.js';
// Provider adapter: generate({person,garment}) -> {providerRequestId,image}. Swap providers without touching routes or UI.
const data=b=>'data:image/jpeg;base64,'+b.toString('base64');
async function download(url){const u=new URL(url);
 if(u.protocol!=='https:'||!cfg.falHosts.some(h=>u.hostname===h||u.hostname.endsWith('.'+h)))throw new Error('result host not allowed'); // SSRF guard
 const r=await fetch(u,{signal:AbortSignal.timeout(30e3),redirect:'error'});if(!r.ok)throw new Error('download '+r.status);
 const len=+r.headers.get('content-length')||0;if(len>15e6)throw new Error('too large');const b=Buffer.from(await r.arrayBuffer());if(b.length>15e6)throw new Error('too large');return b}
const fal={name:'fal',async generate({person,garment}){
 const r=await fetch('https://fal.run/'+cfg.falModel,{method:'POST',signal:AbortSignal.timeout(150e3),headers:{Authorization:'Key '+cfg.falKey,'Content-Type':'application/json'},
  body:JSON.stringify({person_image_url:data(person),clothing_image_url:data(garment),preserve_pose:true,aspect_ratio:'3:4'})});
 if(!r.ok)throw new Error('provider '+r.status);const j=await r.json(),url=j?.images?.[0]?.url||j?.image?.url;if(typeof url!=='string')throw new Error('malformed provider response');
 return {providerRequestId:(r.headers.get('x-fal-request-id')||'').slice(0,80),image:await cleanImage(await download(url),{minSide:64,maxSide:8000})}}};
const mock={name:'mock',async generate({person,garment}){ // development only: clearly NOT an AI result
 const base=await sharp(person).resize(768,1024,{fit:'cover'}).toBuffer(),g=await sharp(garment).resize({width:300}).png().toBuffer();
 const tag=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="768" height="70"><rect width="768" height="70" fill="#000" opacity=".6"/><text x="20" y="44" font-size="26" fill="#fff" font-family="sans-serif">MOCK PREVIEW – set FAL_KEY for real AI results</text></svg>');
 return {providerRequestId:'mock',image:await sharp(base).composite([{input:g,gravity:'south'},{input:tag,gravity:'north'}]).jpeg({quality:88}).toBuffer()}}};
export const provider=cfg.falKey?fal:mock;
