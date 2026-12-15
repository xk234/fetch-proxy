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
  const isTopLevelDocument=request.mode==="navigate"&&request.destination==="document"&&request.method==="GET";
  const headers=new Headers(response.headers);
  const upstreamCsp=isTopLevelDocument?(headers.get("content-security-policy")||""):"";
  // Only the top-level HTML document gets the Scramjet-style CSP bypass.
  // Preserve the original policy as inert metadata; keep report-only intact.
  if(isTopLevelDocument&&upstreamCsp){
   headers.set("x-xk-upstream-csp",upstreamCsp);
   headers.delete("content-security-policy");
  }
  for(const name of ["set-cookie","set-cookie2","content-length","content-encoding","cross-origin-opener-policy","cross-origin-embedder-policy","cross-origin-resource-policy","x-frame-options"])headers.delete(name);
  const safe=X.applyProxyResponseHeaders(headers,finalTarget,X.isNavigation(request));
  const safeResponse=new Response(response.body,{status:response.status,statusText:response.statusText,headers:safe});
  // Only top-level navigations are rewritten initially. Subframes, scripts,
  // stylesheets, APIs, media, downloads, ranges and all other resources pass
  // through without body transformation or CSP changes.
  if(isTopLevelDocument){
   const injected=await X.injectDocument(safeResponse,finalTarget,session,request);
   if(!injected.headers.has("x-xk-runtime-injected")){
    // Fail open: if HTML parsing/rewrite cannot complete, restore the original
    // enforcing CSP rather than silently weakening a page we did not inject.
    const fallbackHeaders=new Headers(injected.headers);
    if(upstreamCsp){
     fallbackHeaders.set("content-security-policy",upstreamCsp);
     fallbackHeaders.delete("x-xk-upstream-csp");
    }
    return new Response(injected.body,{status:injected.status,statusText:injected.statusText,headers:fallbackHeaders});
   }
   return injected;
  }
  return safeResponse;
 };
})();