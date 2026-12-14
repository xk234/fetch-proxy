/* XK runtime session contract. Loaded before upstream page scripts. */
(() => {
 if(window.__XK_PROXY__)return;
 const boot=document.currentScript;let raw=boot?.dataset.xkTarget||location.href;try{raw=decodeURIComponent(raw);}catch(_){}
 const target=new URL(raw),sessionId=boot?.dataset.xkSession||"unbound",origin=target.origin;
 const enc=value=>{const bytes=new TextEncoder().encode(String(value));let b="";for(const n of bytes)b+=String.fromCharCode(n);return btoa(b).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");};
 const randomId=()=>{if(crypto.randomUUID)return crypto.randomUUID().replace(/-/g,"");const b=new Uint8Array(16);crypto.getRandomValues(b);return Array.from(b,n=>n.toString(16).padStart(2,"0")).join("");};
 const routeURL=(value,base=target.href,sid=sessionId)=>{
  const raw=value instanceof Request?value.url:String(value);if(/^\/__xk__\//.test(raw))return raw;
  let absolute=new URL(raw,base);
  if(absolute.origin===location.origin&&/^\/(?:xk|js|eruda|eruda-plugins|monaco)\//.test(absolute.pathname))return absolute.href;
  if(absolute.origin===location.origin)absolute=new URL(absolute.pathname+absolute.search,new URL(base).origin);
  if(!/^https?:$/.test(absolute.protocol))return raw;
  if(/(^|\.)((jsdelivr\.net)|(unpkg\.com)|(cdnjs\.cloudflare\.com))$/i.test(absolute.hostname))return absolute.href;
  return "/__xk__/r/"+encodeURIComponent(sid)+"/"+enc(absolute.href);
 };
 const api={version:"xk-runtime-1.0.0",sessionId,target:target.href,origin,hostname:target.hostname,routeURL,baseURL:"/__xk__/b/"+encodeURIComponent(sessionId)+"/"+enc(target.href)+"/",newSessionId:randomId,getTarget(){return target.href;},getSession(){return{id:sessionId,target:target.href,origin};},open(value,name,features){return window.open(routeURL(value,target.href,randomId()),name,features);},note(type,detail){window.dispatchEvent(new CustomEvent("xk-proxy-event",{detail:{type,detail,sessionId,target:target.href}}));}};
 Object.defineProperty(window,"__XK_PROXY__",{value:api,configurable:false,writable:false});window.__XK_TARGET_ORIGIN__=origin;window.__XK_SESSION_ID__=sessionId;
 document.documentElement?.setAttribute("data-xk-session",sessionId);document.documentElement?.setAttribute("data-xk-target-origin",origin);
})();