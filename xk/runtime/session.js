/* XK runtime session contract. Uses the clean sticky-origin URL space. */
(() => {
 if(window.__XK_PROXY__)return;
 const boot=document.currentScript;let raw=boot?.dataset.xkTarget||location.href;try{raw=decodeURIComponent(raw);}catch(_){}
 const target=new URL(raw),sessionId=boot?.dataset.xkSession||"unbound",origin=target.origin,baseDirectory=new URL(".",target.href).pathname;
 const randomId=()=>{if(crypto.randomUUID)return crypto.randomUUID().replace(/-/g,"");const b=new Uint8Array(16);crypto.getRandomValues(b);return Array.from(b,n=>n.toString(16).padStart(2,"0")).join("");};
 const routeURL=(value,base=target.href)=>{
  const raw=value instanceof Request?value.url:String(value);
  let absolute;try{absolute=new URL(raw,base);}catch(_){return raw;}
  if(!/^https?:$/.test(absolute.protocol))return raw;
  // The selected sticky target owns this origin. Map its URLs into the clean
  // proxy path space; never emit /__xk__/ session URLs from page code.
  if(absolute.origin===origin){
   let relative=absolute.pathname.startsWith(baseDirectory)?absolute.pathname.slice(baseDirectory.length):absolute.pathname.replace(/^\/+/, "");
   const path=relative?"/"+relative:"/";
   return path+absolute.search+absolute.hash;
  }
  // Other origins remain ordinary external URLs; this proxy has one sticky
  // upstream origin and must not invent a second encoded route namespace.
  return absolute.href;
 };
 const api={version:"xk-runtime-1.1.0",sessionId,target:target.href,origin,hostname:target.hostname,routeURL,baseURL:"/",newSessionId:randomId,getTarget(){return target.href;},getSession(){return{id:sessionId,target:target.href,origin};},open(value,name,features){return window.open(routeURL(value,target.href),name,features);},note(type,detail){window.dispatchEvent(new CustomEvent("xk-proxy-event",{detail:{type,detail,sessionId,target:target.href}}));}};
 Object.defineProperty(window,"__XK_PROXY__",{value:api,configurable:false,writable:false});window.__XK_TARGET_ORIGIN__=origin;window.__XK_SESSION_ID__=sessionId;
 document.documentElement?.setAttribute("data-xk-session",sessionId);document.documentElement?.setAttribute("data-xk-target-origin",origin);
})();