import React,{useEffect,useState,useCallback} from 'react';
import {WixDesignSystemProvider,SidebarNext,SidebarItemNext,Page,Layout,Cell,Card,Table,TableToolbar,Input,NumberInput,InputArea,FormField,Dropdown,ToggleSwitch,Button,Badge,Text,Box,Modal,CustomModalLayout,Loader,FloatingNotification} from '@wix/design-system';
import {api,token,BDT,when} from './api.js';

const Icon=({children})=><span aria-hidden="true" style={{width:18,display:'inline-flex',justifyContent:'center'}}>{children}</span>;
const Dashboard=()=> <Icon>▦</Icon>,Order=()=> <Icon>▤</Icon>,OrderAdd=()=> <Icon>＋</Icon>,Coupon=()=> <Icon>％</Icon>,Settings=()=> <Icon>⚙</Icon>,PhotoCamera=()=> <Icon>◉</Icon>,LockLocked=()=> <Icon>▣</Icon>,UserBlock=()=> <Icon>♙</Icon>;
const NAV=[['dash','Dashboard',<Dashboard/>],['products','Products',<OrderAdd/>],['categories','Categories',<OrderAdd/>],['banners','Banners',<PhotoCamera/>,['owner','manager','content_manager']],['deals','Deals of the day',<Coupon/>,['owner','manager','content_manager']],['inventory','Inventory',<Settings/>],['orders','Orders',<Order/>],['customers','Customers',<UserBlock/>],['accounts','Accounts',<Coupon/>,['owner','manager','finance_manager']],['reports','Reports',<Settings/>,['owner','manager']],['tryon','Try-On & settings',<PhotoCamera/>],['coupons','Coupons',<Coupon/>],['site','Site settings',<Settings/>,['owner','manager']],['admins','Admins',<LockLocked/>,'owner'],['audit','Audit log',<Settings/>,'owner']];
const skin=s=>({active:'success',completed:'success',delivered:'success',paid:'success',failed:'danger',cancelled:'danger',disabled:'danger',refunded:'warning',shipped:'standard',confirmed:'standard',processing:'standard',queued:'neutral'}[s]||'neutral');
const asArray=v=>{if(Array.isArray(v))return v;if(typeof v==='string')try{const x=JSON.parse(v);return Array.isArray(x)?x:[]}catch{}return[]};
const Stat=({title,value,sub})=><Card><Card.Content><Box direction="vertical" gap="SP1"><Text size="small" secondary>{title}</Text><Text size="medium" weight="bold">{value}</Text>{sub&&<Text size="tiny" secondary>{sub}</Text>}</Box></Card.Content></Card>;
const B=({s})=><Badge skin={skin(s)} size="small">{s}</Badge>;
function useLoad(fn,deps){const [d,setD]=useState(null),[e,setE]=useState(''),[n,setN]=useState(0);useEffect(()=>{let ok=true;setD(null);setE('');fn().then(x=>ok&&setD(x)).catch(x=>ok&&setE(x.message));return()=>{ok=false}},[n,...deps]);return [d,e,()=>setN(v=>v+1)]}
const Wait=({d,e,children})=>e?<Text skin="error">{e}</Text>:d===null?<Box padding="SP6" align="center"><Loader size="small"/></Box>:children;

function Login({onIn}){const [f,setF]=useState({email:'',password:''}),[err,setErr]=useState(''),[busy,setBusy]=useState(false);
 const go=async()=>{setBusy(true);setErr('');try{const r=await api('POST','/login',f);await token();onIn(r.admin)}catch(e){setErr(e.message)}setBusy(false)};
 return <Box height="100vh" align="center" verticalAlign="middle" backgroundColor="D80"><Box width="380px" direction="vertical" gap="SP4" padding="SP6" backgroundColor="D80" border="1px solid #dfe5eb" borderRadius="8px" className="login">
  <Text size="medium" weight="bold">MANTO Admin</Text>
  <FormField label="Email"><Input type="email" value={f.email} onChange={e=>setF({...f,email:e.target.value})} onEnterPressed={go}/></FormField>
  <FormField label="Password"><Input type="password" value={f.password} onChange={e=>setF({...f,password:e.target.value})} onEnterPressed={go}/></FormField>
  {err&&<Text skin="error" size="small">{err}</Text>}<Button onClick={go} disabled={busy}>Sign in</Button></Box></Box>}

const pillClass=s=>({delivered:'ad-pill-green',completed:'ad-pill-green',paid:'ad-pill-green',cancelled:'ad-pill-red',failed:'ad-pill-red',returned:'ad-pill-amber',refunded:'ad-pill-amber',placed:'ad-pill-amber',pending:'ad-pill-amber',confirmed:'ad-pill-blue',processing:'ad-pill-blue',packed:'ad-pill-blue',shipped:'ad-pill-blue'}[s]||'ad-pill-gray');
const shortAgo=d=>{if(!d)return'';const mins=Math.max(1,Math.floor((Date.now()-new Date(d).getTime())/60000));if(mins<60)return`${mins}m ago`;const hrs=Math.floor(mins/60);if(hrs<24)return`${hrs}h ago`;return`${Math.floor(hrs/24)}d ago`};
function RevenueChart({series}){
 const rows=Array.isArray(series)?series:[];
 const W=760,H=200,PL=48,PR=16,PT=16,PB=28,cw=W-PL-PR,ch=H-PT-PB;
 const maxRev=Math.max(100,...rows.map(r=>+r.rev||0));
 const step=rows.length>1?cw/(rows.length-1):0;
 const pts=rows.map((r,i)=>({x:PL+(rows.length>1?i*step:cw/2),y:PT+ch-((+r.rev||0)/maxRev)*ch,rev:+r.rev||0,n:+r.n||0,d:String(r.d).slice(5,10)}));
 const lineD=pts.map((p,i)=>`${i?'L':'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
 const areaD=pts.length?`${lineD} L${pts[pts.length-1].x.toFixed(1)},${PT+ch} L${pts[0].x.toFixed(1)},${PT+ch} Z`:'';
 return <div className="ad-chart-wrap"><svg className="ad-chart-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
  <defs><linearGradient id="revArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3b82f6" stopOpacity="0.28"/><stop offset="100%" stopColor="#3b82f6" stopOpacity="0.02"/></linearGradient></defs>
  {[0,0.25,0.5,0.75,1].map(t=>{const y=PT+ch-t*ch;return <g key={t}><line x1={PL} y1={y} x2={W-PR} y2={y} stroke="#f1f5f9" strokeWidth="1"/><text x={PL-8} y={y+4} textAnchor="end" fontSize="10" fill="#9ca3af">{Math.round(maxRev*t).toLocaleString()}</text></g>})}
  {areaD&&<path d={areaD} fill="url(#revArea)"/>}
  {lineD&&<path d={lineD} fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>}
  {pts.map((p,i)=><g key={i}><circle cx={p.x} cy={p.y} r="3.5" fill="#2563eb"><title>{p.d}: {BDT(p.rev)} ({p.n} orders)</title></circle>{(pts.length<=8||i%2===0||i===pts.length-1)&&<text x={p.x} y={H-8} textAnchor="middle" fontSize="10" fill="#9ca3af">{p.d}</text>}</g>)}
  {!pts.length&&<text x={W/2} y={H/2} textAnchor="middle" fontSize="12" fill="#9ca3af">No order activity in the last 14 days</text>}
 </svg></div>;
}
function Dash({onNav}){
 const [d,e]=useLoad(()=>api('GET','/dashboard'),[]),[orderTab,setOrderTab]=useState('all');
 return <Wait d={d} e={e}>{d&&<div className="ad-dash">
  <div className="ad-kpi-grid">
   <div className="ad-kpi-card"><div className="ad-kpi-icon" style={{background:'#dcfce7',color:'#15803d'}}>৳</div><div className="ad-kpi-body"><div className="ad-kpi-label">Revenue (30d)</div><div className="ad-kpi-value">{BDT(d.orders30.rev)}</div><div className="ad-kpi-sub">{d.orders30.n} orders · {BDT(d.todaySales.rev)} today</div></div></div>
   <div className="ad-kpi-card"><div className="ad-kpi-icon" style={{background:'#dbeafe',color:'#1d4ed8'}}>▤</div><div className="ad-kpi-body"><div className="ad-kpi-label">Orders</div><div className="ad-kpi-value">{d.ordersSummary?.total??d.orders30.n}</div><div className="ad-kpi-sub">{d.pendingOrders} need attention</div></div></div>
   <div className="ad-kpi-card"><div className="ad-kpi-icon" style={{background:'#f3e8ff',color:'#7e22ce'}}>◈</div><div className="ad-kpi-body"><div className="ad-kpi-label">Products</div><div className="ad-kpi-value">{d.productsSummary?.total??0}</div><div className="ad-kpi-sub">{d.productsSummary?.outOfStock??0} out of stock</div></div></div>
   <div className="ad-kpi-card"><div className="ad-kpi-icon" style={{background:'#e0f2fe',color:'#0369a1'}}>♙</div><div className="ad-kpi-body"><div className="ad-kpi-label">Customers</div><div className="ad-kpi-value">{d.totalCustomers??0}</div><div className="ad-kpi-sub">+{d.newCustomers7d} in last 7 days</div></div></div>
   <div className="ad-kpi-card"><div className="ad-kpi-icon" style={{background:'#fef3c7',color:'#b45309'}}>★</div><div className="ad-kpi-body"><div className="ad-kpi-label">Reviews</div><div className="ad-kpi-value">{d.reviews?.count??0}</div><div className="ad-kpi-sub">Average rating {d.reviews?.avg||0} ★</div></div></div>
   <div className="ad-kpi-card"><div className="ad-kpi-icon" style={{background:'#dcfce7',color:'#166534'}}>⇄</div><div className="ad-kpi-body"><div className="ad-kpi-label">Net Profit (30d)</div><div className="ad-kpi-value">{BDT(d.accounts30?.net??d.orders30.rev)}</div><div className="ad-kpi-sub">Expenses: {BDT(d.accounts30?.expense??0)}</div></div></div>
   <div className="ad-kpi-card"><div className="ad-kpi-icon" style={{background:'#ffe4e6',color:'#be123c'}}>◉</div><div className="ad-kpi-body"><div className="ad-kpi-label">Try-On Jobs (30d)</div><div className="ad-kpi-value">{d.tryon.total}</div><div className="ad-kpi-sub">{d.tryon.failed} failed · {d.tryon.provider}</div></div></div>
   <div className="ad-kpi-card"><div className="ad-kpi-icon" style={{background:'#ecfdf5',color:'#047857'}}>✉</div><div className="ad-kpi-body"><div className="ad-kpi-label">Subscribers</div><div className="ad-kpi-value">{d.subscribers??0}</div><div className="ad-kpi-sub">Newsletter sign-ups</div></div></div>
  </div>
  <div className="ad-card">
   <div className="ad-card-head"><h3 className="ad-card-title">Sales Analytics</h3><span style={{fontSize:12,color:'#6b7280'}}>Last 14 days</span></div>
   <div className="ad-card-body">
    <RevenueChart series={d.series}/>
    <div className="ad-stat-strip">
     <div className="ad-strip-item"><div className="ad-strip-icon" style={{background:'#ec4899'}}>▤</div><div><div className="ad-strip-lbl">Orders (24h)</div><div className="ad-strip-val">{d.orders24h.n}</div></div></div>
     <div className="ad-strip-item"><div className="ad-strip-icon" style={{background:'#22c55e'}}>৳</div><div><div className="ad-strip-lbl">Today Sales</div><div className="ad-strip-val">{BDT(d.todaySales.rev)}</div></div></div>
     <div className="ad-strip-item"><div className="ad-strip-icon" style={{background:'#3b82f6'}}>⇄</div><div><div className="ad-strip-lbl">Other Income</div><div className="ad-strip-val">{BDT(d.accounts30?.income??0)}</div></div></div>
     <div className="ad-strip-item"><div className="ad-strip-icon" style={{background:'#f59e0b'}}>−</div><div><div className="ad-strip-lbl">Expenses (30d)</div><div className="ad-strip-val">{BDT(d.accounts30?.expense??0)}</div></div></div>
    </div>
   </div>
  </div>
  <div className="ad-grid-2">
   <div className="ad-card">
    <div className="ad-card-head"><h3 className="ad-card-title">Recent Orders</h3><button type="button" className="ad-link-btn" onClick={()=>onNav('orders')}>View all →</button></div>
    <div className="ad-tabs">
     <button type="button" className={`ad-tab${orderTab==='all'?' active':''}`} onClick={()=>setOrderTab('all')}>All</button>
     <button type="button" className={`ad-tab${orderTab==='todo'?' active':''}`} onClick={()=>setOrderTab('todo')}>To process <span className="ad-tab-count">{d.pendingOrders}</span></button>
    </div>
    <div className="ad-row-list">
     {(()=>{const list=(d.recentOrders||[]).filter(o=>orderTab==='all'||['placed','confirmed','processing','packed'].includes(o.order_status));return list.length?list.map(o=><div key={o.id} className="ad-row"><div className="ad-row-left"><div className="ad-row-avatar">{initials(o.ship_name)}</div><div style={{minWidth:0}}><div className="ad-row-name">{o.ship_name} <span style={{fontWeight:400,color:'#6b7280',fontSize:11.5}}>#{o.order_number}</span></div><div className="ad-row-meta">{shortAgo(o.created_at)}</div></div></div><div className="ad-row-right"><div className="ad-row-amount">{BDT(o.total)}</div><span className={`ad-pill ${pillClass(o.order_status)}`}>{o.order_status}</span></div></div>):<div className="ad-empty"><b>No orders found</b>Orders will appear here as soon as customers check out.</div>})()}
    </div>
   </div>
   <div style={{display:'flex',flexDirection:'column',gap:18}}>
    <div className="ad-card">
     <div className="ad-card-head"><h3 className="ad-card-title">Store Overview</h3><button type="button" className="ad-link-btn" onClick={()=>onNav('accounts')}>Accounts →</button></div>
     <div className="ad-card-body" style={{paddingBottom:12}}><div style={{fontSize:12,color:'#6b7280'}}>Revenue this month</div><div style={{fontSize:24,fontWeight:800,marginTop:2}}>{BDT(d.orders30.rev)}</div></div>
     <div className="ad-overview-row"><span>Orders processing</span><b>{d.ordersSummary?.processing??0}</b></div>
     <div className="ad-overview-row"><span>Orders completed</span><b>{d.ordersSummary?.completed??0}</b></div>
     <div className="ad-overview-row"><span>Products running low on stock</span><b>{d.productsSummary?.lowStock??0}</b></div>
     <div className="ad-overview-row"><span>Products out of stock</span><b>{d.productsSummary?.outOfStock??0}</b></div>
    </div>
    <div className="ad-card">
     <div className="ad-card-head"><h3 className="ad-card-title">Top Selling Products</h3><button type="button" className="ad-link-btn" onClick={()=>onNav('products')}>View all →</button></div>
     {d.best?.length?<div className="ad-card-body">{(()=>{const maxQ=Math.max(1,...d.best.map(b=>+b.qty||0));return d.best.map((b,i)=><div key={b.name} style={{marginBottom:i<d.best.length-1?12:0}}><div style={{display:'flex',justifyContent:'space-between',fontSize:13}}><span style={{fontWeight:500}}>#{i+1} {b.name}</span><b>{b.qty} sold</b></div><div className="ad-bar-bg"><div className="ad-bar-fill" style={{width:`${Math.round((+b.qty/maxQ)*100)}%`}}/></div></div>)})()}</div>:<div className="ad-empty"><b>No sales in the last 30 days</b>Best sellers will show here once orders come in.</div>}
    </div>
   </div>
  </div>
  <div className="ad-grid-2">
   <div className="ad-card">
    <div className="ad-card-head"><h3 className="ad-card-title">Low Stock Alerts</h3><button type="button" className="ad-link-btn" onClick={()=>onNav('inventory')}>Inventory →</button></div>
    <div className="ad-row-list">
     {d.low?.length?d.low.map(l=><div key={l.name+l.size} className="ad-row"><div className="ad-row-name">{l.name} <span style={{color:'#6b7280',fontWeight:400}}>· Size {l.size}</span></div><span className="ad-pill ad-pill-red">{l.stock} left</span></div>):<div className="ad-empty"><b>All stocked up!</b>No products are currently running low.</div>}
    </div>
   </div>
   <div className="ad-card">
    <div className="ad-card-head"><h3 className="ad-card-title">Activity Logs</h3><button type="button" className="ad-link-btn" onClick={()=>onNav('audit')}>View all →</button></div>
    <div className="ad-row-list">
     {d.recentActivity?.length?d.recentActivity.map(a=><div key={a.id} className="ad-row"><div className="ad-row-left"><div className="ad-row-avatar" style={{background:'#f3f4f6',color:'#374151'}}>{initials(a.admin)}</div><div><div className="ad-row-name">{a.admin} · {a.action} {a.entity_type}</div><div className="ad-row-meta">{shortAgo(a.created_at)}</div></div></div></div>):<div className="ad-empty"><b>No recent activity</b>Admin actions will appear here.</div>}
    </div>
   </div>
  </div>
 </div>}</Wait>}

const ART=['shirt','vest','pants','jeans','coat','knit','blazer','bomber','field','tee','dress','mini','midi','maxi','tulle'].map(a=>({id:a,value:a})),SZ=['XS','S','M','L','XL'],STAT=['draft','active','archived'].map(a=>({id:a,value:a}));

function Categories({me,toast}){const [d,e,reload]=useLoad(()=>api('GET','/category-stats'),[]),[name,setName]=useState('');
 const create=async()=>{try{await api('POST','/categories',{name});setName('');reload();toast('Category created')}catch(x){toast(x.message,'destructive')}};
 const toggle=async c=>{try{await api('PATCH','/categories/'+c.id,{status:c.status==='active'?'hidden':'active'});reload()}catch(x){toast(x.message,'destructive')}};
 const upload=async(r,file)=>{if(!file)return;try{const fm=new FormData();fm.set('image',file);await api('POST','/categories/'+r.id+'/image',null,fm);toast('Category image saved');reload()}catch(x){toast(x.message,'destructive')}};
 return <Wait d={d} e={e}>{d&&<Card hideOverflow><Table data={d} columns={[{title:'Category',render:r=><Box direction="vertical"><Text size="small" weight="bold">{r.name}</Text><Text size="tiny" secondary>{r.slug}</Text></Box>},{title:'Image',render:r=><input type="file" accept="image/jpeg,image/png,image/webp" aria-label={'Upload '+r.name+' image'} onChange={e=>upload(r,e.target.files?.[0])}/>},{title:'Products',render:r=>r.product_count},{title:'Status',render:r=><B s={r.status==='hidden'?'disabled':'active'}/>},{title:'',render:r=>me.role!=='support'&&<Button size="tiny" priority="secondary" onClick={()=>toggle(r)}>{r.status==='active'?'Hide':'Publish'}</Button>,width:'100px'}]}>
  {me.role!=='support'&&<TableToolbar><TableToolbar.ItemGroup position="start"><TableToolbar.Item><Input size="small" placeholder="New category name" value={name} onChange={e=>setName(e.target.value)}/></TableToolbar.Item><TableToolbar.Item><Button size="small" onClick={create} disabled={name.trim().length<2}>Add category</Button></TableToolbar.Item></TableToolbar.ItemGroup></TableToolbar>}<Table.Content/></Table></Card>}</Wait>}

function Inventory({me,toast}){const [q,setQ]=useState(''),[low,setLow]=useState(false),[adjust,setAdjust]=useState(null);
 const [d,e,reload]=useLoad(()=>Promise.all([api('GET','/inventory?'+new URLSearchParams({q,low:String(low)})),api('GET','/inventory/movements')]),[q,low]);
 const save=async()=>{try{await api('POST','/inventory/adjustments',{variantId:adjust.variant_id,quantityChange:+adjust.delta,movementType:adjust.type,note:adjust.note});setAdjust(null);toast('Stock adjustment saved');reload()}catch(x){toast(x.message,'destructive')}};
 return <><Wait d={d} e={e}>{d&&<Layout gap="24px"><Cell><Card hideOverflow><Card.Header title="Stock overview" subtitle="Every stock change is recorded with a reason and admin account."/><Card.Divider/><Table data={d[0]} columns={[{title:'SKU',render:r=>r.sku},{title:'Product',render:r=>r.name},{title:'Size',render:r=>r.size,width:'70px'},{title:'Stock',render:r=><Box gap="SP1"><Text>{r.stock}</Text>{r.stock<=3&&<Badge skin="danger" size="tiny">low</Badge>}</Box>},{title:'Category',render:r=>r.category},{title:'',render:r=>me.role!=='support'&&<Button size="tiny" priority="secondary" onClick={()=>setAdjust({...r,delta:'',type:'adjustment',note:''})}>Adjust</Button>,width:'100px'}]}>
   <TableToolbar><TableToolbar.ItemGroup position="start"><TableToolbar.Item><Input size="small" placeholder="Search product or SKU" value={q} onChange={e=>setQ(e.target.value)}/></TableToolbar.Item><TableToolbar.Item><Button size="small" priority={low?'primary':'secondary'} onClick={()=>setLow(!low)}>{low?'Showing low stock':'Low stock only'}</Button></TableToolbar.Item></TableToolbar.ItemGroup></TableToolbar><Table.Content/></Table></Card></Cell>
   <Cell><Card hideOverflow><Card.Header title="Stock movement history"/><Card.Divider/><Table data={d[1]} columns={[{title:'When',render:r=>when(r.created_at)},{title:'Product',render:r=>r.product},{title:'SKU',render:r=>r.sku},{title:'Change',render:r=>`${r.change_qty>0?'+':''}${r.change_qty}`},{title:'Type',render:r=>r.type},{title:'Reason',render:r=>r.note},{title:'Admin',render:r=>r.admin||'Storefront'}]}><Table.Content/></Table></Card></Cell></Layout>}</Wait>
  {adjust&&<Modal isOpen onRequestClose={()=>setAdjust(null)} shouldCloseOnOverlayClick><CustomModalLayout title={`Adjust ${adjust.name} · ${adjust.size}`} primaryButtonText="Save adjustment" primaryButtonOnClick={save} secondaryButtonText="Cancel" secondaryButtonOnClick={()=>setAdjust(null)} onCloseButtonClick={()=>setAdjust(null)} content={<Layout gap="16px"><Cell><Text>Current stock: <b>{adjust.stock}</b></Text></Cell><Cell><FormField label="Change in units (use a negative number to remove stock)"><NumberInput value={adjust.delta} onChange={v=>setAdjust({...adjust,delta:v})}/></FormField></Cell><Cell><FormField label="Movement type"><Dropdown options={['adjustment','purchase','return'].map(x=>({id:x,value:x}))} selectedId={adjust.type} onSelect={x=>setAdjust({...adjust,type:x.id})}/></FormField></Cell><Cell><FormField label="Reason (required)"><Input value={adjust.note} onChange={e=>setAdjust({...adjust,note:e.target.value})}/></FormField></Cell></Layout>}/></Modal>}</>}
function ProductModal({p,cats,onClose,onSaved,toast}){
 const init=p?{code:p.product_code,name:p.name,categoryId:p.category_id??cats[0]?.id??'',status:p.status,price:+p.price,salePrice:p.sale_price?+p.sale_price:null,colourName:p.colour_name||'',composition:p.composition||'',artType:p.art_type,artColor:p.art_color,imageUrl:p.image_url||'',gallery:asArray(p.gallery),rating:p.rating==null?null:+p.rating,reviewsCount:+p.reviews_count||0,imageSource:p.image_source||'',shortDesc:p.short_desc||'',description:p.description||'',tryonEnabled:!!p.tryon_enabled,sizes:{...p.sizes}}:{code:'',name:'',categoryId:cats[0]?.id??'',status:'draft',price:null,salePrice:null,colourName:'',composition:'',artType:'shirt',artColor:'#cccccc',imageUrl:'',gallery:[],rating:null,reviewsCount:0,imageSource:'',shortDesc:'',description:'',tryonEnabled:false,sizes:{}};
 const [f,setF]=useState(init),[file,setFile]=useState(null),[imageFile,setImageFile]=useState(null),[galleryFiles,setGalleryFiles]=useState([]),[err,setErr]=useState(''),[busy,setBusy]=useState(false),set=(k,v)=>setF(x=>({...x,[k]:v}));
 const save=async()=>{setBusy(true);setErr('');try{
  const body={...f,code:f.code.trim().toUpperCase(),categoryId:+f.categoryId, imageUrl:f.imageUrl.trim()||null, gallery:f.galleryText?.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)??f.gallery,sizes:Object.fromEntries(SZ.map(s=>[s,f.sizes[s]||0]))};delete body.galleryText;
  if(file&&p){const fm=new FormData();fm.set('image',file);await api('POST','/products/'+p.id+'/garment',null,fm)}
  const saved=p?(await api('PUT','/products/'+p.id,body),{id:p.id}):await api('POST','/products',body);
  if(imageFile){const fm=new FormData();fm.set('image',imageFile);await api('POST','/products/'+saved.id+'/image',null,fm)}
  if(galleryFiles.length){const fm=new FormData();galleryFiles.forEach(image=>fm.append('images',image));await api('POST','/products/'+saved.id+'/gallery',null,fm)}
  toast('Product saved');onSaved()}catch(e){setErr(e.message)}setBusy(false)};
 return <Modal isOpen onRequestClose={onClose} shouldCloseOnOverlayClick contentLabel="Product"><CustomModalLayout title={p?'Edit product':'New product'} primaryButtonText="Save" primaryButtonOnClick={save} primaryButtonProps={{disabled:busy}} secondaryButtonText="Cancel" secondaryButtonOnClick={onClose} onCloseButtonClick={onClose} content={
  <Layout gap="16px">
   <Cell span={6}><FormField label="Code"><Input value={f.code} onChange={e=>set('code',e.target.value)}/></FormField></Cell>
   <Cell span={6}><FormField label="Name"><Input value={f.name} onChange={e=>set('name',e.target.value)}/></FormField></Cell>
   <Cell span={6}><FormField label="Category">{cats.length?<Dropdown options={cats.map(c=>({id:c.id,value:c.name}))} selectedId={f.categoryId||cats[0].id} onSelect={o=>set('categoryId',o.id)}/>:<Text skin="error" size="small">No categories are available. Add categories before creating products.</Text>}</FormField></Cell>
   <Cell span={6}><FormField label="Status"><Dropdown options={STAT} selectedId={f.status} onSelect={o=>set('status',o.id)}/></FormField></Cell>
   <Cell span={6}><FormField label="Price (৳)"><NumberInput value={f.price} min={1} onChange={v=>set('price',v)}/></FormField></Cell>
   <Cell span={6}><FormField label="Sale price (৳, optional)"><NumberInput value={f.salePrice} min={1} onChange={v=>set('salePrice',v)}/></FormField></Cell>
   <Cell span={6}><FormField label="Colour"><Input value={f.colourName} onChange={e=>set('colourName',e.target.value)}/></FormField></Cell>
   <Cell span={6}><FormField label="Composition"><Input value={f.composition} onChange={e=>set('composition',e.target.value)}/></FormField></Cell>
   <Cell><FormField label="Product image upload (JPG, PNG or WEBP)"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setImageFile(e.target.files?.[0]||null)}/>{f.imageUrl&&<Text size="tiny" secondary>Current image: {f.imageUrl}</Text>}</FormField></Cell>
   <Cell><FormField label="Additional product images (up to 10) (JPG, PNG or WEBP)"><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>setGalleryFiles(Array.from(e.target.files||[]).slice(0,10))}/>{galleryFiles.length>0&&<Text size="tiny" secondary>{galleryFiles.length} image(s) selected</Text>}</FormField></Cell>
   <Cell span={6}><FormField label="Rating"><NumberInput value={f.rating} min={0} max={5} step={0.1} onChange={v=>set('rating',v)}/></FormField></Cell>
   <Cell span={6}><FormField label="Review count"><NumberInput value={f.reviewsCount} min={0} onChange={v=>set('reviewsCount',v||0)}/></FormField></Cell>
   <Cell><FormField label="Image source"><Input value={f.imageSource} onChange={e=>set('imageSource',e.target.value)}/></FormField></Cell>
   <Cell span={6}><FormField label="Artwork type"><Dropdown options={ART} selectedId={f.artType} onSelect={o=>set('artType',o.id)}/></FormField></Cell>
   <Cell span={6}><FormField label="Artwork colour (#RRGGBB)"><Input value={f.artColor} onChange={e=>set('artColor',e.target.value)}/></FormField></Cell>
   <Cell><FormField label="Short description"><Input value={f.shortDesc} onChange={e=>set('shortDesc',e.target.value)}/></FormField></Cell>
   <Cell><FormField label="Description"><InputArea rows={3} value={f.description} onChange={e=>set('description',e.target.value)}/></FormField></Cell>
   {SZ.map(s=><Cell key={s} span={2}><FormField label={'Stock '+s}><NumberInput value={f.sizes[s]??0} min={0} onChange={v=>set('sizes',{...f.sizes,[s]:v||0})}/></FormField></Cell>)}
   <Cell><FormField label="Enable Virtual Try-On" labelPlacement="right" labelPlacementMode="fixed"><ToggleSwitch checked={f.tryonEnabled} onChange={()=>set('tryonEnabled',!f.tryonEnabled)}/></FormField></Cell>
   {p&&<Cell><FormField label="AI garment reference image (clean front view, JPG/PNG/WEBP)"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setFile(e.target.files[0])}/></FormField>{p.has_ref&&<Text size="tiny" secondary>A reference image is set. Uploading replaces it.</Text>}</Cell>}
   {err&&<Cell><Text skin="error" size="small">{err}</Text></Cell>}
  </Layout>}/></Modal>}

function Products({me,toast}){const [q,setQ]=useState(''),[edit,setEdit]=useState(null),[cats,setCats]=useState([]);
 const [d,e,reload]=useLoad(async()=>{const [r,c]=await Promise.all([api('GET','/products'+(q?'?q='+encodeURIComponent(q):'')),api('GET','/categories')]);setCats(c);return r},[q]);
 const can=me.role!=='support';
 return <><Wait d={d} e={e}>{d&&<Card hideOverflow><Table data={d} columns={[{title:'Code',render:r=>r.product_code,width:'110px'},{title:'Product',render:r=><Box direction="vertical"><Text size="small" weight="bold">{r.name}</Text><Text size="tiny" secondary>{r.category}</Text></Box>},{title:'Price',render:r=>BDT(r.sale_price??r.price)},{title:'Stock',render:r=>r.stock,width:'70px'},{title:'Status',render:r=><B s={r.status}/>},{title:'Try-on',render:r=>r.tryon_enabled?<Badge skin="success" size="small">on</Badge>:<Badge skin="neutral" size="small">off</Badge>},{title:'',render:r=>can&&<Button size="tiny" priority="secondary" onClick={()=>setEdit(r)}>Edit</Button>,width:'80px'}]}>
  <TableToolbar><TableToolbar.ItemGroup position="start"><TableToolbar.Item><Input size="small" placeholder="Search products" value={q} onChange={x=>setQ(x.target.value)}/></TableToolbar.Item></TableToolbar.ItemGroup>{can&&<TableToolbar.ItemGroup position="end"><TableToolbar.Item><Button size="small" onClick={()=>setEdit({})}>New product</Button></TableToolbar.Item></TableToolbar.ItemGroup>}</TableToolbar><Table.Content/></Table></Card>}</Wait>
  {edit&&<ProductModal p={edit.id?edit:null} cats={cats} onClose={()=>setEdit(null)} onSaved={()=>{setEdit(null);reload()}} toast={toast}/>}</>}

const OS=['placed','confirmed','processing','packed','shipped','delivered','cancelled','returned'].map(a=>({id:a,value:a})),PS=['pending','paid','refunded'].map(a=>({id:a,value:a}));
const money2=n=>'৳'+(+n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmtDate=d=>{if(!d)return'—';const dt=new Date(d);return Number.isNaN(+dt)?String(d):dt.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})};
const cap=s=>s?String(s).charAt(0).toUpperCase()+String(s).slice(1):'—';
const payMethodLabel=m=>({cod:'Cash on Delivery',bank:'Bank Transfer',card:'Card',bkash:'bKash',nagad:'Nagad'}[m]||cap(m));
const shipMethodLabel=s=>{if(!s)return'Standard Shipping';if(s.courier)return s.courier;if(+s.fee_bdt===0)return'Free Shipping';return s.delivery_zone?`${s.delivery_zone} Delivery`:'Standard Shipping'};
const initials=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(p=>p[0]).join('').toUpperCase()||'?';
const BackIcon=()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>;
const TruckIcon=()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13" rx="1"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>;
const PrinterIcon=()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>;
const MailIcon=()=><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22 6 12 13 2 6"/></svg>;
const PhoneIcon=()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>;

function InvoiceView({o,onBack}){
 const shipLabel=shipMethodLabel(o.shipping);
 const isFree=+o.shipping.fee_bdt===0;
 const addrBlock=<><div className="nm">{o.customer.name}</div><div className="ln">{o.customer.address}</div><div className="ln">{[o.customer.city,o.customer.district].filter(Boolean).join(', ')}</div><div className="ln">{o.customer.phone}</div></>;
 return <div className="inv-shell">
  <div className="inv-topbar no-print">
   <div className="inv-topbar-left">
    <button type="button" className="inv-back-btn" onClick={onBack}><BackIcon/>Back</button>
    <span className="inv-topbar-label">INVOICE #{o.order_id}</span>
   </div>
   <button type="button" className="inv-print-btn" onClick={()=>window.print()}><PrinterIcon/>Print</button>
  </div>
  <div className="inv-sheet">
   <div className="inv-head">
    <div>
     <h1 className="inv-wordmark">INVOICE</h1>
     <div className="inv-number">#{o.order_id}{o.order_number&&<small>{o.order_number}</small>}</div>
    </div>
    <div className="inv-brand">MANTO</div>
   </div>
   <div className="inv-mid">
    <div>
     <h2 className="inv-sec-title">Order Details</h2>
     <div className="inv-detail-rows">
      <div className="inv-detail-row"><span className="lbl">Email</span><span className="val">{o.customer.email||'—'}</span></div>
      <div className="inv-detail-row"><span className="lbl">Date</span><span className="val">{fmtDate(o.created_at)}</span></div>
      <div className="inv-detail-row"><span className="lbl">Shipping Method</span><span className="val">{shipLabel}</span></div>
      <div className="inv-detail-row"><span className="lbl">Payment Method</span><span className="val">{payMethodLabel(o.payment.method)}</span></div>
      <div className="inv-detail-row"><span className="lbl">Status</span><span className="inv-status-pill">{cap(o.status)}</span></div>
     </div>
    </div>
    <div className="inv-addr-card">
     <div className="inv-addr-col"><h4>Billing Address</h4>{addrBlock}</div>
     <div className="inv-addr-col"><h4>Shipping Address</h4>{addrBlock}</div>
    </div>
   </div>
   <table className="inv-table">
    <thead><tr><th>Product</th><th className="num">Price</th><th className="ctr">Qty</th><th className="num">Total</th></tr></thead>
    <tbody>
     {o.items.map((i,idx)=><tr key={idx}>
      <td><div className="inv-prod-name">{i.name}</div><div className="inv-prod-meta">SKU {i.sku}{i.size?` · Size ${i.size}`:''}</div></td>
      <td className="num price">{money2(i.unit_price)}</td>
      <td className="ctr">{i.quantity}</td>
      <td className="num">{money2(i.line_total)}</td>
     </tr>)}
    </tbody>
   </table>
   <div className="inv-totals">
    <div className="inv-total-row"><span>Subtotal</span><span>{money2(o.pricing.subtotal)}</span></div>
    {+o.pricing.discount>0&&<div className="inv-total-row"><span>Discount{o.pricing.coupon?` (${o.pricing.coupon})`:''}</span><span>−{money2(o.pricing.discount)}</span></div>}
    <div className="inv-total-row"><span>{isFree?'Free Shipping':'Shipping'}</span><span>{money2(o.shipping.fee_bdt)}</span></div>
    <div className="inv-total-row inv-total-grand"><span>Grand Total</span><span>{money2(o.pricing.total)}</span></div>
   </div>
   <div className="inv-note">Thank you for shopping with MANTO. Payment: {payMethodLabel(o.payment.method)} ({cap(o.payment.status)}).{o.shipping.tracking_id?` Tracking: ${o.shipping.tracking_id}.`:''}</div>
  </div>
 </div>;
}

function OrderDetailsView({o,can,onBack,onEdit,onInvoice,onStatusChange}){
 const shipLabel=shipMethodLabel(o.shipping);
 const isFree=+o.shipping.fee_bdt===0;
 const addrBlock=<div className="od-addr-box"><div className="od-addr-name">{o.customer.name}</div><div>{o.customer.address}</div><div>{[o.customer.city,o.customer.district].filter(Boolean).join(', ')}</div><div>{o.shipping.delivery_zone||'Bangladesh'}</div></div>;
 return <div className="od-page">
  <div className="od-header">
   <div className="od-header-left">
    <button type="button" className="od-icon-btn" title="Back to orders" aria-label="Back to orders" onClick={onBack}><BackIcon/></button>
    <h1 className="od-title">Order ID: #{o.order_id}{o.order_number&&<span className="od-sub">{o.order_number}</span>}</h1>
   </div>
   <div className="od-actions">
    {can&&<button type="button" className="od-icon-btn" title="Update order & shipping" aria-label="Update order & shipping" onClick={onEdit}><TruckIcon/></button>}
    <button type="button" className="od-icon-btn" title="Print invoice" aria-label="Print invoice" onClick={onInvoice}><PrinterIcon/></button>
    {o.customer.email?<a className="od-icon-btn" href={`mailto:${o.customer.email}`} title={`Email ${o.customer.email}`} aria-label="Email customer"><MailIcon/></a>:<button type="button" className="od-icon-btn" disabled title="No email available" aria-label="No email available"><MailIcon/></button>}
   </div>
  </div>
  <div className="od-grid">
   <div className="od-main">
    <div className="od-card">
     <div className="od-card-head">
      <h2 className="od-card-title">Order Information</h2>
      <select className="od-status-select" value={o.status} disabled={!can} aria-label="Order status" onChange={e=>onStatusChange(e.target.value)}>
       {OS.map(s=><option key={s.id} value={s.id}>{cap(s.value)}</option>)}
      </select>
     </div>
     <div className="od-info-grid">
      <div className="od-info-col">
       <div className="od-info-row"><span className="od-info-label">Order Date</span><span className="od-info-val">{fmtDate(o.created_at)}</span></div>
       <div className="od-info-row"><span className="od-info-label">Payment Method</span><span className="od-info-val">{payMethodLabel(o.payment.method)}</span></div>
       <div className="od-info-row"><span className="od-info-label">Shipping Method</span><span className="od-info-val">{shipLabel}</span></div>
      </div>
      <div className="od-info-col">
       <div className="od-info-row"><span className="od-info-label">Currency</span><span className="od-info-val">BDT</span></div>
       <div className="od-info-row"><span className="od-info-label">Payment Status</span><span className="od-info-val">{cap(o.payment.status)}</span></div>
       <div className="od-info-row"><span className="od-info-label">Tracking Reference</span><span className="od-info-val">{o.shipping.tracking_id||'—'}</span></div>
      </div>
     </div>
    </div>
    <div className="od-card">
     <div className="od-card-head" style={{marginBottom:14}}>
      <h2 className="od-card-title">Items Ordered</h2>
     </div>
     <div className="od-table-wrap">
      <table className="od-table">
       <thead><tr><th>Product</th><th className="num">Unit Price</th><th className="ctr">Quantity</th><th className="num">Line Total</th></tr></thead>
       <tbody>
        {o.items.map((i,idx)=><tr key={idx}>
         <td>
          <div className="od-product-cell">
           {i.image?<img className="od-thumb" src={i.image} alt=""/>:<span className="od-thumb-empty"/>}
           <div>
            <div className="od-prod-name">{i.name}</div>
            <div className="od-prod-meta">SKU {i.sku}{i.size?` · Size ${i.size}`:''}</div>
           </div>
          </div>
         </td>
         <td className="num">{money2(i.unit_price)}</td>
         <td className="ctr">{i.quantity}</td>
         <td className="num">{money2(i.line_total)}</td>
        </tr>)}
       </tbody>
      </table>
     </div>
     <div className="od-totals">
      <div className="od-total-row"><span>Subtotal</span><span>{money2(o.pricing.subtotal)}</span></div>
      {+o.pricing.discount>0&&<div className="od-total-row"><span>Discount{o.pricing.coupon?` · ${o.pricing.coupon}`:''}</span><span>−{money2(o.pricing.discount)}</span></div>}
      <div className="od-total-row"><span>{isFree?'Free Shipping':'Shipping'}</span><span>{money2(o.shipping.fee_bdt)}</span></div>
      <div className="od-total-row od-total-grand"><span>Total</span><span>{money2(o.pricing.total)}</span></div>
     </div>
    </div>
   </div>
   <div className="od-card">
    <div className="od-cust-head">
     <div className="od-cust-profile">
      <div className="od-avatar">{initials(o.customer.name)}</div>
      <div style={{minWidth:0}}>
       <div className="od-cust-name">{o.customer.name}</div>
       <div className="od-cust-orders">{o.customer.is_registered?`${o.customer.order_count} ${o.customer.order_count===1?'Order':'Orders'}`:'Guest checkout'}</div>
      </div>
     </div>
     <span className={o.customer.is_registered?'od-pill-reg':'od-pill-guest'}>{o.customer.is_registered?'Registered':'Guest'}</span>
    </div>
    <div className="od-contact-row">
     {o.customer.email?<a className="od-contact-chip" href={`mailto:${o.customer.email}`} title={o.customer.email}><MailIcon/><span>{o.customer.email}</span></a>:<div className="od-contact-chip" style={{color:'#9ca3af'}}><MailIcon/><span>No email</span></div>}
     <a className="od-contact-chip" href={`tel:${o.customer.phone}`} title={o.customer.phone}><PhoneIcon/><span>{o.customer.phone}</span></a>
    </div>
    <div className="od-addr-section">
     <h3 className="od-addr-label">Shipping Address</h3>
     {addrBlock}
    </div>
    <div className="od-addr-section">
     <h3 className="od-addr-label">Billing Address</h3>
     {addrBlock}
    </div>
   </div>
  </div>
 </div>;
}

function Orders({me,toast}){const [st,setSt]=useState(''),[edit,setEdit]=useState(null),[detail,setDetail]=useState(null),[invoice,setInvoice]=useState(false),[detailLoading,setDetailLoading]=useState(false);
 const [d,e,reload]=useLoad(()=>api('GET','/orders'+(st?'?status='+st:'')),[st]),can=me.role!=='support';
 const upd=async()=>{try{await api('PATCH','/orders/'+edit.id,{orderStatus:edit.s,paymentStatus:edit.p,tracking:edit.t,courier:edit.c,deliveryZone:edit.z});toast('Order updated');setEdit(null);reload();if(detail?.order_id===edit.id)setDetail(await api('GET','/orders/'+edit.id))}catch(x){toast(x.message,'destructive')}};
 const openDetail=async r=>{setDetailLoading(true);setInvoice(false);try{setDetail(await api('GET','/orders/'+r.id))}catch(x){toast(x.message,'destructive')}setDetailLoading(false)};
 const quickStatus=async nextStatus=>{if(!detail||nextStatus===detail.status)return;try{await api('PATCH','/orders/'+detail.order_id,{orderStatus:nextStatus});toast('Order status updated');reload();setDetail(await api('GET','/orders/'+detail.order_id))}catch(x){toast(x.message,'destructive')}};
 const openEditFromDetail=()=>setEdit({id:detail.order_id,s:detail.status,p:detail.payment.status,t:detail.shipping.tracking_id||'',c:detail.shipping.courier||'',z:detail.shipping.delivery_zone||detail.customer.district||''});
 const editModal=edit&&<Modal isOpen onRequestClose={()=>setEdit(null)} shouldCloseOnOverlayClick><CustomModalLayout title="Update order" primaryButtonText="Save" primaryButtonOnClick={upd} secondaryButtonText="Cancel" secondaryButtonOnClick={()=>setEdit(null)} onCloseButtonClick={()=>setEdit(null)} content={<Layout gap="16px"><Cell><FormField label="Order status"><Dropdown options={OS} selectedId={edit.s} onSelect={o=>setEdit({...edit,s:o.id})}/></FormField></Cell><Cell><FormField label="Payment"><Dropdown options={PS} selectedId={edit.p} onSelect={o=>setEdit({...edit,p:o.id})}/></FormField></Cell><Cell><FormField label="Courier"><Input value={edit.c} onChange={x=>setEdit({...edit,c:x.target.value})}/></FormField></Cell><Cell><FormField label="Tracking ID"><Input value={edit.t} onChange={x=>setEdit({...edit,t:x.target.value})}/></FormField></Cell><Cell><FormField label="Delivery zone"><Input value={edit.z} onChange={x=>setEdit({...edit,z:x.target.value})}/></FormField></Cell><Cell><Text size="tiny" secondary>Cancelling returns the items to stock and cannot be undone.</Text></Cell></Layout>}/></Modal>;
 if(invoice&&detail)return <InvoiceView o={detail} onBack={()=>setInvoice(false)}/>;
 if(detail)return <><OrderDetailsView o={detail} can={can} onBack={()=>{setDetail(null);setInvoice(false)}} onEdit={openEditFromDetail} onInvoice={()=>setInvoice(true)} onStatusChange={quickStatus}/>{editModal}</>;
 return <><Wait d={d} e={e}>{d&&<Card hideOverflow><Table data={d} columns={[{title:'Order',render:r=><Box direction="vertical"><Text size="small" weight="bold">{r.order_number} · #{r.id}</Text><Text size="tiny" secondary>{when(r.created_at)}</Text></Box>},{title:'Customer',render:r=><Box direction="vertical"><Text size="small">{r.ship_name}</Text><Text size="tiny" secondary>{r.ship_phone}</Text><Text size="tiny" secondary>{r.ship_address}, {r.ship_district}</Text></Box>},{title:'Items',render:r=><Text size="small">{r.items}</Text>},{title:'Total',render:r=>BDT(r.total)},{title:'Status',render:r=><B s={r.order_status}/>},{title:'Payment',render:r=><B s={r.payment_status}/>},{title:'',render:r=><Box gap="SP1"><Button size="tiny" priority="secondary" disabled={detailLoading} onClick={()=>openDetail(r)}>Details</Button><Button size="tiny" priority="secondary" onClick={async()=>{try{const h=await api('GET','/orders/'+r.id+'/history');toast(h.map(x=>`${x.old_status||'new'} → ${x.new_status}${x.admin?' · '+x.admin:''}${x.note?' · '+x.note:''}`).join(' | ')||'No status history yet.')}catch(x){toast(x.message,'destructive')}}}>History</Button>{can&&<Button size="tiny" priority="secondary" onClick={()=>setEdit({id:r.id,s:r.order_status,p:r.payment_status,t:r.tracking||'',c:r.shipping_courier||'',z:r.delivery_zone||r.ship_district||''})}>Update</Button>}</Box>,width:'220px'}]}>
  <TableToolbar><TableToolbar.ItemGroup position="start"><TableToolbar.Item><Dropdown size="small" placeholder="All statuses" options={[{id:'',value:'All statuses'},...OS]} selectedId={st} onSelect={o=>setSt(o.id)}/></TableToolbar.Item></TableToolbar.ItemGroup></TableToolbar><Table.Content/></Table></Card>}</Wait>
  {editModal}</>}

function Customers({me,toast}){const [d,e,reload]=useLoad(()=>api('GET','/customers'),[]);
 const tog=async(u)=>{try{await api('PATCH','/customers/'+u.id,{status:u.status==='active'?'disabled':'active'});reload()}catch(x){toast(x.message,'destructive')}};
 return <Wait d={d} e={e}>{d&&<Card hideOverflow><Table data={d} columns={[{title:'Name',render:r=>r.name},{title:'Email',render:r=>r.email},{title:'Orders',render:r=>r.orders,width:'80px'},{title:'Joined',render:r=>when(r.created_at)},{title:'Status',render:r=><B s={r.status}/>},{title:'',render:r=>me.role!=='support'&&<Button size="tiny" priority="secondary" skin={r.status==='active'?'destructive':'standard'} onClick={()=>tog(r)}>{r.status==='active'?'Disable':'Enable'}</Button>,width:'100px'}]}><Table.Content/></Table></Card>}</Wait>}

const SET=[['tryon_daily','Try-ons per user / day'],['tryon_global','Try-ons total / day'],['tryon_cost','Est. cost per job (৳)'],['ship_dhaka','Delivery fee: Dhaka (৳)'],['ship_other','Delivery fee: other (৳)'],['free_ship_over','Free delivery over (৳)']];
function TryOn({me,toast}){const [d,e]=useLoad(()=>Promise.all([api('GET','/tryon'),api('GET','/settings')]),[]),[s,setS]=useState(null);useEffect(()=>{if(d)setS(d[1])},[d]);
 const save=async()=>{try{const b={};SET.forEach(([k])=>b[k]=+s[k]);await api('PUT','/settings',b);toast('Settings saved')}catch(x){toast(x.message,'destructive')}};
 return <Wait d={d&&s} e={e}>{d&&s&&<Layout gap="24px"><Cell><Card><Card.Header title="Limits & pricing" subtitle={`Admins see job metadata only; customer photos are never shown here. Results are deleted after ${s.retentionHours}h (policy ${s.consentVersion}).`}/><Card.Divider/><Card.Content><Layout gap="16px">{SET.map(([k,l])=><Cell key={k} span={4}><FormField label={l}><NumberInput min={0} value={+s[k]} onChange={v=>setS({...s,[k]:v})} disabled={me.role!=='owner'}/></FormField></Cell>)}{me.role==='owner'&&<Cell><Button onClick={save}>Save settings</Button></Cell>}</Layout></Card.Content></Card></Cell>
  <Cell><Card hideOverflow><Card.Header title="Recent try-on jobs"/><Card.Divider/><Table data={d[0]} columns={[{title:'Ref',render:r=>r.ref},{title:'Product',render:r=>r.product_code},{title:'Size',render:r=>r.size},{title:'Status',render:r=><B s={r.status}/>},{title:'Error',render:r=>r.error_code||''},{title:'Provider',render:r=>r.provider_name||''},{title:'Cost',render:r=>BDT(r.est_cost)},{title:'Created',render:r=>when(r.created_at)}]}><Table.Content/></Table></Card></Cell></Layout>}</Wait>}

function Coupons({me,toast}){const [d,e,reload]=useLoad(()=>api('GET','/coupons'),[]),[c,setC]=useState({code:'',pct:10});
 const add=async()=>{try{await api('POST','/coupons',{code:c.code,percentOff:+c.pct});setC({code:'',pct:10});reload()}catch(x){toast(x.message,'destructive')}};
 return <Wait d={d} e={e}>{d&&<Card hideOverflow><Table data={d} columns={[{title:'Code',render:r=>r.code},{title:'Discount',render:r=>r.percent_off+'%'},{title:'Active',render:r=>r.active?<Badge skin="success" size="small">active</Badge>:<Badge skin="neutral" size="small">off</Badge>},{title:'',render:r=>r.active&&me.role!=='support'&&<Button size="tiny" priority="secondary" onClick={async()=>{await api('DELETE','/coupons/'+encodeURIComponent(r.code));reload()}}>Disable</Button>,width:'100px'}]}>
  <TableToolbar><TableToolbar.ItemGroup position="start"><TableToolbar.Item><Input size="small" placeholder="CODE" value={c.code} onChange={x=>setC({...c,code:x.target.value.toUpperCase()})}/></TableToolbar.Item><TableToolbar.Item><NumberInput size="small" min={1} max={90} suffix={<Text size="tiny">%</Text>} value={+c.pct} onChange={v=>setC({...c,pct:v})}/></TableToolbar.Item><TableToolbar.Item><Button size="small" onClick={add} disabled={me.role==='support'}>Add coupon</Button></TableToolbar.Item></TableToolbar.ItemGroup></TableToolbar><Table.Content/></Table></Card>}</Wait>}

function Admins({toast}){const [d,e,reload]=useLoad(()=>api('GET','/admins'),[]),[m,setM]=useState(null);
 const create=async()=>{try{await api('POST','/admins',m);setM(null);toast('Admin created');reload()}catch(x){toast(x.message,'destructive')}};
 return <><Wait d={d} e={e}>{d&&<Card hideOverflow><Table data={d} columns={[{title:'Name',render:r=>r.name},{title:'Email',render:r=>r.email},{title:'Role',render:r=>r.role},{title:'Status',render:r=><B s={r.status}/>},{title:'',render:r=>r.role!=='owner'&&<Button size="tiny" priority="secondary" onClick={async()=>{try{await api('PATCH','/admins/'+r.id,{status:r.status==='active'?'disabled':'active'});reload()}catch(x){toast(x.message,'destructive')}}}>{r.status==='active'?'Disable':'Enable'}</Button>,width:'100px'}]}><TableToolbar><TableToolbar.ItemGroup position="end"><TableToolbar.Item><Button size="small" onClick={()=>setM({name:'',email:'',password:'',role:'manager'})}>New admin</Button></TableToolbar.Item></TableToolbar.ItemGroup></TableToolbar><Table.Content/></Table></Card>}</Wait>
  {m&&<Modal isOpen onRequestClose={()=>setM(null)} shouldCloseOnOverlayClick><CustomModalLayout title="New admin" primaryButtonText="Create" primaryButtonOnClick={create} secondaryButtonText="Cancel" secondaryButtonOnClick={()=>setM(null)} onCloseButtonClick={()=>setM(null)} content={<Layout gap="16px"><Cell><FormField label="Name"><Input value={m.name} onChange={x=>setM({...m,name:x.target.value})}/></FormField></Cell><Cell><FormField label="Email"><Input type="email" value={m.email} onChange={x=>setM({...m,email:x.target.value})}/></FormField></Cell><Cell><FormField label="Role"><Dropdown options={[{id:'manager',value:'manager'},{id:'support',value:'support (read only)'}]} selectedId={m.role} onSelect={o=>setM({...m,role:o.id})}/></FormField></Cell><Cell><FormField label="Password (10+ chars, upper, lower, number)"><Input type="password" value={m.password} onChange={x=>setM({...m,password:x.target.value})}/></FormField></Cell></Layout>}/></Modal>}</>}

function Banners({toast}){const [d,e,reload]=useLoad(()=>api('GET','/banners'),[]),[draft,setDraft]=useState({title:'',subtitle:'',linkUrl:'#shop',active:true,sortOrder:0}),[draftFile,setDraftFile]=useState(null),[ed,setEd]=useState({}),[busy,setBusy]=useState(false);
 const change=(r,k,v)=>setEd(x=>({...x,[r.id]:{...(x[r.id]||r),[k]:v}}));
 const create=async()=>{setBusy(true);try{const created=await api('POST','/banners',{...draft,sortOrder:+(draft.sortOrder||0)});if(draftFile&&created?.id){const fm=new FormData();fm.set('image',draftFile);await api('POST','/banners/'+created.id+'/image',null,fm)}setDraft({title:'',subtitle:'',linkUrl:'#shop',active:true,sortOrder:0});setDraftFile(null);reload();toast('Banner created')}catch(x){toast(x.message,'destructive')}setBusy(false)};
 const save=async r=>{try{const v=ed[r.id]||r;await api('PUT','/banners/'+r.id,{title:v.title,subtitle:v.subtitle||'',linkUrl:v.link_url||v.linkUrl||'#shop',active:!!v.active,sortOrder:+(v.sort_order??v.sortOrder??0)});reload();toast('Banner saved')}catch(x){toast(x.message,'destructive')}};
 const upload=async(r,file)=>{if(!file)return;try{const fm=new FormData();fm.set('image',file);await api('POST','/banners/'+r.id+'/image',null,fm);reload();toast('Banner image saved')}catch(x){toast(x.message,'destructive')}};
 const remove=async r=>{try{await api('DELETE','/banners/'+r.id);reload();toast('Banner deleted')}catch(x){toast(x.message,'destructive')}};
 return <Wait d={d} e={e}>{d&&<Card hideOverflow><Card.Header title="Banners" subtitle="Active banners appear as a multi-banner auto-slide carousel on the storefront homepage, sorted by order."/><Card.Divider/>
  <Table data={d} columns={[
   {title:'Preview',width:'110px',render:r=>r.image_url?<img src={r.image_url} alt={r.title} style={{width:96,height:52,objectFit:'cover',borderRadius:6,border:'1px solid #e5e7eb',display:'block'}}/>:<div style={{width:96,height:52,borderRadius:6,background:'#f3f4f6',border:'1px dashed #d1d5db',display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,color:'#6b7280'}}>No image</div>},
   {title:'Title',render:r=><Input value={(ed[r.id]||r).title} onChange={e=>change(r,'title',e.target.value)}/>},
   {title:'Subtitle',render:r=><Input value={(ed[r.id]||r).subtitle||''} onChange={e=>change(r,'subtitle',e.target.value)}/>},
   {title:'Link',render:r=><Input value={(ed[r.id]||r).link_url||'#shop'} onChange={e=>change(r,'link_url',e.target.value)}/>},
   {title:'Order',width:'90px',render:r=><NumberInput value={(ed[r.id]||r).sort_order??0} onChange={v=>change(r,'sort_order',v||0)}/>},
   {title:'Banner image',width:'180px',render:r=><input type="file" accept="image/jpeg,image/png,image/webp" aria-label={`Upload image for ${r.title}`} onChange={e=>upload(r,e.target.files?.[0])}/>},
   {title:'Active',width:'72px',render:r=><ToggleSwitch checked={!!(ed[r.id]||r).active} onChange={()=>change(r,'active',!(ed[r.id]||r).active)}/>},
   {title:'',width:'140px',render:r=><Box gap="SP1"><Button size="tiny" onClick={()=>save(r)}>Save</Button><Button size="tiny" priority="secondary" onClick={()=>remove(r)}>Delete</Button></Box>}
  ]}>
   <TableToolbar><TableToolbar.ItemGroup position="start">
    <TableToolbar.Item><Input size="small" placeholder="Banner title" value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></TableToolbar.Item>
    <TableToolbar.Item><Input size="small" placeholder="Subtitle" value={draft.subtitle} onChange={e=>setDraft({...draft,subtitle:e.target.value})}/></TableToolbar.Item>
    <TableToolbar.Item><Input size="small" placeholder="Link (e.g. #shop)" value={draft.linkUrl} onChange={e=>setDraft({...draft,linkUrl:e.target.value})}/></TableToolbar.Item>
    <TableToolbar.Item><label style={{display:'inline-flex',alignItems:'center',gap:6,fontSize:12,cursor:'pointer',padding:'5px 10px',border:'1px solid #d1d5db',borderRadius:6,background:'#fff'}}>{draftFile?draftFile.name:'Choose image'}<input type="file" accept="image/jpeg,image/png,image/webp" style={{display:'none'}} onChange={e=>setDraftFile(e.target.files?.[0]||null)}/></label></TableToolbar.Item>
    <TableToolbar.Item><Button size="small" onClick={create} disabled={busy||draft.title.trim().length<2}>{busy?'Adding…':'Add banner'}</Button></TableToolbar.Item>
   </TableToolbar.ItemGroup></TableToolbar>
   <Table.Content/>
  </Table></Card>}</Wait>}

function Deals({toast}){const [d,e,reload]=useLoad(()=>Promise.all([api('GET','/deals'),api('GET','/products')]),[]),[pick,setPick]=useState(''),[ed,setEd]=useState({});
 const products=d?d[1]:[],opts=products.map(p=>({id:p.id,value:`${p.name} (${p.product_code})`}));
 const cur=r=>({productId:r.product_id,featured:!!r.is_featured,active:!!r.active,sortOrder:r.sort_order??0,...(ed[r.id]||{})});
 const change=(r,k,v)=>setEd(x=>({...x,[r.id]:{...cur(r),[k]:v}}));
 const add=async()=>{if(!pick)return;try{await api('POST','/deals',{productId:+pick,featured:false,active:true,sortOrder:0});setPick('');setEd({});reload();toast('Deal added')}catch(x){toast(x.message,'destructive')}};
 const save=async r=>{const v=cur(r);try{await api('PUT','/deals/'+r.id,{productId:+v.productId,featured:!!v.featured,active:!!v.active,sortOrder:+(v.sortOrder||0)});setEd(x=>{const y={...x};delete y[r.id];return y});reload();toast('Deal saved')}catch(x){toast(x.message,'destructive')}};
 const remove=async r=>{try{await api('DELETE','/deals/'+r.id);reload();toast('Deal removed')}catch(x){toast(x.message,'destructive')}};
 return <Wait d={d} e={e}>{d&&<Card hideOverflow><Card.Header title="Deals of the day" subtitle="The featured product appears in the large Deal of the day card. Other active deals appear beside it, sorted by order."/><Card.Divider/>
  <Table data={d[0]} columns={[
   {title:'Product',render:r=><Dropdown options={opts} selectedId={cur(r).productId} onSelect={o=>change(r,'productId',o.id)}/>},
   {title:'Featured',render:r=><ToggleSwitch checked={!!cur(r).featured} onChange={()=>change(r,'featured',!cur(r).featured)}/>},
   {title:'Active',render:r=><ToggleSwitch checked={!!cur(r).active} onChange={()=>change(r,'active',!cur(r).active)}/>},
   {title:'Order',render:r=><NumberInput value={cur(r).sortOrder} onChange={v=>change(r,'sortOrder',v||0)}/>},
   {title:'',render:r=><Box gap="SP1"><Button size="tiny" onClick={()=>save(r)}>Save</Button><Button size="tiny" priority="secondary" onClick={()=>remove(r)}>Remove</Button></Box>,width:'170px'}]}>
   <TableToolbar><TableToolbar.ItemGroup position="start"><TableToolbar.Item><Dropdown size="small" placeholder="Choose a product to add" options={opts} selectedId={pick} onSelect={o=>setPick(o.id)}/></TableToolbar.Item><TableToolbar.Item><Button size="small" onClick={add} disabled={!pick}>Add deal</Button></TableToolbar.Item></TableToolbar.ItemGroup></TableToolbar><Table.Content/></Table></Card>}</Wait>}

function Audit(){const [d,e]=useLoad(()=>api('GET','/audit'),[]);
 return <Wait d={d} e={e}>{d&&<Card hideOverflow><Table data={d} columns={[{title:'When',render:r=>when(r.created_at)},{title:'Admin',render:r=>r.admin},{title:'Action',render:r=>r.action},{title:'Entity',render:r=>`${r.entity_type} ${r.entity_id??''}`},{title:'Detail',render:r=><Text size="tiny" secondary>{r.detail}</Text>}]}><Table.Content/></Table></Card>}</Wait>}

function Reports(){const today=new Date().toISOString().slice(0,10),start=new Date(Date.now()-29*864e5).toISOString().slice(0,10),[from,setFrom]=useState(start),[to,setTo]=useState(today);
 const [d,e]=useLoad(()=>api('GET',`/reports/sales?${new URLSearchParams({from,to})}`),[from,to]);
 const csv=()=>{if(!d)return;const quote=v=>'"'+String(v??'').replaceAll('"','""')+'"',lines=[['Date','Orders','Revenue'],...d.series.map(x=>[x.day,x.orders,x.revenue])].map(r=>r.map(quote).join(',')).join('\r\n'),url=URL.createObjectURL(new Blob([lines],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=`sales-${from}-to-${to}.csv`;a.click();URL.revokeObjectURL(url)};
 return <Wait d={d} e={e}>{d&&<Layout gap="24px"><Cell><Card><Card.Content><Box gap="SP3" align="center"><FormField label="From"><input type="date" value={from} max={to} onChange={e=>setFrom(e.target.value)}/></FormField><FormField label="To"><input type="date" value={to} min={from} max={today} onChange={e=>setTo(e.target.value)}/></FormField><Button onClick={csv}>Export CSV</Button></Box></Card.Content></Card></Cell>
  <Cell span={3}><Stat title="Orders" value={String(d.summary.orders)}/></Cell><Cell span={3}><Stat title="Revenue" value={BDT(d.summary.revenue)}/></Cell><Cell span={3}><Stat title="Discounts" value={BDT(d.summary.discounts)}/></Cell><Cell span={3}><Stat title="Average order" value={BDT(d.summary.average_order)}/></Cell>
  <Cell span={6}><Card hideOverflow><Card.Header title="Sales by day"/><Card.Divider/><Table data={d.series} columns={[{title:'Day',render:r=>String(r.day).slice(0,10)},{title:'Orders',render:r=>r.orders},{title:'Revenue',render:r=>BDT(r.revenue)}]}><Table.Content/></Table></Card></Cell>
  <Cell span={6}><Card hideOverflow><Card.Header title="Revenue by category"/><Card.Divider/><Table data={d.categories} columns={[{title:'Category',render:r=>r.category},{title:'Units',render:r=>r.units},{title:'Revenue',render:r=>BDT(r.revenue)}]}><Table.Content/></Table></Card></Cell>
  <Cell><Card hideOverflow><Card.Header title="Best selling products"/><Card.Divider/><Table data={d.products} columns={[{title:'Product',render:r=>r.product},{title:'Units',render:r=>r.units},{title:'Revenue',render:r=>BDT(r.revenue)}]}><Table.Content/></Table></Card></Cell></Layout>}</Wait>}

function Accounts({me,toast}){
 const today=new Date().toISOString().slice(0,10),start=new Date(Date.now()-29*864e5).toISOString().slice(0,10);
 const [from,setFrom]=useState(start),[to,setTo]=useState(today),[type,setType]=useState(''),[addOpen,setAddOpen]=useState(false);
 const [form,setForm]=useState({entryType:'expense',category:'Marketing',amount:null,entryDate:today,reference:'',note:''});
 const [d,e,reload]=useLoad(()=>api('GET',`/accounts?${new URLSearchParams({from,to,type})}`),[from,to,type]);
 const canWrite=['owner','manager','finance_manager'].includes(me.role);
 const saveEntry=async()=>{
  const amt=+form.amount;
  if(!Number.isFinite(amt)||amt<=0)return toast('Enter an amount greater than 0','destructive');
  if(!form.category||form.category.trim().length<2)return toast('Enter a category','destructive');
  try{await api('POST','/accounts',{...form,category:form.category.trim(),amount:amt});toast('Entry added');setAddOpen(false);setForm({entryType:'expense',category:'Marketing',amount:null,entryDate:today,reference:'',note:''});reload()}catch(x){toast(x.message,'destructive')}
 };
 const delEntry=async id=>{try{await api('DELETE','/accounts/'+id);toast('Entry deleted');reload()}catch(x){toast(x.message,'destructive')}};
 const rows=d?.ledger||d?.entries||[];
 return <><Wait d={d} e={e}>{d&&<Layout gap="20px">
  <Cell><Card><Card.Content><Box gap="SP3" align="center" verticalAlign="bottom" style={{flexWrap:'wrap'}}>
   <FormField label="From"><input type="date" value={from} max={to} onChange={ev=>setFrom(ev.target.value)} style={{padding:'6px 10px',border:'1px solid #cbd5e1',borderRadius:6}}/></FormField>
   <FormField label="To"><input type="date" value={to} min={from} max={today} onChange={ev=>setTo(ev.target.value)} style={{padding:'6px 10px',border:'1px solid #cbd5e1',borderRadius:6}}/></FormField>
   <FormField label="Type"><Dropdown size="small" options={[{id:'',value:'All (sales, income, expense)'},{id:'sale',value:'Order sales'},{id:'income',value:'Income / Earning'},{id:'expense',value:'Expense'}]} selectedId={type} onSelect={o=>setType(o.id)}/></FormField>
   {canWrite&&<Button onClick={()=>setAddOpen(true)} disabled={!!d.migrationNeeded}>+ Add income / expense</Button>}
  </Box></Card.Content></Card></Cell>
  <Cell span={3}><Stat title="Order Sales" value={BDT(d.summary.salesRevenue)} sub={`${d.summary.ordersCount} orders · Paid ${BDT(d.summary.paidRevenue??0)}`}/></Cell>
  <Cell span={3}><Stat title="Other Earnings" value={BDT(d.summary.otherIncome)} sub={`Pending COD: ${BDT(d.summary.pendingRevenue??0)}`}/></Cell>
  <Cell span={3}><Stat title="Total Expenses" value={BDT(d.summary.totalExpenses)} sub="Costs & payouts"/></Cell>
  <Cell span={3}><Stat title="Net Profit" value={BDT(d.summary.netProfit)} sub={`Total Earnings: ${BDT(d.summary.totalEarnings)}`}/></Cell>
  <Cell><Card hideOverflow><Card.Header title="Sales, Earnings & Expenses Ledger" subtitle="Includes non-cancelled/non-returned order sales plus manual income and expense entries."/><Card.Divider/>
   {rows.length?<Table data={rows} columns={[
    {title:'Date',width:'110px',render:r=>String(r.entry_date).slice(0,10)},
    {title:'Type',width:'100px',render:r=><Badge skin={r.entry_type==='expense'?'danger':r.entry_type==='sale'?'standard':'success'} size="small">{r.entry_type}</Badge>},
    {title:'Category',render:r=>r.category},
    {title:'Amount',width:'130px',render:r=><Text weight="bold" skin={r.entry_type==='expense'?'error':'standard'}>{r.entry_type==='expense'?'−':'+'}{BDT(r.amount)}</Text>},
    {title:'Reference / Note',render:r=><Box direction="vertical"><Text size="small">{r.note||'—'}</Text>{r.reference&&<Text size="tiny" secondary>Ref: {r.reference}</Text>}</Box>},
    {title:'Added by',render:r=>r.admin||'—'},
    {title:'',width:'90px',render:r=>canWrite&&r.source==='manual'&&<Button size="tiny" priority="secondary" skin="destructive" onClick={()=>delEntry(r.id)}>Delete</Button>}
   ]}><Table.Content/></Table>:<Box padding="SP6" align="center"><Text secondary>No sales, earnings, or expenses recorded in this date range.</Text></Box>}
  </Card></Cell>
 </Layout>}</Wait>
 {addOpen&&<Modal isOpen onRequestClose={()=>setAddOpen(false)} shouldCloseOnOverlayClick><CustomModalLayout title="Add account entry" primaryButtonText="Save entry" primaryButtonOnClick={saveEntry} secondaryButtonText="Cancel" secondaryButtonOnClick={()=>setAddOpen(false)} onCloseButtonClick={()=>setAddOpen(false)} content={<Layout gap="14px">
  <Cell span={6}><FormField label="Type"><Dropdown options={[{id:'income',value:'Income / Earning'},{id:'expense',value:'Expense'}]} selectedId={form.entryType} onSelect={o=>setForm({...form,entryType:o.id})}/></FormField></Cell>
  <Cell span={6}><FormField label="Date"><input type="date" value={form.entryDate} onChange={ev=>setForm({...form,entryDate:ev.target.value})} style={{width:'100%',padding:'7px 10px',border:'1px solid #cbd5e1',borderRadius:6}}/></FormField></Cell>
  <Cell span={6}><FormField label="Category"><Input placeholder="e.g. Sales, Rent, Ads, Salary" value={form.category} onChange={ev=>setForm({...form,category:ev.target.value})}/></FormField></Cell>
  <Cell span={6}><FormField label="Amount (৳)"><NumberInput value={form.amount} min={1} onChange={v=>setForm({...form,amount:v})}/></FormField></Cell>
  <Cell><FormField label="Reference (optional)"><Input placeholder="Invoice # or receipt" value={form.reference} onChange={ev=>setForm({...form,reference:ev.target.value})}/></FormField></Cell>
  <Cell><FormField label="Note"><InputArea rows={2} value={form.note} onChange={ev=>setForm({...form,note:ev.target.value})}/></FormField></Cell>
 </Layout>}/></Modal>}</>;
}

function SiteSettings({me,toast}){
 const [d,e,reload]=useLoad(()=>api('GET','/site-settings'),[]);
 const [f,setF]=useState(null),[busy,setBusy]=useState(false);
 const [perms,setPerms]=useState(null),[roleSel,setRoleSel]=useState('manager');
 const isOwner=me.role==='owner';
 useEffect(()=>{if(d)setF(d)},[d]);
 useEffect(()=>{if(isOwner)api('GET','/permissions').then(setPerms).catch(()=>{})},[isOwner]);
 const saveSite=async()=>{setBusy(true);try{await api('PUT','/site-settings',{site_name:f.site_name,site_title:f.site_title,site_address:f.site_address||'',seo_description:f.seo_description||'',seo_keywords:f.seo_keywords||'',ga_measurement_id:f.ga_measurement_id||''});toast('Site settings saved');reload()}catch(x){toast(x.message,'destructive')}setBusy(false)};
 const uploadLogo=async file=>{if(!file)return;try{const fm=new FormData();fm.set('image',file);const r=await api('POST','/site-settings/logo',null,fm);setF(x=>({...x,site_logo:r.site_logo}));toast('Logo uploaded')}catch(x){toast(x.message,'destructive')}};
 const togglePerm=key=>{setPerms(p=>{const cur=new Set(p.rolePermissions[roleSel]||[]);if(cur.has(key))cur.delete(key);else cur.add(key);return {...p,rolePermissions:{...p.rolePermissions,[roleSel]:[...cur]}}})};
 const savePerms=async()=>{try{await api('PUT','/permissions/'+encodeURIComponent(roleSel),{permissions:perms.rolePermissions[roleSel]||[]});toast(`Permissions saved for ${roleSel}`)}catch(x){toast(x.message,'destructive')}};
 return <Wait d={d&&f} e={e}>{f&&<Layout gap="24px">
  <Cell><Card><Card.Header title="Site Identity & Logo" subtitle="Manage store name, browser title, and logo."/><Card.Divider/><Card.Content><Layout gap="16px">
   <Cell span={6}><FormField label="Site name"><Input value={f.site_name||''} onChange={ev=>setF({...f,site_name:ev.target.value})}/></FormField></Cell>
   <Cell span={6}><FormField label="Site title (browser tab)"><Input value={f.site_title||''} onChange={ev=>setF({...f,site_title:ev.target.value})}/></FormField></Cell>
   <Cell><FormField label="Store address"><InputArea rows={2} value={f.site_address||''} onChange={ev=>setF({...f,site_address:ev.target.value})}/></FormField></Cell>
   <Cell><FormField label="Site logo"><div className="ss-logo-box">{f.site_logo?<img src={f.site_logo} alt="Site logo" className="ss-logo-img"/>:<div className="ss-logo-img" style={{display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,color:'#6b7280'}}>No logo</div>}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={ev=>uploadLogo(ev.target.files?.[0])}/></div></FormField></Cell>
  </Layout></Card.Content></Card></Cell>
  <Cell><Card><Card.Header title="SEO & Google Analytics" subtitle="Search engine metadata and analytics tracking ID."/><Card.Divider/><Card.Content><Layout gap="16px">
   <Cell><FormField label="SEO meta description"><InputArea rows={3} value={f.seo_description||''} onChange={ev=>setF({...f,seo_description:ev.target.value})}/></FormField></Cell>
   <Cell span={6}><FormField label="SEO keywords (comma separated)"><Input value={f.seo_keywords||''} onChange={ev=>setF({...f,seo_keywords:ev.target.value})}/></FormField></Cell>
   <Cell span={6}><FormField label="Google Analytics Measurement ID"><Input placeholder="G-XXXXXXXXXX" value={f.ga_measurement_id||''} onChange={ev=>setF({...f,ga_measurement_id:ev.target.value})}/></FormField></Cell>
   <Cell><Button onClick={saveSite} disabled={busy}>{busy?'Saving…':'Save site settings'}</Button></Cell>
  </Layout></Card.Content></Card></Cell>
  {isOwner&&perms&&<Cell><Card><Card.Header title="User Permissions" subtitle="Choose which permissions each admin role has (owner always has full access)."/><Card.Divider/><Card.Content><Layout gap="16px">
   <Cell span={4}><FormField label="Role"><Dropdown options={perms.roles.filter(r=>r.name!=='owner').map(r=>({id:r.name,value:r.name.replaceAll('_',' ')}))} selectedId={roleSel} onSelect={o=>setRoleSel(o.id)}/></FormField></Cell>
   <Cell><div className="ss-perm-grid">{perms.permissions.map(p=><label key={p.permission_key} className="ss-perm-item"><input type="checkbox" checked={(perms.rolePermissions[roleSel]||[]).includes(p.permission_key)} onChange={()=>togglePerm(p.permission_key)}/><span>{p.permission_key}</span></label>)}</div></Cell>
   <Cell><Button onClick={savePerms}>Save permissions for {roleSel.replaceAll('_',' ')}</Button></Cell>
  </Layout></Card.Content></Card></Cell>}
 </Layout>}</Wait>;
}

const PAGES={dash:Dash,products:Products,categories:Categories,banners:Banners,deals:Deals,inventory:Inventory,orders:Orders,customers:Customers,accounts:Accounts,reports:Reports,tryon:TryOn,coupons:Coupons,site:SiteSettings,admins:Admins,audit:Audit};
export default function App(){
 const [me,setMe]=useState(undefined),[view,setView]=useState('dash'),[nav,setNav]=useState(false),[note,setNote]=useState(null);
 const toast=useCallback((text,type='success')=>{setNote({text,type});setTimeout(()=>setNote(null),3200)},[]);
 useEffect(()=>{(async()=>{await token();try{setMe((await api('GET','/me')).admin)}catch{setMe(null)}})()},[]);
 if(me===undefined)return <WixDesignSystemProvider><Box height="100vh" align="center" verticalAlign="middle"><Loader/></Box></WixDesignSystemProvider>;
 if(!me)return <WixDesignSystemProvider><Login onIn={a=>{setMe(a)}}/></WixDesignSystemProvider>;
 const Pg=PAGES[view],title=NAV.find(n=>n[0]===view)[1];
 return <WixDesignSystemProvider><Box height="100vh">
  <div className="no-print" style={{display:'flex',flexShrink:0}}><SidebarNext isLoading={false} selectedKey={view} hidden={false} header={<Box padding="SP4"><Text light weight="bold" size="medium">MANTO</Text></Box>} footer={<Box direction="vertical" padding="SP3" gap="SP2"><Text light size="tiny">{me.name} · {me.role}</Text><Button size="tiny" skin="light" priority="secondary" onClick={async()=>{await api('POST','/logout');await token();setMe(null)}}>Sign out</Button></Box>}>
   {NAV.filter(n=>!n[3]||(Array.isArray(n[3])?n[3].includes(me.role):n[3]===me.role)).map(n=><SidebarItemNext key={n[0]} itemKey={n[0]} prefix={n[2]} onClick={()=>setView(n[0])}>{n[1]}</SidebarItemNext>)}</SidebarNext></div>
  <Box flexGrow={1} direction="vertical" style={{overflow:'auto'}}><Page height="100vh"><Page.Header title={title} subtitle={view==='dash'?'Store overview':''}/><Page.Content><Pg me={me} toast={toast} onNav={setView}/></Page.Content></Page></Box>
  {note&&<div className="no-print" style={{position:'fixed',top:16,left:'50%',transform:'translateX(-50%)',zIndex:9999}}><FloatingNotification type={note.type} text={note.text} showCloseButton onClose={()=>setNote(null)}/></div>}
 </Box></WixDesignSystemProvider>}
