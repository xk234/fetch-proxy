/* Complete-response HTML injection. No stream transforms, document shell, or base-tag rewriting. */
(() => {
 const X=self.XKSW;
 const escapeAttr=value=>String(value??"").replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");
 const attr=(tag,name)=>{
  const match=String(tag).match(new RegExp("\\b"+name+"\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))","i"));
  return match?(match[1]??match[2]??match[3]??""):"";
 };
 const isHtml=response=>(response.headers.get("content-type")||"").toLowerCase().includes("text/html");
 const stripOldRuntime=html=>{
  let out=String(html);
  out=out.replace(/<script\b(?=[^>]*\bdata-xk-runtime(?:\s|=|>))[^>]*>[\s\S]*?<\/script\s*>/gi,"");
  out=out.replace(/<(?:link|meta)\b(?=[^>]*\bdata-xk-runtime(?:\s|=|>))[^>]*\/?>/gi,"");
  out=out.replace(/<meta\b(?=[^>]*\bname\s*=\s*["']xk-proxy-runtime["'])[^>]*\/?>/gi,"");
  out=out.replace(/<template\b[^>]*\bid\s*=\s*["']xk-proxy-runtime-notes["'][^>]*>[\s\S]*?<\/template\s*>/gi,"");
  return out;
 };
 const extractMetaPolicies=html=>{
  const policies=[];
  const out=String(html).replace(/<meta\b[^>]*>/gi,tag=>{
   const equiv=attr(tag,"http-equiv").trim().toLowerCase();
   if(equiv==="content-security-policy"||equiv==="content-security-policy-report-only"){
    const content=attr(tag,"content");
    if(content)policies.push({kind:equiv,content});
    return "";
   }
   return tag;
  });
  return {html:out,policies};
 };
 const runtimeTags=(target,sessionId,nonce)=>{
  const nonceAttr=nonce?' nonce="'+escapeAttr(nonce)+'"':"";
  const targetAttr=escapeAttr(encodeURIComponent(target));
  const sid=escapeAttr(sessionId);
  const css=[
   '<link rel="stylesheet" data-xk-runtime="1" href="/eruda/n3xn-eruda.css">',
   '<link rel="stylesheet" data-xk-runtime="1" href="/xk/runtime/dexx-settings.css">'
  ].join("\n");
  const scripts=[
   '<script defer data-xk-runtime="1" src="/xk/runtime/session.js" data-xk-target="'+targetAttr+'" data-xk-session="'+sid+'"'+nonceAttr+'></script>',
   '<script defer data-xk-runtime="1" src="/xk/runtime/dexx-settings.js"'+nonceAttr+'></script>',
   '<script defer data-xk-runtime="1" src="/xk/runtime/storage/local.js"'+nonceAttr+'></script>',
   '<script defer data-xk-runtime="1" src="/xk/runtime/storage/indexeddb.js"'+nonceAttr+'></script>',
   '<script defer data-xk-runtime="1" src="/xk/runtime/storage/opfs.js"'+nonceAttr+'></script>',
   '<script defer data-xk-runtime="1" src="/xk/runtime/storage/cookies.js"'+nonceAttr+'></script>',
   '<script defer data-xk-runtime="1" src="/xk/runtime/storage/channels.js"'+nonceAttr+'></script>',
   '<script defer data-xk-runtime="1" src="/xk/runtime/network.js"'+nonceAttr+'></script>',
   '<script defer data-xk-runtime="1" src="/js/penguin-eruda.js" data-n3xn-proxy-eruda="1"'+nonceAttr+'></script>',
   '<script defer data-xk-runtime="1" src="/js/runtime-agent.js" data-runtime-id="'+sid+'"'+nonceAttr+'></script>',
   '<script defer data-xk-runtime="1" src="/js/eruda-controls.js"'+nonceAttr+'></script>'
  ].join("\n");
  return css+"\n"+scripts;
 };
 X.injectDocument=async(response,target,session,request)=>{
  if(!response||!request||request.mode!=="navigate"||request.method!=="GET")return response;
  if(response.status!==200||response.status===204||response.status===304||!response.body||!isHtml(response))return response;
  if((response.headers.get("cache-control")||"").toLowerCase().includes("no-transform"))return response;
  try{
   // Read a clone so an injection failure can return the untouched safe response.
   let html=await response.clone().text();
   if(!html)return response;
   html=stripOldRuntime(html);
   const extracted=extractMetaPolicies(html);
   html=extracted.html;
   const upstreamPolicy=response.headers.get("x-xk-upstream-csp")||"";
   const policies=[...(upstreamPolicy?[{kind:"content-security-policy",content:upstreamPolicy}]:[]),...extracted.policies];
   const sid=session?.id||"sticky";
   const nonceMatch=html.match(/<script\b[^>]*\bnonce\s*=\s*(["'])(.*?)\1/i);
   const nonce=nonceMatch?nonceMatch[2]:"";
   const marker='<meta name="xk-proxy-runtime" content="DexX FetchProxy;session='+escapeAttr(sid)+';target='+escapeAttr(target)+'">';
   const policyMeta=policies.map(item=>'<meta name="xk-upstream-csp" data-policy-type="'+escapeAttr(item.kind)+'" content="'+escapeAttr(item.content)+'">').join("\n");
   const tags=marker+policyMeta+"\n"+runtimeTags(target,sid,nonce);
   if(/<\/head\s*>/i.test(html)){
    html=html.replace(/<\/head\s*>/i,match=>tags+"\n"+match);
   }else if(/<head(?:\s[^>]*)?>/i.test(html)){
    html=html.replace(/<head(?:\s[^>]*)?>/i,match=>match+"\n"+tags+"\n");
   }else if(/<html(?:\s[^>]*)?>/i.test(html)){
    html=html.replace(/<html(?:\s[^>]*)?>/i,match=>match+"<head>"+tags+"</head>");
   }else{
    // Fragment-like documents get scripts before their first body content;
    // do not synthesize a base URL or replace the original document.
    html=tags+"\n"+html;
   }
   const headers=new Headers(response.headers);
   for(const name of ["content-length","content-encoding","content-md5","etag","content-range","accept-ranges","digest","content-digest"])headers.delete(name);
   headers.set("content-type","text/html; charset=utf-8");
   headers.set("x-xk-runtime-injected","response-rewrite-v1");
   headers.set("x-xk-session-id",sid);
   headers.set("x-xk-target-origin",new URL(target).origin);
   headers.set("x-xk-csp-mode","upstream-policy-preserved-as-metadata");
   return new Response(html,{status:response.status,statusText:response.statusText,headers});
  }catch(error){
   console.warn("[DexX FetchProxy] response-level HTML injection failed; returning upstream response:",error);
   return response;
  }
 };
})();