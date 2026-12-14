/* Route network APIs, links, forms, popups, and worker entrypoints through the owning target session. */
(() => {
  const X=window.__XK_PROXY__;
  if(!X||window.__XK_NETWORK_INSTALLED__)return;
  window.__XK_NETWORK_INSTALLED__=true;
  const nativeFetch=window.fetch.bind(window);
  window.fetch=function(input,init){
    try {
      const url=input instanceof Request?input.url:String(input);
      const routed=X.routeURL(url);
      if(input instanceof Request)return nativeFetch(new Request(routed,input),init);
      return nativeFetch(routed,init);
    } catch(error){return Promise.reject(error);}
  };
  const NativeXHR=window.XMLHttpRequest;
  if(NativeXHR){
    const open=NativeXHR.prototype.open;
    NativeXHR.prototype.open=function(method,url,...rest){return open.call(this,method,X.routeURL(url),...rest);};
  }
  if(navigator.sendBeacon){
    const beacon=navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon=(url,data)=>beacon(X.routeURL(url),data);
  }
  if(window.open){
    const nativeOpen=window.open.bind(window);
    window.open=(url="",name,features)=>nativeOpen(url?X.routeURL(url):url,name,features);
  }
  if(window.WebSocket){
    const Native=window.WebSocket;
    window.WebSocket=function(url,protocols){
      const u=new URL(url, X.target);
      const proxyPath=X.routeURL(u.href);
      const ws=new URL(proxyPath,location.href); ws.protocol=location.protocol==="https:"?"wss:":"ws:";
      return protocols===undefined?new Native(ws.href):new Native(ws.href,protocols);
    };
    window.WebSocket.prototype=Native.prototype;
    Object.setPrototypeOf(window.WebSocket,Native);
  }
  const rewriteNode=node=>{
    if(!node||node.nodeType!==1)return;
    for(const attr of ["src","href","action","poster","data"]){
      if(!node.hasAttribute(attr))continue;
      const raw=node.getAttribute(attr);
      if(!raw||raw.startsWith("#")||/^(?:data:|blob:|javascript:|mailto:|tel:)/i.test(raw)||raw.startsWith("/__xk__/"))continue;
      try{const u=new URL(raw,X.target);if(/^https?:$/.test(u.protocol))node.setAttribute(attr,X.routeURL(u.href));}catch(_){}
    }
  };
  document.addEventListener("click",event=>{
    const anchor=event.composedPath().find(n=>n&&n.tagName==="A"&&n.href);
    if(!anchor)return;
    try{
      const u=new URL(anchor.href,location.href);
      if(u.origin===location.origin)return;
      event.preventDefault();event.stopImmediatePropagation();
      location.assign(X.routeURL(u.href));
    }catch(_){}
  },true);
  document.addEventListener("submit",event=>{
    const form=event.target;
    if(form&&form.action){try{form.action=X.routeURL(form.action);}catch(_){}}
  },true);
  const observer=new MutationObserver(records=>records.forEach(record=>{
    if(record.type==="attributes")rewriteNode(record.target);
    for(const node of record.addedNodes||[]){rewriteNode(node);node.querySelectorAll?.("[src],[href],[action],[poster],[data]").forEach(rewriteNode);}
  }));
  observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["src","href","action","poster","data"]});
  document.querySelectorAll("[src],[href],[action],[poster],[data]").forEach(rewriteNode);
  window.__XK_PROXY__.note("network-hooks-ready",{fetch:true,xhr:!!NativeXHR,links:true,workers:"session wrapper pending"});
})();