/* Session-aware fetch and HTML injection. Response bodies stream unless HTML injection is required. */
(() => {
 const X=self.XKSW;
 X.isNavigation=request=>request.mode==="navigate"||["document","iframe"].includes(request.destination);
 X.fetchTarget=async(request,target,session,event)=>{
  const storedSettings=await X.getActiveWindowSettings(event).catch(()=>null);
  const windowSettings=storedSettings&&storedSettings.targetOrigin===new URL(target).origin?storedSettings:null;
  const upstreamRequest=X.buildUpstreamRequest(request,target,windowSettings);
  let response;
  try{response=await fetch(upstreamRequest);}
  catch(error){
   // Browsers may request /favicon.ico even when the document declares its own
   // icon. GitHub Pages can reject that missing-file response cross-origin;
   // it is optional metadata, not a page-resource failure.
   const requestedUrl=new URL(request.url);
   if(request.method==="GET"&&requestedUrl.pathname==="/favicon.ico"&&request.destination==="image"){
    return new Response(null,{status:204,headers:{"cache-control":"no-store","x-xk-favicon-fallback":"empty"}});
   }
   throw error;
  }
  const finalTarget=response.url||target;
  const headers=new Headers(response.headers);
  for(const name of ["set-cookie","set-cookie2","content-length","content-encoding","cross-origin-opener-policy","cross-origin-embedder-policy","cross-origin-resource-policy","x-frame-options","content-security-policy-report-only"])headers.delete(name);
  const safe=X.applyProxyResponseHeaders(headers,finalTarget,X.isNavigation(request));
  let output=new Response(response.body,{status:response.status,statusText:response.statusText,headers:safe});
  if(X.isNavigation(request)&&(safe.get("content-type")||"").toLowerCase().includes("text/html"))output=await X.injectDocument(output,finalTarget,session);
  return output;
 };
})();