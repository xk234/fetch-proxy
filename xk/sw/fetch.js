/* Session-aware fetch and HTML injection. Response bodies stream unless HTML injection is required. */
(() => {
 const X=self.XKSW;
 X.isNavigation=request=>request.mode==="navigate"||["document","iframe"].includes(request.destination);
 X.fetchTarget=async(request,target,session,event)=>{
  const storedSettings=await X.getActiveWindowSettings(event).catch(()=>null);
  const windowSettings=storedSettings&&storedSettings.targetOrigin===new URL(target).origin?storedSettings:null;
  const upstreamRequest=X.buildUpstreamRequest(request,target,windowSettings),response=await fetch(upstreamRequest);
  const finalTarget=response.url||target;
  if(X.isNavigation(request)&&session?.id&&finalTarget){
   try{const u=new URL(finalTarget);await X.setState("session:"+session.id,{...session,target:u.href,origin:u.origin,updatedAt:Date.now()});session.target=u.href;session.origin=u.origin;}catch(_){}
  }
  const headers=new Headers(response.headers);
  for(const name of ["set-cookie","set-cookie2","content-length","content-encoding","cross-origin-opener-policy","cross-origin-embedder-policy","cross-origin-resource-policy","x-frame-options","content-security-policy-report-only"])headers.delete(name);
  const safe=X.applyProxyResponseHeaders(headers,finalTarget,X.isNavigation(request));
  let output=new Response(response.body,{status:response.status,statusText:response.statusText,headers:safe});
  if(X.isNavigation(request)&&(safe.get("content-type")||"").toLowerCase().includes("text/html"))output=await X.injectDocument(output,finalTarget,session);
  return output;
 };
})();