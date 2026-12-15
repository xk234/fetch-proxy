/* DexX virtual Service Worker API for shared-origin proxy sessions. */
(() => {
 "use strict";
 if(window.__DEXX_VIRTUAL_SW__)return;
 const meta=document.querySelector('meta[name="xk-proxy-target"]');
 if(!meta||!("serviceWorker" in navigator)||typeof Worker!=="function")return;
 let target;try{target=new URL(meta.content)}catch(_){return}
 const NativeWorker=window.Worker;
 const container=navigator.serviceWorker;
 const nativeControllerGetter=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(container),"controller")?.get;
 const initialProxyController=container.controller;
 const getProxyController=()=>{try{return nativeControllerGetter?.call(container)||initialProxyController||null}catch(_){return initialProxyController||null}};
 const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return(h>>>0).toString(36)};
 const cachePrefix="__xk_"+hash(target.origin)+"__";
 if(window.caches&&!window.__DEXX_SW_CACHE_PARTITIONED__){
  try{
  const storage=window.caches,open=storage.open.bind(storage),del=storage.delete.bind(storage),has=storage.has.bind(storage),match=storage.match.bind(storage),keys=storage.keys.bind(storage);
  const cacheRequest=input=>{
   if(input==null)return input;const raw=input instanceof Request?input.url:String(input);let u;
   try{u=new URL(raw,location.href)}catch(_){return input}
   if(u.origin!==location.origin)return input;
   const relative=u.pathname.replace(/^\/+/,""),mapped=new URL(relative+u.search,new URL(".",target));
   return input instanceof Request?new Request(mapped.href,input):mapped.href;
  };
  const wrapCache=cache=>new Proxy(cache,{get(t,p){
   if(p==="match")return(req,opts)=>t.match(cacheRequest(req),opts);
   if(p==="matchAll")return(req,opts)=>req?t.matchAll(cacheRequest(req),opts):t.matchAll(undefined,opts);
   if(p==="put")return(req,res)=>t.put(cacheRequest(req),res);
   if(p==="add")return req=>t.add(cacheRequest(req));
   if(p==="addAll")return reqs=>t.addAll(reqs.map(cacheRequest));
   if(p==="delete")return(req,opts)=>t.delete(cacheRequest(req),opts);
   if(p==="keys")return(req,opts)=>req?t.keys(cacheRequest(req),opts):t.keys(undefined,opts);
   const v=Reflect.get(t,p,t);return typeof v==="function"?v.bind(t):v;
  }});
  storage.open=async name=>wrapCache(await open(cachePrefix+String(name)));
  storage.delete=name=>del(cachePrefix+String(name));storage.has=name=>has(cachePrefix+String(name));
  storage.match=(req,opts={})=>match(cacheRequest(req),{...opts,cacheName:opts.cacheName?cachePrefix+opts.cacheName:undefined});
  storage.keys=async()=>(await keys()).filter(n=>n.startsWith(cachePrefix)).map(n=>n.slice(cachePrefix.length));
  window.__DEXX_SW_CACHE_PARTITIONED__=true;
  }catch(e){console.warn("[DexX SW] CacheStorage partitioning unavailable",e)}
 }
 const storagePrefix="__xk_"+hash(target.origin)+"__";
 if(window.indexedDB&&!window.__XK_STORAGE_IDB__){
  const db=window.indexedDB,open=db.open.bind(db),del=db.deleteDatabase.bind(db);
  try{
   db.open=function(name,version){return arguments.length>1?open(storagePrefix+String(name),version):open(storagePrefix+String(name))};
   db.deleteDatabase=name=>del(storagePrefix+String(name));
   if(typeof db.databases==="function"){const list=db.databases.bind(db);db.databases=async()=>(await list()).filter(x=>x.name?.startsWith(storagePrefix)).map(x=>({...x,name:x.name.slice(storagePrefix.length)}))}
   window.__XK_STORAGE_IDB__=true;
  }catch(e){console.warn("[DexX SW] IndexedDB partitioning unavailable",e)}
 }
 if(navigator.storage?.getDirectory&&!window.__XK_STORAGE_OPFS__){
  const manager=navigator.storage,original=manager.getDirectory.bind(manager);
  try{manager.getDirectory=async()=>{const root=await original(),sites=await root.getDirectoryHandle("__xk_sites__",{create:true});return sites.getDirectoryHandle(hash(target.origin),{create:true})};window.__XK_STORAGE_OPFS__=true}catch(e){console.warn("[DexX SW] OPFS partitioning unavailable",e)}
 }
 if(window.BroadcastChannel&&!window.__DEXX_SW_BROADCAST_CHANNELS__){try{
  const Native=window.BroadcastChannel;window.BroadcastChannel=new Proxy(Native,{construct(C,args){return new C("xk:"+hash(target.origin)+":"+String(args[0]||""))}});
  window.__DEXX_SW_BROADCAST_CHANNELS__=true;
 }catch(e){console.warn("[DexX SW] BroadcastChannel partitioning unavailable",e)}}
 if(navigator.locks?.request&&!window.__DEXX_SW_LOCKS__){try{
  const locks=navigator.locks,request=locks.request.bind(locks);locks.request=(name,...args)=>request("xk:"+hash(target.origin)+":"+String(name),...args);window.__DEXX_SW_LOCKS__=true;
 }catch(e){console.warn("[DexX SW] Web Locks partitioning unavailable",e)}}

 const key="__dexx_sw_registry__:"+hash(target.origin),base=new URL(".",target.href).pathname,proxySession=document.querySelector('meta[name="xk-proxy-eruda"]')?.content||hash(target.href),regs=new Map();
 const current=()=>{const p=location.pathname.startsWith(base)?location.pathname:base+location.pathname.replace(/^\/+/,"");return new URL(p+location.search,target.origin).href};
 const asTarget=(value,baseURL=target.href)=>{const u=new URL(value,baseURL);if(u.origin===location.origin){const p=u.pathname.startsWith(base)?u.pathname:base+u.pathname.replace(/^\/+/,"");return new URL(p+u.search+u.hash,target.origin).href}return u.href};
 const encodeRoute=value=>{const bytes=new TextEncoder().encode(String(value));let binary="";for(const b of bytes)binary+=String.fromCharCode(b);return btoa(binary).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"")};
 const pageRoute=value=>{const u=new URL(value,target.href);if(u.origin!==target.origin)return u.href;const p=u.pathname.startsWith(base)?u.pathname.slice(base.length):u.pathname.slice(1);return "/"+p+u.search+u.hash};
 const proxyPath=(value,session)=>{const u=new URL(value);if(u.origin!==target.origin)throw new DOMException("Service Worker scripts must be same-origin with the proxied site.","SecurityError");const parts=u.pathname.split("/").filter(Boolean).map(encodeURIComponent).join("/"),tail=(parts?"/"+parts:"")+(u.pathname.endsWith("/")?"/":"");return "/__xk__/r/"+encodeURIComponent(session)+"/"+encodeRoute(u.origin)+"/"+Array(12).fill("__xk_route_anchor_4d2__").join("/") + tail+u.search};
 const matches=(scope,url)=>{const a=new URL(scope),b=new URL(url);return a.origin===b.origin&&b.pathname.startsWith(a.pathname)};
 const load=()=>{try{const v=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(v)?v:[]}catch(_){return[]}};
 const save=()=>{try{localStorage.setItem(key,JSON.stringify([...regs.values()].map(r=>r.record)))}catch(e){console.warn("[DexX SW] Could not persist registrations",e)}};
 const matching=()=>[...regs.values()].filter(r=>matches(r.scope,current())).sort((a,b)=>b.scope.length-a.scope.length)[0]||null;
 const emit=(obj,type)=>{const e=new Event(type);obj.dispatchEvent(e);try{obj["on"+type]?.call(obj,e)}catch(_){}};
 let controller=null;
 const syncController=()=>{const next=matching()?.active||null;if(next!==controller){controller=next;container.dispatchEvent(new Event("controllerchange"))}};
 class WorkerFacade extends EventTarget{
  constructor(record){super();this.record=record;this.scriptURL=record.script;this.state="installing";this.onstatechange=null;this.pending=new Map();this.seq=0;this.worker=null;
   const q=new URLSearchParams({target:record.target,script:record.script,proxyScript:proxyPath(record.scriptLoadURL||record.script,record.session||proxySession),scriptLoadURL:record.scriptLoadURL||record.script,scope:record.scope,session:record.session||proxySession,type:record.type||"classic"});
   this.worker=new NativeWorker("/xk/runtime/service-worker-worker.js?v=4.9.27&"+q.toString(),{type:record.type||"classic",name:"DexX-SW-"+hash(record.scope)});
   this.ready=new Promise((resolve,reject)=>{this.resolveReady=resolve;this.rejectReady=reject});
   this.worker.addEventListener("message",e=>this.receive(e.data||{},e.ports||[]));
   this.worker.addEventListener("error",e=>this.fail(new Error(e.message||"Service Worker worker failed")));
  }
  receive(d,ports=[]){if(d.type==="ready"){this.state="installed";emit(this,"statechange");this.resolveReady(this);return}
   if(d.type==="reply"){const p=this.pending.get(d.id);if(!p)return;this.pending.delete(d.id);d.error?p.reject(new Error(d.error)):p.resolve(d);return}
   if(d.type==="open-window"){try{window.open(pageRoute(d.url),"_blank","noopener")}catch(_){}}
   if(d.type==="unregister"){unregister(this.record.scope)}
   if(d.type==="update"){update(this.record.scope).catch(console.warn)}
   if(d.type==="client-message")container.dispatchEvent(new MessageEvent("message",{data:d.data,ports}));
   if(d.type==="worker-error"){const error=new Error(d.error||"Virtual Service Worker script failed");console.warn("[DexX SW] Worker script error:",error);this.fail(error);}
  }
  call(data){return new Promise((resolve,reject)=>{const id=++this.seq;this.pending.set(id,{resolve,reject});this.worker.postMessage({...data,id})})}
  postMessage(data,transfer=[]){this.worker.postMessage({type:"message",data,origin:target.origin},transfer)}
  terminate(){this.worker?.terminate();this.state="redundant";emit(this,"statechange");for(const p of this.pending.values())p.reject(new Error("Service Worker stopped"));this.pending.clear()}
  fail(e){this.state="redundant";emit(this,"statechange");this.rejectReady?.(e);for(const p of this.pending.values())p.reject(e);this.pending.clear();const reg=regs.get(this.record.scope);if(reg?.active===this){reg.active=null;syncController()}}
 }
 class Registration extends EventTarget{
  constructor(record){super();this.record=record;this.scope=record.scope;this.updateViaCache=record.updateViaCache||"imports";this.installing=null;this.waiting=null;this.active=null;this.onupdatefound=null;this.navigationPreload={enable:async()=>{},disable:async()=>{},getState:async()=>({enabled:false,headerValue:""})}}
  update(){return update(this.scope)}
  unregister(){return unregister(this.scope)}
 }
 const boot=async record=>{const reg=new Registration(record);regs.set(record.scope,reg);let worker;try{worker=new WorkerFacade(record)}catch(error){regs.delete(record.scope);save();throw error}reg.installing=worker;emit(reg,"updatefound");
  try{await worker.ready;
   if(!record.installed){await worker.call({type:"lifecycle",event:"install"});record.installed=true;save();}
   worker.state="installed";emit(worker,"statechange");reg.installing=null;
   if(!record.activated){reg.waiting=worker;await worker.call({type:"lifecycle",event:"activate"});record.activated=true;save();}
   worker.state="activated";emit(worker,"statechange");reg.waiting=null;reg.active=worker;syncController();return reg
  }catch(e){worker.fail(e);reg.installing=null;regs.delete(record.scope);save();throw e}
 };
 const unregister=async scope=>{const r=regs.get(scope);if(!r)return false;for(const w of [r.installing,r.waiting,r.active])w?.terminate();regs.delete(scope);save();syncController();return true};
 const update=async scope=>{const old=regs.get(scope);if(!old)return false;const rec={...old.record,scriptLoadURL:old.record.script+"?__dexx_sw_update="+Date.now(),installed:false,activated:false,updatedAt:Date.now()};try{const out=await boot(rec);for(const w of [old.installing,old.waiting,old.active])if(w&&w!==out.active)w.terminate();save();return out}catch(error){regs.set(scope,old);syncController();throw error}};
 let restorePromise=Promise.resolve();
 const register=async(scriptURL,options={})=>{
  await restorePromise;
  const script=asTarget(scriptURL,target.href);if(new URL(script).origin!==target.origin)throw new DOMException("Cross-origin Service Worker script rejected.","SecurityError");
  const scope=asTarget(options.scope||new URL(".",script).href,script);if(new URL(scope).origin!==target.origin)throw new DOMException("Cross-origin Service Worker scope rejected.","SecurityError");
  if(options.type&&options.type!=="classic"&&options.type!=="module")throw new TypeError("Invalid Service Worker type.");
  const rec={script,scope,target:target.href,session:proxySession,type:options.type==="module"?"module":"classic",updateViaCache:["all","imports","none"].includes(options.updateViaCache)?options.updateViaCache:"imports",createdAt:Date.now()};
  const old=regs.get(scope);if(old&&old.record.script===script&&old.record.type===(options.type==="module"?"module":"classic"))return old;if(old)await unregister(scope);
  const reg=await boot(rec);save();announceProxyClient();return reg
 };
 const workerFetch=async(reg,request)=>{
  const active=reg?.active;if(!active||active.state!=="activated")return null;
  const url=asTarget(request.url,current()),body=["GET","HEAD"].includes(request.method)?null:await request.clone().arrayBuffer();
  const result=await active.call({type:"fetch",request:{url,method:request.method,headers:[...request.headers],body,mode:request.mode,credentials:request.credentials,redirect:request.redirect,cache:request.cache,referrer:request.referrer,referrerPolicy:request.referrerPolicy,integrity:request.integrity,keepalive:request.keepalive,destination:request.destination}});
  if(!result.handled)return null;if(result.error)throw new TypeError("Service Worker fetch handler failed: "+result.error);
  return new Response(result.body,{status:result.status,statusText:result.statusText,headers:result.headers})
 };
 const announceProxyClient=()=>{try{if(matching()?.active)getProxyController()?.postMessage({type:"DEXX_VIRTUAL_SW_READY",origin:target.origin,target:target.href});else getProxyController()?.postMessage({type:"DEXX_VIRTUAL_SW_OFF",origin:target.origin})}catch(_){}};
 container.addEventListener("controllerchange",announceProxyClient);
 container.addEventListener("message",async event=>{
  const d=event.data||{};if(d.type!=="DEXX_VIRTUAL_SW_FETCH")return;
  const port=event.ports?.[0];if(!port)return;
  const reg=matching();if(!reg?.active){port.postMessage({handled:false});try{port.close()}catch(_){}return}
  try{
   const r=d.request,req=new Request(r.url,{method:r.method,headers:r.headers,body:r.body||undefined,mode:"cors",credentials:r.credentials||"omit",redirect:r.redirect||"follow",cache:r.cache||"default",referrer:r.referrer||"about:client",referrerPolicy:r.referrerPolicy||"",integrity:r.integrity||"",keepalive:!!r.keepalive});try{Object.defineProperty(req,"mode",{configurable:true,value:r.mode||"cors"});Object.defineProperty(req,"destination",{configurable:true,value:r.destination||""})}catch(_){}
   const response=await workerFetch(reg,req);if(!response){port.postMessage({handled:false});return}
   const body=await response.arrayBuffer();
   port.postMessage({handled:true,status:response.status,statusText:response.statusText,headers:[...response.headers],body},[body]);
  }catch(error){port.postMessage({handled:true,error:String(error?.message||error)})}finally{try{port.close()}catch(_){}}
 });
 const restore=async()=>{for(const rec of load()){if(!rec?.target||new URL(rec.target).origin!==target.origin||new URL(".",rec.target).pathname!==base||!rec.script||!rec.scope)continue;try{await boot(rec)}catch(e){console.warn("[DexX SW] Registration restore failed",rec.script,e)}}syncController();announceProxyClient()};
 restorePromise=restore();
 const ready=restorePromise.then(()=>matching()||new Promise(resolve=>{const check=()=>{const r=matching();if(r?.active){container.removeEventListener("controllerchange",check);resolve(r)}};container.addEventListener("controllerchange",check)}));
 const define=(name,value)=>{try{Object.defineProperty(container,name,{configurable:true,value})}catch(e){console.warn("[DexX SW] API shim unavailable:",name,e)}};
 define("register",register);
 define("getRegistration",async url=>{await restorePromise;return [...regs.values()].filter(r=>matches(r.scope,asTarget(url||current(),current()))).sort((a,b)=>b.scope.length-a.scope.length)[0]});
 define("getRegistrations",async()=>{await restorePromise;return [...regs.values()]});
 define("ready",ready);
 try{Object.defineProperty(container,"controller",{configurable:true,get:()=>matching()?.active||null})}catch(_){}
 try{
  class VirtualServiceWorker{static [Symbol.hasInstance](value){return value instanceof WorkerFacade}}
  class VirtualServiceWorkerRegistration{static [Symbol.hasInstance](value){return value instanceof Registration}}
  class VirtualServiceWorkerContainer{static [Symbol.hasInstance](value){return value===container}}
  Object.defineProperty(window,"ServiceWorker",{configurable:true,value:VirtualServiceWorker});
  Object.defineProperty(window,"ServiceWorkerRegistration",{configurable:true,value:VirtualServiceWorkerRegistration});
  Object.defineProperty(window,"ServiceWorkerContainer",{configurable:true,value:VirtualServiceWorkerContainer});
 }catch(_){}
 window.__DEXX_VIRTUAL_SW__={version:"0.2.0",target:target.href,registrations:regs,ready,getController:()=>matching()?.active||null};
 console.info("[DexX SW] Virtual Service Worker layer active:",target.origin);
})();
