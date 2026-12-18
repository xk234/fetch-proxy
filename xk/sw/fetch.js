/* Session-aware upstream fetch with isolated, fail-open Eruda injection and Wisp failover. */
(() => {
 const X=self.XKSW;
 X.isNavigation=request=>request.mode==="navigate"||["document","iframe"].includes(request.destination);

 X.dispatchVirtualServiceWorker=async(request,target,event)=>{
  if(request.headers.has("x-dexx-sw-bypass")||!event?.clientId)return null;
  let owner=X.virtualSWClients?.get(event.clientId);if(!owner)try{owner=await X.getState("virtual-sw-client:"+event.clientId)}catch(_){}
  if(!owner||!owner.origin)return null;
  const path=new URL(request.url).pathname;
  if(path.startsWith("/__xk__/"))return null;
  let client;try{client=await self.clients.get(event.clientId)}catch(_){return null}
  if(!client||client.type!=="window"||typeof client.postMessage!=="function")return null;
  let body=null;
  if(request.method!=="GET"&&request.method!=="HEAD"){try{body=await request.clone().arrayBuffer()}catch(_){return null}}
  const channel=new MessageChannel();let timer=0;
  const result=new Promise((resolve,reject)=>{
   timer=setTimeout(()=>reject(new Error("Virtual Service Worker fetch bridge timed out")),5000);
   channel.port1.onmessage=e=>{clearTimeout(timer);resolve(e.data||{})};
   channel.port1.onmessageerror=()=>{clearTimeout(timer);reject(new Error("Virtual Service Worker response channel failed"))};
  });
  try{
   client.postMessage({type:"DEXX_VIRTUAL_SW_FETCH",request:{url:target,method:request.method,headers:[...request.headers],body,mode:request.mode,credentials:request.credentials,redirect:request.redirect,cache:request.cache,referrer:request.referrer,referrerPolicy:request.referrerPolicy,integrity:request.integrity,keepalive:request.keepalive,destination:request.destination}},body?[channel.port2,body]:[channel.port2]);
   const answer=await result;
   try{channel.port1.close()}catch(_){}
   if(!answer.handled)return null;
   if(answer.error)return Response.error();
   if(!Number.isInteger(answer.status)||answer.status<200||answer.status>599)return null;
   const noBody=[204,205,304].includes(answer.status);
   return new Response(noBody?null:answer.body,{status:answer.status,statusText:answer.statusText,headers:answer.headers||[]});
  }catch(error){clearTimeout(timer);try{channel.port1.close()}catch(_){}console.warn("[DexX SW] Virtual fetch dispatch failed; using network:",error);return null}
 };

 const WISP_RETRY_STATUSES=new Set([403,407,429,451,500,502,503,504,520,521,522,523,524,525,526,530]);
 X.fetchViaWisp=async(upstreamRequest,event)=>{
  if(!event?.clientId||upstreamRequest.headers.has("x-dexx-wisp-bypass"))return null;
  let client=null;try{client=await self.clients.get(event.clientId)}catch(_){}
  if(!client||client.type!=="window"||typeof client.postMessage!=="function")return null;
  let body=null;
  if(upstreamRequest.method!=="GET"&&upstreamRequest.method!=="HEAD"){
   try{body=await upstreamRequest.clone().arrayBuffer()}catch(_){return null}
   if(body.byteLength>16*1024*1024){console.warn("[DexX Wisp] Request body exceeds the 16 MiB bridge limit");return null}
  }
  const channel=new MessageChannel();let timer=0;
  const answerPromise=new Promise((resolve,reject)=>{
   timer=setTimeout(()=>reject(new Error("Wisp bridge timed out")),40_000);
   channel.port1.onmessage=e=>{clearTimeout(timer);resolve(e.data||{})};
   channel.port1.onmessageerror=()=>{clearTimeout(timer);reject(new Error("Wisp response channel failed"))};
  });
  try{
   const message={type:"DEXX_WISP_FETCH",request:{url:upstreamRequest.url,method:upstreamRequest.method,headers:[...upstreamRequest.headers],body}};
   client.postMessage(message,body?[channel.port2,body]:[channel.port2]);
   const answer=await answerPromise;
   try{channel.port1.close()}catch(_){}
   if(!answer.ok||!Number.isInteger(answer.status)||answer.status<200||answer.status>599)throw new Error(answer.error||"Wisp bridge returned an invalid response");
   const headers=new Headers();
   for(const pair of answer.headers||[])try{headers.append(pair[0],pair[1])}catch(_){}
   headers.set("x-dexx-wisp-transport","libcurl");
   if(answer.server)headers.set("x-dexx-wisp-server",String(answer.server));
   const noBody=[204,205,304].includes(answer.status);
   return new Response(noBody?null:answer.body,{status:answer.status,statusText:answer.statusText||"",headers});
  }catch(error){
   clearTimeout(timer);try{channel.port1.close()}catch(_){}
   console.warn("[DexX Wisp] Request fallback failed:",upstreamRequest.url,error);
   return null;
  }
 };

 X.fetchTarget=async(request,target,session,event)=>{
  const storedSettings=await X.getActiveWindowSettings(event).catch(()=>null);
  const windowSettings=storedSettings&&storedSettings.targetOrigin===new URL(target).origin?storedSettings:null;
  const upstreamRequest=X.buildUpstreamRequest(request,target,windowSettings);
  let response,usedWisp=false,networkError=null;
  try{response=await fetch(upstreamRequest)}
  catch(error){networkError=error}
  if(networkError){
   const requestedUrl=new URL(request.url);
   if(request.method==="GET"&&requestedUrl.pathname==="/favicon.ico"&&request.destination==="image"){
    return new Response(null,{status:204,headers:{"cache-control":"no-store","x-xk-favicon-fallback":"empty"}});
   }
   response=await X.fetchViaWisp(upstreamRequest,event);
   if(!response)throw networkError;
   usedWisp=true;
  }else if(WISP_RETRY_STATUSES.has(response.status)){
   const fallback=await X.fetchViaWisp(upstreamRequest,event);
   if(fallback){response=fallback;usedWisp=true}
  }
  const finalTarget=response.url||target;
  const isDocument=X.isNavigation(request)&&request.method!=="HEAD";
  const headers=new Headers(response.headers);
  for(const name of ["set-cookie","set-cookie2","content-length","content-encoding","cross-origin-opener-policy","cross-origin-embedder-policy","cross-origin-resource-policy","x-frame-options"])headers.delete(name);
  if(usedWisp)headers.set("x-dexx-transport-used","wisp");
  const safe=X.applyProxyResponseHeaders(headers,finalTarget,X.isNavigation(request));
  const safeResponse=new Response(response.body,{status:response.status,statusText:response.statusText,headers:safe});
  if(isDocument)return X.injectDocument(safeResponse,finalTarget,session,request);
  return safeResponse;
 };
})();
