/* Streaming HTML-only injection. Never consume the complete upstream document before responding. */
(() => {
 const X=self.XKSW,attr=v=>String(v).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");
 X.injectDocument=async(response,target,session)=>{
  if(!(response.headers.get("content-type")||"").toLowerCase().includes("text/html")||!response.body)return response;
  const sid=session?.id||"sticky",origin=new URL(target).origin;
  const notes='<meta name="xk-proxy-runtime" content="DexX FetchProxy;session='+attr(sid)+';target='+attr(target)+'"><template id="xk-proxy-runtime-notes">DexX FetchProxy injected runtime. Sticky target: '+attr(target)+'. Origin: '+attr(origin)+'. Storage buckets: localStorage, sessionStorage, IndexedDB, OPFS, CacheStorage, script cookies. Network: fetch, XHR, sendBeacon, popup, links, forms, Worker and SharedWorker. Settings: window.__DEXX_SETTINGS__ and N3XN_DEXX_WINDOW_SETTINGS. API: window.__XK_PROXY__.</template>';
  const assets=[
   '<link rel="stylesheet" data-dexx-runtime="1" href="/eruda/n3xn-eruda.css">',
   '<link rel="stylesheet" data-dexx-runtime="1" href="/xk/runtime/dexx-settings.css">',
   '<script defer data-xk-runtime="1" src="/xk/runtime/session.js" data-xk-target="'+attr(encodeURIComponent(target))+'" data-xk-session="'+attr(sid)+'"></script>',
   '<script defer data-xk-runtime="1" src="/xk/runtime/dexx-settings.js"></script>',
   '<script defer data-xk-runtime="1" src="/xk/runtime/storage/local.js"></script>',
   '<script defer data-xk-runtime="1" src="/xk/runtime/storage/indexeddb.js"></script>',
   '<script defer data-xk-runtime="1" src="/xk/runtime/storage/opfs.js"></script>',
   '<script defer data-xk-runtime="1" src="/xk/runtime/storage/cookies.js"></script>',
   '<script defer data-xk-runtime="1" src="/xk/runtime/storage/channels.js"></script>',
   '<script defer data-xk-runtime="1" src="/xk/runtime/network.js"></script>',
   '<script defer data-xk-runtime="1" src="/js/penguin-eruda.js" data-n3xn-asset-base="/"></script>',
   '<script defer data-xk-runtime="1" src="/js/runtime-agent.js" data-runtime-id="'+attr(sid)+'"></script>',
   '<script defer data-xk-runtime="1" src="/js/eruda-controls.js"></script>'
  ].join("\n");
  const injection=notes+'<base href="/">'+assets;
  if(typeof TransformStream!=="function"||typeof TextDecoder!=="function"||typeof TextEncoder!=="function")return response;
  let decoder;
  try{
   const match=(response.headers.get("content-type")||"").match(/charset\s*=\s*["']?([^;"'\s]+)/i);
   decoder=new TextDecoder(match?match[1]:"utf-8");
  }catch(_){return response;}
  const encoder=new TextEncoder(),reader=response.body.getReader();
  let prefix="",decided=false,alreadyInjected=false;
  const MAX_PREFIX=65536;
  const stream=new ReadableStream({
   async pull(controller){
    try{
     const {value,done}=await reader.read();
     if(done){
      const tail=decoder.decode();
      if(!decided){
       prefix+=tail;
       if(/name=["']xk-proxy-runtime["']/i.test(prefix))alreadyInjected=true;
       if(!alreadyInjected&&/<head(?:\s[^>]*)?>/i.test(prefix)){
        const head=/<head(?:\s[^>]*)?>/i.exec(prefix);
        controller.enqueue(encoder.encode(prefix.slice(0,head.index+head[0].length)+injection+prefix.slice(head.index+head[0].length)));
       }else controller.enqueue(encoder.encode(prefix));
      }else if(tail)controller.enqueue(encoder.encode(tail));
      controller.close();reader.releaseLock();return;
     }
     const chunk=decoder.decode(value,{stream:true});
     if(decided){if(chunk)controller.enqueue(encoder.encode(chunk));return;}
     prefix+=chunk;
     if(/name=["']xk-proxy-runtime["']/i.test(prefix)){alreadyInjected=true;decided=true;controller.enqueue(encoder.encode(prefix));prefix="";return;}
     const head=/<head(?:\s[^>]*)?>/i.exec(prefix);
     if(head){
      const at=head.index+head[0].length;
      controller.enqueue(encoder.encode(prefix.slice(0,at)+injection+prefix.slice(at)));
      prefix="";decided=true;return;
     }
     if(prefix.length>MAX_PREFIX){
      // Fail open for unusual documents with no early head; do not hold the
      // navigation waiting for an unbounded preamble.
      controller.enqueue(encoder.encode(prefix));prefix="";decided=true;
     }
    }catch(error){try{controller.error(error);}finally{try{reader.cancel(error);}catch(_){}}}
   },
   cancel(reason){return reader.cancel(reason);}
  });
  const headers=new Headers(response.headers);
  for(const h of ["content-length","content-encoding","content-security-policy","content-security-policy-report-only","x-frame-options"])headers.delete(h);
  headers.set("content-type","text/html; charset=utf-8");headers.set("x-xk-runtime-injected","streaming");headers.set("x-xk-session-id",sid);headers.set("x-xk-target-origin",origin);
  return new Response(stream,{status:response.status,statusText:response.statusText,headers});
 };
})();