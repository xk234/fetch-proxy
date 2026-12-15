/* Session-aware upstream fetch with fail-open, complete-response HTML injection. */
(() => {
 const X=self.XKSW;
 X.isNavigation=request=>request.mode==="navigate"||["document","iframe"].includes(request.destination);
 X.fetchTarget=async(request,target,session,event)=>{
  const storedSettings=await X.getActiveWindowSettings(event).catch(()=>null);
  const windowSettings=storedSettings&&storedSettings.targetOrigin===new URL(target).origin?storedSettings:null;
  const upstreamRequest=X.buildUpstreamRequest(request,target,windowSettings);
  let response;
  try{
   response=await fetch(upstreamRequest);
  }catch(error){
   const requestedUrl=new URL(request.url);
   if(request.method==="GET"&&requestedUrl.pathname==="/favicon.ico"&&request.destination==="image"){
    return new Response(null,{status:204,headers:{"cache-control":"no-store","x-xk-favicon-fallback":"empty"}});
   }
   throw error;
  }
  const finalTarget=response.url||target;
  const headers=new Headers(response.headers);
  const upstreamCsp=headers.get("content-security-policy")||"";
  // CSP enforcement is neutralized on proxied documents so the injected
  // runtime and rewritten target resources can execute. Keep the original
  // policy as metadata for compatibility/diagnostics; report-only remains
  // report-only and is deliberately retained.
  if(upstreamCsp)headers.set("x-xk-upstream-csp",upstreamCsp);
  headers.delete("content-security-policy");
  for(const name of ["set-cookie","set-cookie2","content-length","content-encoding","cross-origin-opener-policy","cross-origin-embedder-policy","cross-origin-resource-policy","x-frame-options"])headers.delete(name);
  const safe=X.applyProxyResponseHeaders(headers,finalTarget,X.isNavigation(request));
  const safeResponse=new Response(response.body,{status:response.status,statusText:response.statusText,headers:safe});
  // Only top-level navigations are rewritten initially. Subframes, scripts,
  // stylesheets, APIs, media, downloads, ranges and all other resources pass
  // through without body transformation.
  if(request.mode==="navigate"&&request.destination==="document"&&request.method==="GET"){
   return await X.injectDocument(safeResponse,finalTarget,session,request);
  }
  return safeResponse;
 };
})();