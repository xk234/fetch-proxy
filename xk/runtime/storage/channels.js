/* Partition shared communication and CacheStorage namespaces. */
(() => {
 const X=window.__XK_PROXY__;if(!X||window.__XK_STORAGE_CHANNELS__)return;window.__XK_STORAGE_CHANNELS__=true;
 const hash=value=>{let h=2166136261;for(const c of value){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0).toString(36);},prefix="xk:"+hash(X.origin)+":";
 if(typeof window.BroadcastChannel==="function"){const Native=window.BroadcastChannel;window.BroadcastChannel=new Proxy(Native,{construct(Target,args){return new Target(prefix+String(args[0]||""));}});}
 if(window.caches){const c=window.caches,open=c.open.bind(c),del=c.delete.bind(c),has=c.has.bind(c),match=c.match.bind(c),keys=c.keys.bind(c);c.open=n=>open(prefix+String(n));c.delete=n=>del(prefix+String(n));c.has=n=>has(prefix+String(n));c.match=(request,options={})=>match(request,{...options,cacheName:options.cacheName?prefix+options.cacheName:undefined});c.keys=async()=>(await keys()).filter(n=>n.startsWith(prefix)).map(n=>n.slice(prefix.length));}
 if(navigator.storageBuckets?.open){const buckets=navigator.storageBuckets,open=buckets.open.bind(buckets);buckets.open=name=>open(prefix+String(name));}
})();