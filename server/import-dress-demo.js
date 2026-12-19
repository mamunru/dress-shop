import fs from 'node:fs';
import mysql from 'mysql2/promise';
import {cfg} from './config.js';

const rows=JSON.parse(fs.readFileSync(new URL('../storage/dress_demo_data_working_images.json',import.meta.url),'utf8'));
if(!Array.isArray(rows)||rows.length!==30)throw new Error('Expected 30 dress demo products');
const c=await mysql.createConnection({...cfg.db,charset:'utf8mb4'});
try{
  if(!(await c.query("SHOW COLUMNS FROM products LIKE 'image_url'"))[0].length)await c.query('ALTER TABLE products ADD COLUMN image_url VARCHAR(255) NULL AFTER art_color');
  for(const [name,sql] of Object.entries({gallery:'JSON NULL AFTER image_url',rating:'DECIMAL(2,1) NULL AFTER gallery',reviews_count:'INT UNSIGNED NOT NULL DEFAULT 0 AFTER rating',image_source:'VARCHAR(120) NULL AFTER reviews_count'})){
    if(!(await c.query(`SHOW COLUMNS FROM products LIKE '${name}'`))[0].length)await c.query(`ALTER TABLE products ADD COLUMN ${name} ${sql}`);
  }
  const categories=new Map();
  for(const p of rows){
    const category=p.category.trim().slice(0,80),categorySlug=category.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80)||'misc';
    await c.execute('INSERT INTO categories(name,slug) VALUES(?,?) ON DUPLICATE KEY UPDATE name=VALUES(name)',[category,categorySlug]);
    const [[cat]]=await c.execute('SELECT id FROM categories WHERE slug=?',[categorySlug]);categories.set(category,cat.id);
  }
  for(const p of rows){
    const code=`DRESS-${String(p.id).padStart(3,'0')}`;
    const slug=p.product_name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,160)+`-${String(p.id).padStart(3,'0')}`;
    const gallery=Object.values(p.multiple_images||{}).filter(x=>typeof x==='string'&&x.startsWith('https://'));
    const details=String(p.details||'').slice(0,4000),image=p.image_url?.startsWith('https://')?p.image_url:null;
    await c.execute(`INSERT INTO products(product_code,category_id,name,slug,short_desc,description,composition,colour_name,art_type,art_color,image_url,gallery,rating,reviews_count,image_source,price,status)
      VALUES(?,?,?,?,?,?,'', '', 'dress','#cccccc',?,?,?,?,?,?, 'active')
      ON DUPLICATE KEY UPDATE category_id=VALUES(category_id),name=VALUES(name),slug=VALUES(slug),short_desc=VALUES(short_desc),description=VALUES(description),image_url=VALUES(image_url),gallery=VALUES(gallery),rating=VALUES(rating),reviews_count=VALUES(reviews_count),image_source=VALUES(image_source),price=VALUES(price),status='active'`,
      [code,categories.get(p.category),p.product_name,slug,details,details,image,JSON.stringify(gallery),p.rating,p.reviews_count,p.image_source||null,p.price_bdt]);
  }
  console.log(`Imported ${rows.length} products across ${categories.size} categories.`);
}finally{await c.end();}
