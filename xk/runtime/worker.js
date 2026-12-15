/* Worker-side per-origin storage and fetch partitioning bootstrap. */
(() => {
 const target=self.__XK_WORKER_TARGET__,session=self.__XK_WORKER_SESSION__,script=self.__XK_WORKER_SCRIPT__;if(!target||self.__XK_WORKER_STORAGE__)return;self.__XK_WORKER_STORAGE__=true;
 const origin=new URL(target).origin,hash=value=>{let h=2166136261;for(const c of value){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0).toString(36);},prefix="__xk_"+hash(origin)+"__",MARKER="__xk_route_anchor_4d2__",DEPTH=12;
 const encode=value=>{const b=new TextEncoder().encode(String(value));let s="";for(const n of b)s+=String.fromCharCode(n);return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");};
 const route=value=>{const u=new URL(value,script||target);if(/(^|\.)((jsdelivr\.net)|(unpkg\.com)|(cdnjs\.cloudflare\.com))$/i.test(u.hostname))return u.href;const parts=u.pathname.split("/").filter(Boolean).map(encodeURIComponent).join("/"),tail=(parts?"/"+parts:"")+(u.pathname.endsWith("/")?"/":"");return "/__xk__/r/"+encodeURIComponent(session)+"/"+encode(u.origin)+"/"+Array(DEPTH).fill(MARKER).join("/")+tail+u.search;};
 const nativeFetch=self.fetch.bind(self);self.fetch=(input,init)=>{const raw=input instanceof Request?input.url:String(input);if(/^\/__xk__\//.test(raw))return nativeFetch(input,init);const routed=route(raw);return input instanceof Request?nativeFetch(new Request(routed,input),init):nativeFetch(routed,init);};
 const idb=self.indexedDB,open=idb?.open?.bind(idb),del=idb?.deleteDatabase?.bind(idb);if(open){idb.open=function(name,version){return arguments.length>1?open(prefix+name,version):open(prefix+name);};idb.deleteDatabase=name=>del(prefix+name);}
 if(self.caches){
  const c=self.caches,op=c.open.bind(c),de=c.delete.bind(c),ha=c.has.bind(c),ke=c.keys.bind(c),ma=c.match.bind(c);
  const cacheRequest=input=>{
   if(input==null)return input;const raw=input instanceof Request?input.url:String(input);let u;
   try{u=new URL(raw,script||target)}catch(_){return input}
   const absolute=/^[a-z][a-z0-9+.-]*:/i.test(raw)||raw.startsWith("//");
   if(!absolute&&raw.startsWith("/")){
    const mapped=new URL(raw.slice(1),new URL(".",target));
    return input instanceof Request?new Request(mapped.href,input):mapped.href;
   }
   if(u.origin===origin)return input instanceof Request?input:u.href;
   if(u.origin===self.__XK_PROXY_ORIGIN__||!/^https?:$/.test(u.protocol)){
    const base=new URL(".",target),relative=u.pathname.replace(/^\/+/,""),mapped=new URL(relative+u.search,base);
    return input instanceof Request?new Request(mapped.href,input):mapped.href;
   }
   return input;
  };
  const wrapCache=cache=>new Proxy(cache,{get(t,p){
   if(p==="match")return(req,opts)=>t.match(cacheRequest(req),opts);
   if(p==="matchAll")return(req,opts)=>req?t.matchAll(cacheRequest(req),opts):t.matchAll(undefined,opts);
   if(p==="put")return(req,res)=>t.put(cacheRequest(req),res);
   if(p==="delete")return(req,opts)=>t.delete(cacheRequest(req),opts);
   if(p==="keys")return(req,opts)=>req?t.keys(cacheRequest(req),opts):t.keys(undefined,opts);
   if(p==="add")return async input=>{const req=new Request(cacheRequest(input)),res=await self.fetch(req);if(!res.ok)throw new TypeError("Cache.add failed: "+res.status);await t.put(req,res)};
   if(p==="addAll")return async inputs=>{await Promise.all(inputs.map(async input=>{const req=new Request(cacheRequest(input)),res=await self.fetch(req);if(!res.ok)throw new TypeError("Cache.addAll failed: "+res.status);await t.put(req,res)}))};
   const v=Reflect.get(t,p,t);return typeof v==="function"?v.bind(t):v;
  }});
  c.open=async n=>wrapCache(await op(prefix+n));c.delete=n=>de(prefix+n);c.has=n=>ha(prefix+n);
  c.match=(req,opts={})=>ma(cacheRequest(req),{...opts,cacheName:opts.cacheName?prefix+opts.cacheName:undefined});
  c.keys=async()=>(await ke()).filter(n=>n.startsWith(prefix)).map(n=>n.slice(prefix.length));
 }
 if(self.navigator?.storage?.getDirectory){const m=self.navigator.storage,original=m.getDirectory.bind(m);m.getDirectory=async()=>{const root=await original(),sites=await root.getDirectoryHandle("__xk_sites__",{create:true});return sites.getDirectoryHandle(hash(origin),{create:true});};}
 if(self.BroadcastChannel){const Native=self.BroadcastChannel;self.BroadcastChannel=new Proxy(Native,{construct(T,args){return new T("xk:"+hash(origin)+":"+String(args[0]||""));}});}
 if(self.navigator?.locks?.request){const locks=self.navigator.locks,request=locks.request.bind(locks);locks.request=(name,...args)=>request("xk:"+hash(origin)+":"+String(name),...args);}
 if(typeof self.importScripts==="function"){const nativeImport=self.importScripts.bind(self);self.importScripts=(...urls)=>nativeImport(...urls.map(url=>{const s=String(url);return s.startsWith("/__xk__/")||s.split("?")[0]==="/xk/runtime/worker.js"?s:route(s);}));}
})();