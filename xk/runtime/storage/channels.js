/* Partition shared communication and CacheStorage namespaces. */
(() => {
  const X=window.__XK_PROXY__;
  if(!X||window.__XK_STORAGE_CHANNELS__)return;
  window.__XK_STORAGE_CHANNELS__=true;
  const hash=value=>{let h=2166136261;for(const c of value){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0).toString(36);};
  const prefix="xk:"+hash(X.origin)+":";
  if(typeof window.BroadcastChannel==="function"){
    const Native=window.BroadcastChannel;
    window.BroadcastChannel=new Proxy(Native,{construct(Target,args){return new Target(prefix+String(args[0]||""));}});
  }
  if(window.caches){
    const native=window.caches, open=native.open.bind(native), del=native.delete.bind(native), has=native.has.bind(native);
    native.open=name=>open(prefix+String(name));
    native.delete=name=>del(prefix+String(name));
    native.has=name=>has(prefix+String(name));
    const keys=native.keys.bind(native);
    native.keys=async()=> (await keys()).filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length));
  }
})();