import fs from 'node:fs';
import crypto from 'node:crypto';
import mysql from 'mysql2/promise';
import sharp from 'sharp';
import {cfg} from './config.js';
import {hashPw} from './auth.js';
import {put} from './tryon/storage.js';
const c=await mysql.createConnection({...cfg.db,multipleStatements:true,charset:'utf8mb4'});
await c.query(fs.readFileSync(new URL('../sql/schema.sql',import.meta.url),'utf8'));
const cats=['Dresses','Outerwear','Shirts','Trousers','Knitwear','Tailoring','Denim','T-shirts','Waistcoats','Overshirts','Evening'];
for(const n of cats)await c.execute('INSERT IGNORE INTO categories(name,slug) VALUES(?,?)',[n,n.toLowerCase().replace(/[^a-z0-9]+/g,'-')]);
// code, category, name, short, colour, artType, artColor, composition, price(BDT), description
const P=[
['FLORAL-001','Dresses','Floral Summer Dress','Off-shoulder · ruffle · smocked waist','Pink floral','mini','url(#fl)','100% viscose',2450,'Cut off the shoulder with a smocked waist and a light ruffle hem. Made for warm days.'],
['SHIRT-001','Shirts','Sylvanna Linen Shirt','Washed linen · oversized hem','White','shirt','#eceff2','100% linen',2900,''],
['VEST-001','Waistcoats','Atocha Tailored Waistcoat','Linen blend · fitted · ruched back','Beige','vest','#c9b48b','55% linen, 45% viscose',3600,'Cut close and gathered at the back, so it sits like a second skin.'],
['TROU-001','Trousers','Atocha Wide Trouser','Wool crepe · high rise · wide leg','Beige','pants','#bfa985','Wool crepe',4200,''],
['COAT-001','Outerwear','Serrano Double-Breasted Coat','Brushed wool blend · long','Brown','coat','#9a4a22','80% wool, 20% cashmere',13800,'A long, soft-shouldered coat in brushed camel brown. Warm enough for a Madrid January.'],
['KNIT-001','Knitwear','Chamberí Roll Neck','Extra-fine merino · slim','Ivory','knit','#efe9df','100% merino wool',3300,''],
['TROU-002','Trousers','Prado Pleated Trouser','Double pleat · high rise · wide','Brown','pants','#3a2a25','Wool blend',4400,''],
['BLZR-001','Tailoring','Velázquez Wool Blazer','Soft shoulder · single breasted','Grey','blazer','#6f7176','100% wool',8400,'Unlined and loose through the body, for people who dislike stiff tailoring.'],
['SHIRT-002','Shirts','Lavapiés Oxford Shirt','Cotton oxford · relaxed fit','Blue','shirt','#c9d5e6','100% cotton',2600,'Heavy oxford cotton that softens with every wash.'],
['TROU-003','Trousers','Goya Wool Trouser','Flannel · straight · pressed crease','Grey','pants','#4a4c52','Wool flannel',4800,''],
['BOMB-001','Outerwear','Retiro Suede Bomber','Goat suede · ribbed hem','Brown','bomber','#6b3f26','100% goat suede',7600,'Soft goat suede with a ribbed hem. It ages the way a good jacket should.'],
['TEE-001','T-shirts','Gran Vía Tee','Heavy jersey · boxy','White','tee','#f3f1ec','100% cotton',1200,''],
['JEAN-001','Denim','Malasaña Jean','Rinsed denim · straight','Blue','jeans','#2d5f95','100% cotton denim',3100,''],
['FIELD-001','Outerwear','Salamanca Field Jacket','Waxed cotton · four pockets','Olive','field','#4f5b3d','100% waxed cotton',6200,'Four patch pockets and a storm flap. Built to get rained on.'],
['OVSH-001','Overshirts','Chueca Overshirt','Brushed cotton · boxy · snap front','Navy','field','#1f2437','100% cotton',3700,'A heavy overshirt in midnight navy that works as a light jacket.'],
['SLIP-001','Evening','Cibeles Slip Dress','Silk satin · bias cut · low back','Burgundy','dress','#7a1230','100% silk satin',5900,'Bias cut in heavy satin, with fine adjustable straps and a tie back.'],
['WRAP-001','Dresses','Almagro Wrap Midi Dress','Soft crepe · long sleeve · tie waist','Camel','midi','#c79a63','100% crepe',6700,'A wrap dress in warm camel with a belted waist and a long, easy skirt.'],
['MAXI-001','Dresses','Ríos Smocked Maxi Dress','Strapless · smocked bodice · full skirt','Burgundy','maxi','#6d1a22','100% viscose',5700,'Strapless, smocked through the bodice and falling to the ankle.'],
['TULLE-001','Dresses','Velarde Tiered Midi Dress','Tulle · cap sleeve · tiered skirt','Red','tulle','#8c1424','Recycled polyester tulle',10300,'Three tiers of fine tulle over a lined slip, with small cap sleeves.']];
for(const [code,cat,name,short,col,t,clr,comp,price,desc] of P){
 const [[ct]]=await c.execute('SELECT id FROM categories WHERE name=?',[cat]);
 const slug=name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 await c.execute('INSERT INTO products(product_code,category_id,name,slug,short_desc,description,composition,colour_name,art_type,art_color,price,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,"active") ON DUPLICATE KEY UPDATE name=VALUES(name)',[code,ct.id,name,slug,short,desc,comp,col,t,clr,price]);
 const [[p]]=await c.execute('SELECT id FROM products WHERE product_code=?',[code]);
 for(const s of ['XS','S','M','L','XL'])await c.execute('INSERT IGNORE INTO product_variants(product_id,size_label,sku,stock_quantity) VALUES(?,?,?,?)',[p.id,s,`${code}-${s}`,code==='TULLE-001'&&s==='XS'?2:s==='M'?12:8])}
// AI garment reference for the demo product (replace with a real clean product photo in the admin panel)
const [[fl]]=await c.execute('SELECT id,garment_ref FROM products WHERE product_code="FLORAL-001"');
if(!fl.garment_ref){const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 100 125"><defs><pattern id="f" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#ecd0cf"/><circle cx="2" cy="2" r="1.7" fill="#b5546a"/><circle cx="6.5" cy="5.8" r="1.4" fill="#7f9360"/><circle cx="7" cy="1.3" r=".9" fill="#f8e6d2"/><circle cx="2" cy="7" r="1" fill="#d98a8f"/></pattern></defs><rect width="100" height="125" fill="#fff"/><path transform="translate(0 8) scale(1 1.2)" d="M18 24Q50 14 82 24L90 40 78 42 74 56 84 64 94 90H6L16 64 26 56 22 42 10 40Z" fill="url(#f)"/></svg>`;
 const key=await put(await sharp(Buffer.from(svg)).png().toBuffer());await c.execute('UPDATE products SET garment_ref=?,tryon_enabled=1 WHERE id=?',[key,fl.id])}
await c.execute('INSERT IGNORE INTO coupons(code,percent_off) VALUES("MANTO10",10)');
for(const [k,v] of [['tryon_daily',cfg.tryonDaily],['tryon_global',cfg.tryonGlobal],['tryon_cost',cfg.costPerJob],['ship_dhaka',60],['ship_other',120],['free_ship_over',5000]])await c.execute('INSERT IGNORE INTO settings(k,v) VALUES(?,?)',[k,String(v)]);
const email=(process.env.SEED_OWNER_EMAIL||'owner@example.com').toLowerCase(),[[own]]=await c.execute('SELECT id FROM admin_users WHERE email=?',[email]).then(r=>[r[0]]);
if(!own){const pw=process.env.SEED_OWNER_PASSWORD||crypto.randomBytes(12).toString('base64url');await c.execute('INSERT INTO admin_users(name,email,password_hash,role) VALUES("Owner",?,?,"owner")',[email,await hashPw(pw)]);console.log(`\nAdmin created: ${email}\nPassword: ${pw}\n(Shown once. Change it and keep it in a password manager.)\n`)}else console.log('Owner admin already exists');
console.log('Seed complete');await c.end();
