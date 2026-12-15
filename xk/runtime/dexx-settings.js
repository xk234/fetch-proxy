/* DexX FetchProxy settings host: modular ES app mounted directly into closed Shadow DOM roots. */
(() => {
  if (window.__DEXX_FETCHPROXY_SETTINGS__) return;
  const ROOT_ID = "__dexx_fetchproxy_settings_host";
  const TARGET = (() => { try { return new URL(document.querySelector('meta[name="xk-proxy-target"]')?.content || location.href).href; } catch (_) { return location.href; } })();
  const TARGET_ORIGIN = (() => { try { return new URL(TARGET).origin; } catch (_) { return location.origin; } })();
  const DISPLAY_TARGET = (() => { try { const url=new URL(TARGET);url.username="";url.password="";for(const key of [...url.searchParams.keys()])if(/token|auth|signature|secret|api.?key|code/i.test(key))url.searchParams.set(key,"[redacted]");return url.href; } catch (_) { return String(TARGET).slice(0,500); } })();
  const NATIVE_USER_AGENT = navigator.userAgent;
  const NATIVE_LANGUAGE = navigator.language || "en-US";
  const DEVICE_PROFILES = {
    laptop:["Win32","Google Inc.",0,"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Safari/537.36"],
    pc:["Win32","Google Inc.",0,"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36"],
    phone:["Linux armv8l","Google Inc.",5,"Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Mobile Safari/537.36"],
    ipod:["iPod","Apple Computer, Inc.",5,"Mozilla/5.0 (iPod touch; CPU iPhone OS 12_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/12.1.2 Mobile/15E148 Safari/604.1"],
    tablet:["iPad","Apple Computer, Inc.",5,"Mozilla/5.0 (iPad; CPU OS 13_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.0 Mobile/15E148 Safari/604.1"],
    chromebook:["Linux x86_64","Google Inc.",0,"Mozilla/5.0 (X11; CrOS x86_64 130.0.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36"],
    windows:["Win32","Google Inc.",0,"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Safari/537.36"]
  };
  function detectDeviceProfile(){const ua=NATIVE_USER_AGENT,platform=navigator.userAgentData?.platform||navigator.platform||"";if(/iPod/i.test(ua))return"ipod";if(/iPad|Tablet/i.test(ua)||(/Mac/i.test(platform)&&navigator.maxTouchPoints>1))return"tablet";if(/iPhone|Android.*Mobile|Mobile/i.test(ua))return"phone";if(/CrOS/i.test(ua)||/Chrome OS/i.test(platform))return"chromebook";if(/Windows/i.test(ua)||/Win/i.test(platform))return(screen.width||innerWidth)>=1600?"pc":"laptop";if(/Mac/i.test(ua)||/Linux/i.test(ua))return(screen.width||innerWidth)>=1600?"pc":"laptop";return"laptop";}
  function resolveProfileKey(value){return value&&value!=="auto"&&DEVICE_PROFILES[value]?value:detectDeviceProfile();}
  const effectiveLanguage=settings=>settings.language&&settings.language!=="auto"?settings.language:(NATIVE_LANGUAGE.split("-")[0]+"-"+(settings.region||"US"));
  const D_KEY = "n3xn_dexx_d_position_v1";
  const F5_KEY = "n3xn_dexx_f5_position_v1";
  const KEYBINDS_KEY = "n3xn_dexx_keybinds_v1";
  const rootHost = document.createElement("div");
  rootHost.id = ROOT_ID;
  rootHost.dataset.dexxOwned = "settings-host";
  const shadow = rootHost.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = `
    :host{all:initial;color-scheme:dark}
    .dock{position:fixed;z-index:2147483647;display:flex;align-items:center;justify-content:center;min-width:42px;height:40px;padding:0 12px;border:1px solid #ff5268;border-radius:12px;background:rgba(12,15,24,.94);color:#ff8796;font:800 13px system-ui,sans-serif;box-shadow:0 5px 22px #0008;cursor:grab;touch-action:none;user-select:none}
    .dock:active{cursor:grabbing}
    .panel{position:fixed;z-index:2147483646;right:12px;bottom:60px;width:min(470px,calc(100vw - 24px));height:min(760px,calc(100vh - 84px));border:1px solid #344257;border-radius:12px;overflow:hidden;background:#080b12;box-shadow:0 18px 70px #000b;display:none}
    .panel.open{display:block}
    .panel .dexx-app-host{display:block;width:100%;height:100%;min-height:0;background:#080b12}
    .f5{position:fixed;z-index:2147483645;max-width:min(440px,calc(100vw - 24px));max-height:40vh;overflow:auto;padding:9px 12px;border:1px solid #ff526855;border-radius:9px;background:rgba(7,11,18,.92);color:#d9e2ef;font:11px/1.5 ui-monospace,monospace;white-space:pre-wrap;box-shadow:0 6px 24px #0008;touch-action:none;user-select:none;cursor:grab}
    .f5:active{cursor:grabbing}
    .f5[hidden],.dock[hidden]{display:none}
    @media(max-width:600px){.panel{right:8px;bottom:56px;width:calc(100vw - 16px);height:calc(100vh - 70px)}}
  `;
  const button = document.createElement("button");
  button.type = "button"; button.className = "dock"; button.textContent = "D";
  button.setAttribute("aria-label","Open DexX window settings"); button.title = "DexX settings · drag to reposition";
  const panel = document.createElement("section"); panel.className = "panel"; panel.setAttribute("aria-label","DexX window settings");
  const panelAppHost = document.createElement("div"); panelAppHost.className = "dexx-app-host"; panel.append(panelAppHost);
  const f5 = document.createElement("div"); f5.className = "f5"; f5.hidden = true;
  shadow.append(style,button,panel,f5);
  const mount = () => { if (!rootHost.isConnected) (document.body || document.documentElement).appendChild(rootHost); };
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded",mount,{once:true});
  const readPos = key => { try { return JSON.parse(localStorage.getItem(key)||"null"); } catch (_) { return null; } };
  const writePos = (key,x,y) => { try { localStorage.setItem(key,JSON.stringify({x,y})); } catch (_) {} };
  const clamp = (x,y,node) => { const r=node.getBoundingClientRect(); return {x:Math.max(0,Math.min(innerWidth-r.width,x)),y:Math.max(0,Math.min(innerHeight-r.height,y))}; };
  function position(node,key,defaultPos) {
    const saved=readPos(key),x=Number.isFinite(saved?.x)?saved.x:defaultPos.x,y=Number.isFinite(saved?.y)?saved.y:defaultPos.y;
    const p=clamp(x,y,node);Object.assign(node.style,{left:p.x+"px",top:p.y+"px",right:"auto",bottom:"auto"});
    if(saved&&(p.x!==saved.x||p.y!==saved.y))writePos(key,p.x,p.y);
  }
  function drag(node,key,onClick) {
    let state=null;
    node.addEventListener("pointerdown",e=>{if(e.button!==0||!e.isPrimary)return;const r=node.getBoundingClientRect();state={id:e.pointerId,sx:e.clientX,sy:e.clientY,x:r.left,y:r.top,moved:false};try{node.setPointerCapture(e.pointerId)}catch(_){}});
    node.addEventListener("pointermove",e=>{if(!state||state.id!==e.pointerId)return;const dx=e.clientX-state.sx,dy=e.clientY-state.sy;if(!state.moved&&Math.hypot(dx,dy)<5)return;state.moved=true;e.preventDefault();const p=clamp(state.x+dx,state.y+dy,node);Object.assign(node.style,{left:p.x+"px",top:p.y+"px",right:"auto",bottom:"auto"});writePos(key,p.x,p.y)});
    const end=e=>{if(!state||state.id!==e.pointerId)return;const moved=state.moved;state=null;try{node.releasePointerCapture(e.pointerId)}catch(_){}if(!moved&&onClick)onClick();else{e.preventDefault();e.stopPropagation()}};
    node.addEventListener("pointerup",end);node.addEventListener("pointercancel",end);
  }
  const toggle = () => panel.classList.toggle("open");
  drag(button,D_KEY,null);
  button.addEventListener("click",toggle);
  position(button,D_KEY,{x:innerWidth-60,y:innerHeight-60});
  const applyStyle = settings => {
    const s=settings||{};
    const brightness=Number(s.brightness)||100,contrast=Number(s.contrast)||100,saturation=Number(s.saturation)||100,zoom=Number(s.zoom)||100;
    document.documentElement.style.filter=(brightness!==100||contrast!==100||saturation!==100)?"brightness("+brightness+"%) contrast("+contrast+"%) saturate("+saturation+"%)":"";
    document.documentElement.style.zoom=zoom===100?"":zoom+"%";
    button.hidden=s.buttonDock==="hidden";
    {
      const dock=s.buttonDock||"bottom-right";
      const rect=button.getBoundingClientRect();
      const coords=dock==="bottom-left"?{x:12,y:innerHeight-rect.height-12}:dock==="top-right"?{x:innerWidth-rect.width-12,y:64}:dock==="top-left"?{x:12,y:64}:dock==="left"?{x:12,y:innerHeight/2-rect.height/2}:dock==="right"?{x:innerWidth-rect.width-12,y:innerHeight/2-rect.height/2}:{x:innerWidth-rect.width-12,y:innerHeight-rect.height-12};
      position(button,D_KEY,coords);
    }
    document.documentElement.dataset.dexxGraphicsProfile=s.graphics||"auto";
    if(document.body)document.body.style.imageRendering=s.graphics==="pixelated"?"pixelated":"";
    document.documentElement.lang=effectiveLanguage(s);
    if(s.region){document.documentElement.dataset.dexxRegion=s.region;document.documentElement.setAttribute("data-n3xn-region",s.region)}
    document.documentElement.setAttribute("data-n3xn-device-profile",s.deviceProfile||"auto");
    renderF5(s);
    applyIdentity(s);
    applyDevice(s);
    applyWebRTC(s.webrtc!=="block");
  };
  let activeSettings={};
  let fpsValue=0,frames=0,lastFps=performance.now(),fpsRaf=0;
  function tick(){if(!activeSettings.fps){fpsRaf=0;return}frames++;const now=performance.now();if(now-lastFps>=1000){fpsValue=Math.round(frames*1000/(now-lastFps));frames=0;lastFps=now;renderF5(activeSettings)}fpsRaf=requestAnimationFrame(tick)}
  function renderF5(s) {
    activeSettings=s||{};
    const enabled=!!(s.extraInfo||s.fps);f5.hidden=!enabled;if(s.fps&&!fpsRaf){frames=0;lastFps=performance.now();fpsRaf=requestAnimationFrame(tick)}else if(!s.fps&&fpsRaf){cancelAnimationFrame(fpsRaf);fpsRaf=0}if(!enabled)return;
    const lines=[];
    if(s.extraInfo){
      lines.push("F5 · DEXX PAGE INFO");
      if(s.f5Title!==false)lines.push("TITLE "+(document.title||"(untitled)"));
      if(s.f5Location!==false)lines.push("UNPROXIED LOCATION "+DISPLAY_TARGET);
      if(s.f5Viewport!==false)lines.push("VIEWPORT "+document.documentElement.clientWidth+" × "+document.documentElement.clientHeight);
      if(s.f5Network!==false){const connection=navigator.connection||navigator.mozConnection||navigator.webkitConnection;const detail=connection?[connection.effectiveType||"unknown",connection.downlink?connection.downlink+" Mbps":"",connection.rtt?connection.rtt+" ms RTT":""].filter(Boolean).join(" · "):"connection info unavailable";lines.push("NETWORK "+(navigator.onLine?"online":"offline")+" · "+detail)}
      lines.push("LANG / REGION "+(s.language||"auto")+" · "+(s.region||"US"),"WEBRTC "+String(s.webrtc||"block").toUpperCase()+" · CLOAK "+(s.cloak?"ON":"OFF"));
    }
    if(s.fps)lines.push("FPS "+fpsValue);
    f5.textContent=lines.join("\n");
    const dock=s.dock||"bottom";
    const rect=f5.getBoundingClientRect();
    const coords=dock==="top"?{x:12,y:12}:dock==="left"?{x:12,y:innerHeight-rect.height-12}:dock==="right"?{x:innerWidth-rect.width-12,y:innerHeight-rect.height-12}:{x:12,y:innerHeight-rect.height-12};
    position(f5,F5_KEY,coords);
  }
  drag(f5,F5_KEY,null);
  let lastPageTitle=document.title,lastAppliedTitle="";
  function applyIdentity(settings) {
    const identity=window.__DEXX_IDENTITY_OVERRIDE__||{};
    const title=settings.titleOverride||identity.title||"";
    const favicon=settings.faviconOverride||identity.favicon||"";
    if(title){
      if(document.title!==title&&document.title!==lastAppliedTitle)lastPageTitle=document.title;
      if(document.title!==title)document.title=title;
      lastAppliedTitle=title;
    }else{
      if(lastAppliedTitle&&document.title===lastAppliedTitle)document.title=lastPageTitle;
      lastAppliedTitle="";
    }
    let icon=document.querySelector('link[data-dexx-identity-icon]');
    if(favicon&&(/^(https?:|data:image\/)/i.test(favicon))){
      if(!icon){icon=document.createElement("link");icon.rel="icon";icon.dataset.dexxIdentityIcon="1";(document.head||document.documentElement).appendChild(icon)}
      if(icon.href!==favicon)icon.href=favicon;
    }else if(icon)icon.remove();
  }
  function applyDevice(settings) {
    const profileKey=resolveProfileKey(settings.deviceProfile),p=DEVICE_PROFILES[profileKey];
    const customUa=String(settings.userAgent||"").trim().slice(0,512),ua=customUa||p[3],language=effectiveLanguage(settings);
    const set=(name,value)=>{try{Object.defineProperty(navigator,name,{configurable:true,get:()=>value})}catch(_){}};
    const restore=name=>{try{delete navigator[name]}catch(_){}};
    set("platform",p[0]);set("vendor",p[1]);set("maxTouchPoints",p[2]);set("userAgent",ua);set("appVersion",ua.slice(8));
    set("language",language);set("languages",[language,language.split("-")[0]]);
  }
  const identityObserver=new MutationObserver(()=>{const identity=window.__DEXX_IDENTITY_OVERRIDE__||{};const override=activeSettings.titleOverride||identity.title||"";if(override&&document.title!==override&&document.title!==lastAppliedTitle)lastPageTitle=document.title;applyIdentity(activeSettings);if(activeSettings.extraInfo&&!activeSettings.fps)renderF5(activeSettings)});
  identityObserver.observe(document.head||document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["href","rel"]});
  const originalRtc={rtc:window.RTCPeerConnection,webkit:window.webkitRTCPeerConnection,getUserMedia:navigator.mediaDevices?.getUserMedia,getDisplayMedia:navigator.mediaDevices?.getDisplayMedia,legacy:navigator.getUserMedia};
  function applyWebRTC(allow) {
    try{
      if(allow){
        if(originalRtc.rtc)Object.defineProperty(window,"RTCPeerConnection",{configurable:true,writable:true,value:originalRtc.rtc});else delete window.RTCPeerConnection;
        if(originalRtc.webkit)Object.defineProperty(window,"webkitRTCPeerConnection",{configurable:true,writable:true,value:originalRtc.webkit});else delete window.webkitRTCPeerConnection;
        if(navigator.mediaDevices){
          if(originalRtc.getUserMedia)navigator.mediaDevices.getUserMedia=originalRtc.getUserMedia;else delete navigator.mediaDevices.getUserMedia;
          if(originalRtc.getDisplayMedia)navigator.mediaDevices.getDisplayMedia=originalRtc.getDisplayMedia;else delete navigator.mediaDevices.getDisplayMedia;
        }
        if(originalRtc.legacy)navigator.getUserMedia=originalRtc.legacy;
      }else{
        const deny=()=>Promise.reject(new DOMException("WebRTC and media capture are disabled by DexX window settings.","NotAllowedError"));
        Object.defineProperty(window,"RTCPeerConnection",{configurable:true,writable:true,value:undefined});
        Object.defineProperty(window,"webkitRTCPeerConnection",{configurable:true,writable:true,value:undefined});
        if(navigator.mediaDevices){navigator.mediaDevices.getUserMedia=deny;navigator.mediaDevices.getDisplayMedia=deny}
        if(typeof navigator.getUserMedia==="function")navigator.getUserMedia=()=>{throw new DOMException("WebRTC is disabled by DexX window settings.","NotAllowedError")};
      }
    }catch(_){}
  }
  const appInstances=new Set();
  let panelApp=null;
  const SETTINGS_APP_URL="/xk/runtime/dexx-settings/app.js?v=4.6.0";
  const settingsModulePromise=import(SETTINGS_APP_URL);
  function applySettings(s) {
    if(!s||typeof s!=="object")return;
    const origin=TARGET_ORIGIN;
    const profileKey=resolveProfileKey(s.deviceProfile);
    const userAgent=String(s.userAgent||DEVICE_PROFILES[profileKey]?.[3]||NATIVE_USER_AGENT).slice(0,512);
    const language=effectiveLanguage(s);
    const message={type:"N3XN_DEXX_WINDOW_SETTINGS",...s,language,userAgent,targetOrigin:origin,scope:"window"};
    try{navigator.serviceWorker?.controller?.postMessage(message)}catch(_){}
    applyStyle(s);
    window.__DEXX_SETTINGS__=s;
  }
  function handleAppAction(data, appRoot) {
    if(!data||typeof data!=="object")return;
    if(data.action==="close"){if(appRoot===erudaApp?.root){}else panel.classList.remove("open");return}
    if(data.action==="apply"){applySettings(data.settings);return}
    if(data.action==="identity"){window.__DEXX_IDENTITY_OVERRIDE__=data.identity||{};applyIdentity(data.settings||activeSettings);return}
    if(data.action==="keybinds"){try{localStorage.setItem(KEYBINDS_KEY,JSON.stringify(data.keybinds||{}))}catch(_){}return}
    if(data.action==="capture-keybind"){appRoot?.dispatchEvent(new CustomEvent("N3XN_DEXX_SETTINGS_CAPTURE",{detail:{action:data.keyAction}}));return}
    if(data.action==="reset-position"){localStorage.removeItem(data.which==="d"?D_KEY:F5_KEY);applyStyle(activeSettings);return}
    if(data.action==="warm-monaco"){const worker=navigator.serviceWorker?.controller;if(worker)worker.postMessage({type:"N3XN_MONACO_WARM_ALL"});else appRoot?.dispatchEvent(new CustomEvent("dexx-monaco-progress",{detail:{phase:"error",error:"This page is not controlled by the FetchProxy service worker."}}));return}
    if(data.action==="monaco-status"){const worker=navigator.serviceWorker?.controller;if(worker)worker.postMessage({type:"N3XN_MONACO_STATUS"});else appRoot?.dispatchEvent(new CustomEvent("dexx-monaco-progress",{detail:{phase:"error",error:"This page is not controlled by the FetchProxy service worker."}}));return}
    if(data.action==="ready"){window.__DEXX_IDENTITY_OVERRIDE__=data.identity||{};if(data.settings)applySettings(data.settings)}
  }
  function mountSettingsApp(host, kind) {
    if(!host?.attachShadow)return null;
    let root;
    try{root=host.shadowRoot||host.attachShadow({mode:"closed"})}catch(error){console.warn("[DexX Eruda] Could not create settings Shadow DOM:",error);return null}
    host.style.cssText="display:block!important;width:100%!important;height:100%!important;min-height:520px!important;overflow:auto!important;background:#080b12!important;box-sizing:border-box;";
    const loading=document.createElement("div");loading.textContent="Loading DexX settings…";loading.style.cssText="padding:16px;color:#cbd5e1;font:13px system-ui,sans-serif";root.appendChild(loading);
    const instance={root,dispose:null,kind};
    appInstances.add(instance);
    settingsModulePromise.then(({mountDexXSettings})=>{
      if(!appInstances.has(instance))return;
      loading.remove();
      const mounted=mountDexXSettings(root,{target:DISPLAY_TARGET,hideClose:kind==="eruda",post:data=>handleAppAction(data,root)});
      instance.dispose=()=>{try{mounted?.dispose?.()}catch(_){}appInstances.delete(instance)};
      if(!mounted){const error=document.createElement("pre");error.textContent="DexX settings module did not mount.";root.appendChild(error)}
    }).catch(error=>{
      loading.textContent="DexX settings failed to load: "+(error?.message||error);
      console.warn("[DexX Eruda] Settings module load failed:",error);
    });
    return instance;
  }
  let erudaApp=null;
  function onAppWorkerMessage(event) {
    if(event.data?.type!=="N3XN_MONACO_PROGRESS")return;
    for(const instance of appInstances)instance.root.dispatchEvent(new CustomEvent("dexx-monaco-progress",{detail:event.data}));
  }
  navigator.serviceWorker?.addEventListener("message",onAppWorkerMessage);
  document.addEventListener("keydown",event=>{
    if(event.repeat||event.target?.closest?.("input,textarea,select,[contenteditable=true]"))return;
    let saved={};try{saved=JSON.parse(localStorage.getItem(KEYBINDS_KEY)||"{}")||{}}catch(_){}
    for(const[action,b]of Object.entries(saved)){if(!b||b.code!==event.code||!!b.ctrl!==event.ctrlKey||!!b.alt!==event.altKey||!!b.shift!==event.shiftKey||!!b.meta!==event.metaKey)continue;
      event.preventDefault();
      if(action==="toggleSettings")toggle();else if(action==="toggleF5"){activeSettings.extraInfo=!activeSettings.extraInfo;renderF5(activeSettings)}else if(action==="reload")location.reload();else if(action==="back")history.back();else if(action==="forward")history.forward();else if(action==="devtools")window.eruda?.show?.();else window.dispatchEvent(new CustomEvent("N3XN_DEXX_ACTION",{detail:{action}}));
      break;
    }
  },true);
  window.addEventListener("resize",()=>{applyStyle(activeSettings);});
  window.addEventListener("online",()=>renderF5(activeSettings));window.addEventListener("offline",()=>renderF5(activeSettings));
  const api={
    open:()=>panel.classList.add("open"),close:()=>panel.classList.remove("open"),get:()=>window.__DEXX_SETTINGS__||null,
    mountInto(host){if(!host?.appendChild)return false;erudaApp=mountSettingsApp(host,"eruda");return !!erudaApp},
    unmount(){if(erudaApp){erudaApp.dispose?.();erudaApp.root.replaceChildren();erudaApp=null}}
  };
  window.__DEXX_FETCHPROXY_SETTINGS__=api;
  panelApp=mountSettingsApp(panelAppHost,"floating");
  const syncWindowSettings=()=>{if(window.__DEXX_SETTINGS__)applySettings(window.__DEXX_SETTINGS__)};
  navigator.serviceWorker?.addEventListener("controllerchange",syncWindowSettings);
  window.addEventListener("pageshow",syncWindowSettings);
  window.addEventListener("focus",syncWindowSettings);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)syncWindowSettings()});
  mount();
})();