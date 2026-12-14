/* Worker-side storage partitioning bootstrap; worker URL must carry xkTarget/xkSession query metadata. */
(() => {
  const target=self.__XK_WORKER_TARGET__;
  if(!target||self.__XK_WORKER_STORAGE__)return;
  self.__XK_WORKER_STORAGE__=true;
  const origin=new URL(target).origin;
  const hash=value=>{let h=2166136261;for(const c of value){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0).toString(36);};
  const prefix="__xk_"+hash(origin)+"__";
  const idb=self.indexedDB, open=idb?.open?.bind(idb), del=idb?.deleteDatabase?.bind(idb);
  if(open){idb.open=(name,version)=>arguments.length>1?open(prefix+name,version):open(prefix+name);idb.deleteDatabase=name=>del(prefix+name);}
  if(self.caches){const c=self.caches,op=c.open.bind(c),de=c.delete.bind(c),ha=c.has.bind(c),ke=c.keys.bind(c);c.open=n=>op(prefix+n);c.delete=n=>de(prefix+n);c.has=n=>ha(prefix+n);c.keys=async()=>(await ke()).filter(n=>n.startsWith(prefix)).map(n=>n.slice(prefix.length));}
  if(self.navigator?.storage?.getDirectory){
    const m=self.navigator.storage, original=m.getDirectory.bind(m);
    m.getDirectory=async()=>{const root=await original(), sites=await root.getDirectoryHandle("__xk_sites__",{create:true});return sites.getDirectoryHandle(hash(origin),{create:true});};
  }
  if(self.BroadcastChannel){const Native=self.BroadcastChannel;self.BroadcastChannel=new Proxy(Native,{construct(T,args){return new T("xk:"+hash(origin)+":"+String(args[0]||""));}});}
})();