/* Partition shared communication and CacheStorage namespaces. */
(() => {
 const X=window.__XK_PROXY__;if(!X||window.__XK_STORAGE_CHANNELS__)return;window.__XK_STORAGE_CHANNELS__=true;
 const hash=value=>{let h=2166136261;for(const c of value){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0).toString(36);},prefix="__xk_"+hash(X.origin)+"__",channelPrefix="xk:"+hash(X.origin)+":";
 if(typeof window.BroadcastChannel==="function"&&!window.__DEXX_SW_BROADCAST_CHANNELS__){const Native=window.BroadcastChannel;window.BroadcastChannel=new Proxy(Native,{construct(Target,args){return new Target(channelPrefix+String(args[0]||""));}});}
 if(window.caches&&!window.__DEXX_SW_CACHE_PARTITIONED__){
  const c=window.caches,open=c.open.bind(c),del=c.delete.bind(c),has=c.has.bind(c),match=c.match.bind(c),keys=c.keys.bind(c);
  const toTarget=input=>{
   if(input==null)return input;
   const raw=input instanceof Request?input.url:String(input);let u;
   try{u=new URL(raw,location.href)}catch(_){return input}
   if(u.origin!==location.origin)return input;
   const base=new URL(".",X.target),relative=u.pathname.replace(/^\/+/,"");
   const mapped=new URL(relative+u.search,base);
   return input instanceof Request?new Request(mapped.href,input):mapped.href;
  };
  const wrapCache=cache=>new Proxy(cache,{get(target,prop){
   if(prop==="match")return(request,options)=>target.match(toTarget(request),options);
   if(prop==="matchAll")return(request,options)=>request?target.matchAll(toTarget(request),options):target.matchAll(undefined,options);
   if(prop==="put")return(request,response)=>target.put(toTarget(request),response);
   if(prop==="add")return request=>target.add(toTarget(request));
   if(prop==="addAll")return requests=>target.addAll(requests.map(toTarget));
   if(prop==="delete")return(request,options)=>target.delete(toTarget(request),options);
   if(prop==="keys")return(request,options)=>request?target.keys(toTarget(request),options):target.keys(undefined,options);
   const value=Reflect.get(target,prop,target);return typeof value==="function"?value.bind(target):value;
  }});
  c.open=async name=>wrapCache(await open(prefix+String(name)));
  c.delete=name=>del(prefix+String(name));c.has=name=>has(prefix+String(name));
  c.match=(request,options={})=>match(toTarget(request),{...options,cacheName:options.cacheName?prefix+options.cacheName:undefined});
  c.keys=async()=>(await keys()).filter(n=>n.startsWith(prefix)).map(n=>n.slice(prefix.length));
 }
 if(navigator.storageBuckets?.open){const buckets=navigator.storageBuckets,open=buckets.open.bind(buckets);buckets.open=name=>open(prefix+String(name));}
})();