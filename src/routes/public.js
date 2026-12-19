import {Router} from 'express';
import crypto from 'node:crypto';
import {z} from 'zod';
import {q,one,tx} from '../db.js';
import {wrap,parse,HttpError,E,setting} from '../util.js';
import {hashPw,verifyPw,startSession,endSession,requireUser,lockCheck,failLogin,okLogin,csrfIssue} from '../auth.js';
import {limits} from '../security.js';
export const r=Router();
r.get('/csrf',csrfIssue);
const pub=(p,sizes)=>({code:p.product_code,slug:p.slug,name:p.name,short:p.short_desc,description:p.description||'',composition:p.composition,colour:p.colour_name,art:{t:p.art_type,c:p.art_color},category:p.category,price:+(p.sale_price??p.price),listPrice:+p.price,onSale:p.sale_price!=null,tryOn:!!p.tryon_enabled&&!!p.garment_ref,sizes});
async function withSizes(rows){if(!rows.length)return[];const ids=rows.map(x=>x.id),v=await q(`SELECT product_id,size_label,stock_quantity FROM product_variants WHERE product_id IN (${ids.map(()=>'?').join(',')}) ORDER BY FIELD(size_label,'XS','S','M','L','XL')`,ids);
 return rows.map(p=>pub(p,v.filter(x=>x.product_id==p.id).map(x=>({size:x.size_label,inStock:x.stock_quantity>0}))))}
const SEL='SELECT p.*,c.name category FROM products p JOIN categories c ON c.id=p.category_id';
// ---- auth
const reg=z.object({name:E.name,email:E.email,password:E.pw,phone:z.string().trim().regex(/^[0-9+\-\s]{6,20}$/).optional()}).strict();
r.post('/auth/register',limits.auth,wrap(async(req,res)=>{const b=parse(reg,req.body);
 if(await one('SELECT id FROM users WHERE email=?',[b.email])){await hashPw(b.password);throw new HttpError(409,'Could not create account with these details')} // same timing, no hard enumeration signal beyond 409
 const h=await hashPw(b.password),ins=await q('INSERT INTO users(name,email,phone,password_hash) VALUES(?,?,?,?)',[b.name,b.email,b.phone||null,h]);
 await startSession(req,res,'user',ins.insertId);res.status(201).json({user:{name:b.name,email:b.email}})}));
r.post('/auth/login',limits.auth,wrap(async(req,res)=>{const b=parse(z.object({email:E.email,password:z.string().min(1).max(128)}).strict(),req.body);
 const u=await one('SELECT * FROM users WHERE email=?',[b.email]);await lockCheck(u);
 const ok=await verifyPw(b.password,u?.password_hash);
 if(!u||!ok||u.status!=='active'){await failLogin('users',u);throw new HttpError(401,'Incorrect email or password')}
 await okLogin('users',u);await startSession(req,res,'user',u.id);res.json({user:{name:u.name,email:u.email}})}));
r.post('/auth/logout',wrap(async(req,res)=>{await endSession(req,res,'user');res.json({ok:true})}));
r.get('/auth/me',(req,res)=>res.json({user:req.user?{name:req.user.name,email:req.user.email}:null}));
// ---- catalogue
r.get('/categories',wrap(async(req,res)=>res.json(await q("SELECT name,slug FROM categories WHERE status='active' ORDER BY name"))));
const lq=z.object({q:z.string().trim().max(60).optional(),category:z.string().regex(/^[a-z0-9-]{1,80}$/).optional(),size:E.size.optional(),min:z.coerce.number().min(0).max(1e6).optional(),max:z.coerce.number().min(0).max(1e6).optional(),
 sort:z.enum(['newest','price_asc','price_desc','name']).default('newest'),page:z.coerce.number().int().min(1).max(500).default(1),limit:z.coerce.number().int().min(1).max(48).default(24)}).strict();
r.get('/products',wrap(async(req,res)=>{const f=parse(lq,req.query),w=["p.status='active'"],a=[];
 if(f.q){w.push('(p.name LIKE ? OR p.short_desc LIKE ?)');const l='%'+f.q.replace(/[\\%_]/g,'\\$&')+'%';a.push(l,l)}
 if(f.category){w.push('c.slug=?');a.push(f.category)}
 if(f.min!=null){w.push('COALESCE(p.sale_price,p.price)>=?');a.push(f.min)}if(f.max!=null){w.push('COALESCE(p.sale_price,p.price)<=?');a.push(f.max)}
 if(f.size){w.push('EXISTS(SELECT 1 FROM product_variants v WHERE v.product_id=p.id AND v.size_label=? AND v.stock_quantity>0)');a.push(f.size)}
 const ord={newest:'p.created_at DESC,p.id DESC',price_asc:'COALESCE(p.sale_price,p.price) ASC',price_desc:'COALESCE(p.sale_price,p.price) DESC',name:'p.name ASC'}[f.sort];
 const total=(await one(`SELECT COUNT(*) n FROM products p JOIN categories c ON c.id=p.category_id WHERE ${w.join(' AND ')}`,a)).n;
 const rows=await q(`${SEL} WHERE ${w.join(' AND ')} ORDER BY ${ord} LIMIT ${f.limit} OFFSET ${(f.page-1)*f.limit}`,a);
 res.json({total,page:f.page,items:await withSizes(rows)})}));
r.get('/products/:slug',wrap(async(req,res)=>{const p=await one(`${SEL} WHERE p.slug=? AND p.status='active'`,[String(req.params.slug).slice(0,180)]);if(!p)throw new HttpError(404,'Not found');res.json((await withSizes([p]))[0])}));
// ---- wishlist
r.get('/wishlist',requireUser,wrap(async(req,res)=>res.json((await q('SELECT p.product_code c FROM wishlist w JOIN products p ON p.id=w.product_id WHERE w.user_id=?',[req.user.id])).map(x=>x.c))));
r.put('/wishlist/:code',requireUser,limits.write,wrap(async(req,res)=>{const c=parse(E.code,req.params.code),p=await one('SELECT id FROM products WHERE product_code=?',[c]);if(!p)throw new HttpError(404,'Not found');await q('INSERT IGNORE INTO wishlist VALUES(?,?)',[req.user.id,p.id]);res.json({ok:true})}));
r.delete('/wishlist/:code',requireUser,limits.write,wrap(async(req,res)=>{const c=parse(E.code,req.params.code);await q('DELETE w FROM wishlist w JOIN products p ON p.id=w.product_id WHERE w.user_id=? AND p.product_code=?',[req.user.id,c]);res.json({ok:true})}));
// ---- checkout (prices, stock, coupon and shipping are ALL computed on the server)
const co=z.object({items:z.array(z.object({code:E.code,size:E.size,qty:z.number().int().min(1).max(10)}).strict()).min(1).max(20),coupon:z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,30}$/).optional(),
 address:z.object({name:E.name,phone:z.string().trim().regex(/^[0-9+\-\s]{6,20}$/),line:z.string().trim().min(5).max(255).regex(/^[^<>]*$/),district:z.string().trim().min(2).max(80).regex(/^[^<>]*$/),city:z.string().trim().min(2).max(80).regex(/^[^<>]*$/)}).strict(),payment:z.literal('cod')}).strict();
const money=n=>Math.round(n*100)/100;
r.post('/checkout',requireUser,limits.write,wrap(async(req,res)=>{const b=parse(co,req.body),idem=req.get('idempotency-key');
 if(idem&&!/^[0-9a-f-]{36}$/i.test(idem))throw new HttpError(400,'Bad idempotency key');
 if(idem){const o=await one('SELECT order_number,total FROM orders WHERE user_id=? AND idem_key=?',[req.user.id,idem]);if(o)return res.json({order:o.order_number,total:+o.total,duplicate:true})}
 const merged=new Map();for(const i of b.items){const k=i.code+'|'+i.size;merged.set(k,{...i,qty:Math.min(10,(merged.get(k)?.qty||0)+i.qty)})}
 const out=await tx(async t=>{let sub=0;const lines=[];
  for(const i of [...merged.values()].sort((a,c)=>(a.code+a.size).localeCompare(c.code+c.size))){ // ordered locking avoids deadlocks
   const [v]=await t.q("SELECT v.id vid,v.sku,v.stock_quantity s,p.id pid,p.name,p.price,p.sale_price FROM product_variants v JOIN products p ON p.id=v.product_id WHERE p.product_code=? AND v.size_label=? AND p.status='active' FOR UPDATE",[i.code,i.size]);
   if(!v)throw new HttpError(409,`${i.code} (${i.size}) is unavailable`);if(v.s<i.qty)throw new HttpError(409,`Only ${v.s} left of ${v.name} (${i.size})`);
   const unit=+(v.sale_price??v.price);sub=money(sub+unit*i.qty);lines.push({...v,unit,qty:i.qty})}
  let off=0;if(b.coupon){const [c]=await t.q('SELECT percent_off FROM coupons WHERE code=? AND active=1 AND (expires_at IS NULL OR expires_at>UTC_TIMESTAMP())',[b.coupon]);if(!c)throw new HttpError(400,'Coupon is not valid');off=money(sub*c.percent_off/100)}
  const freeOver=+await setting('free_ship_over',5000),dhaka=/dhaka/i.test(b.address.district),ship=sub-off>=freeOver?0:+await setting(dhaka?'ship_dhaka':'ship_other',dhaka?60:120),total=money(sub-off+ship),no='MN-'+crypto.randomBytes(5).toString('hex').toUpperCase();
  const o=await t.q('INSERT INTO orders(order_number,user_id,idem_key,ship_name,ship_phone,ship_address,ship_district,ship_city,subtotal,shipping_fee,discount,total,coupon_code) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',[no,req.user.id,idem||null,b.address.name,b.address.phone,b.address.line,b.address.district,b.address.city,sub,ship,off,total,b.coupon||null]);
  for(const l of lines){await t.q('INSERT INTO order_items(order_id,product_id,variant_id,product_name_snapshot,sku_snapshot,quantity,unit_price) VALUES(?,?,?,?,?,?,?)',[o.insertId,l.pid,l.vid,l.name,l.sku,l.qty,l.unit]);await t.q('UPDATE product_variants SET stock_quantity=stock_quantity-? WHERE id=?',[l.qty,l.vid])}
  return {order:no,subtotal:sub,discount:off,shipping:ship,total}});
 res.status(201).json(out)}));
r.get('/orders',requireUser,wrap(async(req,res)=>res.json(await q('SELECT order_number,total,order_status,payment_status,created_at FROM orders WHERE user_id=? ORDER BY id DESC LIMIT 50',[req.user.id]))));
r.get('/orders/:no',requireUser,wrap(async(req,res)=>{const no=String(req.params.no);if(!/^MN-[0-9A-F]{10}$/.test(no))throw new HttpError(404,'Not found');
 const o=await one('SELECT * FROM orders WHERE order_number=? AND user_id=?',[no,req.user.id]);if(!o)throw new HttpError(404,'Not found'); // ownership enforced in the query (no IDOR)
 const items=await q('SELECT product_name_snapshot name,quantity,unit_price FROM order_items WHERE order_id=?',[o.id]);
 res.json({order:o.order_number,status:o.order_status,payment:o.payment_status,tracking:o.tracking,subtotal:+o.subtotal,shipping:+o.shipping_fee,discount:+o.discount,total:+o.total,items})}));
r.post('/newsletter',limits.write,wrap(async(req,res)=>{const b=parse(z.object({email:E.email}).strict(),req.body);await q('INSERT IGNORE INTO newsletter(email) VALUES(?)',[b.email]);res.json({ok:true})}));
