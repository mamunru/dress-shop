import sharp from 'sharp';
import {HttpError} from '../util.js';
const kind=b=>b.length>12&&(b[0]===0xFF&&b[1]===0xD8&&b[2]===0xFF?'jpeg':b.subarray(0,8).equals(Buffer.from([0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A]))?'png':b.subarray(0,4).toString('latin1')==='RIFF'&&b.subarray(8,12).toString('latin1')==='WEBP'?'webp':null);
// Verifies the REAL file signature (not the browser MIME type), bounds pixel size, then re-encodes to a clean JPEG (drops EXIF/GPS and any appended payload).
export async function cleanImage(buf,{minSide=256,maxSide=8000,out=1536}={}){
 const k=kind(buf);if(!k)throw new HttpError(415,'Unsupported file. Please upload a JPG, PNG or WEBP photo.','bad_type');
 try{const s=sharp(buf,{limitInputPixels:50e6,failOn:'error'}),m=await s.metadata();
  if(m.format!==k||!m.width||!m.height)throw 0;
  if(Math.min(m.width,m.height)<minSide||Math.max(m.width,m.height)>maxSide)throw new HttpError(422,`Photo must be between ${minSide}px and ${maxSide}px.`,'bad_size');
  return await sharp(buf,{limitInputPixels:50e6}).rotate().resize({width:out,height:out,fit:'inside',withoutEnlargement:true}).jpeg({quality:90}).toBuffer()
 }catch(e){if(e instanceof HttpError)throw e;throw new HttpError(422,'That image could not be read. Try another photo.','bad_image')}}
