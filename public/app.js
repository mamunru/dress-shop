const esc=s=>(s+'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
// UI ids -> catalogue product codes (the server is the source of truth for name, price, stock, try-on availability)
const A={shirt:'SHIRT-001',vest:'VEST-001',trou:'TROU-001',coat:'COAT-001',knit:'KNIT-001',trou2:'TROU-002',blazer:'BLZR-001',shirt2:'SHIRT-002',trou3:'TROU-003',bomber:'BOMB-001',tee:'TEE-001',jeans:'JEAN-001',olive:'FIELD-001',navy:'OVSH-001',dress:'SLIP-001',floral:'FLORAL-001',wrap:'WRAP-001',maxi:'MAXI-001',tulle:'TULLE-001'};
const idOf=code=>Object.keys(A).find(k=>A[k]===code)||code;
// Catalogue, categories, shipping and promotions are all loaded from MySQL through the API.
let DB_CATEGORIES=[],DB_CATS=[],BANNERS=[],DEALS={featured:null,items:[]};
try{DB_CATEGORIES=await (await fetch('/api/v1/categories',{credentials:'same-origin'})).json();DB_CATS=DB_CATEGORIES.map(c=>esc(c.name))}catch{}
try{BANNERS=await (await fetch('/api/v1/banners',{credentials:'same-origin'})).json()}catch{}
try{DEALS=await (await fetch('/api/v1/deals',{credentials:'same-origin'})).json()}catch{}
let SHIP={shipDhaka:60,shipOther:120,freeShipOver:5000},PROMOS=[];
try{const s=await (await fetch('/api/v1/settings',{credentials:'same-origin'})).json();SHIP={shipDhaka:+s.shipDhaka||0,shipOther:+s.shipOther||0,freeShipOver:+s.freeShipOver||0};if(s.site){if(s.site.title)document.title=s.site.title;if(s.site.seoDescription){let m=document.querySelector('meta[name="description"]');if(!m){m=document.createElement('meta');m.name='description';document.head.appendChild(m)}m.content=s.site.seoDescription}if(s.site.seoKeywords){let m=document.querySelector('meta[name="keywords"]');if(!m){m=document.createElement('meta');m.name='keywords';document.head.appendChild(m)}m.content=s.site.seoKeywords}if(s.site.name||s.site.logo){document.querySelectorAll('.lg').forEach(el=>{if(s.site.logo){el.innerHTML=`<img src="${esc(s.site.logo)}" alt="${esc(s.site.name||'MANTO')}" style="height:34px;max-width:150px;object-fit:contain;display:block">`}else if(s.site.name){el.textContent=s.site.name}})}if(s.site.gaMeasurementId&&/^(G|UA|GT|AW)-[A-Za-z0-9-]+$/.test(s.site.gaMeasurementId)){const id=s.site.gaMeasurementId,gs=document.createElement('script');gs.async=true;gs.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);document.head.appendChild(gs);window.dataLayer=window.dataLayer||[];function gtag(){window.dataLayer.push(arguments)}gtag('js',new Date());gtag('config',id)}}}catch{}
try{PROMOS=await (await fetch('/api/v1/coupons',{credentials:'same-origin'})).json()}catch{}
const G={};
{const items=[];for(let page=1;;page++){try{const d=await (await fetch('/api/v1/products?limit=48&page='+page,{credentials:'same-origin'})).json();items.push(...(d.items||[]));if(!d.items?.length||items.length>=d.total||page>=10)break}catch{break}}
 const codeToId=Object.fromEntries(Object.entries(A).map(([i,c])=>[c,i]));
 for(const p of items){const id=codeToId[p.code]||p.code;G[id]={id,code:p.code,slug:p.slug,t:p.art.t,c:esc(p.art.c),n:esc(p.name),d:esc(p.short),p:p.price,k:esc(p.category),col:esc(p.colour||''),img:p.image?esc(p.image):'',gallery:Array.isArray(p.gallery)?p.gallery.filter(Boolean).map(esc):[],m:esc(p.composition),x:esc(p.description),tryOn:p.tryOn,sizes:p.sizes,r:p.rating||{avg:0,count:0}}}}
const TL={coat:135,shirt:84,knit:78,blazer:98,bomber:72,field:104,tee:66},SY={coat:1.95,shirt:1.6,knit:1.5,blazer:1.65,bomber:1.4,field:1.7,tee:1.5,vest:1.5},SX={coat:1.5};
function body(g){const t=g.t;let d,x='';
if(t=='vest'){d='M34 16Q50 40 66 16L72 28 70 78Q50 88 30 78L28 28Z';x='<path class="fd" d="M50 38V80" stroke="#0004"/>'}
else if(t=='pants'||t=='jeans'){const w=t=='pants'?9:0;d=`M30 8H70L${72+w} 124H54L50 42 46 124H${28-w}Z`;x='<path d="M30 14H70M50 14V42" stroke="#0004" fill="none"/>'}
else if(t=='dress'){d='M38 14L44 24H56L62 14 66 16 64 42 78 130H22L36 42 34 16Z';x='<path class="fd" d="M44 24Q50 36 56 24" stroke="#0004" fill="none"/>'}
else if(t=='mini'){d='M18 24Q50 14 82 24L90 40 78 42 74 56 84 64 94 90H6L16 64 26 56 22 42 10 40Z';x='<path class="fd" d="M20 30Q50 21 80 30M26 56H74M24 61H76" stroke="#0004" fill="none"/>'}
else if(t=='midi'){d='M36 14L50 42 64 14 72 22 84 92 74 94 68 54 70 130H30L32 54 26 94 16 92 28 22Z';x='<path class="fd" d="M36 14L62 62M31 56H69" stroke="#0004" fill="none"/>'}
else if(t=='maxi'){d='M28 22Q50 30 72 22L70 50 88 134H12L30 50Z';x='<path class="fd" d="M30 30Q50 38 70 30M30 37Q50 45 70 37M30 44Q50 52 70 44M26 92H74" stroke="#0003" fill="none"/>'}
else if(t=='tulle'){d='M34 16Q50 26 66 16L78 24 80 34 70 36 68 52 80 130H20L32 52 30 36 20 34 22 24Z';x='<path class="fd" d="M26 84H74M23 106H77" stroke="#0004" fill="none"/>'}
else{const L=TL[t];d=`M36 16Q50 24 64 16L84 26 96 92 84 96 76 52V${L}Q50 ${L+5} 24 ${L}V52L16 96 4 92 16 26Z`;
x=`<path class="fd" d="M40 17L50 34 60 17M50 34V${L}" stroke="#0005" fill="none"/>`;
if(t=='coat'||t=='blazer')x+='<path class="fd" d="M50 34L38 54 50 64" stroke="#0005" fill="none"/><circle class="fd" cx="46" cy="76" r="1.8" fill="#0007"/><circle class="fd" cx="54" cy="76" r="1.8" fill="#0007"/>'+(t=='coat'?'<circle class="fd" cx="46" cy="98" r="1.8" fill="#0007"/><circle class="fd" cx="54" cy="98" r="1.8" fill="#0007"/>':'')}
return `<path d="${d}" fill="${g.c}"/><path d="${d}" fill="url(#fo)"/><path d="${d}" fill="url(#sh)"/>${g.k=='Evening'?`<path d="${d}" fill="url(#sn)"/>`:''}${x}`}
const hg=g=>g.t=='pants'||g.t=='jeans'?'<path class="hg" d="M50 5V1M24 7H76" stroke="#8d8a93" stroke-width="2.4" fill="none" stroke-linecap="round"/>':'<path class="hg" d="M50 10V6Q50 2 54 3M50 10L14 26M50 10L86 26" stroke="#b08a56" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
const gar=(g,h=1)=>`<svg viewBox="0 0 100 140">${h?hg(g):''}<g class="bd">${body(g)}</g></svg>`;
const pic=(g,fb)=>g.img?`<img class="pi" src="${g.img}" alt="${esc(g.n)}" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">`:fb;
const catalog=Object.values(G), dresses=catalog.filter(g=>['dress','mini','midi','maxi','tulle'].includes(g.t));
const bottoms=catalog.filter(g=>g.t=='pants'||g.t=='jeans'), tops=catalog.filter(g=>!['pants','jeans','dress','mini','midi','maxi','tulle'].includes(g.t));
const LK=[];
for(const [i,g] of dresses.slice(0,4).entries())LK.push({w:'her',d:g.id,p:[g.id],r:[0],sk:i%2?'#d9a98a':'#e6bda0',hr:i%2?'#2b1d18':'#8a5a34',lg:i===0});
if(bottoms.length&&tops.length){for(let i=0;i<Math.min(4,bottoms.length,tops.length);i++){const b=bottoms[i],t=tops[(i+1)%tops.length];LK.push({w:i%2?'him':'her',p:[b.id,t.id],r:[0,1,1],sk:i%2?'#c99673':'#d9a98a',hr:'#2b1d18'})}}
let looks=LK;
const safeLooks=looks.length?looks:[...catalog.slice(0,8).map((g,i)=>({w:'her',d:g.id,p:[g.id],r:[0],sk:i%2?'#d9a98a':'#e6bda0',hr:'#2b1d18'}))];
looks=safeLooks;
const n=looks.length;
const DS={dress:2.55,mini:2.2,midi:2.6,maxi:3.1,tulle:2.55},HL={dress:130,mini:88,midi:130,maxi:134,tulle:130};
function fig(l){const D=l.d&&G[l.d],[pn,inn,out]=D?[0,0,D]:l.r.map(i=>G[l.p[i]]),sk=l.sk,
top=g=>{const sy=D?DS[g.t]:SY[g.t],sx=D?1.5:(SX[g.t]||1.36);return `<g transform="translate(${100-50*sx} ${84-16*sy}) scale(${sx} ${sy})">${body(g)}</g>`},
bare=D||out.t=='vest',sl=D?0:out.t=='vest'?inn:out,hy=bare?210:84+80*SY[sl.t],hx=bare?54:(SX[sl.t]||1.36)*40,hem=D?84+(HL[D.t]-16)*DS[D.t]:0;
return `<svg viewBox="0 0 200 520"><ellipse cx="100" cy="506" rx="62" ry="7" fill="#0002"/>${l.lg?`<path d="M76 36Q70 6 100 6 130 6 124 36L134 112Q128 130 116 118L112 70 88 70 84 118Q72 130 66 112Z" fill="${l.hr}"/><path d="M82 22Q92 10 110 14" stroke="#fff4" stroke-width="2" fill="none"/>`:''}${bare?`<path d="M64 92Q44 140 46 205M136 92Q156 140 154 205" stroke="${sk}" stroke-width="15" stroke-linecap="round" fill="none"/>`:''}<rect x="93" y="54" width="14" height="36" fill="${sk}"/>${D?`<path d="M88 ${hem-8}L83 486M112 ${hem-8}L117 486" stroke="${sk}" stroke-width="18" stroke-linecap="round"/>`:`<g transform="translate(45 ${180-8*2.72}) scale(1.1 2.72)">${body(pn)}</g>`}<ellipse cx="80" cy="494" rx="15" ry="6" fill="#1b1714"/><ellipse cx="122" cy="494" rx="15" ry="6" fill="#1b1714"/>${D?top(D):top(inn)+(out!=inn?top(out):'')}<ellipse cx="${100-hx}" cy="${hy}" rx="7" ry="9" fill="${sk}"/><ellipse cx="${100+hx}" cy="${hy}" rx="7" ry="9" fill="${sk}"/><ellipse cx="100" cy="38" rx="16" ry="21" fill="${sk}"/><ellipse cx="100" cy="38" rx="16" ry="21" fill="url(#fsh)"/><path d="M90 31Q94 29 97 31M103 31Q106 29 110 31" stroke="${l.hr}" stroke-width="1.4" fill="none"/><ellipse cx="93.5" cy="35" rx="2.2" ry="1.2" fill="#2a1d18"/><ellipse cx="106.5" cy="35" rx="2.2" ry="1.2" fill="#2a1d18"/><path d="M100 36V44Q98 46 101 46" stroke="#0003" fill="none"/><path d="M95 51Q100 54 105 51Q100 52 95 51Z" fill="${l.lg?'#b45b6a':'#8d5f52'}" stroke="${l.lg?'#b45b6a':'#8d5f52'}"/><path d="M82 30Q82 10 100 10 118 10 118 30Q108 22 100 22 90 22 82 30Z" fill="${l.hr}"/></svg>`}
function lookImage(l){const g=G[l.d]||G[l.p.find(id=>G[id]?.img)]||G[l.p[0]];return g?.img?`<img src="${g.img}" alt="${g.n}" loading="lazy">`:fig(l)}
let cur=0,bag=[],size={},sel=null;
$('#stage').innerHTML=looks.map((l,i)=>`<div class="m" data-i="${i}" style="--i:${i}">${lookImage(l)}</div>`).join('');
function place(){$$('.m').forEach(m=>{const d=(+m.dataset.i-cur+n)%n;m.className='m '+(d==0?'s0':d==1?'s1':d==n-1?'s-1':'s2');m.dataset.c=d==0?'Swipe':d==1?'Next':d==n-1?'Previous':''})}
const inBag=id=>bag.some(b=>b.id==id),sz=id=>size[id]||'M';
const sizes=id=>{const g=G[id],ss=Array.isArray(g?.sizes)&&g.sizes.length?g.sizes:['XS','S','M','L','XL'].map(s=>({size:s,inStock:true}));return `<div class="sz">${ss.map(s=>`<button data-s="${esc(s.size)}" class="${s.size==sz(id)?'on':''}" ${s.inStock?'':'disabled'}>${esc(s.size)}</button>`).join('')}</div>`};
function cols(a){const h=$('#cols'),l=looks[cur];const draw=()=>{h.innerHTML=l.p.map(id=>{const g=G[id];return `<div class="col${inBag(id)?' in':''}" data-id="${id}"><div class="pc" data-c="View"><a href="/product/${encodeURIComponent(g.slug)}" aria-label="View ${g.n}" class="pc-link">${g.img?pic(g,gar(g)):gar(g)}</a></div><h4><a href="/product/${encodeURIComponent(g.slug)}">${g.n}</a></h4><p>${g.d}</p><em>৳${(+(g.p)).toLocaleString('en-US')}</em>${sizes(id)}<button class="ad" data-c="Add">${inBag(id)?'Added':'Add'}</button></div>`}).join('');
$('#lab').innerHTML=`In this look<br>${l.p.length} ${l.p.length===1?'piece':'pieces'} · worn by ${l.w}`;$('#tot').textContent='৳'+l.p.reduce((a,id)=>a+G[id].p,0);h.classList.remove('out')};
if(a){h.classList.add('out');setTimeout(draw,380)}else draw()}
const go=k=>{cur=(cur+k+n)%n;place();cols(1)};
function ui(){$$('.col').forEach(c=>{const i=inBag(c.dataset.id);c.classList.toggle('in',i);c.querySelector('.ad').textContent=i?'Added':'Add'});
$$('.it').forEach(c=>c.classList.toggle('in',inBag(c.dataset.id)));
const da=$('#dadd');if(sel&&da){const i=inBag(sel.dataset.id);da.classList.toggle('on',i);da.textContent=i?'Added':'Add to bag'}
$('#dl').innerHTML=bag.length?bag.map((b,i)=>{const g=G[b.id];return `<div class="ln"><span class="cart-thumb">${g.img?`<img src="${g.img}" alt="${g.n}" loading="lazy">`:gar(g,0)}</span><span class="cart-item"><b>${g.n}</b><small>Size ${b.s}</small><span class="qty"><button data-q="${i}|-1">−</button><span>${b.q}</span><button data-q="${i}|1">+</button></span></span><span>৳${(+(g.p*b.q)).toLocaleString('en-US')}</span><button data-r="${i}" aria-label="Remove">×</button></div>`}).join(''):'<p>Your bag is empty.</p>';
const c=calc();$('#sm').innerHTML=`<span>Subtotal</span><span>৳${(+(c.sub)).toLocaleString('en-US')}</span><span>Discount</span><span>−৳${(+(c.disc)).toLocaleString('en-US')}</span><span>Shipping</span><span>${c.ship?'৳'+c.ship:'Free'}</span><b>Total</b><b>৳${(+(c.total)).toLocaleString('en-US')}</b>`;$('#cnt').textContent=bag.reduce((a,b)=>a+b.q,0);save()}
let flying=0,pendingFly=0;
function bagStack(){const pk=$('.pk');if(!pk)return;pk.innerHTML=bag.slice(-3).map((b,i)=>{const g=G[b.id];if(!g)return'';const a=[6,24,42][i],deg=[-9,3,10][i];return `<div style="left:${a}%;rotate:${deg}deg">${g.img?`<img src="${g.img}" alt="" loading="lazy">`:gar(g,0)}</div>`}).join('')}
function wobble(){const bg=$('#bag .bg');if(!bg||!bg.animate)return;try{bg.animate([{transform:'none'},{transform:'translateY(5px) scale(1.04,.95)'},{transform:'translateY(-4px) scale(.98,1.03)'},{transform:'none'}],{duration:520,easing:'ease-out'})}catch{}}
function land(quiet){bagStack();if(!quiet&&!flying&&!pendingFly)wobble()}
function fly(id,src){const g=G[id],bagEl=$('#bag');
 const settle=()=>{pendingFly=Math.max(0,pendingFly-1);land(true);if(!flying)wobble()};
 // measure the source at flight time (the cart request may have taken a moment / the page may have scrolled)
 const r=typeof src?.getBoundingClientRect==='function'?src.getBoundingClientRect():src;
 if(!g||!bagEl||!r){settle();return}
 const bagShown=()=>{if(bag.length)bagEl.classList.add('up')};
 if(matchMedia('(prefers-reduced-motion:reduce)').matches||!bagEl.animate){bagShown();settle();return}
 if(!r.width||!r.height||r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth){bagShown();settle();return}
 bagShown();
 // Target the cart's current position so dragging the bag also moves the animation destination.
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
 catch{done()}}
let bagPointer=null,bagDidMove=false,ignoreBagClickUntil=0;
try{const pos=JSON.parse(localStorage.getItem('manto-bag-position')||'null');if(pos&&Number.isFinite(pos.x)&&Number.isFinite(pos.y)){$('#bag').style.setProperty('--bag-x',`${Math.max(8,Math.min(92,pos.x))}%`);$('#bag').style.setProperty('--bag-y',`${Math.max(0,Math.min(70,pos.y))}%`);$('#bag').classList.add('moved')}}catch{}
$('#bag').addEventListener('pointerdown',e=>{if(!$('#bag').classList.contains('up')||e.button!==0)return;const r=$('#bag').getBoundingClientRect();bagPointer={id:e.pointerId,x:e.clientX,y:e.clientY,left:e.clientX-r.left,top:e.clientY-r.top};bagDidMove=false;$('#bag').setPointerCapture?.(e.pointerId)});
$('#bag').addEventListener('pointermove',e=>{if(!bagPointer||e.pointerId!==bagPointer.id)return;const dx=e.clientX-bagPointer.x,dy=e.clientY-bagPointer.y;if(!bagDidMove&&Math.hypot(dx,dy)<7)return;bagDidMove=true;const el=$('#bag'),x=Math.max(8,Math.min(innerWidth-8,e.clientX-bagPointer.left+el.offsetWidth/2)),maxY=Math.max(8,innerHeight-el.offsetHeight-(innerWidth<=900?72:8)),y=Math.max(8,Math.min(maxY,e.clientY-bagPointer.top));el.classList.add('moved','dragging');el.style.setProperty('--bag-x',`${x/innerWidth*100}%`);el.style.setProperty('--bag-y',`${(innerHeight-y-el.offsetHeight)/innerHeight*100}%`);e.preventDefault()});
const endBagDrag=e=>{if(!bagPointer||e.pointerId!==bagPointer.id)return;const el=$('#bag');if(bagDidMove){ignoreBagClickUntil=Date.now()+400;try{localStorage.setItem('manto-bag-position',JSON.stringify({x:parseFloat(el.style.getPropertyValue('--bag-x')),y:parseFloat(el.style.getPropertyValue('--bag-y'))}))}catch{}}el.classList.remove('dragging');bagPointer=null};
$('#bag').addEventListener('pointerup',endBagDrag);$('#bag').addEventListener('pointercancel',endBagDrag);
document.addEventListener('click',e=>{if(Date.now()<ignoreBagClickUntil&&e.target.closest?.('#bag')){e.preventDefault();e.stopImmediatePropagation()}},true);
function tog(id,svg){const g=G[id];if(!g)return;const b=bag.find(x=>x.id==id&&x.s==sz(id))||bag.find(x=>x.id==id);cartRun(async()=>{if(b){applyCart(await api('DELETE','/cart/items/'+encodeURIComponent(g.code)+'/'+b.s))}else{pendingFly++;try{applyCart(await api('POST','/cart/items',{code:g.code,size:sz(id),qty:1}))}catch(e){pendingFly=Math.max(0,pendingFly-1);throw e}setTimeout(()=>fly(id,svg),0);toast('Added to bag.')}})}
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2600)};
/* rail */
let RL=catalog.filter(g=>g.img).slice(0,16).map(g=>g.id);if(!RL.length)RL=catalog.slice(0,8).map(g=>g.id);
const SC=[1.05,1,.95,1,1,.9,.72,1],track=$('#track'),det=$('#det'),rail=$('#rail');
const railHanger=g=>{const pants=g.t=='pants'||g.t=='jeans';return `<svg class="rail-hanger${pants?' rail-pants':''}" viewBox="0 0 100 36" aria-hidden="true">${pants?'<path d="M50 22V5M24 24H76"/>':'<path d="M49 10c0-9 12-9 12 0 0 3-2 5-5 6L7 33h86L55 16"/>'}</svg>`};
track.innerHTML=RL.map((id,i)=>{const g=G[id];return `<div class="it${inBag(id)?' in':''}" data-id="${id}" data-c="Take down" style="width:${13*SC[i%SC.length]}vw"><div class="sw${g.img?' product-photo':''}">${railHanger(g)}<div class="rail-item-content">${g.img?`<img src="${g.img}" alt="${g.n}" loading="lazy">`:gar(g,0)}</div></div></div>`}).join('');
function take(it){const g=G[it.dataset.id];sel=it;it.classList.add('sel');it.dataset.c='';rail.classList.add('pick');
const r=it.getBoundingClientRect();it.style.transform=`translate(${innerWidth*.27-(r.left+r.width/2)}px,${innerHeight*.17-r.top}px) scale(1.9)`;
det.dataset.id=g.id;det.innerHTML=`<small>${g.k}</small><h2>${g.n}</h2><small>${g.d}</small><b>৳${(+(g.p)).toLocaleString('en-US')}</b><p class="x">${g.x}</p><small>${g.m}</small>${sizes(g.id)}<div class="btns"><button class="ad" id="dadd" data-c="Add"></button><a class="ob det-link" href="/product/${encodeURIComponent(g.slug)}" data-c="Details">View details</a>${g.gallery?.[1]?`<button class="ob" id="dbk" data-back="${g.gallery[1]}" data-c="Flip">See alternate</button>`:''}</div>`;
[...det.children].forEach((c,i)=>c.style.transitionDelay=(.35+i*.07)+'s');ui();requestAnimationFrame(()=>det.classList.add('on'))}
function put(){if(!sel)return;const it=sel;sel=null;it.style.transform='';it.classList.remove('sel','bk');it.dataset.c='Take down';rail.classList.remove('pick');det.classList.remove('on')}
let tx=0,v=0,dn=0,lx=0,mv=0;
rail.addEventListener('pointerdown',e=>{if(sel||e.target.closest('button,a'))return;dn=1;lx=e.clientX;mv=0;v=0});
addEventListener('pointermove',e=>{if(!dn)return;const d=e.clientX-lx;lx=e.clientX;mv+=Math.abs(d);tx+=d;v=d});
addEventListener('pointerup',()=>dn=0);
rail.addEventListener('wheel',e=>{if(!sel&&Math.abs(e.deltaX)>Math.abs(e.deltaY)){v-=e.deltaX*.12;e.preventDefault()}},{passive:false});
track.addEventListener('click',e=>{const it=e.target.closest('.it');if(it&&!sel&&mv<6)take(it)});
/* rail loop */
(function loop(t){if(!dn&&!sel){tx+=v;v*=.92}tx=Math.max(Math.min(tx,0),Math.min(0,-(track.offsetWidth-innerWidth*.85)));track.style.transform=`translateX(${tx}px)`;
$$('.it').forEach((e,i)=>e.firstChild.style.transform=e==sel?'':`rotate(${Math.sin(t/900+i*1.3)*1.4+Math.max(-16,Math.min(16,v*.9))}deg)`);requestAnimationFrame(loop)})(0);
/* clicks */
let sw=0,sx0=0;const stage=$('#stage');
stage.addEventListener('pointerdown',e=>sx0=e.clientX);
stage.addEventListener('pointerup',e=>{const d=e.clientX-sx0;if(Math.abs(d)>60){sw=1;setTimeout(()=>sw=0,60);go(d<0?1:-1)}});
document.addEventListener('click',e=>{const t=e.target;let x;
if(x=t.closest('.m')){if(sw)return;const d=(+x.dataset.i-cur+n)%n;if(d==1)go(1);else if(d==n-1)go(-1)}
else if(x=t.closest('.sz button')){const id=x.closest('[data-id]').dataset.id;size[id]=x.dataset.s;x.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b==x))}
else if(x=t.closest('.col .ad')){const c=x.closest('.col');tog(c.dataset.id,c.querySelector('.pc'))}
else if(t.closest('#dadd'))tog(sel.dataset.id,sel.querySelector('.sw'));
else if(x=t.closest('#dbk')){const back=x.dataset.side!=='back',img=sel.querySelector('.sw img');if(img){img.src=back?x.dataset.back:G[sel.dataset.id].img;x.dataset.side=back?'back':'front';x.textContent=back?'See main image':'See alternate'}}
else if(t.closest('#back'))put();
else if(t.closest('#all'))looks[cur].p.filter(id=>!inBag(id)).forEach((id,i)=>setTimeout(()=>tog(id,$(`.col[data-id=${id}] .pc`)),i*320));
else if(x=t.closest('[data-q]')){const [i,d]=x.dataset.q.split('|').map(Number),b=bag[i];if(!b)return;const g=G[b.id],key=g.code+'|'+b.s,q=Math.max(0,Math.min(10,(wantQ[key]??b.q)+d));if(q===(wantQ[key]??b.q))return;wantQ[key]=q;cartRun(async()=>{applyCart(await api('PUT','/cart/items',{code:g.code,size:b.s,qty:q}))})}
else if(x=t.closest('[data-r]')){const b=bag[+x.dataset.r];if(!b)return;const g=G[b.id];cartRun(async()=>{applyCart(await api('DELETE','/cart/items/'+encodeURIComponent(g.code)+'/'+b.s))})}
else if(t.closest('[data-x]')||t.id=='mod'){checkoutAfterAuth=false;$('#mod').classList.remove('on')}
else if(x=t.closest('[data-w]')){const id=x.dataset.w;wl.has(id)?wl.delete(id):wl.add(id);x.textContent=wl.has(id)?'♥':'♡';x.classList.toggle('on',wl.has(id));save();shop();wsync(id)}
else if(x=t.closest('[data-qa]'))add(x.dataset.qa,'M',1,ctr(x.closest('.im')));
else if(x=t.closest('[data-k]')){cat=x.dataset.k;shop()}
else if(x=t.closest('[data-l]')){clr=x.dataset.l;shop()}
else if(x=t.closest('[data-t]')){const g=G[x.dataset.t];tw=isD(g)?{d:g.id}:isP(g)?{...tw,d:0,p:g.id}:{...tw,d:0,t:g.id};tryon()}
else if(x=t.closest('[data-tm]')){tm=x.dataset.tm;const next=tm=='w'?(dresses[0]||catalog.find(g=>!isP(g))):(bottoms[0]||catalog.find(g=>!isD(g)));tw=next?(isD(next)?{d:next.id}:{p:next.id,t:(tops.find(g=>g.id!==next.id)||next).id}):{};tryon()}
else if(t.closest('#tbag')){[tw.d,tw.t,tw.p].filter(Boolean).forEach(id=>add(id,'M',1))}
else if(x=t.closest('[data-m]')){const s=$('#qy span');if(s)s.textContent=Math.max(1,Math.min(9,+s.textContent+ +x.dataset.m))}
else if(x=t.closest('.cd')){if(x.dataset.href)location.href=x.dataset.href;else pdp(x.dataset.id)}
else if(t.closest('#co'))chk();
else if(t.closest('#pa2')){const code=($('#pm')?.value||'').trim().toUpperCase();cartRun(async()=>{if(code){applyCart(await api('POST','/cart/coupon',{code}));toast('Promo code applied.')}else{applyCart(await api('DELETE','/cart/coupon'));toast('Promo code removed.')}})}
else if(t.closest('#bagBtn,#bag'))$('#dr').classList.toggle('open');
else if(!t.closest('#dr'))$('#dr').classList.remove('open')});
addEventListener('keydown',e=>{if(e.key=='Escape'){put();$('#mod').classList.remove('on');$('#dr').classList.remove('open')}if(e.key=='Enter'&&e.target?.id=='pm'){e.preventDefault();$('#pa2').click()}if(!sel&&scrollY<innerHeight/2){if(e.key=='ArrowRight')go(1);if(e.key=='ArrowLeft')go(-1)}});
new IntersectionObserver(([e])=>document.body.classList.toggle('rl',e.isIntersecting),{threshold:.55}).observe(rail);
/* shop */
let q='',cat='All',srt='f',wl=new Set(),promo='',CT=null;
const save=()=>{const w=$('#wcnt');if(w){w.textContent=wl.size||'';w.hidden=!wl.size}};

const cats=['All',...new Set([...DB_CATS.filter(c=>Object.values(G).some(g=>g.k===c)),...Object.values(G).map(g=>g.k)])];
function calc(){if(CT)return{sub:CT.subtotal,disc:CT.discount,ship:CT.shipping,total:CT.total};const sub=bag.reduce((a,b)=>a+G[b.id].p*b.q,0),ship=!sub||sub>=SHIP.freeShipOver?0:SHIP.shipDhaka;return{sub,disc:0,ship,total:sub+ship}}
const clrs=['All',...new Set(Object.values(G).map(g=>g.col).filter(Boolean))];let clr='All';
/* server-side bag: every mutation goes through /api/v1/cart and the response is the source of truth */
const cartQ=[];let cartBusy=false,wantQ={};
function applyCart(c){CT=c||{items:[],coupon:null,subtotal:0,discount:0,shipping:0,total:0,count:0};bag=(CT.items||[]).map(i=>({id:idOf(i.code),s:i.size,q:i.qty}));promo=CT.coupon?.code||'';wantQ={};const pm=$('#pm');if(pm){pm.value=promo;pm.placeholder=PROMOS.length?'Promo code (try '+esc(PROMOS[0].code)+')':'Promo code'}ui();if(!flying&&!pendingFly)land(true);$('#bag').classList.toggle('up',bag.length>0)}
async function loadCart(){try{applyCart(await api('GET','/cart'))}catch{}}
function cartRun(fn){cartQ.push(fn);if(cartBusy)return;cartBusy=true;(async()=>{while(cartQ.length){const f=cartQ.shift();try{await f()}catch(e){toast(e.message||'Something went wrong');try{applyCart(await api('GET','/cart'))}catch{}}}cartBusy=false})()}
const cAdd=(id,s,q=1,svg)=>{const g=G[id];if(!g)return;cartRun(async()=>{pendingFly++;try{applyCart(await api('POST','/cart/items',{code:g.code,size:s,qty:q}))}catch(e){pendingFly=Math.max(0,pendingFly-1);throw e}setTimeout(()=>fly(id,svg),0);toast('Added to bag.')})};
const MAN=['Outerwear','Tailoring','Denim','T-shirts','Overshirts'],TS={w:{sk:'#e2b596',hr:'#6b4226',lg:1},m:{sk:'#cf9d7a',hr:'#1f1813'}},isD=g=>g.t in DS,isP=g=>g.t=='pants'||g.t=='jeans';
function wear(id){const g=G[id],m=MAN.includes(g.k),b=m?TS.m:TS.w;if(isD(g))return{...b,d:id};if(isP(g))return{...b,p:[id,'tee','tee'],r:[0,1,2]};const pn=m?'trou3':'trou2';return g.t=='vest'?{...b,p:[pn,'shirt','vest'],r:[0,1,2]}:{...b,p:[pn,id,id],r:[0,1,2]}}
const ctr=el=>({getBoundingClientRect(){const r=el.getBoundingClientRect(),w=Math.min(r.width*.4,92),h=w*2.6,cx=r.left+r.width/2,cy=r.top+r.height/2;return{left:cx-w/2,top:cy-h/2,width:w,height:h,right:cx+w/2,bottom:cy+h/2}}});
function shop(){const L=Object.values(G).filter(g=>(cat=='All'||cat=='Wishlist'||g.k==cat)&&(cat!='Wishlist'||wl.has(g.id))&&(clr=='All'||g.col==clr)&&g.n.toLowerCase().includes(q)).sort((a,b)=>srt=='a'?a.p-b.p:srt=='d'?b.p-a.p:0);
$('#flt').innerHTML=`<div><h5>Choose a category</h5>${[...cats,'Wishlist'].map(c=>`<button data-k="${c}" class="${c==cat?'on':''}">${c}${c=='Wishlist'?' ('+wl.size+')':''}</button>`).join('')}</div><div><h5>Choose a color</h5>${clrs.map(c=>`<button data-l="${c}" class="${c==clr?'on':''}">${c}</button>`).join('')}</div>`;
$('#gd').innerHTML=L.length?L.map(g=>`<div class="cd" data-id="${g.id}" data-href="/product/${encodeURIComponent(g.slug)}" data-c="View"><div class="im">${pic(g,fig(wear(g.id)))}<button class="hr${wl.has(g.id)?' on':''}" data-w="${g.id}" aria-label="Wishlist">${wl.has(g.id)?'♥':'♡'}</button><button class="ad qa" data-qa="${g.id}">Quick add · M</button></div><h4>${g.n}</h4><small>${g.k}</small> <b>৳${(+(g.p)).toLocaleString('en-US')}</b>${g.r?.count?` <span class="card-rate" aria-label="Rated ${g.r.avg} out of 5">★ ${g.r.avg} <small>(${g.r.count})</small></span>`:''}</div>`).join(''):'<p>No pieces match. Clear the search or pick another filter.</p>'}
const tryOnProducts=catalog.filter(g=>g.tryOn),featuredTryOn=tryOnProducts[0]||null;
const tryonCta=$('#tryonCta');if(tryonCta){if(featuredTryOn){tryonCta.dataset.rt=featuredTryOn.id;tryonCta.disabled=false;tryonCta.textContent=`Try on ${featuredTryOn.n}`}else{tryonCta.disabled=true;tryonCta.textContent='Virtual try-on is not available for current products'}}
let tm='w',defaultDress=featuredTryOn&&isD(featuredTryOn)?featuredTryOn:(dresses[0]||catalog[0]),tw={d:defaultDress?.id||null};
function tl(o){const b=TS[tm];if(o.d&&G[o.d])return{...b,d:o.d};const g=G[o.p]||Object.values(G)[0];if(!g)return null;if(isD(g))return{...b,d:g.id};const t=G[o.t]?o.t:g.id;return{...b,p:[g.id,t,t],r:[0,1,2]}}
function tryon(){const ids=[tw.d,tw.t,tw.p].filter(Boolean),before=tl({}),after=tl(tw);if(!before||!after){$('#tb').textContent='Products will appear here when the catalog is available.';$('#ta').textContent='';$('#ts').innerHTML='';$('#tbag').textContent='No products available';return}$('#tb').innerHTML=fig(before);$('#ta').innerHTML=fig(after);
$('#ts').innerHTML=Object.values(G).filter(g=>tm=='w'||!isD(g)).map(g=>`<button class="th${ids.includes(g.id)?' on':''}" data-t="${g.id}" aria-label="${g.n}" data-c="Try">${g.img?pic(g,gar(g,0)):gar(g,0)}</button>`).join('');
$$('[data-tm]').forEach(b=>b.classList.toggle('on',b.dataset.tm==tm));$('#tbag').textContent='Add outfit to bag · ৳'+ids.reduce((a,id)=>a+G[id].p,0)}
function add(id,s,n,svg){cAdd(id,s,n,svg)}
function pdp(id){const g=G[id];if(g?.slug)location.href='/product/'+encodeURIComponent(g.slug)}

$('#sq').oninput=e=>{q=e.target.value.toLowerCase();shop()};$('#so').onchange=e=>{srt=e.target.value;shop()};
if(bag.length)$('#bag').classList.add('up');
/* ===== server integration: auth, wishlist sync, checkout, account, real Virtual Try-On ===== */
let csrf=null,ME=null,META=null,tp=null,pvUrl=null,idem=null,checkoutAfterAuth=false;
async function token(){csrf=(await (await fetch('/api/v1/csrf',{credentials:'same-origin'})).json()).token}
async function api(method,path,body,form,headers={}){
 const go=async()=>{if(method!=='GET'&&!csrf)await token();const h={...headers};if(csrf)h['X-CSRF-Token']=csrf;let b;if(form)b=form;else if(body){h['Content-Type']='application/json';b=JSON.stringify(body)}
  return fetch('/api/v1'+path,{method,headers:h,body:b,credentials:'same-origin'})};
 let r=await go();if(r.status===403){await token();r=await go()}
 let d=null;try{d=await r.json()}catch{}
 if(!r.ok){const e=new Error(d?.error||'Something went wrong');e.status=r.status;e.code=d?.code;throw e}return d}
const modal=h=>{$('#mod').innerHTML=h;$('#mod').classList.add('on')};
async function me(){try{ME=(await api('GET','/auth/me')).user}catch{ME=null}$('#acc .lbl').textContent=ME?'ACCOUNT':'SIGN IN';
 try{wl.clear();(await api('GET','/wishlist')).forEach(c=>{const i=idOf(c);if(G[i])wl.add(i)});save();shop()}catch{}}
const wsync=id=>{if(G[id])api(wl.has(id)?'PUT':'DELETE','/wishlist/'+G[id].code).catch(()=>{})};
const H2=`style="margin:0;font:700 34px 'Archivo Narrow',sans-serif"`,XB='<button type="button" data-x style="align-self:flex-end;font-size:18px" aria-label="Close">×</button>';
function authModal(mode='in',msg=''){const up=mode=='up';modal(`<form class="box fm auth-box" id="authf" data-mode="${mode}"><section class="auth-visual"><span class="auth-kicker">MANTO · MEMBERS</span><h2>${up?'A wardrobe that moves with you.':'Good to have you back.'}</h2><p>${up?'Create an account to keep your orders and addresses together.':'Sign in for your saved details and order history.'}</p><div class="auth-orbit"><i></i><b>M</b><i></i></div><small>Thoughtful pieces. Easy delivery.</small></section><div class="inf auth-form">${XB}<small class="auth-eyebrow">${up?'JOIN THE COMMUNITY':'WELCOME BACK'}</small><h2>${up?'Create your account':'Sign in'}</h2>${msg?`<small class="auth-message">${esc(msg)}</small>`:''}${up?'<label>Full name<input name="name" required maxlength="120" placeholder="Your name" autocomplete="name"></label>':''}<label>Email address<input name="email" type="email" required maxlength="190" placeholder="you@example.com" autocomplete="email"></label><label>Password<input name="password" type="password" required minlength="${up?10:1}" maxlength="128" placeholder="${up?'10+ characters, upper, lower and a number':'Your password'}" autocomplete="${up?'new-password':'current-password'}"></label><p class="err" id="aerr" role="alert"></p><button class="ad auth-submit">${up?'Create account':'Sign in'}</button><p class="auth-switch">${up?'Already have an account?':'New to MANTO?'} <button type="button" data-am="${up?'in':'up'}">${up?'Sign in':'Create an account'}</button></p></div></form>`)}
async function acct(){let o=[],ad=[];try{o=await api('GET','/orders')}catch{}try{ad=await api('GET','/addresses')}catch{}modal(`<div class="box" style="grid-template-columns:1fr;max-width:520px"><div class="inf">${XB}<h2 ${H2}>${esc(ME.name)}</h2><small>${esc(ME.email)}</small><h4 style="margin:14px 0 0">Orders</h4>${o.length?o.map(x=>`<div class="ln" style="grid-template-columns:1fr auto"><span>${esc(x.order_number)}<small>${esc(x.order_status)}</small></span><b>৳${(+x.total).toLocaleString()}</b></div>`).join(''):'<p>No orders yet.</p>'}<h4 style="margin:14px 0 0">Saved addresses</h4>${ad.length?ad.map(a=>`<div class="ln" style="grid-template-columns:1fr auto"><span>${esc(a.name)}<small>${esc(a.line)}, ${esc(a.city)}, ${esc(a.district)}${a.isDefault?' · Default':''}</small></span><button data-daddr="${a.id}" aria-label="Delete address" style="background:none;border:0;color:inherit;cursor:pointer;font-size:18px">×</button></div>`).join(''):'<p>No saved addresses yet.</p>'}<button class="ob" data-out>Sign out</button></div></div>`)}
async function chk(guestMode=false){if(!bag.length)return toast('Your bag is empty.');$('#dr').classList.remove('open');if(!ME&&!guestMode){modal(`<div class="box checkout-choice"><div class="auth-visual"><span class="auth-kicker">MANTO · CHECKOUT</span><h2>Your bag is ready.</h2><p>Sign in to use saved details, or continue with guest checkout.</p><div class="auth-orbit"><i></i><b> M </b><i></i></div></div><div class="inf choice-actions"><button type="button" data-checkout-login class="ad">Sign in and continue</button><button type="button" data-checkout-guest class="ob">Continue as guest</button><small>You can place a cash-on-delivery order without creating an account.</small></div></div>`);return}
 const c=calc();idem=crypto.randomUUID();let ad=[];try{ad=await api('GET','/addresses')}catch{}const a=ad[0]||{};
 modal(`<form class="box fm chk-box" id="chkf"><div class="inf">${XB}<h2 ${H2}>Checkout</h2><small>${ME?'Signed in as '+esc(ME.name):'Guest checkout · no account needed'}</small><input name="name" required maxlength="120" placeholder="Full name" value="${esc(a.name||ME?.name||'')}" autocomplete="name"><input name="phone" required placeholder="Phone (01XXXXXXXXX)" pattern="[0-9+\\- ]{6,20}" value="${esc(a.phone||'')}" autocomplete="tel"><input name="line" required minlength="5" maxlength="255" placeholder="House, road, area" value="${esc(a.line||'')}" autocomplete="street-address"><input name="district" required minlength="2" maxlength="80" placeholder="District (e.g. Dhaka)" value="${esc(a.district||'')}"><input name="city" required minlength="2" maxlength="80" placeholder="City / thana" value="${esc(a.city||'')}"><input name="postalCode" maxlength="20" placeholder="Postal code (optional)" value="${esc(a.postalCode||'')}">${ME?`<label class="cons"><input type="checkbox" name="save" ${ad.length?'':'checked'}><span>Save this address to my account for next time</span></label>`:''}<small>Payment: Cash on Delivery</small><p class="tt"><span>Estimated total</span><b>৳${c.total.toLocaleString()}</b></p><small>Final price, stock, discount and delivery fee are confirmed by the server.</small><p class="err" id="cerr" role="alert"></p><button class="ad">Place order</button></div></form>`)}
const tryMsg='AI-generated preview. Actual colour, drape, appearance, and fit may vary. This preview is not a size recommendation or fit guarantee.';
async function tryReal(id){const g=G[id];if(!g)return;if(!ME)return authModal('in','Sign in to use Virtual Try-On.');
 try{META=await api('GET','/tryon/meta')}catch(e){return toast(e.message)}tp=null;
 modal(`<div class="box" data-id="${id}" style="max-width:900px"><div class="pv" id="tpv"><label class="drop" id="drop" for="tfile" tabindex="0"><b>Your photo</b><span>Drop a JPG, PNG or WEBP (max ${META.maxMB} MB) or tap to choose</span></label></div><div class="inf">${XB}<small>Virtual try-on</small><h2 style="margin:0;font:700 34px/1 'Archivo Narrow',sans-serif">${g.n}</h2><small>৳${g.p.toLocaleString()}</small>${sizes(id)}<input id="tfile" type="file" accept="image/jpeg,image/png,image/webp" hidden><ul class="tips"><li>One person, clearly visible</li><li>Good light; full or ¾ body works best</li><li>No collages or group photos</li></ul><label class="cons"><input type="checkbox" id="tcons"><span>I agree that my photo is sent to an AI service to create this preview. It is deleted within ${META.retentionHours} hours, or sooner if I delete it. <a href="/privacy.html" target="_blank" rel="noopener">Privacy notice</a></span></label><p class="err" id="terr" role="alert"></p><div id="tact"><button class="ad" id="tgo" disabled>Generate preview</button></div><small>${META.remainingToday} previews left today. ${tryMsg}</small></div></div>`)}
const tready=()=>{const b=$('#tgo');if(b)b.disabled=!(tp&&$('#tcons')?.checked)};
function setPhoto(f){const e=$('#terr');e.textContent='';if(!f)return;
 if(!['image/jpeg','image/png','image/webp'].includes(f.type)){e.textContent='Please choose a JPG, PNG or WEBP photo.';return}
 if(f.size>10*1024*1024){e.textContent='That photo is larger than 10 MB.';return}
 tp=f;if(pvUrl)URL.revokeObjectURL(pvUrl);pvUrl=URL.createObjectURL(f);$('#tpv').innerHTML=`<img class="ph" src="${pvUrl}" alt="Preview of your photo"><label class="ob" for="tfile" style="width:auto;padding:0 14px;display:inline-grid;place-items:center;margin-top:8px">Replace photo</label>`;tready()}
async function tsubmit(){const id=$('#mod .box').dataset.id,b=$('#tgo'),e=$('#terr');b.disabled=true;e.textContent='';
 const f=new FormData();f.set('photo',tp);f.set('productId',G[id].code);f.set('size',sz(id));f.set('consent','true');f.set('consentPolicyVersion',META.consentVersion);
 try{const r=await api('POST','/tryon',null,f);tpoll(r.jobId,id)}catch(er){e.textContent=er.message;b.disabled=false}}
async function tpoll(job,id){$('#tpv').innerHTML='<div class="spin" role="status" aria-live="polite">Creating your preview…</div>';$('#tact').innerHTML='';
 for(let i=0;i<90;i++){await new Promise(r=>setTimeout(r,2000));if(!$('#tpv')||!$('#mod').classList.contains('on'))return;
  let s;try{s=await api('GET','/tryon/'+job)}catch{continue}
  if(s.status=='completed'){$('#tpv').innerHTML=`<img class="ph" src="${s.resultUrl}" alt="AI-generated preview of you wearing ${G[id].n}"><small>${tryMsg}</small>`;
   $('#tact').innerHTML=`<button class="ad" data-tbag="${id}">Add size ${esc(s.size)} to bag</button><button class="ob" data-rt="${id}" style="margin-top:6px">Try another photo</button><button class="ob" data-tdel="${job}" style="margin-top:6px">Delete my photo and preview</button>`;return}
  if(['failed','expired','deleted'].includes(s.status)){$('#tpv').innerHTML=`<div class="spin">${esc(s.message||'This preview is no longer available.')}</div>`;$('#tact').innerHTML=`<button class="ad" data-rt="${id}">Try again</button>`;return}}
 $('#tpv').innerHTML='<div class="spin">This is taking longer than usual. Please try again.</div>'}
document.addEventListener('click',async e=>{const t=e.target;let x;
 if(t.closest('#acc')){ME?acct():authModal('in')}
 else if(t.closest('[data-checkout-login]')){checkoutAfterAuth=true;authModal('in','Sign in to continue to checkout.')}
 else if(t.closest('[data-checkout-guest]')){checkoutAfterAuth=false;chk(true)}
 else if(x=t.closest('[data-am]'))authModal(x.dataset.am);
 else if(x=t.closest('[data-rt]')){const id=x.dataset.rt;tryReal(id)}
 else if(x=t.closest('[data-tbag]')){add(x.dataset.tbag,sz(x.dataset.tbag),1);$('#mod').classList.remove('on')}
 else if(x=t.closest('[data-tdel]')){try{await api('DELETE','/tryon/'+x.dataset.tdel);toast('Your photo and preview were deleted.');$('#mod').classList.remove('on')}catch(er){toast(er.message)}}
 else if(x=t.closest('[data-daddr]')){try{await api('DELETE','/addresses/'+x.dataset.daddr);toast('Address deleted.');await acct()}catch(er){toast(er.message)}}
 else if(t.closest('[data-out]')){try{await api('POST','/auth/logout')}catch{}await token();ME=null;wl.clear();save();shop();await me();await loadCart();$('#acc .lbl').textContent='SIGN IN';$('#mod').classList.remove('on');toast('Signed out.')}
 else if(t.closest('#tgo'))tsubmit()});
document.addEventListener('change',e=>{if(e.target.id=='tfile')setPhoto(e.target.files[0]);if(e.target.id=='tcons')tready()});
document.addEventListener('dragover',e=>{if(e.target.closest?.('#drop')){e.preventDefault();$('#drop').classList.add('over')}});
document.addEventListener('dragleave',e=>{if(e.target.closest?.('#drop'))$('#drop').classList.remove('over')});
document.addEventListener('drop',e=>{if(e.target.closest?.('#drop')){e.preventDefault();setPhoto(e.dataTransfer.files[0])}});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,fd=Object.fromEntries(new FormData(f));
 if(f.id=='authf'){const err=$('#aerr'),up=f.dataset.mode=='up';err.textContent='';try{await api('POST',up?'/auth/register':'/auth/login',up?{name:fd.name,email:fd.email,password:fd.password}:{email:fd.email,password:fd.password});await token();await me();await loadCart();$('#mod').classList.remove('on');toast(up?'Welcome to MANTO.':'Signed in.');if(checkoutAfterAuth){checkoutAfterAuth=false;await chk()}}catch(er){err.textContent=er.message+(er.code&&er.status==400?' ('+er.code+')':'')}}
 else if(f.id=='chkf'){const err=$('#cerr'),btn=f.querySelector('.ad');err.textContent='';btn.disabled=true;
  try{const r=await api('POST','/checkout',{address:{name:fd.name,phone:fd.phone,line:fd.line,district:fd.district,city:fd.city},payment:'cod'},null,{'Idempotency-Key':idem});
   if(fd.save&&ME){try{await api('POST','/addresses',{name:fd.name,phone:fd.phone,line:fd.line,district:fd.district,city:fd.city,postalCode:fd.postalCode||'',isDefault:!!fd.isDefault})}catch{}}
   await loadCart();$('#bag').classList.remove('up');modal(`<div class="box" style="grid-template-columns:1fr;max-width:480px"><div class="inf"><h2 ${H2}>Thank you</h2><p class="x">Order ${esc(r.order)} · ৳${(+r.total).toLocaleString()}. Pay cash on delivery. We will confirm your order shortly.</p><button class="ad" data-x>Keep shopping</button></div></div>`)}
  catch(er){err.textContent=er.message;btn.disabled=false;if(er.status==401){ME=null;authModal('in','Your session expired. Please sign in again.')}}}
 else if(f.id=='nlf'){try{await api('POST','/newsletter',{email:fd.email});f.reset();toast('Thanks, you are on the list.')}catch(er){toast(er.message)}}});
await token();await me();await loadCart();
/* ===== storefront (Nest-style layout): header, hero, categories, banners, deals, footer ===== */
const hd=$('#hd'),mnav=$('#mnav'),burger=$('#burger'),RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const catList=[...new Set(Object.values(G).map(g=>g.k))],ccount=c=>Object.values(G).filter(g=>g.k===c).length,firstOf=c=>Object.values(G).find(g=>g.k===c);
const money=n=>'৳'+(+(n||0)).toLocaleString('en-US');
if(PROMOS.length){const p=PROMOS[0];$('#promoPct').textContent=p.percentOff+'%';$('#promoCode').textContent=p.code;$('#dealCodeTxt').innerHTML=`Use code <b>${esc(p.code)}</b> for ${p.percentOff}% off at checkout`}
else{$('#topbar')?.remove();$('#dealCodeTxt').textContent=''}
$$('[data-freeship]').forEach(s=>s.textContent=money(SHIP.freeShipOver));
$('#hcat').innerHTML='<option value="All">All categories</option>'+catList.map(c=>`<option>${c}</option>`).join('');
$('#bcm').innerHTML=catList.map(c=>`<a href="#shop" data-k="${c}" data-go="shop"><span class="th2">${gar(firstOf(c),0)}</span>${c}<small>${ccount(c)}</small></a>`).join('');
$('#fcats').innerHTML=catList.slice(0,7).map(c=>`<a href="#shop" data-k="${c}" data-go="shop">${c}</a>`).join('');
mnav.innerHTML=`<div class="big"><a href="#home" data-go="home">Home</a><a href="#shop" data-k="All" data-go="shop">Shop</a><a href="#look" data-go="look">Lookbook</a><a href="#rail" data-go="rail">The Rail</a><a href="#try" data-go="try">Try on</a></div><div><h5>Shop by category</h5><div class="cats2 cats">${catList.map(c=>`<a href="#shop" data-k="${c}" data-go="shop">${c}</a>`).join('')}</div></div><div class="cats"><a href="#" id="msearch">Search</a><a href="#" id="mwish">Wishlist</a></div>`;
const navClose=()=>{mnav.hidden=true;document.body.classList.remove('nav');burger.setAttribute('aria-expanded','false');burger.setAttribute('aria-label','Open menu')};
burger.addEventListener('click',()=>{const o=mnav.hidden;mnav.hidden=!o;document.body.classList.toggle('nav',o);burger.setAttribute('aria-expanded',String(o));burger.setAttribute('aria-label',o?'Close menu':'Open menu')});
/* hero slider (uses active DB banners with images when available, auto-slides across multiple banners) */
const art=o=>`<div class="fgr">${fig(o.d?{...TS.w,d:o.d}:wear(o.id))}</div>`;
const dressMin=Math.min(...Object.values(G).filter(isD).map(g=>g.p),Infinity),fromDress=isFinite(dressMin)?money(dressMin):'';
let HERO=[
 {k:'New in',h:'Summer dresses,<br>made to move',p:`Light viscose, smocked waists and ruffle hems.${fromDress?' From '+fromDress+',':''} with cash on delivery.`,cta:'Shop dresses',go:'Dresses',bg:'linear-gradient(120deg,#f4e4e8,#f7eee4)',l:[{d:'floral'},{d:'wrap'}]},
 {k:'Try before you buy',h:'See it on you<br>with AI try-on',p:'Upload a photo, give consent and preview the Floral Summer Dress. Your photo is deleted after 24 hours.',cta:'Try it on',rt:'floral',bg:'linear-gradient(120deg,#e6e9f4,#e8f1ef)',l:[{d:'floral'}]},
 {k:'Outerwear',h:'Coats that carry<br>the winter',p:'Brushed wool, waxed cotton and suede, built for long evenings and cold mornings.',cta:'Shop outerwear',go:'Outerwear',bg:'linear-gradient(120deg,#efe3d6,#e5e2ee)',l:[{id:'coat'},{id:'bomber'}]}].filter(h=>h.l.every(o=>o.d?G[o.d]:G[o.id]));
if(!HERO.length&&Object.values(G)[0]){const g=Object.values(G)[0];HERO=[{k:'New arrivals',h:'New pieces,<br>ready to wear',p:'Browse the full collection, with cash on delivery across Bangladesh.',cta:'Shop products',go:'All',bg:'linear-gradient(120deg,#f4e4e8,#f7eee4)',l:[{d:g.id}]}]}
const heroCount=BANNERS.length?BANNERS.length:HERO.length;
const safeLink=u=>{const s=String(u||'').trim();return /^(#[-a-zA-Z0-9_]*|\/[A-Za-z0-9_./?#=&-]*|https:\/\/[^\s"'<>]+)$/.test(s)?s:'#shop'};
if(BANNERS.length){
 $('#slides').innerHTML=BANNERS.map((b,i)=>{const img=b.image_url?`<img class="slide-bg" src="${esc(b.image_url)}" alt="${esc(b.title)}" loading="${i?'lazy':'eager'}">`:'';const href=safeLink(b.link_url);const isHash=href.startsWith('#');return `<article class="slide slide-banner${b.image_url?' has-photo':''}${i?'':' on'}" style="${b.image_url?'':'background:linear-gradient(120deg,#232127,#3f3944)'}" aria-roledescription="slide" aria-label="${i+1} of ${BANNERS.length}">${img}<div class="st"><small>Featured</small><h1>${esc(b.title)}</h1>${b.subtitle?`<p>${esc(b.subtitle)}</p>`:''}<a class="btn2" href="${esc(href)}"${isHash&&href.length>1?` data-go="${esc(href.slice(1))}"`:''}>Shop now →</a></div></article>`}).join('');
}else{
 $('#slides').innerHTML=HERO.map((h,i)=>`<article class="slide${i?'':' on'}" style="background:${h.bg}" aria-roledescription="slide" aria-label="${i+1} of ${HERO.length}"><div class="st"><small>${h.k}</small><h1>${h.h}</h1><p>${h.p}</p>${h.rt?`<button class="btn2" data-rt="${h.rt}">${h.cta} →</button>`:`<a class="btn2" href="#shop" data-k="${h.go}" data-go="shop">${h.cta} →</a>`}</div><div class="sa"><i class="orb"></i>${h.l.map((o,j)=>art(o).replace('class="fgr"',`class="fgr f${j}"`)).join('')}</div></article>`).join('');
}
$('#dots').innerHTML=heroCount>1?Array.from({length:heroCount},(_,i)=>`<button data-hs="${i}" aria-label="Go to slide ${i+1}"></button>`).join(''):'';
$('#hprev').hidden=heroCount<2;$('#hnext').hidden=heroCount<2;
let hi=0,ht;const slides=$$('.slide');
const hgo=i=>{if(!slides.length)return;hi=(i+slides.length)%slides.length;slides.forEach((s,j)=>{s.classList.toggle('on',j==hi);s.setAttribute('aria-hidden',j!=hi)});$$('#dots button').forEach((b,j)=>b.classList.toggle('on',j==hi))};hgo(0);
const hplay=()=>{clearInterval(ht);if(slides.length>1)ht=setInterval(()=>!document.hidden&&hgo(hi+1),3000)};hplay();
$('#home').addEventListener('mouseenter',()=>clearInterval(ht));$('#home').addEventListener('mouseleave',hplay);$('#home').addEventListener('focusin',()=>clearInterval(ht));$('#home').addEventListener('focusout',hplay);
/* categories carousel */
$('#cats').innerHTML=catList.map((c,i)=>{const cat=DB_CATEGORIES.find(x=>x.name===c);return `<a class="ct" href="#shop" data-k="${c}" data-go="shop" style="--i:${i};--h:${(i*47+10)%360}"><span class="cf">${cat?.image_url?`<img src="${esc(cat.image_url)}" alt="" loading="lazy">`:fig(wear(firstOf(c).id))}</span><b>${c}</b><small>${ccount(c)} ${ccount(c)>1?'items':'item'}</small></a>`}).join('');
/* best sells + deals */
const card=g=>`<div class="cd" data-id="${g.id}" data-href="/product/${encodeURIComponent(g.slug)}" data-c="View"><div class="im">${pic(g,fig(wear(g.id)))}<button class="hr${wl.has(g.id)?' on':''}" data-w="${g.id}" aria-label="Wishlist">${wl.has(g.id)?'♥':'♡'}</button>${g.tryOn?'<span class="bdg">Try-on</span>':''}<button class="ad qa" data-qa="${g.id}">Quick add · M</button></div><h4>${g.n}</h4><small>${g.k}</small> <b>${money(g.p)}</b>${g.r?.count?` <span class="card-rate" aria-label="Rated ${g.r.avg} out of 5">★ ${g.r.avg} <small>(${g.r.count})</small></span>`:''}</div>`;
const ALL=Object.values(G),BEST={Featured:()=>ALL.slice(0,5),New:()=>ALL.slice(-5).reverse(),Dresses:()=>ALL.filter(isD).slice(0,5)};
function rbest(t){$('#tabs').innerHTML=Object.keys(BEST).map(k=>`<button data-tab="${k}" class="${k==t?'on':''}">${k}</button>`).join('');$('#best').innerHTML=BEST[t]().map(card).join('')}rbest('Featured');
const dealG=p=>{if(!p)return null;const id=idOf(p.code);if(G[id])return G[id];const g={id,code:p.code,slug:p.slug,t:p.art.t,c:esc(p.art.c),n:esc(p.name),d:esc(p.short),p:p.price,k:esc(p.category),col:esc(p.colour||''),img:p.image?esc(p.image):'',gallery:Array.isArray(p.gallery)?p.gallery.filter(Boolean).map(esc):[],m:esc(p.composition),x:esc(p.description),tryOn:p.tryOn,sizes:p.sizes,r:p.rating||{avg:0,count:0}};G[id]=g;return g};
const dealFeatured=dealG(DEALS.featured),dealList=(DEALS.items||[]).map(dealG).filter(Boolean);
const big=dealFeatured||G.floral||ALL[0];
const dealCards=(dealList.length?dealList:[G.wrap,G.maxi]).filter(Boolean).filter(g=>g.id!==big.id);
$('#dealsg').innerHTML=`<div class="dbig"><div class="dbig-body"><small>Deal of the day</small><h3>${big.n}</h3><p>${money(big.p)} · size M in stock.${PROMOS[0]?' Add code '+esc(PROMOS[0].code)+' at checkout.':''}</p><small>Hurry up, offer ends in:</small><div id="cd"><div><b>00</b><small>Hours</small></div><div><b>00</b><small>Mins</small></div><div><b>00</b><small>Secs</small></div></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn2" data-pdp="${big.id}">Shop now</button>${big.tryOn?`<button class="btn2" data-rt="${big.id}">Try it on</button>`:''}</div></div>${big.img?`<div class="dbig-img"><img src="${big.img}" alt="${big.n}" loading="lazy"></div>`:art(isD(big)?{d:big.id}:{id:big.id})}</div>${dealCards.map(card).join('')}`;
const tick=()=>{const n=new Date(),e=new Date(n);e.setHours(24,0,0,0);const s=Math.max(0,Math.floor((e-n)/1e3)),v=[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0'));$$('#cd b').forEach((b,i)=>{if(b.textContent!==v[i]){b.textContent=v[i];b.classList.remove('tk');void b.offsetWidth;b.classList.add('tk')}})};tick();setInterval(tick,1000);
/* section highlighting in the nav */
['home','shop','look','rail','try','deals','contact'].forEach(id=>{const sc=document.getElementById(id);sc&&new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)$$('.pnav a[data-s]').forEach(a=>a.dataset.s===id?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))}),{rootMargin:'-45% 0px -50% 0px'}).observe(sc)});
/* search + wishlist modals */
function searchModal(){modal(`<div class="box" style="grid-template-columns:1fr;max-width:560px;align-content:start"><div class="inf">${XB}<input id="sin" type="search" placeholder="Search dresses, coats, trousers…" autocomplete="off" aria-label="Search products"><div id="sres" role="list"></div></div></div>`);
 const r=()=>{const v=$('#sin').value.toLowerCase().trim();$('#sres').innerHTML=ALL.filter(g=>!v||g.n.toLowerCase().includes(v)||g.k.toLowerCase().includes(v)).slice(0,8).map(g=>`<button class="sr" role="listitem" data-pdp="${g.id}"><span>${g.n}<small>${g.k}</small></span><b>${money(g.p)}</b></button>`).join('')||'<p>No matches.</p>'};$('#sin').oninput=r;r();$('#sin').focus()}
function wishModal(){const l=[...wl].filter(i=>G[i]);modal(`<div class="box" style="grid-template-columns:1fr;max-width:560px;align-content:start"><div class="inf">${XB}<h2 ${H2}>Wishlist</h2>${l.length?l.map(i=>`<button class="sr" data-pdp="${i}"><span>${G[i].n}<small>${G[i].k}</small></span><b>${money(G[i].p)}</b></button>`).join(''):'<p>Nothing saved yet. Tap the heart on any piece.</p>'}${ME?'':'<small>Sign in to keep your wishlist on every device.</small>'}</div></div>`)}
const bc=$('.bc'),bcClose=()=>{bc.classList.remove('open');$('#bcb').setAttribute('aria-expanded','false')};
document.addEventListener('submit',e=>{if(e.target.id=='hsf'){const c=$('#hcat').value;cat=c==='All'?'All':c;q=$('#hsq').value.toLowerCase().trim();$('#sq').value=$('#hsq').value;shop();document.getElementById('shop').scrollIntoView({behavior:RM?'auto':'smooth'})}});
document.addEventListener('click',e=>{const t=e.target;let x;
 if(!t.closest('.bc'))bcClose();
 if(t.closest('#bcb')){const o=!bc.classList.contains('open');bc.classList.toggle('open',o);$('#bcb').setAttribute('aria-expanded',String(o))}
 else if(x=t.closest('[data-go]')){e.preventDefault();navClose();bcClose();document.activeElement?.blur?.();document.getElementById(x.dataset.go)?.scrollIntoView({behavior:RM?'auto':'smooth'})}
 else if(x=t.closest('#mnav a[href="#"]')){e.preventDefault();navClose();x.id=='msearch'?searchModal():wishModal()}
 else if(x=t.closest('[data-hs]'))hgo(+x.dataset.hs);
 else if(t.closest('#hprev'))hgo(hi-1);else if(t.closest('#hnext'))hgo(hi+1);
 else if(t.closest('#cprev'))$('#cats').scrollBy({left:-340,behavior:'smooth'});else if(t.closest('#cnext'))$('#cats').scrollBy({left:340,behavior:'smooth'});
 else if(x=t.closest('[data-tab]'))rbest(x.dataset.tab);
 else if(t.closest('#wbtn'))wishModal();
 else if(t.closest('#msrch'))searchModal();
 else if(t.closest('#mbag'))$('#dr').classList.toggle('open');
 else if(t.closest('#macc'))$('#acc').click();
 else if(t.closest('#ckb')){try{localStorage.mc='1'}catch{}$('#ck').hidden=true}
 else if(x=t.closest('[data-pdp]'))pdp(x.dataset.pdp)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){navClose();bcClose()}if(e.key==='/'&&!/input|textarea|select/i.test(document.activeElement.tagName)){e.preventDefault();$('#hsq').focus()}});
try{if(!localStorage.mc)$('#ck').hidden=false}catch{$('#ck').hidden=false}
save();
place();cols(0);shop();tryon();ui();land(true);
