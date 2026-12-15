/* Dedicated-worker host for one proxied site's virtual Service Worker. */
(() => {
 "use strict";
 const q=new URL(self.location.href).searchParams;
 const target=q.get("target"),script=q.get("script"),scriptLoadURL=q.get("scriptLoadURL")||q.get("script"),proxyScript=q.get("proxyScript"),scope=q.get("scope"),session=q.get("session")||"virtual",type=q.get("type")||"classic";
 if(!target||!script||!scope){postMessage({type:"worker-error",error:"Missing virtual Service Worker metadata"});return}
 self.__XK_PROXY_ORIGIN__=new URL(self.location.href).origin;self.__XK_WORKER_TARGET__=target;self.__XK_WORKER_SESSION__=session;self.__XK_WORKER_SCRIPT__=script;
 const listeners=new Map(),nativeAdd=self.addEventListener.bind(self);
 self.addEventListener=function(type,fn,options){
  if(["install","activate","fetch","message","sync","periodicsync","push","notificationclick","notificationclose"].includes(type)){
   const list=listeners.get(type)||[];list.push({fn,once:!!options?.once});listeners.set(type,list);return
  }
  nativeAdd(type,fn,options)
 };
 const waitsFor=e=>e.__waits||[];
 const settle=async waits=>{let error;while(waits.length){const batch=waits.splice(0),out=await Promise.allSettled(batch);const bad=out.find(x=>x.status==="rejected");if(bad&&!error)error=bad.reason}if(error)throw error};
 const dispatch=async(type,event)=>{const waits=waitsFor(event);for(const item of [...(listeners.get(type)||[])]){try{const r=typeof item.fn==="function"?item.fn.call(self,event):item.fn?.handleEvent?.(event);if(r?.then)waits.push(r)}catch(e){setTimeout(()=>{throw e})}if(item.once)listeners.set(type,(listeners.get(type)||[]).filter(x=>x!==item))}
  const h=self["on"+type];if(typeof h==="function"){const r=h.call(self,event);if(r?.then)waits.push(r)}await settle(waits)
 };
 class ExtendableEvent extends Event{constructor(type){super(type);this.__waits=[]}waitUntil(p){this.__waits.push(Promise.resolve(p))}}
 class FetchEvent extends ExtendableEvent{constructor(data){super("fetch");this.request=new Request(data.url,{method:data.method,headers:data.headers,body:data.body||undefined,credentials:data.credentials||"omit",redirect:data.redirect||"follow",cache:data.cache||"default",referrer:data.referrer||"about:client",referrerPolicy:data.referrerPolicy||"",integrity:data.integrity||"",keepalive:!!data.keepalive});try{Object.defineProperty(this.request,"destination",{configurable:true,value:data.destination||""});Object.defineProperty(this.request,"mode",{configurable:true,value:data.mode||"cors"})}catch(_){}this.clientId="dexx-virtual-client";this.resultingClientId="";this.isReload=false;this.preloadResponse=Promise.resolve(undefined);this.handled=false;this.responsePromise=null}
  respondWith(p){if(this.handled)throw new DOMException("respondWith called twice","InvalidStateError");this.handled=true;this.responsePromise=Promise.resolve(p)}
 }
 const client={id:"dexx-virtual-client",type:"window",frameType:"top-level",url:target,visibilityState:"visible",focused:true,postMessage(data,transfer=[]){postMessage({type:"client-message",data},transfer)}};
 const clients={get:async id=>id===client.id?client:undefined,matchAll:async options=>options?.type&&options.type!=="window"?[]:[client],claim:async()=>{},openWindow:async url=>{postMessage({type:"open-window",url:new URL(url,target).href});return null}};
 const registration={scope,active:null,installing:null,waiting:null,updateViaCache:"imports",navigationPreload:{enable:async()=>{},disable:async()=>{},getState:async()=>({enabled:false,headerValue:""})},update(){postMessage({type:"update"})},unregister(){postMessage({type:"unregister"})}};
 try{Object.defineProperty(self,"registration",{configurable:true,value:registration});Object.defineProperty(self,"clients",{configurable:true,value:clients})}catch(_){}
 try{
  Object.defineProperty(self,"ExtendableEvent",{configurable:true,value:ExtendableEvent});
  Object.defineProperty(self,"FetchEvent",{configurable:true,value:FetchEvent});
  class ServiceWorkerGlobalScopeCompat extends EventTarget{static [Symbol.hasInstance](value){return value===self}}
  class ServiceWorkerRegistrationCompat{static [Symbol.hasInstance](value){return value===registration}}
  class ServiceWorkerCompat{static [Symbol.hasInstance](value){return value===registration.active}}
  class ClientCompat{static [Symbol.hasInstance](value){return value===client}}
  class WindowClientCompat extends ClientCompat{static [Symbol.hasInstance](value){return value===client}}
  Object.defineProperty(self,"ServiceWorkerGlobalScope",{configurable:true,value:ServiceWorkerGlobalScopeCompat});
  Object.defineProperty(self,"ServiceWorkerRegistration",{configurable:true,value:ServiceWorkerRegistrationCompat});
  Object.defineProperty(self,"ServiceWorker",{configurable:true,value:ServiceWorkerCompat});
  Object.defineProperty(self,"Client",{configurable:true,value:ClientCompat});
  Object.defineProperty(self,"WindowClient",{configurable:true,value:WindowClientCompat});
 }catch(_){}

 self.skipWaiting=async()=>{};
 nativeAdd("message",async event=>{const d=event.data||{};
  if(d.type==="lifecycle"){try{if(d.event==="activate")registration.active={state:"activated",scriptURL:script,postMessage:data=>postMessage({type:"client-message",data})};await dispatch(d.event,new ExtendableEvent(d.event));postMessage({type:"reply",id:d.id,ok:true})}catch(e){postMessage({type:"reply",id:d.id,error:String(e?.message||e)})}}
  if(d.type==="fetch"){try{const e=new FetchEvent(d.request);await dispatch("fetch",e);if(!e.handled){postMessage({type:"reply",id:d.id,handled:false});return}const r=await e.responsePromise;if(!(r instanceof Response))throw new TypeError("respondWith must resolve to a Response");const body=await r.arrayBuffer();postMessage({type:"reply",id:d.id,handled:true,status:r.status,statusText:r.statusText,headers:[...r.headers],body},[body])}catch(e){postMessage({type:"reply",id:d.id,handled:true,error:String(e?.message||e)})}}
  if(d.type==="message"){try{const e=new MessageEvent("message",{data:d.data,origin:d.origin||"",source:client,ports:event.ports||[]});await dispatch("message",e)}catch(e){postMessage({type:"worker-error",error:String(e?.message||e)})}}
 });
 try{Object.defineProperty(self,"location",{configurable:true,get:()=>new URL(script)});Object.defineProperty(self,"origin",{configurable:true,get:()=>new URL(target).origin})}catch(_){}
 const ready=()=>{registration.active={state:"activated",scriptURL:script,postMessage:data=>postMessage({type:"client-message",data})};postMessage({type:"ready"})};
 if(type==="module"){
  import("/xk/runtime/worker.js?v=4.9.27").then(()=>import(proxyScript)).then(ready).catch(e=>postMessage({type:"worker-error",error:String(e?.stack||e?.message||e)}));
 }else{
  try{importScripts("/xk/runtime/worker.js?v=4.9.27");importScripts(scriptLoadURL);ready()}
  catch(e){postMessage({type:"worker-error",error:String(e?.stack||e?.message||e)})}
 }
})();
