import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import crypto from 'node:crypto';
import {cleanImage} from './tryon/image.js';

const dir=fileURLToPath(new URL('../public/images/uploads/',import.meta.url));
export async function savePublicImage(buffer){
  const jpeg=await cleanImage(buffer,{minSide:160,out:1800});
  await fs.mkdir(dir,{recursive:true});
  const name=`${crypto.randomUUID()}.jpg`;
  await fs.writeFile(path.join(dir,name),jpeg,{flag:'wx'});
  return `/images/uploads/${name}`;
}
