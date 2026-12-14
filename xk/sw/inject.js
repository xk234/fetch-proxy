/* HTML-only injection. Upstream HTML, JS, and CSS source bodies are not rewritten. */
(() => {
 const X=self.XKSW,attr=v=>String(v).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");
 X.injectDocument=async(response,target,session)=>{
  if(!(response.headers.get("content-type")||"").toLowerCase().includes("text/html"))return response;
  let html=await response.text();if(/name=["']xk-proxy-runtime["']/i.test(html))return new Response(html,{status:response.status,statusText:response.statusText,headers:response.headers});
  const sid=session?.id||"unbound",base=X.makeSessionRoute("b",sid,target,true);
  const notes='<meta name="xk-proxy-runtime" content="DexX FetchProxy;session='+attr(sid)+';target='+attr(target)+'"><template id="xk-proxy-runtime-notes">DexX FetchProxy injected runtime. Session: '+attr(sid)+'. Target: '+attr(target)+'. Origin: '+attr(new URL(target).origin)+'. Storage buckets: localStorage, sessionStorage, IndexedDB, OPFS, CacheStorage, script cookies, BroadcastChannel. Network: fetch, XHR, sendBeacon, popup, links, forms, Worker and SharedWorker. Settings: window.__DEXX_SETTINGS__ and N3XN_DEXX_WINDOW_SETTINGS. HTML tags are injected; upstream JS/CSS source is not rewritten. Service Worker registration is fenced to prevent cross-site control. API: window.__XK_PROXY__.</template>';
  const assets=[
   '<link rel="stylesheet" data-dexx-runtime="1" href="/eruda/n3xn-eruda.css">',
   '<link rel="stylesheet" data-dexx-runtime="1" href="/xk/runtime/dexx-settings.css">',
   '<script data-xk-runtime="1" src="/xk/runtime/session.js" data-xk-target="'+attr(encodeURIComponent(target))+'" data-xk-session="'+attr(sid)+'"></script>',
   '<script data-xk-runtime="1" src="/xk/runtime/dexx-settings.js"></script>',\n   '<script data-xk-runtime="1" src="/xk/runtime/storage/local.js"></script>',
   '<script data-xk-runtime="1" src="/xk/runtime/storage/indexeddb.js"></script>',
   '<script data-xk-runtime="1" src="/xk/runtime/storage/opfs.js"></script>',
   '<script data-xk-runtime="1" src="/xk/runtime/storage/cookies.js"></script>',
   '<script data-xk-runtime="1" src="/xk/runtime/storage/channels.js"></script>',
   '<script data-xk-runtime="1" src="/xk/runtime/network.js"></script>',
   '<script data-xk-runtime="1" src="/js/penguin-eruda.js" data-n3xn-asset-base="/"></script>',
   '<script data-xk-runtime="1" src="/js/runtime-agent.js" data-runtime-id="'+attr(sid)+'"></script>',
   '<script data-xk-runtime="1" src="/js/eruda-controls.js"></script>',
   '<script data-xk-runtime="1" src="/xk/runtime/dexx-settings.js"></script>'
  ].join("\n");
  html=html.replace(/<base\b[^>]*>/ig,"");const injection=notes+'<base href="'+base+'">'+assets;
  const head=/<head(?:\s[^>]*)?>/i.exec(html);
  if(head){const after=head.index+head[0].length,charset=/<meta\b[^>]*charset\s*=\s*["']?[^"'\s>]+[^>]*>/i.exec(html.slice(after)),insertAt=charset?after+charset.index+charset[0].length:after;html=html.slice(0,insertAt)+injection+html.slice(insertAt);}
  else if(/<html(?:\s[^>]*)?>/i.test(html))html=html.replace(/<html(?:\s[^>]*)?>/i,m=>m+"<head>"+injection+"</head>");
  else html="<!doctype html><html><head>"+injection+"</head><body>"+html+"</body></html>";
  const headers=new Headers(response.headers);for(const h of ["content-length","content-encoding","content-security-policy","content-security-policy-report-only","x-frame-options"])headers.delete(h);
  headers.set("content-type","text/html; charset=utf-8");headers.set("x-xk-runtime-injected","1");headers.set("x-xk-session-id",sid);headers.set("x-xk-target-origin",new URL(target).origin);
  return new Response(html,{status:response.status,statusText:response.statusText,headers});
 };})();