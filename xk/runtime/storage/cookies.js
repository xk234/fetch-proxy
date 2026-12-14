/* Origin-partitioned script cookie jar. Network Set-Cookie remains transport-dependent. */
(() => {
 const X=window.__XK_PROXY__;if(!X||window.__XK_STORAGE_COOKIES__)return;window.__XK_STORAGE_COOKIES__=true;
 const key="__xk_cookie_jar__:"+X.origin,backing=window.localStorage,target=new URL(X.target),events=new EventTarget();
 const read=()=>{try{return JSON.parse(backing.getItem(key)||"{}");}catch(_){return{};}};
 const write=jar=>{try{backing.setItem(key,JSON.stringify(jar));}catch(e){console.warn("[XK cookies] Could not persist cookie jar",e);}};
 const currentPath=()=>target.pathname||"/";
 const pathMatch=(cookiePath,path)=>{const p=cookiePath||"/";return path===p||path.startsWith(p.endsWith("/")?p:p+"/");};
 const visible=()=>Object.entries(read()).filter(([,c])=>(!c.expires||c.expires>Date.now())&&pathMatch(c.path,currentPath())&&(!c.secure||target.protocol==="https:")).map(([name,c])=>name+"="+c.value).join("; ");
 const set=value=>{
  const parts=String(value).split(";"),first=parts.shift(),at=first.indexOf("=");if(at<1)return;
  const name=first.slice(0,at).trim(),val=first.slice(at+1).trim(),jar=read(),item={value:val,path:currentPath().replace(/[^/]*$/,"")||"/",domain:target.hostname};
  for(const attr of parts){const [raw,v]=attr.trim().split("="),a=raw.toLowerCase();if(a==="max-age"){const n=Number(v);if(Number.isFinite(n))item.expires=Date.now()+n*1000;}else if(a==="expires"){const n=Date.parse(v);if(Number.isFinite(n))item.expires=n;}else if(a==="path")item.path=v||"/";else if(a==="samesite")item.sameSite=v;else if(a==="secure")item.secure=true;else if(a==="httponly")return;else if(a==="domain"){const d=String(v||"").replace(/^\./,"").toLowerCase();if(d!==target.hostname&&!target.hostname.endsWith("."+d))return;item.domain=d;}}
  if(item.expires&&item.expires<=Date.now())delete jar[name];else jar[name]=item;write(jar);events.dispatchEvent(new Event("change"));
 };
 const remove=name=>{const jar=read();delete jar[String(name)];write(jar);events.dispatchEvent(new Event("change"));};
 try{Object.defineProperty(Document.prototype,"cookie",{configurable:true,enumerable:true,get(){return visible();},set(value){set(value);}});}catch(error){console.warn("[XK cookies] document.cookie virtualization unavailable",error);}
 if(window.cookieStore){
  const virtual={
   async get(nameOrOptions){const name=typeof nameOrOptions==="string"?nameOrOptions:nameOrOptions?.name;const c=read()[name];return c&&(!c.expires||c.expires>Date.now())?{name,value:c.value,domain:c.domain,path:c.path,expires:c.expires,secure:c.secure,sameSite:c.sameSite}:null;},
   async getAll(nameOrOptions){const name=typeof nameOrOptions==="string"?nameOrOptions:nameOrOptions?.name;return Object.entries(read()).filter(([n,c])=>(!name||n===name)&&(!c.expires||c.expires>Date.now())&&pathMatch(c.path,currentPath())).map(([n,c])=>({name:n,value:c.value,domain:c.domain,path:c.path,expires:c.expires,secure:c.secure,sameSite:c.sameSite}));},
   async set(nameOrOptions,value){if(typeof nameOrOptions==="object"){const o=nameOrOptions;set(o.name+"="+o.value+(o.path?"; Path="+o.path:"")+(o.expires?"; Expires="+new Date(o.expires).toUTCString():"")+(o.sameSite?"; SameSite="+o.sameSite:"")+(o.secure?"; Secure":""));}else set(nameOrOptions+"="+value);},
   async delete(nameOrOptions){remove(typeof nameOrOptions==="string"?nameOrOptions:nameOrOptions?.name);},
   addEventListener:(...args)=>events.addEventListener(...args),
   removeEventListener:(...args)=>events.removeEventListener(...args),
   dispatchEvent:event=>events.dispatchEvent(event)
  };
  try{Object.defineProperty(window,"cookieStore",{configurable:true,value:virtual});}catch(_){}
 }
 X.note("cookie-jar-ready",{partition:X.origin,serverSetCookie:"transport-dependent"});
})();