/* XK static proxy — modular Service Worker. HTML injection is enabled; upstream JS/CSS source is not rewritten. */
importScripts("/xk/sw/config.js","/xk/sw/storage.js","/xk/sw/scramjet-state.js","/xk/sw/codec.js","/xk/sw/routes.js","/xk/sw/compat.js","/xk/sw/sessions.js","/xk/sw/inject.js","/xk/sw/errors.js","/xk/sw/fetch.js","/xk/sw/lifecycle.js");
const X=self.XKSW;
const isLocalAsset=path=>X.CONTROL_PATHS.has(path)||path==="/index.html"||path.startsWith("/xk/")||path.startsWith("/js/")||path.startsWith("/eruda/")||path.startsWith("/eruda-plugins/")||path.startsWith("/monaco/")||path.startsWith("/__xk_errors__/");
const requestDetails=request=>{
 const headers={};try{request.headers.forEach((value,key)=>{headers[key]=/authorization|cookie|token|api[-_]?key|secret|password/i.test(key)?"[redacted]":String(value).slice(0,500);});}catch(_){}
 return{headers,referrer:request.referrer,referrerPolicy:request.referrerPolicy,cache:request.cache,credentials:request.credentials,redirect:request.redirect,integrity:request.integrity,keepalive:request.keepalive,bodyPresent:request.body!==null,bodyUsed:request.bodyUsed};
};
self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{await X.ensureScramjetDB();await X.claimClients();console.info("[XK SW] active",X.VERSION,"scope:",self.registration.scope,"default target:",(await X.getStickyTarget())||"(none)");})()));
self.addEventListener("message",event=>X.handleMessage(event));
self.addEventListener("fetch",event=>{
 const request=event.request,url=new URL(request.url);if(url.origin!==self.location.origin||isLocalAsset(url.pathname))return;
 event.respondWith((async()=>{
  let internal=null,session=null,target=null;
  try{
   internal=await X.parseSessionRoute(url);
   if(internal){
    if(internal.error)return X.errorResponse(internal.error,{title:"SESSION ROUTE INVALID",phase:"session-route",status:400,request:request.url,sessionId:internal.sessionId,clientId:event.clientId,resultingClientId:event.resultingClientId,method:request.method,requestMode:request.mode,destination:request.destination,requestDetails:requestDetails(request)});
    session=internal.session;target=internal.target;await X.bindSession(event,session,X.isNavigation(request)?target:null);
    return await X.fetchTarget(request,target,session);
   }
   let route;try{route=X.parseTargetRoute(url);}catch(error){return X.errorResponse(error,{title:"INVALID TARGET ROUTE",phase:"route-decode",status:400,request:request.url,clientId:event.clientId,resultingClientId:event.resultingClientId,method:request.method,requestDetails:requestDetails(request)});}
   if(route){target=route.target;session=await X.createSession(target);await X.setStickyTargetForEvent(event,target);await X.bindSession(event,session);return Response.redirect(new URL("/",self.location.origin).href,302);}
   session=await X.getSessionForEvent(event);
   if(!session){if(request.mode==="navigate"&&url.pathname==="/")return new Response(null,{status:204,headers:{"cache-control":"no-store","x-xk-empty-root":"1"}});return fetch(request);}
   target=session.target;return await X.fetchTarget(request,target,session);
  }catch(error){
   console.error("[XK SW] request failed",error);
   return X.errorResponse(error,{title:"UPSTREAM REQUEST FAILURE",phase:"fetch",status:502,target:target||session?.target,request:request.url,sessionId:session?.id||internal?.sessionId,clientId:event.clientId,resultingClientId:event.resultingClientId,method:request.method,requestMode:request.mode,destination:request.destination,requestDetails:requestDetails(request)});
  }
 })());
});