/* Monaco 0.52.0 package proxy + offline cache. Adapted from n3xn VFS Beta's complete-package cache. */
(() => {
 const X=self.XKSW;
 const VERSION="0.52.0";
 const PREFIX="/monaco/";
 const BASE="https://cdn.jsdelivr.net/npm/monaco-editor@"+VERSION+"/";
 const LIST="https://data.jsdelivr.com/v1/package/npm/monaco-editor@"+VERSION+"/flat";
 const CACHE="dexx-monaco-package-"+VERSION; // Shared persistent CacheStorage for Monaco + Eruda runtime assets.
 const RUNTIME_ASSETS=["/wisp/client.js?v=4.9.42","/xk/runtime/service-workers.js?v=4.9.28","/xk/runtime/service-worker-worker.js?v=4.9.28","/xk/runtime/worker.js?v=4.9.28","/eruda/eruda.js","/eruda/n3xn-eruda.css","/js/penguin-eruda.js?v=4.9.39","/xk/runtime/dexx-f5-overlay.js?v=4.9.38","/xk/runtime/dexx-settings.js?v=4.9.37","/xk/runtime/dexx-cursor.js?v=4.9.19","/xk/runtime/dexx-webrtc.js?v=4.9.19","/xk/runtime/dexx-settings/app.js?v=4.9.37","/xk/runtime/dexx-settings/app.css","/xk/runtime/dexx-settings/modules/f5-cursor.js?v=4.9.37","/xk/runtime/dexx-settings/modules/window.js?v=4.9.19","/xk/runtime/dexx-settings/modules/identity-keybinds.js","/xk/runtime/dexx-settings/modules/site-data.js","/xk/runtime/dexx-settings/modules/proxy-info.js","/xk/runtime/dexx-settings/modules/offline-monaco.js","/xk/runtime/dexx-eruda-appearance.js?v=4.9.39","/xk/runtime/dexx-edit-page.js?v=4.9.41","/xk/runtime/dexx-edit-storage.js?v=4.9.17","/xk/runtime/dexx-edit-visual.js?v=4.9.41","/xk/runtime/dexx-settings/modules/eruda-ui.js?v=4.9.35","/xk/runtime/dexx-settings/modules/theme.js?v=4.9.35"];
 const MANIFEST_KEY=self.location.origin+PREFIX+"__package_manifest_"+VERSION+".json";
 const COMPLETE_KEY=self.location.origin+PREFIX+"__package_complete_"+VERSION+".json";
 const CORE=[
  "languages.json","min/vs/loader.js","min/vs/editor/editor.main.js","min/vs/editor/editor.main.css","min/vs/base/browser/ui/codicons/codicon/codicon.css","min/vs/base/browser/ui/codicons/codicon/codicon.ttf",
  "min/vs/base/worker/workerMain.js","min/vs/language/html/htmlWorker.js","min/vs/language/css/cssWorker.js",
  "min/vs/language/json/jsonWorker.js","min/vs/language/typescript/tsMode.js","min/vs/language/typescript/tsWorker.js",
  "min/vs/basic-languages/javascript/javascript.js","min/vs/basic-languages/typescript/typescript.js",
  "min/vs/basic-languages/html/html.js","min/vs/basic-languages/css/css.js"
 ];
 let warmPromise=null;
 const mime=path=>{const p=String(path).split("?")[0].toLowerCase();if(p.endsWith(".wasm"))return"application/wasm";if(p.endsWith(".css"))return"text/css; charset=utf-8";if(p.endsWith(".json"))return"application/json";if(p.endsWith(".mjs")||p.endsWith(".js"))return"application/javascript; charset=utf-8";if(p.endsWith(".html"))return"text/html; charset=utf-8";if(p.endsWith(".woff2"))return"font/woff2";if(p.endsWith(".woff"))return"font/woff";if(p.endsWith(".ttf"))return"font/ttf";if(p.endsWith(".svg"))return"image/svg+xml";if(p.endsWith(".png"))return"image/png";return"application/octet-stream"};
 const localUrl=path=>self.location.origin+PREFIX+String(path).replace(/^\/+/, "");
 async function safeFetch(url){
  const fallback=String(url).replace("https://cdn.jsdelivr.net/npm/monaco-editor@"+VERSION+"/","https://unpkg.com/monaco-editor@"+VERSION+"/");
  let lastError;
  for(const candidate of [...new Set([url,fallback])]){
   try{
    const response=await fetch(candidate,{mode:"cors",credentials:"omit",redirect:"follow",cache:"force-cache"});
    const type=(response.headers.get("content-type")||"").toLowerCase();
    if(!response.ok||type.includes("text/html"))throw new Error("Monaco asset HTTP "+response.status+" / "+type+" at "+candidate);
    const headers=new Headers(response.headers);headers.delete("content-encoding");headers.delete("content-length");
    return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
   }catch(error){lastError=error;console.warn("[DexX Monaco] CDN asset source failed:",candidate,error)}
  }
  throw lastError||new Error("No Monaco CDN source responded");
}
 X.serveRuntimeAsset=async request=>{
  const url=new URL(request.url),cache=await caches.open(CACHE);
  const versioned=url.searchParams.has("v");
  const cacheKey=url.pathname==="/xk/runtime/service-worker-worker.js"&&versioned?self.location.origin+url.pathname+"?v="+url.searchParams.get("v"):request.url;
  const hit=versioned?await cache.match(cacheKey):await cache.match(request,{ignoreSearch:true});if(hit)return hit;
  try{
   const response=await fetch(request,{credentials:"same-origin",redirect:"follow",cache:"no-cache"});
   const type=(response.headers.get("content-type")||"").toLowerCase();
   if(!response.ok||type.includes("text/html"))throw new Error("Runtime asset HTTP "+response.status+" / "+type);
   const headers=new Headers(response.headers);headers.delete("content-encoding");headers.delete("content-length");headers.set("cache-control","public, max-age=31536000, immutable");
   const out=new Response(response.body,{status:response.status,statusText:response.statusText,headers});await cache.put(cacheKey,out.clone());return out;
  }catch(error){return new Response("Eruda runtime asset unavailable offline: "+url.pathname+"\\n"+(error.message||error),{status:503,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store","x-dexx-runtime-offline-miss":"1"}})}
 };
 X.warmErudaAssets=async()=>{
  const cache=await caches.open(CACHE);
  const results=await Promise.all(RUNTIME_ASSETS.map(async path=>{
   const url=self.location.origin+path;
   try{if(await cache.match(url))return true;const response=await fetch(url,{credentials:"same-origin",cache:"no-cache"});const type=(response.headers.get("content-type")||"").toLowerCase();if(!response.ok||type.includes("text/html"))throw new Error("HTTP "+response.status+" / "+type);const headers=new Headers(response.headers);headers.delete("content-encoding");headers.delete("content-length");await cache.put(url,new Response(response.body,{status:response.status,statusText:response.statusText,headers}));return true}
   catch(error){console.warn("[DexX Eruda] Runtime asset not warmed:",path,error);return false}
  }));
  const ready=results.filter(Boolean).length;console.info("[DexX Runtime] Runtime assets:",ready+"/"+RUNTIME_ASSETS.length,"shared cache:",CACHE);return{ready,total:RUNTIME_ASSETS.length,cache:CACHE};
 };
 X.serveMonaco=async request=>{
  const url=new URL(request.url);const rel=url.pathname.slice(PREFIX.length)+url.search;const cache=await caches.open(CACHE);
  const hit=await cache.match(request,{ignoreSearch:true});if(hit)return hit;
  try{const response=await safeFetch(BASE+rel);const headers=new Headers(response.headers);headers.set("cache-control","public, max-age=31536000, immutable");if(!headers.has("content-type"))headers.set("content-type",mime(rel));const out=new Response(response.body,{status:response.status,statusText:response.statusText,headers});await cache.put(localUrl(url.pathname.slice(PREFIX.length)),out.clone());return out}
  catch(error){return new Response("Monaco asset unavailable offline: "+rel+"\n"+(error.message||error),{status:503,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store","x-dexx-monaco-offline-miss":"1"}})}
 };
 X.warmMonacoCore=async()=>{
  const cache=await caches.open(CACHE);
  const results=await Promise.all(CORE.map(async path=>{const key=localUrl(path);try{if(await cache.match(key))return true;const response=await safeFetch(BASE+path);if(path==="min/vs/loader.js"){const source=await response.clone().text();if(!/requirejs|require\s*=|define\s*=/.test(source))throw new Error("Invalid AMD loader response")}await cache.put(key,response.clone());return true}catch(error){console.warn("[DexX Monaco] Core asset not warmed:",path,error);return false}}));
  const ready=results.filter(Boolean).length;console.info("[DexX Monaco] Core assets:",ready+"/"+CORE.length);return{version:VERSION,core:ready,total:CORE.length};
 };
 X.warmMonacoPackage=async()=>{
  if(warmPromise)return warmPromise;
  warmPromise=(async()=>{
   const cache=await caches.open(CACHE);
   try{const complete=await cache.match(COMPLETE_KEY);if(complete){const marker=await complete.json();if(marker.complete===true&&marker.version===VERSION&&marker.total>0){const result={...marker,phase:"complete",skipped:true};await sendProgress(result);return result}}}catch(_){}
   let manifest=null;try{const saved=await cache.match(MANIFEST_KEY);if(saved)manifest=await saved.json()}catch(_){}
   if(!manifest){const response=await fetch(LIST,{mode:"cors",credentials:"omit",cache:"no-cache"});if(!response.ok)throw new Error("jsDelivr package index HTTP "+response.status);manifest=await response.json();if(!Array.isArray(manifest.files))throw new Error("Package index has no files array");await cache.put(MANIFEST_KEY,new Response(JSON.stringify(manifest),{headers:{"content-type":"application/json"}}))}
   const paths=manifest.files.map(file=>String(file.name||"").replace(/^\/+/, "")).filter((path,index,all)=>path&&all.indexOf(path)===index);
   if(!paths.length)throw new Error("Monaco package manifest is empty");
   let completed=0,cached=0,failed=0,cursor=0,quotaError=null;
   await sendProgress({phase:"start",total:paths.length,completed,cached,failed,version:VERSION});
   const worker=async()=>{while(cursor<paths.length&&!quotaError){const path=paths[cursor++],key=localUrl(path);try{if(await cache.match(key))cached++;else{const response=await safeFetch(BASE+path);await cache.put(key,response.clone());cached++}}catch(error){failed++;if(error?.name==="QuotaExceededError"||/quota/i.test(error?.message||""))quotaError=error;else console.warn("[DexX Monaco] Package asset failed:",path,error)}completed++;if(completed%20===0||completed===paths.length||quotaError)await sendProgress({phase:quotaError?"quota":"progress",total:paths.length,completed,cached,failed,current:path,error:quotaError?.message,version:VERSION})}};
   await Promise.all([worker(),worker(),worker(),worker()]);
   const result={phase:quotaError?"quota":failed?"partial":"complete",version:VERSION,total:paths.length,completed,cached,failed,error:quotaError?.message};
   if(result.phase==="complete")await cache.put(COMPLETE_KEY,new Response(JSON.stringify({complete:true,version:VERSION,total:paths.length,cached,completedAt:Date.now()}),{headers:{"content-type":"application/json"}}));
   await sendProgress(result);console.info("[DexX Monaco] Full package cache result:",result);return result;
  })().catch(error=>{warmPromise=null;throw error}).finally(()=>{});
  const result=await warmPromise;if(result.phase!=="complete")warmPromise=null;return result;
 };
 async function sendProgress(detail){try{const clients=await self.clients.matchAll({type:"window",includeUncontrolled:true});for(const client of clients)client.postMessage({type:"N3XN_MONACO_PROGRESS",...detail})}catch(_){}}
 X.getMonacoStatus=async()=>{const cache=await caches.open(CACHE);let marker=null;try{const hit=await cache.match(COMPLETE_KEY);if(hit)marker=await hit.json()}catch(_){}const keys=await cache.keys();const erudaAssets=RUNTIME_ASSETS.filter(path=>keys.some(key=>new URL(key.url).pathname===path)).length;return{version:VERSION,cache:CACHE,complete:marker?.complete===true,total:marker?.total||0,completed:marker?.complete?marker.total:0,cached:keys.length,erudaAssets,erudaAssetTotal:RUNTIME_ASSETS.length,failed:0}};
 X.handleMonacoMessage=(event,data)=>{
  if(data.type==="N3XN_MONACO_WARM_ALL"){event.waitUntil((async()=>{try{await X.warmErudaAssets();await X.warmMonacoCore();const result=await X.warmMonacoPackage();event.source?.postMessage({type:"N3XN_MONACO_PROGRESS",...result})}catch(error){event.source?.postMessage({type:"N3XN_MONACO_PROGRESS",version:VERSION,phase:"error",error:error.message||String(error)})}})());return true}
  if(data.type==="N3XN_MONACO_STATUS"){event.waitUntil(X.getMonacoStatus().then(result=>event.source?.postMessage({type:"N3XN_MONACO_PROGRESS",phase:result.complete?"complete":"status",...result})));return true}
  if(data.type==="WARM_MONACO"){event.waitUntil(X.warmMonacoCore());return true}
  return false;
 };
})();