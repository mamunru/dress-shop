let csrf=null;
export async function token(){csrf=(await (await fetch('/api/v1/csrf',{headers:{'X-Area':'admin'},credentials:'same-origin'})).json()).token}
export async function api(method,path,body,form){
 const go=async()=>{if(method!=='GET'&&!csrf)await token();const h={'X-Area':'admin'};if(csrf)h['X-CSRF-Token']=csrf;let b;if(form)b=form;else if(body){h['Content-Type']='application/json';b=JSON.stringify(body)}
  return fetch('/api/v1/admin'+path,{method,headers:h,body:b,credentials:'same-origin'})};
 let r=await go();if(r.status===403){await token();r=await go()}
 let d=null;try{d=await r.json()}catch{}
 if(!r.ok){const e=new Error((d?.error||'Request failed')+(d?.code&&r.status==400?' ('+d.code+')':''));e.status=r.status;throw e}return d}
export const BDT=n=>'৳'+(+n||0).toLocaleString('en-US');
export const when=d=>d?new Date(d).toLocaleString():'';
