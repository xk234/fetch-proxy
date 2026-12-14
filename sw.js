/* XK Fetch Proxy SW edition */
const VERSION="xk-sw-1.0.0", DB="xk-fetch-proxy", STORE="state", MAX_WISP_BYTES=5*1024*1024, WISP_TIMEOUT=12000;
let stickyOrigin=null, seq=0;
function db(){return new Promise((ok,no)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});}
async function state(k,v,write=false){const d=await db();return new Promise((ok,no)=>{const t=d.transaction(STORE,write?"readwrite":"readonly"),s=t.objectStore(STORE),r=write?s.put(v,k):s.get(k);r.onsuccess=()=>ok(r.result??null);r.onerror=()=>no(r.error);});}
self.addEventListener("install",e=>e.waitUntil(self.skipWaiting()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{stickyOrigin=await state("origin");await self.clients.claim();})()));
function pathFor(u,mode){const x=new URL(u);return (mode==="no-rewrite"?"/:n/":"/:/")+x.host+x.pathname+x.search+x.hash;}
function parse(u){
 const p=u.pathname;
 if(p.startsWith("/:g/")){const a=p.slice(4).split("/"),user=a.shift();if(!user||!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(user))return{error:"Invalid GitHub username."};return{target:new URL("https://"+user+".github.io/"+a.join("/")+u.search+u.hash),mode:"rewrite"};}
 for(const prefix of ["/:n/","/:/"]){if(p.startsWith(prefix)){const raw=p.slice(prefix.length);if(!raw)return{home:true};let t;try{if(/^https?:\/\//i.test(raw))t=new URL(raw);else{const i=raw.indexOf("/"),host=i<0?raw:raw.slice(0,i),path=i<0?"/":raw.slice(i);t=new URL("https://"+host+path+u.search+u.hash);}}catch{return{error:"Invalid target URL."};}if(!/^https?:$/.test(t.protocol))return{error:"Only HTTP(S) targets are supported."};return{target:t,mode:prefix==="/:n/"?"no-rewrite":"rewrite"};}}
 return null;
}
function clean(h){const x=new Headers(h);["content-security-policy","content-security-policy-report-only","x-frame-options","cross-origin-opener-policy","cross-origin-embedder-policy","cross-origin-resource-policy","set-cookie"].forEach(k=>x.delete(k));x.set("x-xk-proxy",VERSION);return x;}
function rewrite(s,base,mode){if(mode==="no-rewrite")return s;const map=v=>{v=(v||"").trim();if(!v||/^(#|data:|blob:|javascript:|mailto:|tel:|about:)/i.test(v))return v;try{const u=new URL(v,base);return /^https?:$/.test(u.protocol)&&u.origin!==self.location.origin?pathFor(u.href):v;}catch{return v;}};return s.replace(/\b(href|src|action|poster|data|formaction)\s*=\s*(["'])(.*?)\2/gi,(m,a,q,v)=>a+"="+q+map(v)+q).replace(/url\(\s*(["']?)(.*?)\1\s*\)/gi,(m,q,v)=>"url("+q+map(v)+q+")");}
async function wisp(req,target){
 const cs=await self.clients.matchAll({type:"window",includeUncontrolled:true});for(const c of cs){const ch=new MessageChannel(),id=++seq;const body=["GET","HEAD"].includes(req.method)?null:await req.clone().arrayBuffer();const answer=await new Promise(resolve=>{const timer=setTimeout(()=>resolve(null),WISP_TIMEOUT);ch.port1.onmessage=e=>{clearTimeout(timer);resolve(e.data||null);};c.postMessage({type:"XK_WISP_FETCH",id,url:target.href,method:req.method,headers:[...req.headers.entries()].filter(([k])=>!["host","cookie","origin","referer"].includes(k.toLowerCase())),body},[ch.port2]);});if(answer?.ok&&answer.buffer)return new Response(answer.buffer,{status:answer.status||200,statusText:answer.statusText||"",headers:answer.headers||{}});}
 return null;
}
async function direct(req,target){
 const body=["GET","HEAD"].includes(req.method)?undefined:await req.clone().arrayBuffer(),base={method:req.method,headers:req.headers,body,cache:"no-store",mode:"cors"};
 let last;for(const opts of [{...base,redirect:"follow",credentials:"omit"},{...base,redirect:"follow",credentials:"include"},{...base,redirect:"manual",credentials:"omit"}])try{return await fetch(new Request(target.href,opts));}catch(e){last=e;}throw last||new Error("Direct fetch failed");
}
async function proxy(req,target,mode){
 const declared=Number(req.headers.get("content-length")||0);const requestBytes=declared||(["GET","HEAD"].includes(req.method)?0:(await req.clone().arrayBuffer()).byteLength);let upstream=null,route="direct";
 if(requestBytes<MAX_WISP_BYTES){upstream=await wisp(req,target);route="wisp";}
 if(!upstream){route="direct";upstream=await direct(req,target);}
 const h=clean(upstream.headers);h.set("x-xk-route",route);
 const loc=h.get("location");if(loc)try{h.set("location",pathFor(new URL(loc,target).href,mode));}catch{}
 const type=h.get("content-type")||"";
 if(mode!=="no-rewrite"&&/text\/html|application\/xhtml\+xml|text\/css/i.test(type)){const body=rewrite(await upstream.text(),target,mode);h.delete("content-length");h.set("access-control-allow-origin","*");h.set("access-control-allow-methods","*");h.set("access-control-allow-headers","*");return new Response(body,{status:upstream.status,statusText:upstream.statusText,headers:h});}
 h.set("access-control-allow-origin","*");h.set("access-control-allow-methods","*");h.set("access-control-allow-headers","*");return new Response(upstream.body,{status:upstream.status,statusText:upstream.statusText,headers:h});
}
self.addEventListener("message",e=>{const d=e.data||{};if(d.type==="XK_SET_STICKY_ORIGIN"){try{const u=new URL(d.origin);if(!/^https?:$/.test(u.protocol))throw 0;stickyOrigin=u.origin;e.waitUntil(state("origin",stickyOrigin,true));e.ports[0]?.postMessage({ok:true,origin:stickyOrigin});}catch{e.ports[0]?.postMessage({ok:false});}}else if(d.type==="XK_CLEAR_STICKY_ORIGIN"){stickyOrigin=null;e.waitUntil(state("origin",null,true));e.ports[0]?.postMessage({ok:true});}});
self.addEventListener("fetch",e=>{
 const req=e.request,u=new URL(req.url);if(u.origin!==self.location.origin||u.pathname.startsWith("/__xk/")||["/sw.js","/proxy-client.js","/favicon.ico","/manifest.webmanifest"].includes(u.pathname)||(u.pathname==="/"&&(u.searchParams.has("xk.index")||u.searchParams.has("xk.x.n"))))return;
 const parsed=parse(u);if(parsed?.home||(!parsed&&!stickyOrigin))return;
 if(parsed?.error){e.respondWith(new Response(parsed.error,{status:400}));return;}
 let target=parsed?.target;if(!target&&stickyOrigin)try{target=new URL(u.pathname+u.search+u.hash,stickyOrigin);}catch{}
 if(!target)return;
 if(parsed?.target){stickyOrigin=target.origin;e.waitUntil(state("origin",stickyOrigin,true));}
 e.respondWith(proxy(req,target,parsed?.mode||"rewrite").catch(err=>new Response("XK Proxy failed: "+String(err?.message||err)+"\n\nNative Service Worker fetch obeys CORS. Connect a DexX Wisp adapter for upstreams that do not allow CORS.",{status:502,headers:{"content-type":"text/plain;charset=utf-8","x-xk-route":"failed"}})));
});
