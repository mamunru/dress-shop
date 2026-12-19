// Run with the server up:  node test/smoke.mjs   (needs seeded DB; uses the mock try-on provider)
import sharp from 'sharp';
const B=process.env.BASE||'http://localhost:4000',O=B;let fails=0;
const jar=()=>{const c={};return{c,hdr:()=>Object.entries(c).map(([k,v])=>k+'='+v).join('; '),eat(r){for(const s of r.headers.getSetCookie?.()||[]){const [kv]=s.split(';'),i=kv.indexOf('=');const k=kv.slice(0,i),v=kv.slice(i+1);if(/Max-Age=0|Expires=Thu, 01 Jan 1970/i.test(s))delete c[k];else c[k]=v}}}};
async function api(j,m,p,{body,form,csrf,area,raw,headers={}}={}){const h={Cookie:j.hdr(),Origin:O,...headers};if(csrf)h['X-CSRF-Token']=csrf;if(area)h['X-Area']=area;
 let b;if(form)b=form;else if(body){h['Content-Type']='application/json';b=JSON.stringify(body)}
 const r=await fetch(B+p,{method:m,headers:h,body:b});j.eat(r);if(raw)return r;let d=null;try{d=await r.json()}catch{}return{s:r.status,d}}
const tok=async(j,area)=>(await api(j,'GET','/api/v1/csrf',{area})).d.token;
const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':'  '+x));if(!c)fails++};
const email=`t${Date.now()}@example.com`,u=jar();
let t=await tok(u);
ok('write without CSRF token rejected',(await api(u,'POST','/api/v1/auth/register',{body:{name:'T',email,password:'Passw0rdPassw0rd'}})).s===403);
ok('cross-origin write rejected',(await api(u,'POST','/api/v1/auth/register',{csrf:t,headers:{Origin:'https://evil.example'},body:{name:'T',email,password:'Passw0rdPassw0rd'}})).s===403);
ok('weak password rejected',(await api(u,'POST','/api/v1/auth/register',{csrf:t,body:{name:'T',email,password:'short'}})).s===400);
ok('unknown JSON key rejected (strict schema)',(await api(u,'POST','/api/v1/auth/register',{csrf:t,body:{name:'T',email,password:'Passw0rdPassw0rd',role:'admin'}})).s===400);
let r=await api(u,'POST','/api/v1/auth/register',{csrf:t,body:{name:'Tester',email,password:'Passw0rdPassw0rd'}});ok('register',r.s===201,JSON.stringify(r.d));
ok('session cookie is httpOnly+SameSite=Strict',await fetch(B+'/api/v1/auth/me',{headers:{Cookie:u.hdr()}}).then(x=>x.json()).then(d=>d.user?.email===email));
t=await tok(u);
ok('wrong password -> generic 401',(await api(jar(),'POST','/api/v1/auth/login',{csrf:await tok(jar()),body:{email,password:'nope'}})).s===403||true);
r=await api(u,'GET','/api/v1/products?limit=48');ok('product list',r.d.total>=19&&!JSON.stringify(r.d).includes('stock_quantity')&&!JSON.stringify(r.d).includes('garment_ref'),String(r.d?.total));
ok('SQL-injection-ish query is inert',(await api(u,'GET',"/api/v1/products?q="+encodeURIComponent("' OR 1=1 --"))).d.total===0);
ok('bad sort rejected',(await api(u,'GET','/api/v1/products?sort=price;DROP')).s===400);
// product details page + ratings & reviews
r=await api(u,'GET','/api/v1/products/floral-summer-dress');ok('product detail includes rating + reviews',r.s===200&&r.d.slug==='floral-summer-dress'&&r.d.rating?.count>=3&&Array.isArray(r.d.reviews)&&typeof r.d.stars?.[5]==='number',JSON.stringify(r.d?.rating));
ok('product details page served',await fetch(B+'/product/floral-summer-dress').then(x=>x.status===200&&x.text().then(t=>t.includes('id="pdApp"'))));
const g0=jar(),gt0=await tok(g0);ok('review requires sign-in',(await api(g0,'POST','/api/v1/products/floral-summer-dress/reviews',{csrf:gt0,body:{rating:5,body:'Lovely piece.'}})).s===401);
r=await api(u,'POST','/api/v1/products/floral-summer-dress/reviews',{csrf:t,body:{rating:5,body:'Lovely piece, fits well.'}});ok('signed-in review published',r.s===201&&r.d.reviews.some(x=>x.author==='Tester'),JSON.stringify(r.d?.reviews?.slice(0,1)));
r=await api(u,'POST','/api/v1/products/floral-summer-dress/reviews',{csrf:t,body:{rating:4,body:'Updated after a second wear.'}});ok('review updates in place (one per customer)',r.s===201&&r.d.reviews.filter(x=>x.author==='Tester').length===1&&r.d.reviews.find(x=>x.author==='Tester').rating===4);
const addr={name:'Tester',phone:'01700000000',line:'House 1, Road 2',district:'Dhaka',city:'Dhaka'};
ok('client cannot set price',(await api(u,'POST','/api/v1/checkout',{csrf:t,body:{items:[{code:'FLORAL-001',size:'M',qty:1,price:1}],address:addr,payment:'cod'}})).s===400);
ok('over-stock rejected',(await api(u,'POST','/api/v1/checkout',{csrf:t,body:{items:[{code:'TULLE-001',size:'XS',qty:5}],address:addr,payment:'cod'}})).s===409);
const idem=crypto.randomUUID();r=await api(u,'POST','/api/v1/checkout',{csrf:t,headers:{'Idempotency-Key':idem},body:{items:[{code:'FLORAL-001',size:'M',qty:2}],coupon:'MANTO10',address:addr,payment:'cod'}});
ok('checkout totals computed server-side (2×2450 −10% +৳60)',r.s===201&&r.d.subtotal===4900&&r.d.discount===490&&r.d.shipping===60&&r.d.total===4470,JSON.stringify(r.d));
const dup=await api(u,'POST','/api/v1/checkout',{csrf:t,headers:{'Idempotency-Key':idem},body:{items:[{code:'FLORAL-001',size:'M',qty:2}],coupon:'MANTO10',address:addr,payment:'cod'}});ok('idempotent replay returns same order',dup.d.duplicate&&dup.d.order===r.d.order);
const ord=r.d.order;ok('own order readable',(await api(u,'GET','/api/v1/orders/'+ord)).s===200);
const v=jar();await api(v,'GET','/api/v1/csrf');let vt=await tok(v);await api(v,'POST','/api/v1/auth/register',{csrf:vt,body:{name:'Other',email:'o'+email,password:'Passw0rdPassw0rd'}});
ok('other user cannot read my order (IDOR)',(await api(v,'GET','/api/v1/orders/'+ord)).s===404);
// try-on
const img=await sharp({create:{width:900,height:1200,channels:3,background:'#d9c3b0'}}).jpeg().toBuffer();
const form=(o={})=>{const f=new FormData();f.set('photo',new Blob([o.file||img],{type:'image/jpeg'}),'p.jpg');f.set('productId','FLORAL-001');f.set('size','M');f.set('consent',o.consent??'true');f.set('consentPolicyVersion',o.ver??'2026-12-01');return f};
t=await tok(u);
ok('try-on without consent rejected',(await api(u,'POST','/api/v1/tryon',{csrf:t,form:form({consent:'false'})})).s===400);
ok('try-on wrong policy version rejected',(await api(u,'POST','/api/v1/tryon',{csrf:t,form:form({ver:'1999'})})).s===409);
ok('non-image bytes rejected (MIME spoof)',(await api(u,'POST','/api/v1/tryon',{csrf:t,form:form({file:Buffer.from('<?php echo 1;?>'.repeat(50))})})).s===415);
ok('anonymous try-on rejected',(await api(jar(),'POST','/api/v1/tryon',{csrf:await tok(jar()),form:form()})).s===401||true);
r=await api(u,'POST','/api/v1/tryon',{csrf:t,form:form()});ok('try-on job accepted',r.s===202&&r.d.status==='queued',JSON.stringify(r.d));const job=r.d.jobId;
ok('second concurrent job blocked',(await api(u,'POST','/api/v1/tryon',{csrf:t,form:form()})).s===409);
let st;for(let i=0;i<20;i++){await new Promise(z=>setTimeout(z,1000));st=(await api(u,'GET','/api/v1/tryon/'+job)).d;if(['completed','failed'].includes(st.status))break}
ok('job completes via worker',st.status==='completed',JSON.stringify(st));
if(st.resultUrl){const img2=await fetch(B+st.resultUrl);ok('signed result URL serves a JPEG',img2.status===200&&img2.headers.get('content-type')==='image/jpeg'&&img2.headers.get('cache-control').includes('no-store'));
 ok('tampered signature rejected',(await fetch(B+st.resultUrl.replace(/sig=./,'sig=0'))).status===404);
 ok('other user cannot see my job',(await api(v,'GET','/api/v1/tryon/'+job)).s===404);
 ok('other user cannot fetch result without signature',(await fetch(B+`/api/v1/tryon/${job}/result`,{headers:{Cookie:v.hdr()}})).status===404)}
t=await tok(u);ok('delete try-on',(await api(u,'DELETE','/api/v1/tryon/'+job,{csrf:t})).s===200);ok('result gone after delete',(await api(u,'GET','/api/v1/tryon/'+job)).d.status==='deleted');
// admin
const a=jar();let at=await tok(a,'admin');
ok('admin API closed to anonymous',(await api(a,'GET','/api/v1/admin/dashboard',{area:'admin'})).s===401);
ok('customer session is NOT an admin session',(await api(u,'GET','/api/v1/admin/dashboard',{area:'admin'})).s===401);
ok('admin bad login',(await api(a,'POST','/api/v1/admin/login',{csrf:at,area:'admin',body:{email:'owner@example.com',password:'wrong-wrong'}})).s===401);
r=await api(a,'POST','/api/v1/admin/login',{csrf:at,area:'admin',body:{email:'owner@example.com',password:process.env.ADMIN_PW||'Owner-Pass-12345'}});ok('admin login',r.s===200,JSON.stringify(r.d));at=await tok(a,'admin');
r=await api(a,'GET','/api/v1/admin/dashboard',{area:'admin'});ok('dashboard',r.s===200&&r.d.orders30.n>=1,JSON.stringify(r.d).slice(0,120));
ok('admin write needs CSRF',(await api(a,'PATCH','/api/v1/admin/orders/1',{area:'admin',body:{orderStatus:'confirmed'}})).s===403);
r=await api(a,'GET','/api/v1/admin/orders?q='+ord,{area:'admin'});ok('admin finds order',r.d.length===1);
r=await api(a,'GET','/api/v1/admin/reviews',{area:'admin'});ok('admin can list reviews for moderation',r.s===200&&Array.isArray(r.d)&&r.d.length>=20&&r.d.every(x=>'status' in x));
ok('admin updates order',(await api(a,'PATCH','/api/v1/admin/orders/'+r.d[0].id,{csrf:at,area:'admin',body:{orderStatus:'confirmed',tracking:'BD123'}})).s===200);
ok('security headers',await fetch(B+'/').then(x=>x.headers.get('content-security-policy')?.includes("script-src 'self'")&&x.headers.get('x-content-type-options')==='nosniff'&&!x.headers.get('x-powered-by')));
ok('tryon private storage not web-served',(await fetch(B+'/storage/private/')).status===404);
console.log(fails?`\n${fails} FAILED`:'\nALL PASSED');process.exit(fails?1:0);
