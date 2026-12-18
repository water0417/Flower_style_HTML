type Context={csrf:()=>string;setCsrf:(token:string)=>void;unauthenticated:()=>void}
export async function requestJson(path:string,method:string,data:unknown,context:Context,retried=false):Promise<any>{
 const response=await fetch('/api'+path,{method,credentials:'same-origin',headers:{'Content-Type':'application/json',...(method==='GET'?{}:{'X-CSRF-Token':context.csrf()})},...(data===undefined?{}:{body:JSON.stringify(data)}),signal:AbortSignal.timeout(15000)})
 const body=response.status===204?null:await response.json().catch(()=>({detail:'服务暂时不可用'}))
 if(!response.ok){
  // A CSRF rejection occurs before the mutation. Retry once with the same payload/nonce.
  if(method!=='GET'&&response.status===403&&!retried&&typeof body?.detail==='string'&&body.detail.startsWith('CSRF 校验失败')){
   const fresh=await fetch('/api/auth/csrf',{credentials:'same-origin',signal:AbortSignal.timeout(10000)})
   const result=await fresh.json().catch(()=>null)
   if(fresh.ok&&typeof result?.csrf_token==='string'){
    context.setCsrf(result.csrf_token)
    return requestJson(path,method,data,context,true)
   }
  }
  if(response.status===401)context.unauthenticated()
  throw new Error(typeof body?.detail==='string'?body.detail:'请求失败，请重试')
 }
 if(path==='/auth/csrf'&&typeof body?.csrf_token==='string')context.setCsrf(body.csrf_token)
 return body
}
