const esc=s=>(s+'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const money=n=>'৳'+(+(n||0)).toLocaleString('en-US');
const root=$('#pdApp');
const slug=(()=>{try{return decodeURIComponent(location.pathname.split('/').filter(Boolean)[1]||'')}catch{return ''}})();
let csrf=null;
async function token(){try{csrf=(await (await fetch('/api/v1/csrf',{credentials:'same-origin'})).json()).token}catch{csrf=null}}
async function api(method,path,body,form,headers={}){
 const go=async()=>{if(method!=='GET'&&!csrf)await token();const h={...headers};if(csrf)h['X-CSRF-Token']=csrf;let b;if(form)b=form;else if(body){h['Content-Type']='application/json';b=JSON.stringify(body)}
  return fetch('/api/v1'+path,{method,headers:h,body:b,credentials:'same-origin'})};
 let r=await go();if(r.status===403&&method!=='GET'){await token();r=await go()}
 let d=null;try{d=await r.json()}catch{}
 if(!r.ok){const e=new Error(d?.error||'Something went wrong');e.status=r.status;e.code=d?.code;throw e}return d}
const toast=m=>{const t=$('#toast');if(!t)return;t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2600)};

/* garment illustration fallback (same shapes as the shop) */
const TL={coat:135,shirt:84,knit:78,blazer:98,bomber:72,field:104,tee:66};
function body(g){const t=g.t;let d,x='';
 if(t=='vest'){d='M34 16Q50 40 66 16L72 28 70 78Q50 88 30 78L28 28Z';x='<path class="fd" d="M50 38V80" stroke="#0004"/>'}
 else if(t=='pants'||t=='jeans'){const w=t=='pants'?9:0;d=`M30 8H70L${72+w} 124H54L50 42 46 124H${28-w}Z`;x='<path d="M30 14H70M50 14V42" stroke="#0004" fill="none"/>'}
 else if(t=='dress'){d='M38 14L44 24H56L62 14 66 16 64 42 78 130H22L36 42 34 16Z';x='<path class="fd" d="M44 24Q50 36 56 24" stroke="#0004" fill="none"/>'}
 else if(t=='mini'){d='M18 24Q50 14 82 24L90 40 78 42 74 56 84 64 94 90H6L16 64 26 56 22 42 10 40Z';x='<path class="fd" d="M20 30Q50 21 80 30M26 56H74M24 61H76" stroke="#0004" fill="none"/>'}
 else if(t=='midi'){d='M36 14L50 42 64 14 72 22 84 92 74 94 68 54 70 130H30L32 54 26 94 16 92 28 22Z';x='<path class="fd" d="M36 14L62 62M31 56H69" stroke="#0004" fill="none"/>'}
 else if(t=='maxi'){d='M28 22Q50 30 72 22L70 50 88 134H12L30 50Z';x='<path class="fd" d="M30 30Q50 38 70 30M30 37Q50 45 70 37M30 44Q50 52 70 44M26 92H74" stroke="#0003" fill="none"/>'}
 else if(t=='tulle'){d='M34 16Q50 26 66 16L78 24 80 34 70 36 68 52 80 130H20L32 52 30 36 20 34 22 24Z';x='<path class="fd" d="M26 84H74M23 106H77" stroke="#0004" fill="none"/>'}
 else{const L=TL[t]||84;d=`M36 16Q50 24 64 16L84 26 96 92 84 96 76 52V${L}Q50 ${L+5} 24 ${L}V52L16 96 4 92 16 26Z`;
  x=`<path class="fd" d="M40 17L50 34 60 17M50 34V${L}" stroke="#0005" fill="none"/>`;
  if(t=='coat'||t=='blazer')x+='<path class="fd" d="M50 34L38 54 50 64" stroke="#0005" fill="none"/><circle class="fd" cx="46" cy="76" r="1.8" fill="#0007"/><circle class="fd" cx="54" cy="76" r="1.8" fill="#0007"/>'+(t=='coat'?'<circle class="fd" cx="46" cy="98" r="1.8" fill="#0007"/><circle class="fd" cx="54" cy="98" r="1.8" fill="#0007"/>':'')}
 return `<path d="${d}" fill="${esc(g.c)}"/><path d="${d}" fill="url(#fo)"/><path d="${d}" fill="url(#sh)"/>${g.k=='Evening'?`<path d="${d}" fill="url(#sn)"/>`:''}${x}`}
const ill=art=>`<svg viewBox="0 0 100 140" role="img" aria-label="Illustration of the garment"><g>${body(art)}</g></svg>`;
const illFor=p=>ill({t:p.art.t,c:p.art.c,k:p.category});
/* garment SVG for the flying bag / cart stack (same shapes as the homepage) */
const hg=g=>g.t=='pants'||g.t=='jeans'?'<path class="hg" d="M50 5V1M24 7H76" stroke="#8d8a93" stroke-width="2.4" fill="none" stroke-linecap="round"/>':'<path class="hg" d="M50 10V6Q50 2 54 3M50 10L14 26M50 10L86 26" stroke="#b08a56" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
const gar=(g,h=1)=>`<svg viewBox="0 0 100 140">${h?hg(g):''}<g class="bd">${body(g)}</g></svg>`;
/* full catalogue for the header: category menu, search, wishlist and the bag stack */
const GC={},CATALOG=[];
for(let page=1;;page++){try{const d=await api('GET','/products?limit=48&page='+page);for(const p of d.items||[]){const g={code:p.code,slug:p.slug,t:p.art.t,c:esc(p.art.c),n:esc(p.name),k:esc(p.category),cat:p.category,p:p.price,img:p.image?esc(p.image):'',r:p.rating||{avg:0,count:0}};GC[p.code]=g;CATALOG.push(g)}if(!d.items?.length||CATALOG.length>=d.total||page>=10)break}catch{break}}

let P=null,CART={items:[],coupon:null,subtotal:0,discount:0,shipping:0,total:0,count:0},cartIdem=null,PROMOS=[];const S={size:null,qty:1,wl:new Set(),me:null,media:0,mediaList:[],rate:0,settings:{freeShipOver:5000}};
let bag=[],wantQ={},flying=0,pendingFly=0;

function stars(avg,cls='pd-stars'){const a=+(avg||0);let h='';for(let i=1;i<=5;i++){const k=a>=i-.25?'full':a>=i-.75?'half':'';h+=`<span class="pd-star ${k}">★</span>`}return `<span class="${cls}" role="img" aria-label="${a.toFixed(1)} out of 5 stars">${h}</span>`}

function mediaHtml(m){if(!m)return '';
 if(m.k==='img')return `<img class="pd-img" src="${esc(m.src)}" alt="${esc(P.name)}" draggable="false">`;
 return `<div class="pd-ill${m.k==='back'?' pd-flip':''}">${ill({t:P.art.t,c:P.art.c,k:P.category})}</div>`}

/* image zoom: click to toggle, move the pointer to pan while zoomed */
const ZOOM=2.4;let zoomed=false,zoomOrigin='50% 50%';
function applyZoom(on){
 zoomed=on;
 const main=$('#pdMain');if(!main)return;
 const img=main.querySelector('.pd-img');
 main.classList.toggle('zoomed',on);
 if(img){img.style.transformOrigin=zoomOrigin;img.style.transform=on?`scale(${ZOOM})`:''}
}
function resetZoom(){zoomed=false;zoomOrigin='50% 50%';const main=$('#pdMain');if(!main)return;const img=main.querySelector('.pd-img');main.classList.remove('zoomed');if(img){img.style.transformOrigin='50% 50%';img.style.transform=''}}
function zoomAt(e){if(!zoomed)return;const main=$('#pdMain'),img=main?.querySelector('.pd-img');if(!main||!img)return;const r=main.getBoundingClientRect();const x=Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100)),y=Math.max(0,Math.min(100,(e.clientY-r.top)/r.height*100));zoomOrigin=`${x}% ${y}%`;img.style.transformOrigin=zoomOrigin}

function authBox(){
 if(S.me)return `<form class="pd-revform" id="pdRevForm"><h4>Write a review</h4><small>Signed in as ${esc(S.me.name)}. Your review is published straight away. One review is kept per piece — submitting again updates yours.</small><div class="pd-opt"><label>Your rating</label><div class="pd-ratepick" role="radiogroup" aria-label="Rating">${[1,2,3,4,5].map(n=>`<button type="button" data-star="${n}" class="${n<=S.rate?'on':''}" role="radio" aria-checked="${n===S.rate}" aria-label="${n} star${n>1?'s':''}">★</button>`).join('')}</div></div><div class="pd-opt"><label for="pdRevBody">Your review</label><textarea id="pdRevBody" maxlength="1000" required placeholder="How is the fit, fabric and quality?"></textarea></div><p class="pd-err" id="pdRevErr" role="alert"></p><button class="pd-btn" type="submit">Submit review</button></form>`;
 return `<div class="pd-signin" id="pdSignin"><h4>Sign in to rate this piece</h4><p>Reviews are tied to customer accounts so every rating is genuine. Sign in with your email and password to leave one.</p><form id="pdLoginForm" class="pd-auth"><input name="email" type="email" required maxlength="190" placeholder="Email" autocomplete="email" aria-label="Email"><input name="password" type="password" required maxlength="128" placeholder="Password" autocomplete="current-password" aria-label="Password"><button class="pd-btn" type="submit">Sign in</button><p class="pd-err" id="pdLoginErr" role="alert"></p></form><small>New to MANTO? Create an account from the bag or wishlist on the <a href="/#shop" style="text-decoration:underline">shop page</a>.</small></div>`}

function renderAuth(){const a=$('#pdAuth');if(a)a.innerHTML=authBox()}

function renderReviews(){
 const r=P.rating||{avg:0,count:0},dist=P.stars||{},total=+r.count||0;
 const bars=[5,4,3,2,1].map(n=>{const c=dist[n]||0;return `<div class="pd-bar-row"><span>${n} star</span><div class="pd-bar-track"><i style="width:${total?Math.round(c/total*100):0}%"></i></div><small>${c}</small></div>`}).join('');
 const list=(P.reviews||[]).length?P.reviews.map(v=>`<article class="pd-review"><header><div><b>${esc(v.author)}</b>${stars(v.rating,'pd-rstars')}</div><time datetime="${esc(v.date)}">${esc(v.date)}</time></header><p>${esc(v.body)}</p></article>`).join(''):'<p class="pd-empty">No reviews yet. Be the first to review this piece.</p>';
 const el=$('#pdReviews');if(!el)return;
 el.innerHTML=`<div class="pd-rev-head"><small>Customer feedback</small><h2>Ratings &amp; reviews</h2></div><div class="pd-rev-grid"><div><div class="pd-rev-score"><b>${(+r.avg).toFixed(1)}</b><div>${stars(r.avg)}<small>Based on ${total} review${total===1?'':'s'}</small></div></div><div class="pd-bars">${bars}</div></div><div><div class="pd-review-list">${list}</div><div id="pdAuth">${authBox()}</div></div></div>`}

function render(){
 const sizes=Array.isArray(P.sizes)?P.sizes:[];
 const inStock=sizes.some(s=>s.inStock);
 const r=P.rating||{avg:0,count:0};
 const thumbHtml=S.mediaList.map((m,i)=>`<button type="button" class="pd-thumb${i===S.media?' on':''}" data-media="${i}" aria-label="Show view ${i+1}" aria-pressed="${i===S.media}">${m.k==='img'?`<img src="${esc(m.src)}" alt="">`:`<div class="pd-ill${m.k==='back'?' pd-flip':''}">${ill({t:P.art.t,c:P.art.c,k:P.category})}</div>`}</button>`).join('');
 root.innerHTML=`
 <nav class="pd-crumb" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/#shop">Shop</a><span>/</span><a href="/#shop">${esc(P.category)}</a><span>/</span><span aria-current="page">${esc(P.name)}</span></nav>
 <div class="pd-grid">
  <div class="pd-gal">
   <div class="pd-main" id="pdMain">${mediaHtml(S.mediaList[S.media])}${S.mediaList[S.media]?.k==='img'?`<span class="pd-zoom-hint"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5M11 8v6M8 11h6"/></svg>Zoom</span><button type="button" class="pd-zoom-close" data-zoom-close aria-label="Close zoom">×</button>`:''}</div>
   <div class="pd-thumbs" aria-label="Product views">${thumbHtml}</div>
  </div>
  <div class="pd-info">
   <div class="pd-badges"><span class="pd-stock${inStock?'':' out'}">${inStock?'In stock':'Out of stock'}</span>${P.onSale?'<span class="pd-sale">Sale</span>':''}${P.tryOn?'<span class="pd-trytag">Try-on available</span>':''}</div>
   <small class="pd-cat">${esc(P.category)}</small>
   <h1 class="pd-title">${esc(P.name)}</h1>
   <div class="pd-rate-sum"><a href="#pdReviews" aria-label="Read customer reviews">${stars(r.avg)}</a><b>${r.count?(+r.avg).toFixed(1):'New'}</b><span>${r.count?`(${r.count} review${r.count===1?'':'s'})`:'No reviews yet'}</span></div>
   <div class="pd-price">${money(P.price)}${P.onSale?`<s>${money(P.listPrice)}</s>`:''}</div>
   ${P.short?`<p class="pd-short">${esc(P.short)}</p>`:''}
   ${P.description?`<p class="pd-desc">${esc(P.description)}</p>`:''}
   <div class="pd-opt"><label>Size${S.size?` · <span style="color:var(--ink);letter-spacing:.06em">${esc(S.size)}</span>`:''}</label><div class="pd-sizes" id="pdSizes">${sizes.map(s=>`<button type="button" data-size="${esc(s.size)}" class="${S.size===s.size?'on':''}" ${s.inStock?'':'disabled'} aria-label="Size ${esc(s.size)}${s.inStock?'':' out of stock'}">${esc(s.size)}</button>`).join('')}</div>${inStock?'':'<small>This piece is currently out of stock.</small>'}</div>
   <div class="pd-buy">
    <div class="pd-qty"><button type="button" data-q="-1" aria-label="Decrease quantity">−</button><span id="pdQty">${S.qty}</span><button type="button" data-q="1" aria-label="Increase quantity">+</button></div>
    <button type="button" class="pd-btn pd-add" id="pdAdd" ${inStock?'':'disabled'}>${inStock?'Add to cart':'Out of stock'}</button>
    <button type="button" class="pd-heart${S.wl.has(P.code)?' on':''}" id="pdHeart" aria-label="${S.wl.has(P.code)?'Remove from':'Add to'} wishlist" aria-pressed="${S.wl.has(P.code)}">${S.wl.has(P.code)?'♥':'♡'}</button>
   </div>
   ${P.tryOn?'<a class="pd-btn2" href="/#try">Virtual try-on with your own photo</a>':''}
   <dl class="pd-meta">
    <div><dt>SKU</dt><dd>${esc(P.code)}</dd></div>
    <div><dt>Category</dt><dd>${esc(P.category)}</dd></div>
    ${P.colour?`<div><dt>Colour</dt><dd>${esc(P.colour)}</dd></div>`:''}
    <div><dt>Composition</dt><dd>${esc(P.composition||'—')}</dd></div>
   </dl>
   <ul class="pd-features"><li>Cash on delivery across Bangladesh</li><li>Free delivery over ${money(S.settings?.freeShipOver||0)}</li><li>30-day returns</li><li>Prices, stock and delivery confirmed by our server at checkout</li></ul>
  </div>
 </div>
 <div class="pd-reviews" id="pdReviews"></div>
 <div class="pd-related" id="pdRelated" hidden></div>`;
 renderReviews();
 const h=$('#pdHeart');
 if(h)h.setAttribute('aria-pressed',String(S.wl.has(P.code)));
}

async function loadRelated(){
 const items=[];
 if(P.categorySlug)try{const d=await api('GET','/products?category='+encodeURIComponent(P.categorySlug)+'&limit=8');items.push(...(d.items||[]))}catch{}
 if(items.filter(x=>x.code!==P.code).length<4){try{const d=await api('GET','/products?limit=12');items.push(...(d.items||[]))}catch{}}
 const seen=new Set([P.code]),rel=[];for(const x of items){if(seen.has(x.code))continue;seen.add(x.code);rel.push(x);if(rel.length===4)break}
 const el=$('#pdRelated');if(!el||!rel.length)return;
 el.hidden=false;
 el.innerHTML=`<div class="pd-rev-head"><small>More from MANTO</small><h2>You may also like</h2></div><div class="pd-rel-grid">${rel.map(x=>`<a class="pd-rel" href="/product/${encodeURIComponent(x.slug)}"><span class="pd-rel-im">${x.image?`<img src="${esc(x.image)}" alt="${esc(x.name)}" loading="lazy">`:`<div class="pd-ill">${illFor(x)}</div>`}</span><small>${esc(x.category)}</small><b>${esc(x.name)}</b><span class="pd-rel-foot"><strong>${money(x.price)}</strong>${x.rating?.count?`<span class="pd-rel-rate">★ ${(+x.rating.avg).toFixed(1)} <em>(${x.rating.count})</em></span>`:''}</span></a>`).join('')}</div>`}

const normC=c=>c||{items:[],coupon:null,subtotal:0,discount:0,shipping:0,total:0,count:0};
function setBag(c,quiet){
 CART=normC(c);
 bag=(CART.items||[]).map(i=>{const g=GC[i.code];return{code:i.code,s:i.size,q:i.qty,g:g||{code:i.code,slug:i.slug,t:i.art.t,c:esc(i.art.c),n:esc(i.name),k:esc(i.category),p:i.unitPrice,img:i.image?esc(i.image):''}}});
 wantQ={};
 const b=$('#cnt');if(b){b.textContent=CART.count??0;if(!quiet){b.classList.remove('bag-pop');void b.offsetWidth;b.classList.add('bag-pop')}}
 const bagEl=$('#bag');if(bagEl){bagEl.classList.toggle('up',bag.length>0);if(!flying&&!pendingFly)land(true)}
 renderCart();
}
/* homepage-style bag stack inside the floating bag */
function bagStack(){const pk=$('.pk');if(!pk)return;pk.innerHTML=bag.slice(-3).map((b,i)=>{const a=[6,24,42][i],deg=[-9,3,10][i];return `<div style="left:${a}%;rotate:${deg}deg">${b.g.img?`<img src="${b.g.img}" alt="" style="width:100%;height:100%;object-fit:contain;display:block">`:gar(b.g,0)}</div>`}).join('')}
function wobble(){const bg=$('#bag .bg');if(!bg||!bg.animate)return;try{bg.animate([{transform:'none'},{transform:'translateY(5px) scale(1.04,.95)'},{transform:'translateY(-4px) scale(.98,1.03)'},{transform:'none'}],{duration:520,easing:'ease-out'})}catch{}}
function land(quiet){bagStack();if(!quiet&&!flying&&!pendingFly)wobble()}
function renderCart(){const items=CART.items||[],list=$('#dl'),summary=$('#sm');if(!list||!summary)return;
 list.innerHTML=items.length?items.map((i,n)=>{const g=GC[i.code];return `<div class="ln"><span class="cart-thumb">${i.image?`<img src="${esc(i.image)}" alt="${esc(i.name)}" loading="lazy">`:gar(g||{t:i.art.t,c:i.art.c,k:i.category},0)}</span><span class="cart-item"><b>${esc(i.name)}</b><small>Size ${esc(i.size)}</small><span class="qty"><button type="button" data-cart-q="${n}|-1" aria-label="Decrease quantity">−</button><span>${i.qty}</span><button type="button" data-cart-q="${n}|1" aria-label="Increase quantity">+</button></span></span><span>${money(i.lineTotal)}</span><button type="button" data-cart-r="${n}" aria-label="Remove">×</button></div>`}).join(''):'<p>Your bag is empty.</p>';
 summary.innerHTML=`<span>Subtotal</span><span>${money(CART.subtotal)}</span><span>Discount</span><span>−${money(CART.discount)}</span><span>Shipping</span><span>${CART.shipping?money(CART.shipping):'Free'}</span><b>Total</b><b>${money(CART.total)}</b>`;
 const coupon=$('#pm');if(coupon&&coupon!==document.activeElement)coupon.value=CART.coupon?.code||'';
 if(coupon&&PROMOS.length)coupon.placeholder='Promo code (try '+esc(PROMOS[0].code)+')';
}
function openCart(){renderCart();$('#dr')?.classList.add('open')}
function closeCart(){ $('#dr')?.classList.remove('open')}
/* server-side bag mutations are queued so rapid clicks stay in order */
const cartQ=[];let cartBusy=false;
function cartRun(fn){cartQ.push(fn);if(cartBusy)return;cartBusy=true;(async()=>{while(cartQ.length){const f=cartQ.shift();try{await f()}catch(e){toast(e.message||'Something went wrong');try{setBag(await api('GET','/cart'),true)}catch{}}}cartBusy=false})()}
function cartChange(index,delta){const row=CART.items[index];if(!row)return;const key=row.code+'|'+row.size,q=Math.max(0,Math.min(10,(wantQ[key]??row.qty)+delta));if(q===(wantQ[key]??row.qty))return;wantQ[key]=q;cartRun(async()=>{const c=q===0?await api('DELETE','/cart/items/'+encodeURIComponent(row.code)+'/'+encodeURIComponent(row.size)):await api('PUT','/cart/items',{code:row.code,size:row.size,qty:q});setBag(c)})}
const modal=h=>{$('#mod').innerHTML=h;$('#mod').classList.add('on')};
const H2=`style="margin:0;font:700 34px 'Archivo Narrow',sans-serif"`,XB='<button type="button" data-x style="align-self:flex-end;font-size:18px" aria-label="Close">×</button>';
async function checkout(guest=false){if(!CART.count)return toast('Your bag is empty.');closeCart();if(!S.me&&!guest){modal(`<div class="box checkout-choice"><div class="auth-visual"><span class="auth-kicker">MANTO · CHECKOUT</span><h2>Your bag is ready.</h2><p>Sign in to use saved details, or continue with guest checkout.</p><div class="auth-orbit"><i></i><b>M</b><i></i></div></div><div class="inf choice-actions"><button type="button" data-pd-checkout-login class="ad">Sign in and continue</button><button type="button" data-pd-checkout-guest class="ob">Continue as guest</button><small>You can place a cash-on-delivery order without creating an account.</small></div></div>`);return}
 const c=CART;cartIdem=crypto.randomUUID();let ad=[];if(S.me)try{ad=await api('GET','/addresses')}catch{}const a=ad[0]||{};modal(`<form class="box fm chk-box" id="pdCheckoutForm"><div class="inf">${XB}<h2 ${H2}>Checkout</h2><small>${S.me?'Signed in as '+esc(S.me.name):'Guest checkout · no account needed'}</small><input name="name" required maxlength="120" placeholder="Full name" value="${esc(a.name||S.me?.name||'')}" autocomplete="name"><input name="phone" required placeholder="Phone (01XXXXXXXXX)" pattern="[0-9+\\- ]{6,20}" value="${esc(a.phone||'')}" autocomplete="tel"><input name="line" required minlength="5" maxlength="255" placeholder="House, road, area" value="${esc(a.line||'')}" autocomplete="street-address"><input name="district" required minlength="2" maxlength="80" placeholder="District (e.g. Dhaka)" value="${esc(a.district||'')}"><input name="city" required minlength="2" maxlength="80" placeholder="City / thana" value="${esc(a.city||'')}"><input name="postalCode" maxlength="20" placeholder="Postal code (optional)" value="${esc(a.postalCode||'')}">${S.me?`<label class="cons"><input type="checkbox" name="save" ${ad.length?'':'checked'}><span>Save this address to my account for next time</span></label>`:''}<small>Payment: Cash on Delivery</small><p class="tt"><span>Estimated total</span><b>${money(c.total)}</b></p><small>Final price, stock, discount and delivery fee are confirmed by the server.</small><p class="err" id="pdCheckoutError" role="alert"></p><button class="ad">Place order</button></div></form>`)}
function cartFly(g,src){
 const bagEl=$('#bag'),r=src?.getBoundingClientRect?.();
 const settle=()=>{pendingFly=Math.max(0,pendingFly-1);land(true);if(!flying)wobble()};
 if(!g||!bagEl||!r){settle();return}
 const bagShown=()=>{if(bag.length)bagEl.classList.add('up')};
 if(matchMedia('(prefers-reduced-motion:reduce)').matches||!bagEl.animate){bagShown();settle();return}
 if(!r.width||!r.height||r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth){bagShown();settle();return}
 bagShown();
 const bw=bagEl.offsetWidth||Math.min(innerWidth*.19,270),bh=bagEl.offsetHeight||bw*1.1;
 const i=Math.max(0,Math.min(2,bag.length-1)),left=[6,24,42][i]+27;
 const br=bagEl.getBoundingClientRect(),cx=br.left+bw*left/100,cy=br.top+bh*.5;
 const el=document.createElement('div');el.className='fly';el.innerHTML=g.img?`<img src="${g.img}" alt="" style="width:100%;height:100%;object-fit:contain;display:block">`:gar(g,0);
 el.style.cssText=`position:fixed;z-index:70;pointer-events:none;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;transform-origin:50% 50%;will-change:transform,opacity`;
 document.body.append(el);
 const dx=cx-(r.left+r.width/2),dy=cy-(r.top+r.height/2);
 flying++;
 let finished=false;
 const done=()=>{if(finished)return;finished=true;if(el.parentNode)el.remove();flying=Math.max(0,flying-1);settle()};
 try{const a=el.animate([
  {transform:'translate(0,0) rotate(0deg) scale(1)',opacity:1},
  {transform:`translate(${dx*.4}px,${dy*.4-70}px) rotate(-12deg) scale(.75)`,offset:.45},
  {transform:`translate(${dx}px,${dy}px) rotate(4deg) scale(.32)`,opacity:.95,offset:.88},
  {transform:`translate(${dx}px,${dy}px) rotate(0deg) scale(.24)`,opacity:0}
 ],{duration:900,easing:'cubic-bezier(.5,0,.3,1)',fill:'forwards'});a.onfinish=done;a.oncancel=done}
 catch{done()}
}

async function addToCart(){
 if(!S.size)return toast('Choose a size first.');
 const b=$('#pdAdd');if(b)b.disabled=true;
 pendingFly++;
 try{
  const c=await api('POST','/cart/items',{code:P.code,size:S.size,qty:S.qty});
  setBag(c,true);
  const g=GC[P.code]||{t:P.art.t,c:esc(P.art.c),k:P.category};
  setTimeout(()=>cartFly(g,$('#pdMain')),0);
  if(b){b.classList.remove('cart-added');void b.offsetWidth;b.classList.add('cart-added');setTimeout(()=>b.classList.remove('cart-added'),850)}
  toast('Added to bag.');
 }
 catch(e){pendingFly=Math.max(0,pendingFly-1);toast(e.message||'Could not add to bag.');}
 finally{if(b)b.disabled=false}
}
async function toggleWish(){
 const on=S.wl.has(P.code);
 try{await api(on?'DELETE':'PUT','/wishlist/'+encodeURIComponent(P.code));on?S.wl.delete(P.code):S.wl.add(P.code);
  const h=$('#pdHeart');if(h){h.textContent=S.wl.has(P.code)?'♥':'♡';h.classList.toggle('on',S.wl.has(P.code));h.setAttribute('aria-pressed',String(S.wl.has(P.code)))}
  syncHeader();
  toast(S.wl.has(P.code)?'Saved to wishlist.':'Removed from wishlist.')}
 catch(e){toast(e.message||'Could not update wishlist.')}
}

/* ===== homepage-style header (promo bar, search, category menu, wishlist, account, mobile nav, floating bag) ===== */
function syncHeader(){
 const l=$('#acc .lbl');if(l)l.textContent=S.me?'ACCOUNT':'SIGN IN';
 const w=$('#wcnt');if(w){w.textContent=S.wl.size||'';w.hidden=!S.wl.size}
}
function searchModal(){
 modal(`<div class="box" style="grid-template-columns:1fr;max-width:560px;align-content:start"><div class="inf">${XB}<input id="sin" type="search" placeholder="Search dresses, coats, trousers…" autocomplete="off" aria-label="Search products"><div id="sres" role="list"></div></div></div>`);
 const r=()=>{const v=$('#sin').value.toLowerCase().trim();$('#sres').innerHTML=CATALOG.filter(g=>!v||g.n.toLowerCase().includes(v)||g.k.toLowerCase().includes(v)).slice(0,8).map(g=>`<a class="sr" href="/product/${encodeURIComponent(g.slug)}"><span>${g.n}<small>${g.k}</small></span><b>${money(g.p)}</b></a>`).join('')||'<p>No matches.</p>'};
 const i=$('#sin');i.oninput=r;r();i.focus();
}
async function wishlistModal(){
 let codes=[];try{codes=await api('GET','/wishlist')}catch{codes=[...S.wl]}
 const items=codes.map(c=>GC[c]).filter(Boolean);
 modal(`<div class="box" style="grid-template-columns:1fr;max-width:560px;align-content:start"><div class="inf">${XB}<h2 ${H2}>Wishlist</h2>${items.length?items.map(g=>`<a class="sr" href="/product/${encodeURIComponent(g.slug)}"><span>${g.n}<small>${g.k}</small></span><b>${money(g.p)}</b></a>`).join(''):'<p>Nothing saved yet. Tap the heart on any piece.</p>'}</div></div>`);
}
async function accountModal(){
 let o=[],ad=[];try{o=await api('GET','/orders')}catch{}try{ad=await api('GET','/addresses')}catch{}
 modal(`<div class="box" style="grid-template-columns:1fr;max-width:520px"><div class="inf">${XB}<h2 ${H2}>${esc(S.me.name)}</h2><small>${esc(S.me.email)}</small><h4 style="margin:14px 0 0">Orders</h4>${o.length?o.map(x=>`<div class="ln" style="grid-template-columns:1fr auto"><span>${esc(x.order_number)}<small>${esc(x.order_status)}</small></span><b>${money(x.total)}</b></div>`).join(''):'<p>No orders yet.</p>'}<h4 style="margin:14px 0 0">Saved addresses</h4>${ad.length?ad.map(a=>`<div class="ln" style="grid-template-columns:1fr auto"><span>${esc(a.name)}<small>${esc(a.line)}, ${esc(a.city)}, ${esc(a.district)}${a.isDefault?' · Default':''}</small></span></div>`).join(''):'<p>No saved addresses yet.</p>'}<button type="button" class="ob" data-pd-out>Sign out</button></div></div>`);
}
function signInModal(msg=''){
 modal(`<form class="box fm auth-box" id="pdHdrLogin"><section class="auth-visual"><span class="auth-kicker">MANTO · MEMBERS</span><h2>Good to have you back.</h2><p>Sign in for your saved details and order history.</p><div class="auth-orbit"><i></i><b>M</b><i></i></div><small>Thoughtful pieces. Easy delivery.</small></section><div class="inf auth-form">${XB}<small class="auth-eyebrow">WELCOME BACK</small><h2>Sign in</h2>${msg?`<small class="auth-message">${esc(msg)}</small>`:''}<label>Email address<input type="email" name="email" required maxlength="190" placeholder="you@example.com" autocomplete="email"></label><label>Password<input type="password" name="password" required maxlength="128" placeholder="Your password" autocomplete="current-password"></label><p class="err" id="pdHdrLoginErr" role="alert"></p><button class="ad auth-submit">Sign in</button></div></form>`);
}
async function refreshAfterAuth(){
 await token();
 try{S.me=(await api('GET','/auth/me')).user||null}catch{S.me=null}
 try{S.wl=new Set((await api('GET','/wishlist'))||[])}catch{}
 try{setBag(await api('GET','/cart'),true)}catch{}
 const h=$('#pdHeart');if(h&&P){const on=S.wl.has(P.code);h.textContent=on?'♥':'♡';h.classList.toggle('on',on);h.setAttribute('aria-pressed',String(on))}
 syncHeader();
}
function initHeader(cats){
 const names=[...new Set(CATALOG.map(g=>g.k))];
 const hc=$('#hcat');if(hc)hc.innerHTML='<option value="All">All categories</option>'+names.map(c=>`<option value="${c}">${c}</option>`).join('');
 const slugOf=new Map();for(const g of CATALOG)if(!slugOf.has(g.k))slugOf.set(g.k,g.cat);
 const bcm=$('#bcm');if(bcm)bcm.innerHTML=names.map(c=>`<a href="/?cat=${encodeURIComponent(slugOf.get(c))}#shop">${c}<small>${CATALOG.filter(g=>g.k===c).length}</small></a>`).join('');
 const mn=$('#mnav');if(mn)mn.innerHTML=`<div class="big"><a href="/#home">Home</a><a href="/#shop">Shop</a><a href="/#look">Lookbook</a><a href="/#rail">The Rail</a><a href="/#try">Try on</a><a href="/#deals">Deals</a></div><div><h5>Shop by category</h5><div class="cats2 cats">${names.map(c=>`<a href="/?cat=${encodeURIComponent(slugOf.get(c))}#shop">${c}</a>`).join('')}</div></div>`;
 const bc=$('.bc'),mnav=$('#mnav'),burger=$('#burger');
 const bcClose=()=>{bc?.classList.remove('open');$('#bcb')?.setAttribute('aria-expanded','false')};
 const navClose=()=>{if(!mnav)return;mnav.hidden=true;document.body.classList.remove('nav');burger?.setAttribute('aria-expanded','false')};
 document.addEventListener('click',e=>{const t=e.target;let x;
  if(!t.closest('.bc'))bcClose();
  if(t.closest('#bcb')){const o=!bc.classList.contains('open');bc.classList.toggle('open',o);$('#bcb').setAttribute('aria-expanded',String(o))}
  else if(t.closest('#burger')){const o=mnav.hidden;mnav.hidden=!o;document.body.classList.toggle('nav',o);burger.setAttribute('aria-expanded',String(o))}
  else if(x=t.closest('#mnav a'))navClose();
  else if(t.closest('#wbtn'))wishlistModal();
  else if(t.closest('#msrch')){scrollTo({top:0,behavior:'smooth'});$('#hsq')?.focus()}
  else if(t.closest('#macc'))$('#acc')?.click();
  else if(t.closest('#acc')){S.me?accountModal():signInModal()}
  else if(t.closest('[data-pd-out]')){api('POST','/auth/logout').catch(()=>{}).then(async()=>{S.me=null;await refreshAfterAuth();$('#mod').classList.remove('on');toast('Signed out.')})}
 },true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){navClose();bcClose()}});
 const hsf=$('#hsf');
 if(hsf)hsf.addEventListener('submit',e=>{e.preventDefault();const q=($('#hsq')?.value||'').trim(),c=$('#hcat')?.value||'All';
  const cat=g=>g.k===c;const slug=c&&c!=='All'?(CATALOG.find(cat)||{}).cat:'';
  const p=new URLSearchParams();if(q)p.set('q',q);if(slug&&q||slug&&c!=='All')p.set('cat',slug);
  location.href='/'+(p.toString()?'?'+p.toString():'')+'#shop'});
 const sbtn=$('#sbtn');if(sbtn)sbtn.addEventListener('click',e=>{e.preventDefault();hsf?.requestSubmit?.()});
 /* floating bag: draggable like the homepage, remembers position */
 const bagEl=$('#bag');let bagPointer=null,bagDidMove=false,ignoreBagClickUntil=0;
 try{const pos=JSON.parse(localStorage.getItem('manto-bag-position')||'null');if(pos&&Number.isFinite(pos.x)&&Number.isFinite(pos.y)){bagEl.style.setProperty('--bag-x',`${Math.max(8,Math.min(92,pos.x))}%`);bagEl.style.setProperty('--bag-y',`${Math.max(0,Math.min(70,pos.y))}%`);bagEl.classList.add('moved')}}catch{}
 bagEl.addEventListener('pointerdown',e=>{if(!bagEl.classList.contains('up')||e.button!==0)return;const r=bagEl.getBoundingClientRect();bagPointer={id:e.pointerId,x:e.clientX,y:e.clientY,left:e.clientX-r.left,top:e.clientY-r.top};bagDidMove=false;bagEl.setPointerCapture?.(e.pointerId)});
 bagEl.addEventListener('pointermove',e=>{if(!bagPointer||e.pointerId!==bagPointer.id)return;const dx=e.clientX-bagPointer.x,dy=e.clientY-bagPointer.y;if(!bagDidMove&&Math.hypot(dx,dy)<7)return;bagDidMove=true;const x=Math.max(8,Math.min(innerWidth-8,e.clientX-bagPointer.left+bagEl.offsetWidth/2)),maxY=Math.max(8,innerHeight-bagEl.offsetHeight-(innerWidth<=900?72:8)),y=Math.max(8,Math.min(maxY,e.clientY-bagPointer.top));bagEl.classList.add('moved','dragging');bagEl.style.setProperty('--bag-x',`${x/innerWidth*100}%`);bagEl.style.setProperty('--bag-y',`${(innerHeight-y-bagEl.offsetHeight)/innerHeight*100}%`);e.preventDefault()});
 const endDrag=e=>{if(!bagPointer||e.pointerId!==bagPointer.id)return;if(bagDidMove){ignoreBagClickUntil=Date.now()+400;try{localStorage.setItem('manto-bag-position',JSON.stringify({x:parseFloat(bagEl.style.getPropertyValue('--bag-x')),y:parseFloat(bagEl.style.getPropertyValue('--bag-y'))}))}catch{}}bagEl.classList.remove('dragging');bagPointer=null};
 bagEl.addEventListener('pointerup',endDrag);bagEl.addEventListener('pointercancel',endDrag);
 document.addEventListener('click',e=>{if(Date.now()<ignoreBagClickUntil&&e.target.closest?.('#bag')){e.preventDefault();e.stopImmediatePropagation()}},true);
 document.addEventListener('submit',async e=>{
  const f=e.target;if(f.id!=='pdHdrLogin')return;e.preventDefault();
  const fd=Object.fromEntries(new FormData(f)),err=$('#pdHdrLoginErr'),btn=f.querySelector('button[type="submit"]');err.textContent='';btn.disabled=true;
  try{await api('POST','/auth/login',{email:fd.email,password:fd.password});await refreshAfterAuth();$('#mod').classList.remove('on');toast('Signed in.')}
  catch(er){err.textContent=er.message;btn.disabled=false}
 });
}

document.addEventListener('click',e=>{const t=e.target;let x;
 if(t.closest('#bagBtn,#bag,#mbag'))$('#dr').classList.toggle('open');
 else if(t.closest('#co'))checkout();
 else if(t.closest('#pa2')){const code=($('#pm')?.value||'').trim().toUpperCase();cartRun(async()=>{if(code){setBag(await api('POST','/cart/coupon',{code}));toast('Promo code applied.')}else{setBag(await api('DELETE','/cart/coupon'));toast('Promo code removed.')}})}
 else if(x=t.closest('[data-cart-q]')){const [i,d]=x.dataset.cartQ.split('|').map(Number);cartChange(i,d)}
 else if(x=t.closest('[data-cart-r]'))cartChange(+x.dataset.cartR,-10)
 else if(t.closest('[data-pd-checkout-login]'))modal(`<form class="box fm auth-box" id="pdCheckoutLoginForm"><section class="auth-visual"><span class="auth-kicker">MANTO · MEMBERS</span><h2>Good to have you back.</h2><p>Sign in for saved details and continue to checkout.</p><div class="auth-orbit"><i></i><b>M</b><i></i></div><small>Thoughtful pieces. Easy delivery.</small></section><div class="inf auth-form">${XB}<small class="auth-eyebrow">WELCOME BACK</small><h2>Sign in</h2><label>Email address<input type="email" name="email" required autocomplete="email"></label><label>Password<input type="password" name="password" required autocomplete="current-password"></label><p class="err" id="pdCheckoutLoginError" role="alert"></p><button class="ad auth-submit">Sign in and continue</button><button type="button" class="ob" data-pd-checkout-guest>Continue as guest</button></div></form>`)
 else if(t.closest('[data-pd-checkout-guest]')){if($('#pdCheckoutLoginForm'))$('#mod').classList.remove('on');checkout(true)}
 else if(x=t.closest('[data-media]')){S.media=+x.dataset.media;const m=S.mediaList[S.media],main=$('#pdMain');if(main){resetZoom();main.innerHTML=mediaHtml(m)+(m?.k==='img'?`<span class="pd-zoom-hint"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5M11 8v6M8 11h6"/></svg>Zoom</span><button type="button" class="pd-zoom-close" data-zoom-close aria-label="Close zoom">×</button>`:'')}$$('.pd-thumb').forEach((b,i)=>{b.classList.toggle('on',i===S.media);b.setAttribute('aria-pressed',String(i===S.media))})}
 else if(t.closest('[data-zoom-close]')){e.stopPropagation();resetZoom()}
 else if(t.closest('#pdMain')){const main=t.closest('#pdMain');if(!main.querySelector('.pd-img'))return;if(zoomed)resetZoom();else{zoomOrigin='50% 50%';applyZoom(true);if(e.clientX||e.clientY)zoomAt(e)}}
 else if(x=t.closest('[data-size]')){if(x.disabled)return;S.size=x.dataset.size;$$('#pdSizes button').forEach(b=>b.classList.toggle('on',b===x));const lab=x.closest('.pd-opt')?.querySelector('label span');if(lab)lab.textContent=S.size}
 else if(x=t.closest('[data-q]')){S.qty=Math.max(1,Math.min(10,S.qty+ +x.dataset.q));const q=$('#pdQty');if(q)q.textContent=S.qty}
 else if(t.closest('#pdAdd'))addToCart();
 else if(t.closest('#pdHeart'))toggleWish();
 else if(x=t.closest('[data-star]')){S.rate=+x.dataset.star;$$('.pd-ratepick button').forEach(b=>{const on=+b.dataset.star<=S.rate;b.classList.toggle('on',on);b.setAttribute('aria-checked',String(+b.dataset.star===S.rate))})}
 else if(t.closest('[data-x]')||t.id==='mod')$('#mod').classList.remove('on');
 else if(!t.closest('#dr'))closeCart();
});

document.addEventListener('submit',async e=>{
 const f=e.target;if(!f.id)return;
 if(f.id==='pdCheckoutForm'){e.preventDefault();const fd=Object.fromEntries(new FormData(f)),err=$('#pdCheckoutError'),btn=f.querySelector('button[type="submit"]');err.textContent='';btn.disabled=true;
  try{const r=await api('POST','/checkout',{address:{name:fd.name,phone:fd.phone,line:fd.line,district:fd.district,city:fd.city},payment:'cod'},null,{'Idempotency-Key':cartIdem});if(fd.save&&S.me)try{await api('POST','/addresses',{name:fd.name,phone:fd.phone,line:fd.line,district:fd.district,city:fd.city,postalCode:fd.postalCode||'',isDefault:!!fd.isDefault})}catch{}setBag(await api('GET','/cart'));closeCart();modal(`<div class="box" style="grid-template-columns:1fr;max-width:480px"><div class="inf"><h2 ${H2}>Thank you</h2><p class="x">Order ${esc(r.order)} · ${money(r.total)}. Pay cash on delivery. We will confirm your order shortly.</p><button class="ad" data-x>Keep shopping</button></div></div>`)}
  catch(er){err.textContent=er.message;btn.disabled=false}return}
 else if(f.id==='pdCheckoutLoginForm'){e.preventDefault();const fd=Object.fromEntries(new FormData(f)),err=$('#pdCheckoutLoginError'),btn=f.querySelector('button[type="submit"]');err.textContent='';btn.disabled=true;
  try{await api('POST','/auth/login',{email:fd.email,password:fd.password});await token();S.me=(await api('GET','/auth/me')).user;setBag(await api('GET','/cart'));$('#mod').classList.remove('on');checkout()}
  catch(er){err.textContent=er.message;btn.disabled=false}return}
 else if(f.id==='pdRevForm'){e.preventDefault();const err=$('#pdRevErr'),body=($('#pdRevBody')?.value||'').trim();err.textContent='';
  if(!S.rate){err.textContent='Pick a star rating first.';return}
  if(body.length<3){err.textContent='Write at least a few words.';return}
  const btn=f.querySelector('button[type=submit]');btn.disabled=true;
  try{const d=await api('POST','/products/'+encodeURIComponent(P.slug)+'/reviews',{rating:S.rate,body});P.rating=d.rating;P.stars=d.stars;P.reviews=d.reviews;S.rate=0;renderReviews();toast('Thanks — your review is published.');}
  catch(er){if(er.status===401){S.me=null;renderAuth();toast('Please sign in again to review.')}else{err.textContent=er.message;btn.disabled=false}}
 }
 else if(f.id==='pdLoginForm'){e.preventDefault();const fd=Object.fromEntries(new FormData(f)),err=$('#pdLoginErr');err.textContent='';
  const btn=f.querySelector('button[type=submit]');btn.disabled=true;
  try{await api('POST','/auth/login',{email:fd.email,password:fd.password});await refreshAfterAuth();renderAuth();toast('Signed in. You can write your review now.');document.getElementById('pdRevBody')?.focus();}
  catch(er){err.textContent=er.message;btn.disabled=false}
 }
});

document.addEventListener('pointermove',e=>{if(!zoomed)return;if(e.target.closest?.('#pdMain'))zoomAt(e)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeCart();$('#mod').classList.remove('on');if(zoomed)resetZoom()}if(e.key==='Enter'&&e.target?.id==='pm'){e.preventDefault();$('#pa2').click()}});

async function boot(){
 await token();
 let p0=null;
 try{p0=await api('GET','/products/'+encodeURIComponent(slug))}
 catch(e){root.innerHTML=`<div class="pd-empty-state"><small>Product</small><h1>${e.status===404?'Piece not found':'Could not load this piece'}</h1><p>${e.status===404?'This product may have been removed or is not available right now.':'Please check your connection and try again.'}</p><a class="pd-btn" href="/#shop">Back to the shop</a></div>`;document.title='Not found – MANTO';return}
 P=p0;
 const sizes=Array.isArray(P.sizes)?P.sizes:[];
 const gallery=[...new Set([P.image,...(Array.isArray(P.gallery)?P.gallery:[])].filter(Boolean))];
 S.mediaList=gallery.length?gallery.map(src=>({k:'img',src})).concat([{k:'front'},{k:'back'}]):[{k:'front'},{k:'back'}];S.media=0;
 S.size=(sizes.find(s=>s.inStock)||sizes[0]||{}).size||null;
 document.title=P.name+' – MANTO';
 const md=document.querySelector('meta[name="description"]');if(md)md.setAttribute('content',(P.short||P.name)+' – details, ratings and customer reviews from MANTO.');
 const [wlR,meR,cartR,setR,promoR]=await Promise.allSettled([api('GET','/wishlist'),api('GET','/auth/me'),api('GET','/cart'),api('GET','/settings'),api('GET','/coupons')]);
 if(wlR.status==='fulfilled')S.wl=new Set(wlR.value||[]);
 if(meR.status==='fulfilled')S.me=meR.value.user||null;
 if(cartR.status==='fulfilled')setBag(cartR.value,true);
 if(setR.status==='fulfilled')S.settings=setR.value;
 if(promoR.status==='fulfilled')PROMOS=promoR.value||[];
 if(PROMOS.length){const p=PROMOS[0];const pp=$('#promoPct'),pc=$('#promoCode');if(pp)pp.textContent=p.percentOff+'%';if(pc)pc.textContent=p.code}
 else $('#topbar')?.remove();
 syncHeader();initHeader();
 render();
 try{await loadRelated()}catch{}
}
boot();
