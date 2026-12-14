/* Worker-side per-origin storage and fetch partitioning bootstrap. */
(() => {
 const target=self.__XK_WORKER_TARGET__,session=self.__XK_WORKER_SESSION__,script=self.__XK_WORKER_SCRIPT__;
 if(!target||self.__XK_WORKER_STORAGE__)return;
 self.__XK_WORKER_STORAGE__=true;
 const origin=new URL(target).origin,hash=value=>{let h=2166136261;for(const c of value){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0).toString(36);};
 const prefix="__xk_"+hash(origin)+"__";
 const encode=value=>{const b=new TextEncoder().encode(String(value));let s="";for(const n of b)s+=String.fromCharCode(n);return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");};
 const route=value=>"/__xk__/r/"+encodeURIComponent(session)+"/"+encode(new URL(value,script||target).href);
 const nativeFetch=self.fetch.bind(self);self.fetch=(input,init)=>{const raw=input instanceof Request?input.url:String(input);if(/^\/__xk__\//.test(raw))return nativeFetch(input,init);const routed=route(raw);return input instanceof Request?nativeFetch(new Request(routed,input),init):nativeFetch(routed,init);};
 const idb=self.indexedDB,open=idb?.open?.bind(idb),del=idb?.deleteDatabase?.bind(idb);
 if(open){idb.open=function(name,version){return arguments.length>1?open(prefix+name,version):open(prefix+name);};idb.deleteDatabase=name=>del(prefix+name);}
 if(self.caches){const c=self.caches,op=c.open.bind(c),de=c.delete.bind(c),ha=c.has.bind(c),ke=c.keys.bind(c);c.open=n=>op(prefix+n);c.delete=n=>de(prefix+n);c.has=n=>ha(prefix+n);c.keys=async()=>(await ke()).filter(n=>n.startsWith(prefix)).map(n=>n.slice(prefix.length));}
 if(self.navigator?.storage?.getDirectory){const m=self.navigator.storage,original=m.getDirectory.bind(m);m.getDirectory=async()=>{const root=await original(),sites=await root.getDirectoryHandle("__xk_sites__",{create:true});return sites.getDirectoryHandle(hash(origin),{create:true});};}
 if(self.BroadcastChannel){const Native=self.BroadcastChannel;self.BroadcastChannel=new Proxy(Native,{construct(T,args){return new T("xk:"+hash(origin)+":"+String(args[0]||""));}});}
 if(typeof self.importScripts==="function"){
  const nativeImport=self.importScripts.bind(self);
  self.importScripts=(...urls)=>nativeImport(...urls.map(url=>/^\/xk\/runtime\/worker\.js/.test(String(url))?url:route(url)));
 }
})();