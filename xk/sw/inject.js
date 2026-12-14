/* HTML-only injection. Upstream HTML, JS, and CSS source bodies are not rewritten. */
(() => {
 const X=self.XKSW,attr=v=>String(v).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");
 X.injectDocument=async(response,target,session)=>{
  if(!(response.headers.get("content-type")||"").toLowerCase().includes("text/html"))return response;
  let html=await response.text();if(/name=["']xk-proxy-runtime["']/i.test(html))return new Response(html,{status:response.status,statusText:response.statusText,headers:response.headers});
  const sid=session?.id||"unbound",encoded=X.encodeSessionValue(target),base="/__xk__/b/"+encodeURIComponent(sid)+"/"+encoded+"/";
  const notes='<meta name="xk-proxy-runtime" content="xk-runtime-1.0.0;session='+attr(sid)+';target='+attr(target)+'"><template id="xk-proxy-runtime-notes">XK injected runtime. Session: '+attr(sid)+'. Target: '+attr(target)+'. Origin: '+attr(new URL(target).origin)+'. Storage buckets: localStorage, sessionStorage, IndexedDB, OPFS, CacheStorage, script cookies, BroadcastChannel. Network: fetch, XHR, sendBeacon, WebSocket, popup, links, forms. HTML tags are injected; upstream JS/CSS source is not rewritten. API: window.__XK_PROXY__.</template>';
  const scripts=[
   '<script src="/xk/runtime/session.js" data-xk-target="'+attr(encodeURIComponent(target))+'" data-xk-session="'+attr(sid)+'"></script>',
   '<script src="/xk/runtime/storage/local.js"></script>',
   '<script src="/xk/runtime/storage/indexeddb.js"></script>',
   '<script src="/xk/runtime/storage/opfs.js"></script>',
   '<script src="/xk/runtime/storage/cookies.js"></script>',
   '<script src="/xk/runtime/storage/channels.js"></script>',
   '<script src="/xk/runtime/network.js"></script>',
   '<script src="/js/penguin-eruda.js" data-n3xn-asset-base="/"></script>',
   '<script src="/js/runtime-devtools.js"></script>',
   '<script src="/js/runtime-agent.js" data-runtime-id="'+attr(sid)+'"></script>',
   '<script src="/js/eruda-controls.js"></script>'
  ].join("\n");
  html=html.replace(/<base\b[^>]*>/ig,"");const injection=notes+'<base href="'+base+'">'+scripts;
  if(/<head(?:\s[^>]*)?>/i.test(html))html=html.replace(/<head(?:\s[^>]*)?>/i,m=>m+injection);
  else if(/<html(?:\s[^>]*)?>/i.test(html))html=html.replace(/<html(?:\s[^>]*)?>/i,m=>m+"<head>"+injection+"</head>");
  else html="<!doctype html><html><head>"+injection+"</head><body>"+html+"</body></html>";
  const headers=new Headers(response.headers);for(const h of ["content-length","content-encoding","content-security-policy","content-security-policy-report-only","x-frame-options"])headers.delete(h);
  headers.set("content-type","text/html; charset=utf-8");headers.set("x-xk-runtime-injected","1");headers.set("x-xk-session-id",sid);headers.set("x-xk-target-origin",new URL(target).origin);
  return new Response(html,{status:response.status,statusText:response.statusText,headers});
 };
})();