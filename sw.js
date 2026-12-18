/* DexX FetchProxy — static Pages Service Worker. No Pages Functions required. */
importScripts("/xk/sw/config.js","/xk/sw/storage.js","/xk/sw/scramjet-state.js","/xk/sw/codec.js","/xk/sw/routes.js","/xk/sw/compat.js","/xk/sw/sessions.js","/xk/sw/inject.js","/xk/sw/errors.js","/xk/sw/monaco.js","/xk/sw/fetch.js","/xk/sw/lifecycle.js");
const X=self.XKSW;
const isLocalAsset=path=>X.CONTROL_PATHS.has(path)||path.startsWith("/xk/")||path.startsWith("/js/")||path.startsWith("/eruda/")||path.startsWith("/eruda-plugins/")||path.startsWith("/monaco/")||path.startsWith("/wisp/")||path.startsWith("/__xk_errors__/");
const isProxyRuntimeAsset=path=>path.startsWith("/xk/runtime/")||path.startsWith("/xk/sw/")||path.startsWith("/xk/errors/")||path==="/js/penguin-eruda.js"||path==="/js/eruda-controls.js"||path.startsWith("/eruda/")||path.startsWith("/eruda-plugins/")||path.startsWith("/monaco/")||path.startsWith("/wisp/")||path.startsWith("/__xk_errors__/");
const requestDetails=request=>{
 const headers={};try{request.headers.forEach((value,key)=>{headers[key]=/authorization|cookie|token|api[-_]?key|secret|password/i.test(key)?"[redacted]":String(value).slice(0,500);});}catch(_){}
 return{headers,referrer:request.referrer,referrerPolicy:request.referrerPolicy,cache:request.cache,credentials:request.credentials,redirect:request.redirect,integrity:request.integrity,keepalive:request.keepalive,bodyPresent:request.body!==null,bodyUsed:request.bodyUsed};
};
const legacyCleanPath=internal=>{
 const base=new URL(internal.session.target),current=new URL(internal.target),directory=new URL(".",base.href);
 let relative;
 if(current.origin===base.origin&&current.pathname.startsWith(directory.pathname))relative=current.pathname.slice(directory.pathname.length);
 else relative=current.pathname.replace(/^\/+/, "");
 return (relative?"/"+relative:"/")+current.search;
};
self.addEventListener("install",event=>event.waitUntil(Promise.all([self.skipWaiting(),X.warmMonacoCore().catch(error=>console.warn("[DexX Monaco] Core warm deferred:",error)),X.warmErudaAssets().catch(error=>console.warn("[DexX Eruda] Asset warm deferred:",error))])));
self.addEventListener("activate",event=>event.waitUntil((async()=>{await X.ensureScramjetDB();await X.claimClients();console.info("[DexX FetchProxy] active",X.VERSION,"scope:",self.registration.scope,"default target:",(await X.getStickyTarget())||"(none)");})()));
self.addEventListener("message",event=>X.handleMessage(event));
self.addEventListener("fetch",event=>{
 const request=event.request,url=new URL(request.url);
 if(url.origin===self.location.origin&&url.pathname.startsWith("/monaco/")){event.respondWith(X.serveMonaco(request));return;}
 if(url.origin===self.location.origin&&(url.pathname.startsWith("/eruda/")||url.pathname.startsWith("/eruda-plugins/")||url.pathname==="/js/penguin-eruda.js"||url.pathname==="/xk/runtime/service-workers.js"||url.pathname==="/xk/runtime/service-worker-worker.js"||url.pathname==="/xk/runtime/worker.js"||url.pathname.startsWith("/xk/runtime/dexx-")||url.pathname.startsWith("/xk/runtime/dexx-settings/")||url.pathname==="/xk/runtime/dexx-eruda-appearance.js"||url.pathname.startsWith("/wisp/"))){event.respondWith(X.serveRuntimeAsset(request));return;}
 if(url.origin===self.location.origin&&url.searchParams.has("__xk_vsw_worker")){
  event.respondWith((async()=>{
   const clean=new URL(request.url);clean.searchParams.delete("__xk_vsw_worker");
   const session=await X.getSessionForEvent(event);
   if(!session)return fetch(request);
   const cleanRequest=new Request(clean.href,request);
   return X.fetchTarget(cleanRequest,session.target,session,event);
  })());
  return;
 }
 if(url.origin===self.location.origin&&X.CONTROL_PATHS.has(url.pathname)&&event.clientId){
  event.respondWith((async()=>{
   const clientTarget=await X.getClientStickyTarget(event.clientId);
   if(!clientTarget)return fetch(request);
   const session=await X.getSessionForEvent(event);if(!session)return fetch(request);
   let client=null;try{client=await self.clients.get(event.clientId)}catch(_){}
   if(client&&client.type!=="window")return X.fetchTarget(request,session.target,session,event);
   const upstream=X.buildUpstreamRequest(request,session.target);
   const virtual=await X.dispatchVirtualServiceWorker(request,upstream.url,event);
   return virtual||X.fetchTarget(request,session.target,session,event);
  })());
  return;
 }
 if(url.origin===self.location.origin&&isLocalAsset(url.pathname)&&url.pathname!=="/"&&!isProxyRuntimeAsset(url.pathname)&&event.clientId){
  event.respondWith((async()=>{
   const clientTarget=await X.getClientStickyTarget(event.clientId);
   if(!clientTarget)return fetch(request);
   const session=await X.getSessionForEvent(event);if(!session)return fetch(request);
   const client=await self.clients.get(event.clientId).catch(()=>null);
   if(client&&client.type!=="window")return X.fetchTarget(request,session.target,session,event);
   const upstream=X.buildUpstreamRequest(request,session.target);
   const virtual=await X.dispatchVirtualServiceWorker(request,upstream.url,event);
   return virtual||X.fetchTarget(request,session.target,session,event);
  })());
  return;
 }
 if(url.origin===self.location.origin&&isLocalAsset(url.pathname)&&url.pathname!=="/"&&event.clientId){
  event.respondWith((async()=>{
   let client=null;try{client=await self.clients.get(event.clientId)}catch(_){}
   if(!client||client.type==="window")return fetch(request);
   const session=await X.getSessionForEvent(event);if(!session)return fetch(request);
   return X.fetchTarget(request,session.target,session,event);
  })());
  return;
 }
 if(url.origin!==self.location.origin){
  event.respondWith((async()=>{const virtual=await X.dispatchVirtualServiceWorker(request,request.url,event);return virtual||fetch(request)})());
  return;
 }
 if(isLocalAsset(url.pathname)&&url.pathname!=="/")return;
 event.respondWith((async()=>{
  let internal=null,session=null,target=null;
  try{
   // Legacy routes are accepted only as migration input. Immediately collapse
   // them into the clean sticky-origin URL space instead of serving them.
   internal=await X.parseSessionRoute(url);
   if(internal){
    if(internal.error)return X.errorResponse(internal.error,{title:"SESSION ROUTE INVALID",phase:"session-route",status:400,request:request.url,sessionId:internal.sessionId,clientId:event.clientId,resultingClientId:event.resultingClientId,method:request.method,requestMode:request.mode,destination:request.destination,requestDetails:requestDetails(request)});
    await X.bindSession(event,internal.session);
    const clean=legacyCleanPath(internal);
    if(isLocalAsset(new URL(internal.target).pathname)){
     const redirectUrl=new URL(clean,self.location.origin);redirectUrl.searchParams.set("__xk_vsw_worker","1");
     return Response.redirect(redirectUrl.href,302);
    }
    return Response.redirect(clean,302);
   }
   let route;try{route=X.parseTargetRoute(url);}catch(error){return X.errorResponse(error,{title:"INVALID TARGET ROUTE",phase:"route-decode",status:400,request:request.url,clientId:event.clientId,resultingClientId:event.resultingClientId,method:request.method,requestDetails:requestDetails(request)});}
   if(route){
    target=route.target;session=await X.createSession(target);await X.setStickyTargetForEvent(event,target);await X.bindSession(event,session);
    return Response.redirect("/",302);
   }
   session=await X.getSessionForEvent(event);
   if(!session)return fetch(request);
   target=session.target;
   const upstreamForWorker=X.buildUpstreamRequest(request,target);
   const virtualResponse=await X.dispatchVirtualServiceWorker(request,upstreamForWorker.url,event);
   if(virtualResponse)return virtualResponse;
   return await X.fetchTarget(request,target,session,event);
  }catch(error){
   console.error("[DexX FetchProxy] request failed",error);
   return X.errorResponse(error,{title:"UPSTREAM REQUEST FAILURE",phase:"fetch",status:502,target:target||session?.target,request:request.url,sessionId:session?.id||internal?.sessionId,clientId:event.clientId,resultingClientId:event.resultingClientId,method:request.method,requestMode:request.mode,destination:request.destination,requestDetails:requestDetails(request)});
  }
 })());
});