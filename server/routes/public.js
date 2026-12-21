import {Router} from 'express';
import crypto from 'node:crypto';
import {z} from 'zod';
import {q,one,tx} from '../db.js';
import {wrap,parse,HttpError,E,setting,sha} from '../util.js';
import {hashPw,verifyPw,startSession,endSession,requireUser,lockCheck,failLogin,okLogin,csrfIssue} from '../auth.js';
import {limits} from '../security.js';
import {cartView,addItem,setItem,removeItem,clearCart,applyCoupon,clearCoupon,mergeGuest,cartSettings,guestKey} from '../cart.js';
export const r=Router();
r.get('/csrf',csrfIssue);
const jsonArray=v=>{if(Array.isArray(v))return v;if(typeof v==='string')try{const x=JSON.parse(v);return Array.isArray(x)?x:[]}catch{}return[]};
const pub=(p,sizes,rat)=>({code:p.product_code,slug:p.slug,name:p.name,short:p.short_desc,description:p.description||'',composition:p.composition,colour:p.colour_name||'',image:p.image_url||null,gallery:jsonArray(p.gallery),art:{t:p.art_type,c:p.art_color},category:p.category,categorySlug:p.categorySlug||'',price:+(p.sale_price??p.price),listPrice:+p.price,onSale:p.sale_price!=null,tryOn:!!p.tryon_enabled&&!!p.garment_ref,sizes,rating:rat||{avg:0,count:0}});
async function ratingsFor(ids){if(!ids.length)return{};const rows=await q(`SELECT p.id pid,COALESCE(AVG(r.rating),p.rating,0) avg,GREATEST(COUNT(r.id),p.reviews_count) n FROM products p LEFT JOIN product_reviews r ON r.product_id=p.id AND r.status='published' WHERE p.id IN (${ids.map(()=>'?').join(',')}) GROUP BY p.id,p.rating,p.reviews_count`,ids);
 return Object.fromEntries(rows.map(r=>[r.pid,{avg:Math.round(+(r.avg||0)*10)/10,count:+r.n}]))}
async function withSizes(rows){if(!rows.length)return[];const ids=rows.map(x=>x.id),v=await q(`SELECT product_id,size_label,stock_quantity FROM product_variants WHERE product_id IN (${ids.map(()=>'?').join(',')}) ORDER BY FIELD(size_label,'XS','S','M','L','XL')`,ids),rt=await ratingsFor(ids);
 return rows.map(p=>pub(p,v.filter(x=>x.product_id==p.id).map(x=>({size:x.size_label,inStock:x.stock_quantity>0})),rt[p.id]))}
const SEL='SELECT p.*,c.name category,c.slug categorySlug FROM products p JOIN categories c ON c.id=p.category_id';
const reviewRows=(pid)=>q("SELECT id,author_name author,rating,body,DATE_FORMAT(created_at,'%Y-%m-%d') date FROM product_reviews WHERE product_id=? AND status='published' ORDER BY created_at DESC,id DESC LIMIT 50",[pid]);
async function reviewSummary(pid){const dist=await q("SELECT rating,COUNT(*) n FROM product_reviews WHERE product_id=? AND status='published' GROUP BY rating",[pid]);const stars={5:0,4:0,3:0,2:0,1:0};for(const d of dist)stars[d.rating]=+d.n;
 return {rating:(await ratingsFor([pid]))[pid]||{avg:0,count:0},stars,reviews:await reviewRows(pid)}}
const guestWishKey=req=>{const a=req.cookies?.anon;return typeof a==='string'&&/^[a-f0-9]{32}$/.test(a)?sha(a):null};
// ---- auth
const reg=z.object({name:E.name,email:E.email,password:E.pw,phone:z.string().trim().regex(/^[0-9+\-\s]{6,20}$/).optional()}).strict();
r.post('/auth/register',limits.auth,wrap(async(req,res)=>{const b=parse(reg,req.body);
 if(await one('SELECT id FROM users WHERE email=?',[b.email])){await hashPw(b.password);throw new HttpError(409,'Could not create account with these details')} // same timing, no hard enumeration signal beyond 409
 const h=await hashPw(b.password),ins=await q('INSERT INTO users(name,email,phone,password_hash) VALUES(?,?,?,?)',[b.name,b.email,b.phone||null,h]);
 await startSession(req,res,'user',ins.insertId);await mergeGuest(req,ins.insertId);res.status(201).json({user:{name:b.name,email:b.email}})}));
r.post('/auth/login',limits.auth,wrap(async(req,res)=>{const b=parse(z.object({email:E.email,password:z.string().min(1).max(128)}).strict(),req.body);
 const u=await one('SELECT * FROM users WHERE email=?',[b.email]);await lockCheck(u);
 const ok=await verifyPw(b.password,u?.password_hash);
 if(!u||!ok||u.status!=='active'){await failLogin('users',u);throw new HttpError(401,'Incorrect email or password')}
 await okLogin('users',u);await startSession(req,res,'user',u.id);await mergeGuest(req,u.id);res.json({user:{name:u.name,email:u.email}})}));
r.post('/auth/logout',wrap(async(req,res)=>{await endSession(req,res,'user');res.json({ok:true})}));
r.get('/auth/me',(req,res)=>res.json({user:req.user?{name:req.user.name,email:req.user.email}:null}));
// ---- public settings & promotions (all read from DB)
r.get('/settings',wrap(async(req,res)=>res.json({currency:'BDT',...await cartSettings(),tryonConsentVersion:await setting('consent_version',process.env.CONSENT_POLICY_VERSION||'2026-12-01'),site:{name:await setting('site_name','MANTO'),title:await setting('site_title','MANTO – Autumn/Winter 2026'),address:await setting('site_address',''),logo:await setting('site_logo',''),seoDescription:await setting('seo_description',''),seoKeywords:await setting('seo_keywords',''),gaMeasurementId:await setting('ga_measurement_id','')}})));
r.get('/coupons',wrap(async(req,res)=>res.json((await q('SELECT code,percent_off percentOff FROM coupons WHERE active=1 AND (expires_at IS NULL OR expires_at>UTC_TIMESTAMP()) ORDER BY percent_off DESC LIMIT 10')).map(x=>({code:x.code,percentOff:x.percentOff})))));
// ---- catalogue
r.get('/categories',wrap(async(req,res)=>res.json(await q("SELECT name,slug,image_url FROM categories WHERE status='active' ORDER BY name"))));
r.get('/banners',wrap(async(req,res)=>res.json(await q('SELECT id,title,subtitle,image_url,link_url FROM banners WHERE active=1 ORDER BY sort_order,id'))));
r.get('/deals',wrap(async(req,res)=>{const rows=await q("SELECT d.id deal_id,d.is_featured,p.*,c.name category,c.slug categorySlug FROM deals d JOIN products p ON p.id=d.product_id JOIN categories c ON c.id=p.category_id WHERE d.active=1 AND p.status='active' AND c.status='active' ORDER BY d.is_featured DESC,d.sort_order,d.id");
 const items=(await withSizes(rows)).map((p,i)=>({...p,dealId:rows[i].deal_id,featured:!!rows[i].is_featured}));
 res.json({featured:items.find(x=>x.featured)||null,items:items.filter(x=>!x.featured)})}));
const lq=z.object({q:z.string().trim().max(60).optional(),category:z.string().regex(/^[a-z0-9-]{1,80}$/).optional(),size:E.size.optional(),min:z.coerce.number().min(0).max(1e6).optional(),max:z.coerce.number().min(0).max(1e6).optional(),
 sort:z.enum(['newest','price_asc','price_desc','name']).default('newest'),page:z.coerce.number().int().min(1).max(500).default(1),limit:z.coerce.number().int().min(1).max(48).default(24)}).strict();
r.get('/products',wrap(async(req,res)=>{const f=parse(lq,req.query),w=["p.status='active'","c.status='active'"],a=[];
 if(f.q){w.push('(p.name LIKE ? OR p.short_desc LIKE ?)');const l='%'+f.q.replace(/[\\%_]/g,'\\$&')+'%';a.push(l,l)}
 if(f.category){w.push('c.slug=?');a.push(f.category)}
 if(f.min!=null){w.push('COALESCE(p.sale_price,p.price)>=?');a.push(f.min)}if(f.max!=null){w.push('COALESCE(p.sale_price,p.price)<=?');a.push(f.max)}
 if(f.size){w.push('EXISTS(SELECT 1 FROM product_variants v WHERE v.product_id=p.id AND v.size_label=? AND v.stock_quantity>0)');a.push(f.size)}
 const ord={newest:'p.created_at DESC,p.id DESC',price_asc:'COALESCE(p.sale_price,p.price) ASC',price_desc:'COALESCE(p.sale_price,p.price) DESC',name:'p.name ASC'}[f.sort];
 const total=(await one(`SELECT COUNT(*) n FROM products p JOIN categories c ON c.id=p.category_id WHERE ${w.join(' AND ')}`,a)).n;
 const rows=await q(`${SEL} WHERE ${w.join(' AND ')} ORDER BY ${ord} LIMIT ${f.limit} OFFSET ${(f.page-1)*f.limit}`,a);
 res.json({total,page:f.page,items:await withSizes(rows)})}));
r.get('/products/:slug',wrap(async(req,res)=>{const p=await one(`${SEL} WHERE p.slug=? AND p.status='active' AND c.status='active'`,[String(req.params.slug).slice(0,180)]);if(!p)throw new HttpError(404,'Not found');
 const out=(await withSizes([p]))[0],sum=await reviewSummary(p.id);out.stars=sum.stars;out.reviews=sum.reviews;res.json(out)}));
// ---- product reviews (DB-backed; one review per customer per product, published immediately, admins can hide)
r.get('/products/:slug/reviews',wrap(async(req,res)=>{const p=await one("SELECT id FROM products WHERE slug=? AND status='active'",[String(req.params.slug).slice(0,180)]);if(!p)throw new HttpError(404,'Not found');res.json(await reviewSummary(p.id))}));
r.post('/products/:slug/reviews',requireUser,limits.write,wrap(async(req,res)=>{const b=parse(z.object({rating:z.number().int().min(1).max(5),body:z.string().trim().min(3).max(1000).regex(/^[^<>]*$/)}).strict(),req.body);
 const p=await one("SELECT id FROM products WHERE slug=? AND status='active'",[String(req.params.slug).slice(0,180)]);
 if(!p)throw new HttpError(404,'Not found');
 await q("INSERT INTO product_reviews(product_id,user_id,author_name,rating,body,status) VALUES(?,?,?,?,?,'published') ON DUPLICATE KEY UPDATE author_name=VALUES(author_name),rating=VALUES(rating),body=VALUES(body),status='published'",[p.id,req.user.id,req.user.name,b.rating,b.body]);
 res.status(201).json(await reviewSummary(p.id))}));
// ---- wishlist (DB-backed for signed-in users AND guests; guests are merged into the account on sign-in)
r.get('/wishlist',wrap(async(req,res)=>{
 if(req.user)return res.json((await q('SELECT p.product_code c FROM wishlist w JOIN products p ON p.id=w.product_id WHERE w.user_id=?',[req.user.id])).map(x=>x.c));
 const g=guestWishKey(req);if(!g)return res.json([]);
 res.json((await q('SELECT p.product_code c FROM guest_wishlist w JOIN products p ON p.id=w.product_id WHERE w.guest_id=?',[g])).map(x=>x.c))}));
r.put('/wishlist/:code',limits.write,wrap(async(req,res)=>{const c=parse(E.code,req.params.code),p=await one("SELECT id FROM products WHERE product_code=? AND status='active'",[c]);if(!p)throw new HttpError(404,'Not found');
 if(req.user)await q('INSERT IGNORE INTO wishlist VALUES(?,?)',[req.user.id,p.id]);
 else{const g=guestWishKey(req);if(!g)throw new HttpError(400,'Guest session required');await q('INSERT IGNORE INTO guest_wishlist VALUES(?,?)',[g,p.id])}
 res.json({ok:true})}));
r.delete('/wishlist/:code',limits.write,wrap(async(req,res)=>{const c=parse(E.code,req.params.code);
 if(req.user)await q('DELETE w FROM wishlist w JOIN products p ON p.id=w.product_id WHERE w.user_id=? AND p.product_code=?',[req.user.id,c]);
 else{const g=guestWishKey(req);if(g)await q('DELETE w FROM guest_wishlist w JOIN products p ON p.id=w.product_id WHERE w.guest_id=? AND p.product_code=?',[g,c])}
 res.json({ok:true})}));
// ---- server-side cart (DB-backed; guests get an httpOnly anonymous id cookie, merged on sign-in)
r.get('/cart',wrap(async(req,res)=>res.json(await cartView(req))));
r.post('/cart/items',limits.write,wrap(async(req,res)=>{const b=parse(z.object({code:E.code,size:E.size,qty:z.number().int().min(1).max(10)}).strict(),req.body);res.status(201).json(await addItem(req,b.code,b.size,b.qty))}));
r.put('/cart/items',limits.write,wrap(async(req,res)=>{const b=parse(z.object({code:E.code,size:E.size,qty:z.number().int().min(0).max(10)}).strict(),req.body);res.json(await setItem(req,b.code,b.size,b.qty))}));
r.delete('/cart/items/:code/:size',limits.write,wrap(async(req,res)=>{const b=parse(z.object({code:E.code,size:E.size}).strict(),req.params);res.json(await removeItem(req,b.code,b.size))}));
r.delete('/cart',limits.write,wrap(async(req,res)=>res.json(await clearCart(req))));
r.post('/cart/coupon',limits.write,wrap(async(req,res)=>{const b=parse(z.object({code:z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,30}$/)}).strict(),req.body);res.json(await applyCoupon(req,b.code))}));
r.delete('/cart/coupon',limits.write,wrap(async(req,res)=>res.json(await clearCoupon(req))));
// ---- saved addresses (owner-only, ownership enforced in SQL)
const addrSchema=z.object({name:E.name,phone:z.string().trim().regex(/^[0-9+\-\s]{6,20}$/),line:z.string().trim().min(5).max(255).regex(/^[^<>]*$/),district:z.string().trim().min(2).max(80).regex(/^[^<>]*$/),city:z.string().trim().min(2).max(80).regex(/^[^<>]*$/),postalCode:z.string().trim().max(20).regex(/^[^<>]*$/).optional(),isDefault:z.boolean().optional()}).strict();
const mapAddr=a=>({id:a.id,name:a.recipient_name,phone:a.phone,line:a.address_line,district:a.district,city:a.city,postalCode:a.postal_code||'',isDefault:!!a.is_default});
r.get('/addresses',requireUser,wrap(async(req,res)=>res.json((await q('SELECT * FROM addresses WHERE user_id=? ORDER BY is_default DESC,id DESC',[req.user.id])).map(mapAddr))));
r.post('/addresses',requireUser,limits.write,wrap(async(req,res)=>{const b=parse(addrSchema,req.body);const id=await tx(async t=>{
 const [{n}]=await t.q('SELECT COUNT(*) n FROM addresses WHERE user_id=?',[req.user.id]);if(n>=10)throw new HttpError(422,'You can save up to 10 addresses');
 const def=b.isDefault||n===0;if(def)await t.q('UPDATE addresses SET is_default=0 WHERE user_id=?',[req.user.id]);
 const i=await t.q('INSERT INTO addresses(user_id,recipient_name,phone,address_line,district,city,postal_code,is_default) VALUES(?,?,?,?,?,?,?,?)',[req.user.id,b.name,b.phone,b.line,b.district,b.city,b.postalCode||null,def?1:0]);return i.insertId});
 res.status(201).json({id})}));
r.put('/addresses/:id',requireUser,limits.write,wrap(async(req,res)=>{const id=+req.params.id;if(!Number.isInteger(id)||id<1)throw new HttpError(404,'Not found');const b=parse(addrSchema,req.body);
 await tx(async t=>{const [a]=await t.q('SELECT id FROM addresses WHERE id=? AND user_id=?',[id,req.user.id]);if(!a)throw new HttpError(404,'Not found');
  if(b.isDefault)await t.q('UPDATE addresses SET is_default=0 WHERE user_id=?',[req.user.id]);
  await t.q('UPDATE addresses SET recipient_name=?,phone=?,address_line=?,district=?,city=?,postal_code=?,is_default=COALESCE(?,is_default) WHERE id=? AND user_id=?',[b.name,b.phone,b.line,b.district,b.city,b.postalCode||null,b.isDefault===undefined?null:b.isDefault?1:0,id,req.user.id])});
 res.json({ok:true})}));
r.delete('/addresses/:id',requireUser,limits.write,wrap(async(req,res)=>{const id=+req.params.id;if(!Number.isInteger(id)||id<1)throw new HttpError(404,'Not found');await q('DELETE FROM addresses WHERE id=? AND user_id=?',[id,req.user.id]);res.json({ok:true})}));
// ---- checkout (prices, stock, coupon and shipping are ALL computed on the server; items may come from the server cart or an explicit array)
const co=z.object({items:z.array(z.object({code:E.code,size:E.size,qty:z.number().int().min(1).max(10)}).strict()).min(1).max(20).optional(),coupon:z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,30}$/).optional(),
 address:z.object({name:E.name,phone:z.string().trim().regex(/^[0-9+\-\s]{6,20}$/),line:z.string().trim().min(5).max(255).regex(/^[^<>]*$/),district:z.string().trim().min(2).max(80).regex(/^[^<>]*$/),city:z.string().trim().min(2).max(80).regex(/^[^<>]*$/)}).strict(),payment:z.literal('cod')}).strict();
const money=n=>Math.round(n*100)/100;
r.post('/checkout',limits.write,wrap(async(req,res)=>{const b=parse(co,req.body),idem=req.get('idempotency-key'),guest=req.user?null:guestKey(req);
 if(idem&&!/^[0-9a-f-]{36}$/i.test(idem))throw new HttpError(400,'Bad idempotency key');
 if(idem){const o=req.user?await one('SELECT order_number,total FROM orders WHERE user_id=? AND idem_key=?',[req.user.id,idem]):await one('SELECT order_number,total FROM orders WHERE guest_id=? AND idem_key=?',[guest,idem]);if(o)return res.json({order:o.order_number,total:+o.total,duplicate:true})}
 let items=b.items,coupon=b.coupon;
 if(!items){ // read the authoritative cart from the database
  const cartId=req.user?null:guest?.toString('hex');
  const c=req.user?await one('SELECT id,coupon_code FROM carts WHERE user_id=?',[req.user.id]):cartId?await one('SELECT id,coupon_code FROM carts WHERE id=?',[cartId]):null;if(!c)throw new HttpError(400,'Your bag is empty');
  items=await q("SELECT p.product_code code,v.size_label size,ci.quantity qty FROM cart_items ci JOIN product_variants v ON v.id=ci.variant_id JOIN products p ON p.id=v.product_id JOIN categories cat ON cat.id=p.category_id WHERE ci.cart_id=? AND p.status='active' AND cat.status='active'",[c.id]);
  if(!items.length)throw new HttpError(400,'Your bag is empty');
  if(!coupon&&c.coupon_code)coupon=c.coupon_code;
 }
 const merged=new Map();for(const i of items){const k=i.code+'|'+i.size;merged.set(k,{...i,qty:Math.min(10,(merged.get(k)?.qty||0)+i.qty)})}
 const out=await tx(async t=>{let sub=0;const lines=[];
  for(const i of [...merged.values()].sort((a,c)=>(a.code+a.size).localeCompare(c.code+c.size))){ // ordered locking avoids deadlocks
   const [v]=await t.q("SELECT v.id vid,v.sku,v.stock_quantity s,p.id pid,p.name,p.image_url,p.price,p.sale_price FROM product_variants v JOIN products p ON p.id=v.product_id JOIN categories cat ON cat.id=p.category_id WHERE p.product_code=? AND v.size_label=? AND p.status='active' AND cat.status='active' FOR UPDATE",[i.code,i.size]);
   if(!v)throw new HttpError(409,`${i.code} (${i.size}) is unavailable`);if(v.s<i.qty)throw new HttpError(409,`Only ${v.s} left of ${v.name} (${i.size})`);
   const unit=+(v.sale_price??v.price);sub=money(sub+unit*i.qty);lines.push({...v,unit,qty:i.qty})}
  let off=0;if(coupon){const [c]=await t.q('SELECT percent_off FROM coupons WHERE code=? AND active=1 AND (expires_at IS NULL OR expires_at>UTC_TIMESTAMP())',[coupon]);if(!c)throw new HttpError(400,'Coupon is not valid');off=money(sub*c.percent_off/100)}
  const freeOver=+await setting('free_ship_over',5000),dhaka=/dhaka/i.test(b.address.district),ship=sub-off>=freeOver?0:+await setting(dhaka?'ship_dhaka':'ship_other',dhaka?60:120),total=money(sub-off+ship),no='MN-'+crypto.randomBytes(5).toString('hex').toUpperCase();
  const o=await t.q('INSERT INTO orders(order_number,user_id,guest_id,idem_key,ship_name,ship_phone,ship_address,ship_district,ship_city,subtotal,shipping_fee,discount,total,coupon_code,delivery_zone) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',[no,req.user?.id||null,guest,idem||null,b.address.name,b.address.phone,b.address.line,b.address.district,b.address.city,sub,ship,off,total,coupon||null,b.address.district]);
  await t.q("INSERT INTO order_status_history(order_id,old_status,new_status,note) VALUES(?,NULL,'placed','Order placed by customer')",[o.insertId]);
  for(const l of lines){await t.q('INSERT INTO order_items(order_id,product_id,variant_id,product_name_snapshot,sku_snapshot,image_url_snapshot,quantity,unit_price) VALUES(?,?,?,?,?,?,?,?)',[o.insertId,l.pid,l.vid,l.name,l.sku,l.image_url,l.qty,l.unit]);await t.q('UPDATE product_variants SET stock_quantity=stock_quantity-? WHERE id=?',[l.qty,l.vid]);await t.q("INSERT INTO inventory_movements(variant_id,movement_type,quantity_change,reference_type,reference_id,note) VALUES(?,'sale',?,'order',?,'Stock deducted at checkout')",[l.vid,-l.qty,String(o.insertId)])}
  const cartId=req.user?null:guest?.toString('hex');
  if(req.user){await t.q('DELETE FROM cart_items WHERE cart_id IN (SELECT id FROM carts WHERE user_id=?)',[req.user.id]);await t.q('UPDATE carts SET coupon_code=NULL WHERE user_id=?',[req.user.id])}
  else if(cartId){await t.q('DELETE FROM cart_items WHERE cart_id=?',[cartId]);await t.q('UPDATE carts SET coupon_code=NULL WHERE id=?',[cartId])}
  return {order:no,subtotal:sub,discount:off,shipping:ship,total}});
 res.status(201).json(out)}));
r.get('/orders',requireUser,wrap(async(req,res)=>res.json(await q('SELECT order_number,total,order_status,payment_status,created_at FROM orders WHERE user_id=? ORDER BY id DESC LIMIT 50',[req.user.id]))));
r.get('/orders/:no',requireUser,wrap(async(req,res)=>{const no=String(req.params.no);if(!/^MN-[0-9A-F]{10}$/.test(no))throw new HttpError(404,'Not found');
 const o=await one('SELECT * FROM orders WHERE order_number=? AND user_id=?',[no,req.user.id]);if(!o)throw new HttpError(404,'Not found'); // ownership enforced in the query (no IDOR)
 const items=await q('SELECT product_name_snapshot name,quantity,unit_price FROM order_items WHERE order_id=?',[o.id]);
 res.json({order:o.order_number,status:o.order_status,payment:o.payment_status,tracking:o.tracking,subtotal:+o.subtotal,shipping:+o.shipping_fee,discount:+o.discount,total:+o.total,items})}));
r.post('/newsletter',limits.write,wrap(async(req,res)=>{const b=parse(z.object({email:E.email}).strict(),req.body);await q('INSERT IGNORE INTO newsletter(email) VALUES(?)',[b.email]);res.json({ok:true})}));
