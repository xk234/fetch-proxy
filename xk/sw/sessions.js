/* Per-session target ownership and path-preserving internal routes. */
(() => {
 const X=self.XKSW,MARKER="__xk_route_anchor_4d2__",DEPTH=12;
 const decode=raw=>{let v=String(raw).replace(/-/g,"+").replace(/_/g,"/");v+="=".repeat((4-v.length%4)%4);const b=atob(v);return new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(b,c=>c.charCodeAt(0)));};
 const encode=value=>{const bytes=new TextEncoder().encode(String(value));let b="";for(const n of bytes)b+=String.fromCharCode(n);return btoa(b).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");};
 const randomId=()=>{const b=new Uint8Array(16);crypto.getRandomValues(b);return Array.from(b,n=>n.toString(16).padStart(2,"0")).join("");};
 X.encodeSessionValue=encode;X.decodeSessionValue=decode;
 X.makeSessionRoute=(kind,id,target,isBase=false)=>{
  const u=new URL(target);let path=u.pathname;
  if(isBase&&!path.endsWith("/"))path=path.slice(0,path.lastIndexOf("/")+1)||"/";
  const segments=path.split("/").filter(Boolean).map(encodeURIComponent).join("/");
  const tail=(segments?"/"+segments:"")+(path.endsWith("/")?"/":"");
  return "/__xk__/"+kind+"/"+encodeURIComponent(id)+"/"+encode(u.origin)+"/"+Array(DEPTH).fill(MARKER).join("/") + tail +(isBase?"":u.search);
 };
 X.createSession=async target=>{const u=new URL(target),id=randomId(),r={id,target:u.href,origin:u.origin,createdAt:Date.now(),updatedAt:Date.now()};await X.setState("session:"+id,r);return r;};
 X.getSession=async id=>{if(!id)return null;const r=await X.getState("session:"+id);return !r||Date.now()-Number(r.updatedAt||r.createdAt||0)>2592000000?null:r;};
 X.bindSession=async(event,r,targetOverride)=>{if(!r)return;if(targetOverride){const u=new URL(targetOverride);r={...r,target:u.href,origin:u.origin,updatedAt:Date.now()};await X.setState("session:"+r.id,r);}const id=event?.resultingClientId||event?.clientId;if(id){await X.setClientStickyTarget(id,r.target);await X.setState("client-session:"+id,{id:r.id,target:r.target,updatedAt:Date.now()});}};
 X.getSessionForEvent=async event=>{for(const id of [event?.resultingClientId,event?.clientId].filter(Boolean)){const binding=await X.getState("client-session:"+id);if(binding?.id){const r=await X.getSession(binding.id);if(r)return r;}}const target=await X.resolveStickyTarget(event);if(!target)return null;const r=await X.createSession(target);await X.bindSession(event,r);return r;};
 X.parseSessionRoute=async url=>{
  const p=url.pathname.split("/").filter(Boolean);if(p[0]!=="__xk__"||!["r","b"].includes(p[1])||p.length<4)return null;
  const kind=p[1],id=decodeURIComponent(p[2]);
  try{
   const origin=new URL(decode(p[3])).origin,tail=p.slice(4);
   while(tail[0]===MARKER)tail.shift();
   const segments=tail.map(decodeURIComponent),pathname="/"+segments.join("/")+(url.pathname.endsWith("/")&&segments.length?"/":"");
   const target=new URL(pathname,origin);target.search=url.search;
   if(!["http:","https:"].includes(target.protocol))throw new Error("Only HTTP and HTTPS target URLs are supported.");
   let session=await X.getSession(id);if(!session)session=await X.createSession(target.href);
   return{kind,session,target:target.href,sessionId:id};
  }catch(error){return{error,sessionId:id};}
 };
})();