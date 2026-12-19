import fs from 'node:fs';
import crypto from 'node:crypto';
import mysql from 'mysql2/promise';
import sharp from 'sharp';
import {cfg} from './config.js';
import {hashPw} from './auth.js';
import {syncAdminRoles} from './admin-roles.js';
import {put} from './tryon/storage.js';
const c=await mysql.createConnection({...cfg.db,multipleStatements:true,charset:'utf8mb4'});
await c.query(fs.readFileSync(new URL('../sql/schema.sql',import.meta.url),'utf8'));
// Migration for databases created before product images were added.
if(!(await c.query("SHOW COLUMNS FROM products LIKE 'image_url'"))[0].length)await c.query('ALTER TABLE products ADD COLUMN image_url VARCHAR(255) NULL AFTER art_color');
for(const [name,sql] of Object.entries({gallery:'JSON NULL AFTER image_url',rating:'DECIMAL(2,1) NULL AFTER gallery',reviews_count:'INT UNSIGNED NOT NULL DEFAULT 0 AFTER rating',image_source:'VARCHAR(120) NULL AFTER reviews_count'}))if(!(await c.query(`SHOW COLUMNS FROM products LIKE '${name}'`))[0].length)await c.query(`ALTER TABLE products ADD COLUMN ${name} ${sql}`);
// ---- demo product images (generated locally as real JPEG files; replace in admin by setting imageUrl or your own files) ----
const imgDir=new URL('../public/images/products/',import.meta.url);
fs.mkdirSync(imgDir,{recursive:true});
const shapes={
 vest:'M34 16Q50 40 66 16L72 28 70 78Q50 88 30 78L28 28Z',
 pants:'M30 8H70L81 124H54L50 42 46 124H19Z',
 dress:'M38 14L44 24H56L62 14 66 16 64 42 78 130H22L36 42 34 16Z',
 mini:'M18 24Q50 14 82 24L90 40 78 42 74 56 84 64 94 90H6L16 64 26 56 22 42 10 40Z',
 midi:'M36 14L50 42 64 14 72 22 84 92 74 94 68 54 70 130H30L32 54 26 94 16 92 28 22Z',
 maxi:'M28 22Q50 30 72 22L70 50 88 134H12L30 50Z',
 tulle:'M34 16Q50 26 66 16L78 24 80 34 70 36 68 52 80 130H20L32 52 30 36 20 34 22 24Z'};
const tops={coat:135,shirt:84,knit:78,blazer:98,bomber:72,field:104,tee:66,overshirt:104};
function svgFor(t,clr){
 const top=clr,d=t=='jeans'?shapes.pants:shapes[t]||`M36 16Q50 24 64 16L84 26 96 92 84 96 76 52V${tops[t]||84}Q50 ${(tops[t]||84)+5} 24 ${tops[t]||84}V52L16 96 4 92 16 26Z`;
 let detail='';
 if(t=='pants'||t=='jeans')detail='<path d="M30 14H70M50 14V42" stroke="#0004" fill="none"/>';
 else if(t=='dress')detail='<path d="M44 24Q50 36 56 24" stroke="#0004" fill="none"/>';
 else if(t=='mini')detail='<path d="M20 30Q50 21 80 30M26 56H74M24 61H76" stroke="#0004" fill="none"/>';
 else if(t=='midi')detail='<path d="M36 14L62 62M31 56H69" stroke="#0004" fill="none"/>';
 else if(t=='maxi')detail='<path d="M30 30Q50 38 70 30M30 37Q50 45 70 37M30 44Q50 52 70 44M26 92H74" stroke="#0003" fill="none"/>';
 else if(t=='tulle')detail='<path d="M26 84H74M23 106H77" stroke="#0004" fill="none"/>';
 else if(t=='vest')detail='<path d="M50 38V80" stroke="#0004" fill="none"/>';
 else{const L=tops[t]||84;detail=`<path d="M40 17L50 34 60 17M50 34V${L}" stroke="#0005" fill="none"/>`;
  if(t=='coat'||t=='blazer')detail+='<path d="M50 34L38 54 50 64" stroke="#0005" fill="none"/><circle cx="46" cy="76" r="1.8" fill="#0007"/><circle cx="54" cy="76" r="1.8" fill="#0007"/>'+(t=='coat'?'<circle cx="46" cy="98" r="1.8" fill="#0007"/><circle cx="54" cy="98" r="1.8" fill="#0007"/>':'')}
 return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1100" viewBox="0 0 900 1100"><defs><pattern id="fl" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#ecd0cf"/><circle cx="3" cy="3" r="2.8" fill="#b5546a"/><circle cx="11" cy="10" r="2.2" fill="#7f9360"/><circle cx="12" cy="2" r="1.5" fill="#f8e6d2"/><circle cx="3" cy="12" r="1.6" fill="#d98a8f"/></pattern><linearGradient id="bg" x2="1" y2="1"><stop offset="0" stop-color="#f7f4ef"/><stop offset="1" stop-color="#e7e1d8"/></linearGradient><linearGradient id="sh" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-opacity="0"/><stop offset="1" stop-opacity=".25"/></linearGradient><linearGradient id="fo" x2=".16" spreadMethod="repeat"><stop offset="0" stop-opacity="0"/><stop offset=".5" stop-opacity=".1"/><stop offset="1" stop-opacity="0"/></linearGradient></defs><rect width="900" height="1100" fill="url(#bg)"/><circle cx="450" cy="430" r="330" fill="#fff" opacity=".55"/><ellipse cx="450" cy="936" rx="200" ry="24" fill="#000" opacity=".12"/><g transform="translate(165 112) scale(5.7 5.7)"><path d="${d}" fill="${top}"/><path d="${d}" fill="url(#fo)"/><path d="${d}" fill="url(#sh)"/>${detail}</g></svg>`}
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
 const img=code.toLowerCase()+'.jpg';
 await sharp(Buffer.from(svgFor(t,clr))).jpeg({quality:86}).toFile(new URL(img,imgDir));
 const imgUrl='/images/products/'+img;
 await c.execute(`INSERT INTO products(product_code,category_id,name,slug,short_desc,description,composition,colour_name,art_type,art_color,image_url,price,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,"active") ON DUPLICATE KEY UPDATE category_id=VALUES(category_id),name=VALUES(name),slug=VALUES(slug),short_desc=VALUES(short_desc),description=VALUES(description),composition=VALUES(composition),colour_name=VALUES(colour_name),art_type=VALUES(art_type),art_color=VALUES(art_color),image_url=VALUES(image_url),price=VALUES(price),status="active"`,[code,ct.id,name,slug,short,desc,comp,col,t,clr,imgUrl,price]);
 const [[p]]=await c.execute('SELECT id FROM products WHERE product_code=?',[code]);
 for(const s of ['XS','S','M','L','XL'])await c.execute('INSERT IGNORE INTO product_variants(product_id,size_label,sku,stock_quantity) VALUES(?,?,?,?)',[p.id,s,`${code}-${s}`,code==='TULLE-001'&&s==='XS'?2:s==='M'?12:8])}
// AI garment reference for the demo product (replace with a real clean product photo in the admin panel)
const [[fl]]=await c.execute('SELECT id,garment_ref FROM products WHERE product_code="FLORAL-001"');
if(!fl.garment_ref){const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 100 125"><defs><pattern id="f" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#ecd0cf"/><circle cx="2" cy="2" r="1.7" fill="#b5546a"/><circle cx="6.5" cy="5.8" r="1.4" fill="#7f9360"/><circle cx="7" cy="1.3" r=".9" fill="#f8e6d2"/><circle cx="2" cy="7" r="1" fill="#d98a8f"/></pattern></defs><rect width="100" height="125" fill="#fff"/><path transform="translate(0 8) scale(1 1.2)" d="M18 24Q50 14 82 24L90 40 78 42 74 56 84 64 94 90H6L16 64 26 56 22 42 10 40Z" fill="url(#f)"/></svg>`;
 const key=await put(await sharp(Buffer.from(svg)).png().toBuffer());await c.execute('UPDATE products SET garment_ref=?,tryon_enabled=1 WHERE id=?',[key,fl.id])}
await c.execute('INSERT IGNORE INTO coupons(code,percent_off) VALUES("MANTO10",10)');
// ---- demo ratings & reviews (replace with real customer reviews when you have them)
const REV={
 'FLORAL-001':[[5,'Nusrat A.','Fits true to size and the fabric is so light. Wore it to a wedding and got compliments all night.'],[4,'Farhana K.','Lovely dress, the ruffle hem sits a little high on me but I still like it.'],[5,'Tasnim R.','The smocking holds everything in place. Ordering the blue next.']],
 'COAT-001':[[5,'Rafiq H.','Warm, soft and the camel colour is exactly like the photo. Worth it.'],[4,'Imran S.','Great coat, slightly long for my height. The shoulders are very comfortable.']],
 'SHIRT-001':[[5,'Sadia M.','The linen is washed and soft, no stiffness at all. Perfect for Dhaka summer.'],[4,'Mahbub A.','Good oversized fit. I took one size down and it is right.']],
 'VEST-001':[[5,'Zarin T.','Tailored waistcoat with a ruched back, exactly what I wanted.']],
 'TROU-001':[[4,'Nabila P.','Wide leg falls nicely, the waist is a bit snug so I sized up.']],
 'KNIT-001':[[5,'Arif C.','Merino is not itchy at all. Thin enough to layer under a coat.']],
 'BLZR-001':[[5,'Tahmid I.','Unlined and soft, feels more like a cardigan than a blazer. Love it.'],[4,'Sajid N.','Good grey tone. Sleeves need a small tailor adjustment.']],
 'SLIP-001':[[5,'Mehrin J.','Heavy satin with a beautiful drape. The tie back helps a lot.']],
 'WRAP-001':[[4,'Dilruba F.','Camel colour is rich. The wrap stays closed and the midi length is good.']],
 'MAXI-001':[[5,'Sumaiya E.','Wore it to a dawat and it was so comfortable, no pulling the top up.']],
 'TULLE-001':[[5,'Anika B.','Tulle is soft, not scratchy, and the tiers move nicely.'],[4,'Rehana L.','Gorgeous dress. A little long on me, will get it hemmed.']],
 'BOMB-001':[[4,'Shakib D.','Suede is soft and the ribbed hem sits well.']],
 'JEAN-001':[[5,'Tanvir O.','Denim has no stretch but broke in after two wears. Straight cut is clean.']],
 'FIELD-001':[[4,'Junaid G.','Waxed cotton smells like a proper field jacket. Four pockets are handy.']],
 'OVSH-001':[[5,'Mizan T.','Heavy overshirt, the snap front is sturdy. Works as a light jacket.']],
 'TEE-001':[[4,'Sabina H.','Heavy jersey and boxy cut, holds its shape after washing.']],
 'TROU-002':[[4,'Nazmul R.','Pleats hold the crease, brown colour is deep.']],
 'TROU-003':[[5,'Faisal Y.','Flannel is warm and the pressed crease stays all day.']],
 'SHIRT-002':[[4,'Nusrat A.','Oxford softens with each wash as promised.']]};
for(const [code,list] of Object.entries(REV)){
 const [[p]]=await c.execute('SELECT id FROM products WHERE product_code=?',[code]);if(!p)continue;
 for(let i=0;i<list.length;i++){const [rating,author,body]=list[i];
  if(!(await c.query('SELECT id FROM product_reviews WHERE product_id=? AND author_name=?',[p.id,author]))[0].length)
   await c.execute(`INSERT INTO product_reviews(product_id,user_id,author_name,rating,body,status,created_at) VALUES(?,NULL,?,?,?,'published',UTC_TIMESTAMP()-INTERVAL ${i*6+3} DAY)`,[p.id,author,rating,body])}}
for(const [k,v] of [['tryon_daily',cfg.tryonDaily],['tryon_global',cfg.tryonGlobal],['tryon_cost',cfg.costPerJob],['ship_dhaka',60],['ship_other',120],['free_ship_over',5000]])await c.execute('INSERT IGNORE INTO settings(k,v) VALUES(?,?)',[k,String(v)]);
const email=(process.env.SEED_OWNER_EMAIL||'owner@example.com').toLowerCase(),[[own]]=await c.execute('SELECT id FROM admin_users WHERE email=?',[email]).then(r=>[r[0]]);
if(!own){const pw=process.env.SEED_OWNER_PASSWORD||crypto.randomBytes(12).toString('base64url');await c.execute('INSERT INTO admin_users(name,email,password_hash,role) VALUES("Owner",?,?,"owner")',[email,await hashPw(pw)]);console.log(`\nAdmin created: ${email}\nPassword: ${pw}\n(Shown once. Change it and keep it in a password manager.)\n`)}else console.log('Owner admin already exists');
await syncAdminRoles(c);
console.log('Seed complete');await c.end();
