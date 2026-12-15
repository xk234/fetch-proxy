/* Minimal, fail-open Eruda injection. Keep upstream page behavior untouched. */
(() => {
 const X=self.XKSW;
 const attr=(tag,name)=>{
  const match=String(tag).match(new RegExp("\\b"+name+"\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))","i"));
  return match?(match[1]??match[2]??match[3]??""):"";
 };
 X.injectDocument=async(response,target,session,request)=>{
  if(!response||!request||request.mode!=="navigate"||request.method!=="GET")return response;
  if(response.status!==200||!response.body||(response.headers.get("content-type")||"").toLowerCase().includes("text/html")===false)return response;
  if((response.headers.get("cache-control")||"").toLowerCase().includes("no-transform"))return response;
  try{
   const html=await response.clone().text();
   if(!html||html.length>8*1024*1024)return response;
   const policies=[];
   let clean=html.replace(/<meta\b[^>]*>/gi,tag=>{
    const equiv=attr(tag,"http-equiv").trim().toLowerCase();
    if(equiv==="content-security-policy"||equiv==="content-security-policy-report-only"){
     const content=attr(tag,"content");
     if(content)policies.push({kind:equiv,content});
     return "";
    }
    return tag;
   });
   clean=clean.replace(/<meta\b[^>]*\bname\s*=\s*["']xk-proxy-eruda["'][^>]*\/?>/gi,"");
   clean=clean.replace(/<script\b(?=[^>]*\bdata-xk-proxy-eruda(?:-controls)?(?:\s|=|>))[^>]*>\s*<\/script\s*>/gi,"");
   const sid=String(session?.id||"sticky").replace(/[<>&"]/g,"");
   const marker='<meta name="xk-proxy-eruda" content="'+sid+'">';
   const targetMeta='<meta name="xk-proxy-target" content="'+String(target).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;")+'">';
   const policyMetadata=policies.map(p=>'<meta name="xk-upstream-csp" data-policy-type="'+p.kind+'" content="'+p.content.replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;")+'">').join("\n");
   const settingsCss='<link rel="stylesheet" data-xk-dexx-settings href="/xk/runtime/dexx-settings.css">';
   const settingsModules=['window','site-data','proxy-info'].map(name=>'<script defer data-xk-dexx-settings-module="' + name + '" src="/xk/runtime/dexx-settings/modules/' + name + '.js"></script>').join("\n");
   const settingsScript='<script defer data-xk-dexx-settings src="/xk/runtime/dexx-settings.js"></script>';
   const script='<script defer data-xk-proxy-eruda="1" src="/js/penguin-eruda.js"></script>';
   const controls='<script defer data-xk-proxy-eruda-controls="1" src="/js/eruda-controls.js"></script>';
   const payload=marker+targetMeta+policyMetadata+"\n"+settingsCss+"\n"+settingsModules+"\n"+settingsScript+"\n"+script+"\n"+controls;
   if(/<\/body\s*>/i.test(clean))clean=clean.replace(/<\/body\s*>/i,payload+"\n</body>");
   else if(/<\/html\s*>/i.test(clean))clean=clean.replace(/<\/html\s*>/i,payload+"\n</html>");
   else clean+=payload;
   const headers=new Headers(response.headers);
   for(const name of ["content-length","content-encoding","content-md5","etag","content-range","accept-ranges","digest","content-digest"])headers.delete(name);
   headers.set("content-type","text/html; charset=utf-8");
   headers.set("x-xk-runtime-injected","eruda-only-v1");
   headers.set("x-xk-session-id",sid);
   headers.set("x-xk-target-origin",new URL(target).origin);
   return new Response(clean,{status:response.status,statusText:response.statusText,headers});
  }catch(error){
   console.warn("[DexX FetchProxy] Eruda injection failed; passing original HTML through:",error);
   return response;
  }
 };
})();