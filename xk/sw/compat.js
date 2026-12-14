/* Native transport request construction. CORS remains enforced by browser Fetch. */
(() => {
 const X=self.XKSW;
 X.targetMetadata=target=>{const u=new URL(target);return{origin:u.origin,hostname:u.hostname,protocol:u.protocol,href:u.href,cookiePartition:u.origin};};
 X.applyProxyResponseHeaders=(headers,target,isDocument)=>{
  const out=new Headers(headers),meta=X.targetMetadata(target);
  out.set("X-XK-Proxy-Version",X.VERSION);out.set("X-XK-Target-Origin",meta.origin);out.set("X-XK-Virtual-Host",meta.hostname);
  out.set("Cross-Origin-Opener-Policy","same-origin");out.set("Cross-Origin-Embedder-Policy","credentialless");out.set("Origin-Agent-Cluster","?1");
  if(!isDocument)out.delete("Cross-Origin-Resource-Policy");
  return out;
 };
 X.buildUpstreamRequest=(request,target,windowSettings=null)=>{
  const source=new URL(request.url),base=new URL(target);
  const internal=source.pathname.startsWith("/__xk__/r/")||source.pathname.startsWith("/__xk__/b/");
  let upstream;
  if(internal||((request.mode==="navigate"||request.destination==="document")&&source.pathname==="/"&&!source.search))upstream=new URL(base.href);
  else upstream=new URL(source.pathname+source.search,base.origin);
  const headers=new Headers();\n  if(windowSettings&&typeof windowSettings.language==="string"&&windowSettings.language!=="auto"){\n   const language=windowSettings.language.replace(/[^a-z0-9-]/gi,"").slice(0,32);\n   if(language){const fallback=windowSettings.englishFirst===false?"":",en;q=0.8";headers.set("accept-language",language+fallback);}\n  }
  const init={method:request.method,headers,mode:"cors",credentials:"omit",redirect:"follow",cache:request.cache==="only-if-cached"?"default":request.cache};
  if(request.method!=="GET"&&request.method!=="HEAD"){
   const type=request.headers.get("content-type")||"";
   if(/^(application\/x-www-form-urlencoded|multipart\/form-data|text\/plain)(?:\s*;|$)/i.test(type))headers.set("content-type",type);
   init.body=request.body;if(init.body)init.duplex="half";
  }
  return new Request(upstream.href,init);
 };
})();