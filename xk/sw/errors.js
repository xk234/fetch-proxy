/* Rich HTML failure renderer. Sensitive URL credentials and token-like query values are redacted. */
(() => {
 const X=self.XKSW;
 const safeUrl=value=>{try{const u=new URL(value);u.username="";u.password="";for(const k of u.searchParams.keys())if(/token|key|auth|session|signature|password|secret|credential/i.test(k))u.searchParams.set(k,"[redacted]");return u.href;}catch(_){return String(value||"");}};
 X.errorResponse=async(error,meta={})=>{
  const data={title:meta.title||"UPSTREAM REQUEST FAILURE",message:String(error?.message||error||"Unknown failure"),name:String(error?.name||"Error"),stack:String(error?.stack||"").slice(0,24000),target:safeUrl(meta.target),request:safeUrl(meta.request),method:meta.method||"GET",status:meta.status||502,phase:meta.phase||"fetch",sessionId:meta.sessionId||"",clientId:meta.clientId||"",resultingClientId:meta.resultingClientId||"",requestMode:meta.requestMode||"",destination:meta.destination||"",requestDetails:meta.requestDetails||{},timestamp:new Date().toISOString(),version:X.VERSION};
  let html="";try{const r=await fetch("/xk/errors/index.html",{cache:"no-store"});if(r.ok)html=await r.text();}catch(_){}
  if(!html)html="<!doctype html><html><head><meta charset=utf-8><link rel=stylesheet href=/xk/errors/error.css></head><body><main><h1>XK PROXY FAILURE</h1><pre id=trace></pre><script src=/xk/errors/error.js></script></main></body></html>";
  const json=JSON.stringify(data).replace(/</g,"\\u003c").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029");
  html=html.replace("__XK_ERROR_DATA__","<script id=\"xk-error-data\" type=\"application/json\">"+json+"</script>");
  return new Response(html,{status:data.status,headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-xk-proxy-error":data.phase,"x-xk-proxy-version":X.VERSION}});
 };
})();