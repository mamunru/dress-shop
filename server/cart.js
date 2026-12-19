import crypto from 'node:crypto';
import {q,one,tx} from './db.js';
import {sha,setting,HttpError} from './util.js';
const money=n=>Math.round(n*100)/100;
const anonOf=req=>{const a=req.cookies?.anon;return typeof a==='string'&&/^[a-f0-9]{32}$/.test(a)?a:null};
// Guest identity = sha256(anon cookie). Same 32-byte value is used for guest_wishlist.guest_id and (hex) as carts.id.
export const guestKey=req=>{const a=anonOf(req);return a?sha(a):null};
const guestCartId=req=>{const g=guestKey(req);return g?g.toString('hex'):null};

export async function cartSettings(){
 return {shipDhaka:+await setting('ship_dhaka',60),shipOther:+await setting('ship_other',120),freeShipOver:+await setting('free_ship_over',5000)};
}

// Single source of truth for cart contents and display totals. Prices always come from the database.
export async function cartView(req){
 let cart=null;
 if(req.user)cart=await one('SELECT * FROM carts WHERE user_id=?',[req.user.id]);
 else{const id=guestCartId(req);if(id)cart=await one('SELECT * FROM carts WHERE id=?',[id])}
 const settings=await cartSettings();
 if(!cart)return {items:[],coupon:null,subtotal:0,discount:0,shipping:0,total:0,count:0,settings};
 const rows=await q(`SELECT p.product_code code,p.slug,p.name,p.short_desc short,p.colour_name colour,p.art_type art_type,p.art_color art_color,p.image_url image,c.name category,v.size_label size,v.stock_quantity stock,ci.quantity qty,COALESCE(p.sale_price,p.price) unit,p.price list_price
  FROM cart_items ci JOIN product_variants v ON v.id=ci.variant_id JOIN products p ON p.id=v.product_id JOIN categories c ON c.id=p.category_id
  WHERE ci.cart_id=? AND p.status='active' AND c.status='active' ORDER BY ci.added_at,v.id`,[cart.id]);
 let coupon=null;
 if(cart.coupon_code)coupon=await one('SELECT code,percent_off FROM coupons WHERE code=? AND active=1 AND (expires_at IS NULL OR expires_at>UTC_TIMESTAMP())',[cart.coupon_code]);
 const items=rows.map(r=>({code:r.code,slug:r.slug,name:r.name,short:r.short,colour:r.colour,image:r.image||null,art:{t:r.art_type,c:r.art_color},category:r.category,size:r.size,qty:r.qty,unitPrice:+r.unit,listPrice:+r.list_price,lineTotal:money(+r.unit*r.qty),maxQty:Math.min(10,r.stock)}));
 const subtotal=money(items.reduce((a,i)=>a+i.lineTotal,0));
 const pct=coupon?coupon.percent_off:0,discount=money(subtotal*pct/100);
 const shipping=subtotal===0||subtotal-discount>=settings.freeShipOver?0:settings.shipDhaka;
 return {items,coupon:coupon?{code:coupon.code,percentOff:pct}:null,subtotal,discount,shipping,total:money(subtotal-discount+shipping),count:items.reduce((a,i)=>a+i.qty,0),settings};
}

async function ensureCart(t,req){
 if(req.user){
  await t.q('INSERT INTO carts(id,user_id) VALUES(?,?) ON DUPLICATE KEY UPDATE user_id=VALUES(user_id)',[crypto.randomUUID(),req.user.id]);
  const [c]=await t.q('SELECT id FROM carts WHERE user_id=?',[req.user.id]);
  return c.id;
 }
 const id=guestCartId(req);if(!id)throw new HttpError(400,'Guest session missing. Reload the page.');
 await t.q('INSERT IGNORE INTO carts(id) VALUES(?)',[id]);
 return id;
}
const run=async(req,fn)=>{await tx(async t=>{const id=await ensureCart(t,req);await fn(t,id)});return cartView(req)};
const variant=async(t,code,size)=>{const [v]=await t.q('SELECT v.id,v.stock_quantity s,p.status FROM product_variants v JOIN products p ON p.id=v.product_id JOIN categories c ON c.id=p.category_id WHERE p.product_code=? AND v.size_label=? AND c.status=\'active\'',[code,size]);return v||null};

export function addItem(req,code,size,qty){
 return run(req,async(t,cartId)=>{
  const v=await variant(t,code,size);
  if(!v||v.status!=='active')throw new HttpError(409,`${code} (${size}) is unavailable`);
  if(v.s<1)throw new HttpError(409,`${code} (${size}) is out of stock`);
  const [ex]=await t.q('SELECT quantity FROM cart_items WHERE cart_id=? AND variant_id=?',[cartId,v.id]);
  const nq=Math.min(10,v.s,(ex?.quantity||0)+qty);
  await t.q('INSERT INTO cart_items(cart_id,variant_id,quantity) VALUES(?,?,?) ON DUPLICATE KEY UPDATE quantity=VALUES(quantity)',[cartId,v.id,nq]);
 });
}

export function setItem(req,code,size,qty){
 return run(req,async(t,cartId)=>{
  const v=await variant(t,code,size);
  if(!v)throw new HttpError(404,'That item is no longer available');
  if(qty===0){await t.q('DELETE FROM cart_items WHERE cart_id=? AND variant_id=?',[cartId,v.id]);return}
  if(v.status!=='active')throw new HttpError(409,'That item is no longer available');
  if(v.s<1)throw new HttpError(409,`${code} (${size}) is out of stock`);
  const nq=Math.min(10,v.s,qty);
  await t.q('INSERT INTO cart_items(cart_id,variant_id,quantity) VALUES(?,?,?) ON DUPLICATE KEY UPDATE quantity=VALUES(quantity)',[cartId,v.id,nq]);
 });
}

export async function removeItem(req,code,size){
 if(req.user){
  await q('DELETE ci FROM cart_items ci JOIN carts c ON c.id=ci.cart_id JOIN product_variants v ON v.id=ci.variant_id JOIN products p ON p.id=v.product_id WHERE c.user_id=? AND p.product_code=? AND v.size_label=?',[req.user.id,code,size]);
 }else{
  const id=guestCartId(req);
  if(id)await q('DELETE ci FROM cart_items ci JOIN product_variants v ON v.id=ci.variant_id JOIN products p ON p.id=v.product_id WHERE ci.cart_id=? AND p.product_code=? AND v.size_label=?',[id,code,size]);
 }
 return cartView(req);
}

export async function clearCart(req){
 await tx(async t=>{
  if(req.user){
   await t.q('UPDATE carts SET coupon_code=NULL WHERE user_id=?',[req.user.id]);
   await t.q('DELETE FROM cart_items WHERE cart_id IN (SELECT id FROM carts WHERE user_id=?)',[req.user.id]);
  }else{
   const id=guestCartId(req);
   if(id){await t.q('UPDATE carts SET coupon_code=NULL WHERE id=?',[id]);await t.q('DELETE FROM cart_items WHERE cart_id=?',[id])}
  }
 });
 return cartView(req);
}

export async function applyCoupon(req,code){
 const c=await one('SELECT code FROM coupons WHERE code=? AND active=1 AND (expires_at IS NULL OR expires_at>UTC_TIMESTAMP())',[code]);
 if(!c)throw new HttpError(400,'Coupon is not valid');
 await run(req,async(t,cartId)=>{await t.q('UPDATE carts SET coupon_code=? WHERE id=?',[c.code,cartId])});
 return cartView(req);
}

export async function clearCoupon(req){
 await tx(async t=>{
  if(req.user)await t.q('UPDATE carts SET coupon_code=NULL WHERE user_id=?',[req.user.id]);
  else{const id=guestCartId(req);if(id)await t.q('UPDATE carts SET coupon_code=NULL WHERE id=?',[id])}
 });
 return cartView(req);
}

// On sign-in/sign-up merge the browser's guest cart and guest wishlist into the account (DB -> DB).
export async function mergeGuest(req,userId){
 const g=guestKey(req);if(!g)return;
 const gid=g.toString('hex');
 await tx(async t=>{
  const [gcart]=await t.q('SELECT id,coupon_code FROM carts WHERE id=?',[gid]);
  if(gcart){
   await t.q('INSERT INTO carts(id,user_id) VALUES(?,?) ON DUPLICATE KEY UPDATE user_id=VALUES(user_id)',[crypto.randomUUID(),userId]);
   const [uc]=await t.q('SELECT id,coupon_code FROM carts WHERE user_id=?',[userId]);
   const gitems=await t.q('SELECT variant_id,quantity FROM cart_items WHERE cart_id=?',[gid]);
   for(const gi of gitems){
    const [ex]=await t.q('SELECT quantity FROM cart_items WHERE cart_id=? AND variant_id=?',[uc.id,gi.variant_id]);
    const nq=Math.min(10,(ex?.quantity||0)+gi.quantity);
    await t.q('INSERT INTO cart_items(cart_id,variant_id,quantity) VALUES(?,?,?) ON DUPLICATE KEY UPDATE quantity=VALUES(quantity)',[uc.id,gi.variant_id,nq]);
   }
   if(!uc.coupon_code&&gcart.coupon_code)await t.q('UPDATE carts SET coupon_code=? WHERE id=?',[gcart.coupon_code,uc.id]);
   await t.q('DELETE FROM carts WHERE id=?',[gid]);
  }
  await t.q('INSERT IGNORE INTO wishlist(user_id,product_id) SELECT ?,product_id FROM guest_wishlist WHERE guest_id=?',[userId,g]);
  await t.q('DELETE FROM guest_wishlist WHERE guest_id=?',[g]);
 });
}
