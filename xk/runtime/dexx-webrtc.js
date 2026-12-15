/* DexX WebRTC policy gate. Intercepts page-JS WebRTC/media APIs; browser-internal traffic is outside this realm. */
export function installDexXWebRTC({win=window,doc=document,targetOrigin=win.location.origin}={}){
 const native={RTC:win.RTCPeerConnection,webkit:win.webkitRTCPeerConnection,gum:win.navigator.mediaDevices?.getUserMedia?.bind(win.navigator.mediaDevices),display:win.navigator.mediaDevices?.getDisplayMedia?.bind(win.navigator.mediaDevices),legacy:win.navigator.getUserMedia?.bind(win.navigator)};
 let mode="ask",dialog=null,resolvePrompt=null,promptQueue=Promise.resolve(),destroyed=false,peerDecisions=new WeakMap();
 const host=doc.createElement("div");host.dataset.dexxWebrtcUi="1";host.style.cssText="all:initial;position:fixed;z-index:2147483647;inset:0;pointer-events:none";
 const shadow=host.attachShadow({mode:"closed"}),style=doc.createElement("style");
 style.textContent=`:host{all:initial}dialog{pointer-events:auto;box-sizing:border-box;width:min(520px,calc(100vw - 32px));max-width:520px;padding:30px;border:1px solid #344b6a;border-radius:22px;color:#f2f6ff;background:rgba(7,11,19,.97);box-shadow:0 24px 90px #000b;backdrop-filter:blur(18px);font:500 16px/1.55 system-ui,sans-serif}dialog::backdrop{background:rgba(1,4,10,.72);backdrop-filter:blur(8px)}h2{font-size:24px;line-height:1.2;margin:0 0 12px;color:#fff}p{margin:0 0 16px;color:#cbd5e1}small{display:block;color:#94a3b8;overflow-wrap:anywhere;margin-bottom:22px}.mark{display:inline-flex;padding:5px 10px;border-radius:99px;background:#12243b;color:#60a5fa;font-size:12px;letter-spacing:.08em;margin-bottom:14px}.remember{display:flex;gap:9px;align-items:center;font-size:13px;color:#cbd5e1;margin:0 0 22px}.actions{display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end}button{font:600 14px system-ui,sans-serif;border:1px solid #344b6a;border-radius:12px;padding:12px 18px;cursor:pointer;color:#e5e7eb;background:#111827}button.allow{background:#1677e8;border-color:#258bff;color:white}button.deny{background:#24151a;border-color:#71333d;color:#ffb4be}button:focus-visible{outline:3px solid #60a5fa;outline-offset:3px}@media(max-width:480px){dialog{padding:22px}.actions button{flex:1}}`;
 dialog=doc.createElement("dialog");dialog.setAttribute("aria-labelledby","dexx-webrtc-title");dialog.innerHTML='<div class="mark">DEXX SECURITY</div><h2 id="dexx-webrtc-title">WebRTC connection request</h2><p class="description"></p><small class="origin"></small><label class="remember"><input type="checkbox"> Remember my decision for this site during this tab</label><div class="actions"><button class="deny" type="button">Do not allow</button><button class="allow" type="button">Allow</button></div>';
 shadow.append(style,dialog);
 const desc=dialog.querySelector(".description"),origin=dialog.querySelector(".origin"),rememberInput=dialog.querySelector("input"),allowBtn=dialog.querySelector(".allow"),denyBtn=dialog.querySelector(".deny");
 (doc.body||doc.documentElement).appendChild(host);
 let remembered=null;
 function ask(kind){
  const task=()=>new Promise(done=>{
   if(destroyed){done(false);return}
   if(remembered!==null){done(remembered);return}
   desc.textContent=kind==="camera"?"This page wants to access your camera or microphone. Allow only if you trust this site.":kind==="screen"?"This page wants to capture or share your screen. Only allow if you recognize the request.":"This page wants to establish a WebRTC peer connection. This can exchange network information and connect to another peer.";
   origin.textContent="Requesting site: "+targetOrigin;rememberInput.checked=false;
   resolvePrompt=decision=>{const keep=rememberInput.checked;if(keep)remembered=decision;resolvePrompt=null;try{dialog.close()}catch(_){}done(decision)};
   try{dialog.showModal()}catch(_){dialog.style.cssText="display:block;position:fixed;z-index:2147483647;left:50%;top:50%;transform:translate(-50%,-50%);margin:0;max-height:calc(100vh - 24px);overflow:auto;box-shadow:0 0 0 100vmax rgba(1,4,10,.78),0 24px 90px #000b";dialog.setAttribute("open","")}
   allowBtn.focus();
  });
  const queued=promptQueue.then(task,task);promptQueue=queued.then(()=>undefined,()=>undefined);return queued;
 }
 allowBtn.addEventListener("click",()=>resolvePrompt?.(true));denyBtn.addEventListener("click",()=>resolvePrompt?.(false));dialog.addEventListener("cancel",e=>{e.preventDefault();resolvePrompt?.(false)});
 const error=()=>new win.DOMException("The WebRTC request was denied by DexX.","NotAllowedError");
 async function authorize(kind,connection){if(mode==="allow")return true;if(mode==="block")return false;if(connection&&peerDecisions.has(connection))return peerDecisions.get(connection);const decision=await ask(kind);if(connection)peerDecisions.set(connection,decision);return decision}
 const gateMedia=(nativeFn,kind)=>nativeFn?function(...args){return authorize(kind).then(ok=>{if(!ok)throw error();return nativeFn(...args)})}:undefined;
 if(win.navigator.mediaDevices){
  try{Object.defineProperty(win.navigator.mediaDevices,"getUserMedia",{configurable:true,writable:true,value:gateMedia(native.gum,"camera")})}catch(_){}
  try{Object.defineProperty(win.navigator.mediaDevices,"getDisplayMedia",{configurable:true,writable:true,value:gateMedia(native.display,"screen")})}catch(_){}
 }
 if(native.legacy){try{win.navigator.getUserMedia=function(constraints,success,failure){authorize("camera").then(ok=>{if(!ok)throw error();return new Promise((resolve,reject)=>native.legacy(constraints,resolve,reject))}).then(success,failure)}}catch(_){}}
 function wrapPeer(Original){
  if(!Original)return Original;
  return class DexXRTCPeerConnection extends Original{
   setLocalDescription(...args){return authorize("peer",this).then(ok=>{if(!ok)throw error();return super.setLocalDescription(...args)})}
   setRemoteDescription(...args){return authorize("peer",this).then(ok=>{if(!ok)throw error();return super.setRemoteDescription(...args)})}
   addIceCandidate(...args){return authorize("peer",this).then(ok=>{if(!ok)throw error();return super.addIceCandidate(...args)})}
  };
 }
 let wrappedRTC=native.RTC?wrapPeer(native.RTC):null,wrappedWebkit=native.webkit?wrapPeer(native.webkit):null;
 function apply(value){const next=["ask","allow","block"].includes(value)?value:"ask";if(resolvePrompt)resolvePrompt(next==="allow");mode=next;remembered=null;peerDecisions=new WeakMap();
  try{if(wrappedRTC)Object.defineProperty(win,"RTCPeerConnection",{configurable:true,writable:true,value:mode==="block"?function(){throw error()}:wrappedRTC});else if(mode==="block")Object.defineProperty(win,"RTCPeerConnection",{configurable:true,writable:true,value:function(){throw error()}})}catch(_){}
  try{if(wrappedWebkit)Object.defineProperty(win,"webkitRTCPeerConnection",{configurable:true,writable:true,value:mode==="block"?function(){throw error()}:wrappedWebkit})}catch(_){}
 }
 apply("ask");
 return{apply,request:authorize,destroy(){destroyed=true;if(resolvePrompt)resolvePrompt(false);try{dialog.close()}catch(_){}host.remove();try{if(native.RTC)win.RTCPeerConnection=native.RTC;if(native.webkit)win.webkitRTCPeerConnection=native.webkit;if(native.gum)win.navigator.mediaDevices.getUserMedia=native.gum;if(native.display)win.navigator.mediaDevices.getDisplayMedia=native.display;if(native.legacy)win.navigator.getUserMedia=native.legacy}catch(_){}}};
}
