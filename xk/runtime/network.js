/* Route network APIs, workers, links, forms, and popups through the owning target session. */
(() => {
 const X=window.__XK_PROXY__;if(!X||window.__XK_NETWORK_INSTALLED__)return;window.__XK_NETWORK_INSTALLED__=true;
 const nativeFetch=window.fetch.bind(window);
 window.fetch=function(input,init){try{const raw=input instanceof Request?input.url:String(input);if(/^\/__xk__\//.test(raw))return nativeFetch(input,init);const routed=X.routeURL(raw);return input instanceof Request?nativeFetch(new Request(routed,input),init):nativeFetch(routed,init);}catch(error){return Promise.reject(error);}};
 const NativeXHR=window.XMLHttpRequest;if(NativeXHR){const open=NativeXHR.prototype.open;NativeXHR.prototype.open=function(method,url,...rest){return open.call(this,method,X.routeURL(url),...rest);};}
 if(navigator.sendBeacon){const beacon=navigator.sendBeacon.bind(navigator);navigator.sendBeacon=(url,data)=>beacon(X.routeURL(url),data);}
 if(window.open){const nativeOpen=window.open.bind(window);window.open=(url="",name,features)=>nativeOpen(url?X.routeURL(url,X.target,X.newSessionId()):url,name,features);}
 const workerUrls=new Map();
 const wrapWorker=Native=>{if(!Native)return Native;return function(scriptURL,options={}){
  const target=new URL(String(scriptURL),X.target).href,route=X.routeURL(target),module=options?.type==="module";
  const source=module?'self.__XK_WORKER_TARGET__='+JSON.stringify(X.target)+';self.__XK_WORKER_SESSION__='+JSON.stringify(X.sessionId)+';self.__XK_WORKER_SCRIPT__='+JSON.stringify(target)+';import("/xk/runtime/worker.js").then(()=>import('+JSON.stringify(route)+'));':'self.__XK_WORKER_TARGET__='+JSON.stringify(X.target)+';self.__XK_WORKER_SESSION__='+JSON.stringify(X.sessionId)+';self.__XK_WORKER_SCRIPT__='+JSON.stringify(target)+';importScripts("/xk/runtime/worker.js");importScripts('+JSON.stringify(route)+');';
  const key=X.sessionId+"|"+target+"|"+(module?"module":"classic");let blob=workerUrls.get(key);
  if(!blob){blob=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));workerUrls.set(key,blob);}
  return new Native(blob,options);
 };};
 if(window.Worker){const Native=window.Worker;window.Worker=wrapWorker(Native);window.Worker.prototype=Native.prototype;Object.setPrototypeOf(window.Worker,Native);}
 if(window.SharedWorker){const Native=window.SharedWorker;window.SharedWorker=wrapWorker(Native);window.SharedWorker.prototype=Native.prototype;Object.setPrototypeOf(window.SharedWorker,Native);}

 if(navigator.locks?.request){const request=navigator.locks.request.bind(navigator.locks),prefix="xk:"+X.origin+":";navigator.locks.request=(name,...args)=>request(prefix+String(name),...args);}
 const rewriteNode=node=>{if(!node||node.nodeType!==1||node.hasAttribute("data-xk-runtime"))return;for(const attr of ["src","href","action","poster","data"]){if(attr==="href"&&/^(A|AREA)$/.test(node.tagName))continue;if(!node.hasAttribute(attr))continue;const raw=node.getAttribute(attr);if(!raw||raw.startsWith("#")||raw.startsWith("/__xk__/")||/^(?:data:|blob:|javascript:|mailto:|tel:)/i.test(raw))continue;try{const u=new URL(raw,X.target);if(/^https?:$/.test(u.protocol))node.setAttribute(attr,X.routeURL(u.href));}catch(_){}}};
 document.addEventListener("click",event=>{const anchor=event.composedPath().find(n=>n&&n.tagName==="A"&&n.href);if(!anchor)return;const raw=anchor.getAttribute("href")||"";if(raw.startsWith("/__xk__/"))return;try{const u=new URL(raw,X.target);if(!/^https?:$/.test(u.protocol))return;event.preventDefault();event.stopImmediatePropagation();if(anchor.target==="_blank")window.open(X.routeURL(u.href,X.target,X.newSessionId()),anchor.target);else location.assign(X.routeURL(u.href));}catch(_){}},true);
 document.addEventListener("submit",event=>{const form=event.target;if(form){try{const raw=form.getAttribute("action")||X.target,sid=form.target==="_blank"?X.newSessionId():X.sessionId;form.setAttribute("action",X.routeURL(raw,X.target,sid));}catch(_){}}},true);
 const observer=new MutationObserver(records=>records.forEach(record=>{if(record.type==="attributes")rewriteNode(record.target);for(const node of record.addedNodes||[]){rewriteNode(node);node.querySelectorAll?.("[src],[href],[action],[poster],[data]").forEach(rewriteNode);}}));
 observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["src","href","action","poster","data"]});document.querySelectorAll("[src],[href],[action],[poster],[data]").forEach(rewriteNode);
 X.note("network-hooks-ready",{fetch:true,xhr:!!NativeXHR,workers:!!window.Worker,sharedWorkers:!!window.SharedWorker,serviceWorkerRegistration:"virtual-if-enabled"});
})();