import {Router} from 'express';
import multer from 'multer';
import {z} from 'zod';
import {q,one,tx} from '../db.js';
import {cfg} from '../config.js';
import {wrap,parse,HttpError,E,audit,setting} from '../util.js';
import {hashPw,verifyPw,startSession,endSession,requireAdmin,lockCheck,failLogin,okLogin} from '../auth.js';
import {limits} from '../security.js';
import {cleanImage} from '../tryon/image.js';
import {put,del} from '../tryon/storage.js';
export const r=Router();
const any=requireAdmin(),mgr=requireAdmin('owner','manager'),own=requireAdmin('owner');
r.post('/login',limits.admin,wrap(async(req,res)=>{const b=parse(z.object({email:E.email,password:z.string().min(1).max(128)}).strict(),req.body);
 const a=await one('SELECT * FROM admin_users WHERE email=?',[b.email]);await lockCheck(a);const ok=await verifyPw(b.password,a?.password_hash);
 if(!a||!ok||a.status!=='active'){await failLogin('admin_users',a);throw new HttpError(401,'Incorrect email or password')}
 await okLogin('admin_users',a);await startSession(req,res,'admin',a.id);res.json({admin:{name:a.name,email:a.email,role:a.role}})}));
r.post('/logout',wrap(async(req,res)=>{await endSession(req,res,'admin');res.json({ok:true})}));
r.get('/me',(req,res)=>res.json({admin:req.admin?{name:req.admin.name,email:req.admin.email,role:req.admin.role}:null}));
r.use(any); // everything below needs a valid admin session
const page=z.object({page:z.coerce.number().int().min(1).max(1000).default(1),status:z.string().max(20).optional(),q:z.string().max(60).optional()});
const pg=(p)=>`LIMIT 25 OFFSET ${(p-1)*25}`;
r.get('/dashboard',wrap(async(req,res)=>{
 const [o30]=await q("SELECT COUNT(*) n,COALESCE(SUM(total),0) rev FROM orders WHERE created_at>UTC_TIMESTAMP()-INTERVAL 30 DAY AND order_status<>'cancelled'"),[o1]=await q("SELECT COUNT(*) n,COALESCE(SUM(total),0) rev FROM orders WHERE created_at>UTC_TIMESTAMP()-INTERVAL 1 DAY AND order_status<>'cancelled'"),
 [cu]=await q('SELECT COUNT(*) n FROM users WHERE created_at>UTC_TIMESTAMP()-INTERVAL 7 DAY'),
 series=await q("SELECT DATE(created_at) d,COUNT(*) n,SUM(total) rev FROM orders WHERE created_at>UTC_TIMESTAMP()-INTERVAL 14 DAY AND order_status<>'cancelled' GROUP BY d ORDER BY d"),
 best=await q("SELECT product_name_snapshot name,SUM(quantity) qty FROM order_items GROUP BY product_name_snapshot ORDER BY qty DESC LIMIT 5"),
 low=await q("SELECT p.name,v.size_label size,v.stock_quantity stock FROM product_variants v JOIN products p ON p.id=v.product_id WHERE p.status='active' AND v.stock_quantity<=3 ORDER BY v.stock_quantity,p.name LIMIT 8"),
 [t]=await q("SELECT COUNT(*) total,SUM(status='completed') ok,SUM(status='failed') failed,COALESCE(SUM(est_cost),0) spend FROM tryon_sessions WHERE created_at>UTC_TIMESTAMP()-INTERVAL 30 DAY");
 res.json({orders30:o30,orders24h:o1,newCustomers7d:cu.n,series,best,low,tryon:{total:+t.total,completed:+t.ok||0,failed:+t.failed||0,spend30d:+t.spend,provider:cfg.falKey?'fal':'mock'}})}));
// ---- products
const slug=s=>s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80)||'item';
const ART=['shirt','vest','pants','jeans','coat','knit','blazer','bomber','field','tee','dress','mini','midi','maxi','tulle'];
const prod=z.object({code:E.code,categoryId:z.number().int().positive(),name:z.string().trim().min(2).max(160).regex(/^[^<>]*$/),shortDesc:z.string().trim().max(200).regex(/^[^<>]*$/).default(''),description:z.string().trim().max(4000).regex(/^[^<>]*$/).default(''),
 composition:z.string().trim().max(120).regex(/^[^<>]*$/).default(''),colourName:z.string().trim().max(40).regex(/^[^<>]*$/).default(''),artType:z.enum(ART),artColor:z.string().regex(/^(#[0-9a-fA-F]{6}|url\(#fl\))$/),
 price:z.number().min(1).max(1e6),salePrice:z.number().min(1).max(1e6).nullable().default(null),status:z.enum(['draft','active','archived']),tryonEnabled:z.boolean(),sizes:z.record(E.size,z.number().int().min(0).max(100000))}).strict();
r.get('/categories',wrap(async(req,res)=>res.json(await q('SELECT id,name,slug FROM categories ORDER BY name'))));
r.get('/products',wrap(async(req,res)=>{const f=parse(page,req.query),w=['1=1'],a=[];if(f.status){w.push('p.status=?');a.push(f.status)}if(f.q){w.push('p.name LIKE ?');a.push('%'+f.q.replace(/[\\%_]/g,'\\$&')+'%')}
 const rows=await q(`SELECT p.id,p.product_code,p.name,p.price,p.sale_price,p.status,p.tryon_enabled,p.garment_ref IS NOT NULL has_ref,p.category_id,p.short_desc,p.description,p.composition,p.colour_name,p.art_type,p.art_color,c.name category,(SELECT COALESCE(SUM(stock_quantity),0) FROM product_variants WHERE product_id=p.id) stock FROM products p JOIN categories c ON c.id=p.category_id WHERE ${w.join(' AND ')} ORDER BY p.id DESC ${pg(f.page)}`,a);
 const ids=rows.map(x=>x.id),v=ids.length?await q(`SELECT product_id,size_label,stock_quantity FROM product_variants WHERE product_id IN (${ids.map(()=>'?').join(',')})`,ids):[];
 res.json(rows.map(x=>({...x,sizes:Object.fromEntries(v.filter(y=>y.product_id==x.id).map(y=>[y.size_label,y.stock_quantity]))})))}));
async function save(t,id,b){
 if(b.salePrice!=null&&b.salePrice>=b.price)throw new HttpError(422,'Sale price must be lower than price');
 if(!(await t.q('SELECT id FROM categories WHERE id=?',[b.categoryId]))[0])throw new HttpError(422,'Unknown category');
 if(id){const [p]=await t.q('SELECT garment_ref FROM products WHERE id=?',[id]);if(!p)throw new HttpError(404,'Not found');if(b.tryonEnabled&&!p.garment_ref)throw new HttpError(422,'Upload an AI garment reference image before enabling Virtual Try-On');
  await t.q('UPDATE products SET product_code=?,category_id=?,name=?,short_desc=?,description=?,composition=?,colour_name=?,art_type=?,art_color=?,price=?,sale_price=?,status=?,tryon_enabled=? WHERE id=?',[b.code,b.categoryId,b.name,b.shortDesc,b.description,b.composition,b.colourName,b.artType,b.artColor,b.price,b.salePrice,b.status,b.tryonEnabled?1:0,id])}
 else{if(b.tryonEnabled)throw new HttpError(422,'Create the product first, then upload a garment image to enable Try-On');
  const i=await t.q('INSERT INTO products(product_code,category_id,name,slug,short_desc,description,composition,colour_name,art_type,art_color,price,sale_price,status,tryon_enabled) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,0)',[b.code,b.categoryId,b.name,slug(b.name)+'-'+b.code.toLowerCase().slice(-6),b.shortDesc,b.description,b.composition,b.colourName,b.artType,b.artColor,b.price,b.salePrice,b.status]);id=i.insertId}
 for(const [s,n] of Object.entries(b.sizes))await t.q('INSERT INTO product_variants(product_id,size_label,sku,stock_quantity) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE stock_quantity=VALUES(stock_quantity)',[id,s,`${b.code}-${s}`,n]);
 return id}
r.post('/products',mgr,wrap(async(req,res)=>{const b=parse(prod,req.body);let id;try{id=await tx(t=>save(t,0,b))}catch(e){if(e.code==='ER_DUP_ENTRY')throw new HttpError(409,'Product code already exists');throw e}await audit(req,'create','product',id,b.code);res.status(201).json({id})}));
r.put('/products/:id',mgr,wrap(async(req,res)=>{const id=+req.params.id;if(!Number.isInteger(id))throw new HttpError(404,'Not found');const b=parse(prod,req.body);
 try{await tx(t=>save(t,id,b))}catch(e){if(e.code==='ER_DUP_ENTRY')throw new HttpError(409,'Product code already exists');throw e}await audit(req,'update','product',id,b.code);res.json({ok:true})}));
const gup=multer({storage:multer.memoryStorage(),limits:{fileSize:10*1024*1024,files:1,fields:0}}).single('image');
r.post('/products/:id/garment',mgr,(req,res,n)=>gup(req,res,e=>e?n(new HttpError(e.code==='LIMIT_FILE_SIZE'?413:400,'Upload failed')):n()),wrap(async(req,res)=>{const id=+req.params.id,p=await one('SELECT id,garment_ref FROM products WHERE id=?',[id]);if(!p)throw new HttpError(404,'Not found');if(!req.file)throw new HttpError(400,'Choose an image');
 const key=await put(await cleanImage(req.file.buffer,{minSide:256,out:1536}));if(p.garment_ref)await del(p.garment_ref);await q('UPDATE products SET garment_ref=? WHERE id=?',[key,id]);await audit(req,'garment_upload','product',id);res.json({ok:true})}));
// ---- orders
r.get('/orders',wrap(async(req,res)=>{const f=parse(page,req.query),w=['1=1'],a=[];if(f.status){if(!['placed','confirmed','shipped','delivered','cancelled'].includes(f.status))throw new HttpError(400,'Bad status');w.push('o.order_status=?');a.push(f.status)}if(f.q){w.push('(o.order_number LIKE ? OR o.ship_name LIKE ?)');a.push('%'+f.q.replace(/[\\%_]/g,'\\$&')+'%','%'+f.q.replace(/[\\%_]/g,'\\$&')+'%')}
 res.json(await q(`SELECT o.id,o.order_number,o.ship_name,o.ship_phone,o.ship_address,o.ship_district,o.total,o.order_status,o.payment_status,o.tracking,o.created_at,(SELECT GROUP_CONCAT(CONCAT(quantity,'× ',product_name_snapshot) SEPARATOR ', ') FROM order_items WHERE order_id=o.id) items FROM orders o WHERE ${w.join(' AND ')} ORDER BY o.id DESC ${pg(f.page)}`,a))}));
r.patch('/orders/:id',mgr,wrap(async(req,res)=>{const id=+req.params.id,b=parse(z.object({orderStatus:z.enum(['placed','confirmed','shipped','delivered','cancelled']).optional(),paymentStatus:z.enum(['pending','paid','refunded']).optional(),tracking:z.string().trim().max(80).regex(/^[^<>]*$/).optional()}).strict(),req.body);
 await tx(async t=>{const [o]=await t.q('SELECT order_status FROM orders WHERE id=? FOR UPDATE',[id]);if(!o)throw new HttpError(404,'Not found');if(o.order_status==='cancelled')throw new HttpError(409,'Cancelled orders cannot change');
  if(b.orderStatus==='cancelled')await t.q('UPDATE product_variants v JOIN order_items i ON i.variant_id=v.id SET v.stock_quantity=v.stock_quantity+i.quantity WHERE i.order_id=?',[id]); // restock
  const s=[],a=[];if(b.orderStatus){s.push('order_status=?');a.push(b.orderStatus)}if(b.paymentStatus){s.push('payment_status=?');a.push(b.paymentStatus)}if(b.tracking!==undefined){s.push('tracking=?');a.push(b.tracking||null)}
  if(s.length)await t.q(`UPDATE orders SET ${s.join(',')} WHERE id=?`,[...a,id])});
 await audit(req,'update','order',id,JSON.stringify(b));res.json({ok:true})}));
// ---- customers
r.get('/customers',wrap(async(req,res)=>{const f=parse(page,req.query);res.json(await q(`SELECT u.id,u.name,u.email,u.status,u.created_at,(SELECT COUNT(*) FROM orders WHERE user_id=u.id) orders FROM users u ORDER BY u.id DESC ${pg(f.page)}`))}));
r.patch('/customers/:id',mgr,wrap(async(req,res)=>{const id=+req.params.id,b=parse(z.object({status:z.enum(['active','disabled'])}).strict(),req.body);await q('UPDATE users SET status=? WHERE id=?',[b.status,id]);if(b.status==='disabled')await q("DELETE FROM sessions WHERE kind='user' AND subject_id=?",[id]);await audit(req,b.status,'customer',id);res.json({ok:true})}));
// ---- try-on oversight (metadata only: admins never see customer photos here)
r.get('/tryon',wrap(async(req,res)=>{const f=parse(page,req.query);res.json(await q(`SELECT LEFT(s.id,8) ref,p.product_code,s.selected_size size,s.status,s.error_code,s.provider_name,s.est_cost,s.created_at,s.completed_at FROM tryon_sessions s JOIN products p ON p.id=s.product_id ORDER BY s.created_at DESC ${pg(f.page)}`))}));
const set=z.object({tryon_daily:z.coerce.number().int().min(0).max(100),tryon_global:z.coerce.number().int().min(0).max(100000),tryon_cost:z.coerce.number().min(0).max(100),ship_dhaka:z.coerce.number().min(0).max(5000),ship_other:z.coerce.number().min(0).max(5000),free_ship_over:z.coerce.number().min(0).max(1e6)}).strict();
r.get('/settings',wrap(async(req,res)=>{const o={tryon_daily:cfg.tryonDaily,tryon_global:cfg.tryonGlobal,tryon_cost:cfg.costPerJob,ship_dhaka:60,ship_other:120,free_ship_over:5000};for(const k of Object.keys(o))o[k]=+await setting(k,o[k]);res.json({...o,retentionHours:cfg.retentionH,consentVersion:cfg.consentVersion})}));
r.put('/settings',own,wrap(async(req,res)=>{const b=parse(set,req.body);for(const [k,v] of Object.entries(b))await q('INSERT INTO settings(k,v) VALUES(?,?) ON DUPLICATE KEY UPDATE v=VALUES(v)',[k,String(v)]);await audit(req,'update','settings',null,JSON.stringify(b));res.json({ok:true})}));
r.get('/coupons',mgr,wrap(async(req,res)=>res.json(await q('SELECT code,percent_off,active,expires_at FROM coupons ORDER BY code'))));
r.post('/coupons',mgr,wrap(async(req,res)=>{const b=parse(z.object({code:z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,30}$/),percentOff:z.number().int().min(1).max(90)}).strict(),req.body);await q('INSERT INTO coupons(code,percent_off) VALUES(?,?) ON DUPLICATE KEY UPDATE percent_off=VALUES(percent_off),active=1',[b.code,b.percentOff]);await audit(req,'upsert','coupon',b.code);res.json({ok:true})}));
r.delete('/coupons/:code',mgr,wrap(async(req,res)=>{await q('UPDATE coupons SET active=0 WHERE code=?',[String(req.params.code).slice(0,30)]);await audit(req,'disable','coupon',req.params.code);res.json({ok:true})}));
// ---- admin accounts + audit (owner only)
r.get('/admins',own,wrap(async(req,res)=>res.json(await q('SELECT id,name,email,role,status FROM admin_users ORDER BY id'))));
r.post('/admins',own,wrap(async(req,res)=>{const b=parse(z.object({name:E.name,email:E.email,password:E.pw,role:z.enum(['manager','support'])}).strict(),req.body);
 try{const i=await q('INSERT INTO admin_users(name,email,password_hash,role) VALUES(?,?,?,?)',[b.name,b.email,await hashPw(b.password),b.role]);await audit(req,'create','admin',i.insertId,b.role);res.status(201).json({id:i.insertId})}catch(e){if(e.code==='ER_DUP_ENTRY')throw new HttpError(409,'Email already used');throw e}}));
r.patch('/admins/:id',own,wrap(async(req,res)=>{const id=+req.params.id,b=parse(z.object({status:z.enum(['active','disabled'])}).strict(),req.body);if(id===req.admin.id)throw new HttpError(422,'You cannot change your own status');await q('UPDATE admin_users SET status=? WHERE id=?',[b.status,id]);if(b.status==='disabled')await q("DELETE FROM sessions WHERE kind='admin' AND subject_id=?",[id]);await audit(req,b.status,'admin',id);res.json({ok:true})}));
r.get('/audit',own,wrap(async(req,res)=>res.json(await q('SELECT a.id,u.email admin,a.action,a.entity_type,a.entity_id,a.detail,a.created_at FROM audit_logs a JOIN admin_users u ON u.id=a.admin_user_id ORDER BY a.id DESC LIMIT 100'))));
