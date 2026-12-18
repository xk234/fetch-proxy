/* Injection-only Eruda bootstrap. Preserve upstream document content; add only bootstrap nodes. */
(() => {
 const X=self.XKSW;
 X.injectDocument=async(response,target,session,request)=>{
  if(!response||!request||!X.isNavigation(request)||request.method==="HEAD")return response;
  const type=(response.headers.get("content-type")||"").toLowerCase();
  if(response.status!==200||!response.body||!type.includes("text/html"))return response;
  if((response.headers.get("cache-control")||"").toLowerCase().includes("no-transform"))return response;
  try{
   const html=await response.clone().text();
   if(!html||html.length>8*1024*1024||/<meta\b[^>]*\bname\s*=\s*["']xk-proxy-eruda["']/i.test(html))return response;
   const sid=String(session?.id||"sticky").replace(/[<>&"]/g,"");
   const safeTarget=String(session?.target||target).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");
   const marker='<meta name="xk-proxy-eruda" content="'+sid+'">';
   const targetMeta='<meta name="xk-proxy-target" content="'+safeTarget+'">';
   // Reuse an upstream nonce when present; do not strip or rewrite its CSP.
   const nonceMatch=html.match(/<script\b[^>]*\bnonce\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
   const nonce=nonceMatch?(nonceMatch[1]??nonceMatch[2]??nonceMatch[3]??""):"";
   const nonceAttr=nonce?' nonce="'+String(nonce).replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'"':"";
   const early=marker+targetMeta+'<script data-xk-wisp-bridge src="/wisp/client.js?v=4.9.43"'+nonceAttr+'></script>'+'<script data-xk-service-workers src="/xk/runtime/service-workers.js?v=4.9.28"'+nonceAttr+'></script>';
   const scripts=
    '<script defer data-xk-dexx-settings src="/xk/runtime/dexx-settings.js?v=4.9.41"'+nonceAttr+'></script>'+
    '<script defer data-xk-proxy-eruda="1" src="/js/penguin-eruda.js?v=4.9.41"'+nonceAttr+'></script>'+
    '<script defer data-xk-proxy-eruda-controls="1" src="/js/eruda-controls.js"'+nonceAttr+'></script>';
   let clean;
   if(/<head\b[^>]*>/i.test(html))clean=html.replace(/<head\b[^>]*>/i,match=>match+early);
   else clean=early+html;
   if(/<\/body\s*>/i.test(clean))clean=clean.replace(/<\/body\s*>/i,scripts+"</body>");
   else if(/<\/html\s*>/i.test(clean))clean=clean.replace(/<\/html\s*>/i,scripts+"</html>");
   else clean+=scripts;
   const headers=new Headers(response.headers);
   for(const name of ["content-length","content-encoding","content-md5","etag","content-range","accept-ranges","digest","content-digest"])headers.delete(name);
   headers.set("x-xk-runtime-injected","dexx-injection-only-v3");
   headers.set("x-xk-session-id",sid);
   headers.set("x-xk-target-origin",new URL(target).origin);
   return new Response(clean,{status:response.status,statusText:response.statusText,headers});
  }catch(error){
   console.warn("[DexX FetchProxy] Eruda injection failed; passing original HTML through:",error);
   return response;
  }
 };
})();
