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
    const F5_KEY = "n3xn_dexx_f5_position_v1";
  const KEYBINDS_KEY = "n3xn_dexx_keybinds_v1";
  const rootHost = document.createElement("div");
  rootHost.id = ROOT_ID;
  rootHost.dataset.dexxOwned = "settings-host";
  const shadow = rootHost.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = `:host{all:initial;color-scheme:dark}.f5{position:fixed;z-index:2147483647;overflow:auto;white-space:pre-wrap;touch-action:none;user-select:none;cursor:grab;box-sizing:border-box}.f5:active{cursor:grabbing}.f5[hidden]{display:none}`;
  const f5 = document.createElement("div"); f5.className = "f5"; f5.hidden = true;
  shadow.append(style,f5);
  const mount = () => { if (!rootHost.isConnected) (document.body || document.documentElement).appendChild(rootHost); };
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded",mount,{once:true});
  let activeSettings={};
  let f5Overlay=null,cursorController=null,webRtcController=null,f5Anchor=null,f5AnchorTimer=0,f5AnchorRaf=0,f5Hover=false,erudaShadowObserver=null,observedErudaShadow=null;
  const openDexXTab=()=>{try{window.eruda?.show?.("DexX")}catch(_){try{window.eruda?.show?.()}catch(__){}}};

  import("/xk/runtime/dexx-f5-overlay.js?v=4.9.38").then(({createF5Overlay})=>{
    f5Overlay=createF5Overlay({win:window,doc:document,node:f5,target:DISPLAY_TARGET});
    f5Overlay.apply(activeSettings);
  }).catch(error=>console.warn("[DexX F5] Overlay module failed:",error));
  import("/xk/runtime/dexx-cursor.js?v=4.9.19").then(({createDexXCursor})=>{
    cursorController=createDexXCursor({win:window,doc:document});
    cursorController.apply(activeSettings.cursor||{});
  }).catch(error=>console.warn("[DexX Cursor] Cursor module failed:",error));
  const f5Roots=()=>{const host=window.eruda?._$el?.get?.(0);return [host?.shadowRoot,host,document].filter(Boolean)};
  const findF5Anchor=()=>{for(const root of f5Roots()){const el=root.querySelector?.(".eruda-entry-btn, .eruda-launcher, [data-eruda-entry], [class*=entry-btn]");if(el&&el!==f5)return el}return null};
  const placeF5AboveAnchor=()=>{if(activeSettings.f5Mode!=="hover-eruda"||!f5Anchor?.isConnected)return;const a=f5Anchor.getBoundingClientRect(),manual=f5.dataset.f5ManualSize==="1",w=manual?Math.min(f5.getBoundingClientRect().width,innerWidth-16):Math.min(Math.max(360,a.width+180),Math.max(260,innerWidth-16)),h=Math.min(f5.scrollHeight||110,innerHeight-16),gap=7;let x=a.left+a.width/2-w/2,y=a.top-h-gap;if(y<8)y=a.bottom+gap;if(y+h>innerHeight-8)y=Math.max(8,innerHeight-h-8);x=Math.max(8,Math.min(innerWidth-w,x));Object.assign(f5.style,{position:"fixed",width:w+"px",maxWidth:"calc(100vw - 16px)",maxHeight:"min(70vh, 640px)",left:x+"px",top:y+"px",right:"auto",bottom:"auto"})};
  const trackF5Anchor=()=>{if(!f5Hover){f5AnchorRaf=0;return}placeF5AboveAnchor();f5AnchorRaf=requestAnimationFrame(trackF5Anchor)};
  const setF5Hover=value=>{f5Hover=!!value;if(f5AnchorRaf){cancelAnimationFrame(f5AnchorRaf);f5AnchorRaf=0}if(f5AnchorTimer){clearTimeout(f5AnchorTimer);f5AnchorTimer=0}if(!f5Hover){f5AnchorTimer=setTimeout(()=>{f5.hidden=true},220);return}f5.hidden=!(activeSettings.extraInfo||activeSettings.fps);placeF5AboveAnchor();requestAnimationFrame(placeF5AboveAnchor);f5AnchorRaf=requestAnimationFrame(trackF5Anchor)};
  const onAnchorEnter=()=>setF5Hover(true),onAnchorLeave=()=>setF5Hover(false);
  const bindF5Anchor=()=>{const erudaHost=window.eruda?._$el?.get?.(0),erudaShadow=erudaHost?.shadowRoot;if(erudaShadow&&erudaShadow!==observedErudaShadow){observedErudaShadow=erudaShadow;erudaShadowObserver?.disconnect();erudaShadowObserver=new MutationObserver(()=>bindF5Anchor());erudaShadowObserver.observe(erudaShadow,{childList:true,subtree:true})}const next=findF5Anchor();if(next===f5Anchor)return;if(f5Anchor){f5Anchor.removeEventListener("pointerenter",onAnchorEnter);f5Anchor.removeEventListener("pointerleave",onAnchorLeave)}f5Anchor=next;if(next){next.addEventListener("pointerenter",onAnchorEnter);next.addEventListener("pointerleave",onAnchorLeave);next.addEventListener("focus",onAnchorEnter);next.addEventListener("blur",onAnchorLeave)}};
  f5.addEventListener("pointerenter",()=>{if(f5AnchorTimer)clearTimeout(f5AnchorTimer);f5AnchorTimer=0;f5Hover=true});f5.addEventListener("pointerleave",onAnchorLeave);
  const f5Observer=new MutationObserver(bindF5Anchor);f5Observer.observe(document.documentElement,{childList:true,subtree:true});window.addEventListener("resize",placeF5AboveAnchor);window.addEventListener("scroll",placeF5AboveAnchor,true);
  const renderF5=s=>{activeSettings=s||{};f5Overlay?.apply(activeSettings);cursorController?.apply(activeSettings.cursor||{});bindF5Anchor();if(activeSettings.f5Mode==='hover-eruda'&&f5Anchor){if(f5Hover){f5.hidden=!(activeSettings.extraInfo||activeSettings.fps);placeF5AboveAnchor()}else f5.hidden=true}else{f5.hidden=!(activeSettings.extraInfo||activeSettings.fps);if(activeSettings.f5Mode==='hover-eruda'&&!f5Anchor)Object.assign(f5.style,{position:"fixed",left:"12px",right:"auto",top:"auto",bottom:"12px",width:"min(560px,calc(100vw - 24px))",maxWidth:"calc(100vw - 24px)",maxHeight:"min(70vh,640px)"})}};
  const applyStyle=settings=>{
    const s=settings||{};
    const brightness=Number(s.brightness)||100,contrast=Number(s.contrast)||100,saturation=Number(s.saturation)||100,zoom=Number(s.zoom)||100;
    document.documentElement.style.filter=(brightness!==100||contrast!==100||saturation!==100)?"brightness("+brightness+"%) contrast("+contrast+"%) saturate("+saturation+"%)":"";
    document.documentElement.style.zoom=zoom===100?"":zoom+"%";
    document.documentElement.dataset.dexxGraphicsProfile=s.graphics||"auto";
    if(document.body)document.body.style.imageRendering=s.graphics==="pixelated"?"pixelated":"";
    document.documentElement.lang=effectiveLanguage(s);
    if(s.region){document.documentElement.dataset.dexxRegion=s.region;document.documentElement.setAttribute("data-n3xn-region",s.region)}
    document.documentElement.setAttribute("data-n3xn-device-profile",s.deviceProfile||"auto");
    renderF5(s);applyIdentity(s);applyDevice(s);applyWebRTC(s.webrtc||"ask");
  };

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
  import("/xk/runtime/dexx-webrtc.js?v=4.9.19").then(({installDexXWebRTC})=>{webRtcController=installDexXWebRTC({win:window,doc:document,targetOrigin:TARGET_ORIGIN});webRtcController.apply(activeSettings.webrtc||"ask")}).catch(error=>console.warn("[DexX WebRTC] Policy module failed:",error));
  function applyWebRTC(mode){webRtcController?.apply(mode||"ask")}
  const appInstances=new Set();
  const SETTINGS_APP_URL="/xk/runtime/dexx-settings/app.js?v=4.9.37";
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
    try{window.dispatchEvent(new CustomEvent("N3XN_DEXX_ERUDA_UI_SETTINGS",{detail:s}))}catch(_){}
    window.__DEXX_SETTINGS__=s;
  }
  function handleAppAction(data, appRoot) {
    if(!data||typeof data!=="object")return;
    if(data.action==="close"){return}
    if(data.action==="apply"){applySettings(data.settings);return}
    if(data.action==="identity"){window.__DEXX_IDENTITY_OVERRIDE__=data.identity||{};applyIdentity(data.settings||activeSettings);return}
    if(data.action==="keybinds"){try{localStorage.setItem(KEYBINDS_KEY,JSON.stringify(data.keybinds||{}))}catch(_){}return}
    if(data.action==="capture-keybind"){appRoot?.dispatchEvent(new CustomEvent("N3XN_DEXX_SETTINGS_CAPTURE",{detail:{action:data.keyAction}}));return}
    if(data.action==="reset-position"){localStorage.removeItem(F5_KEY);f5Overlay?.resetPosition();applyStyle(activeSettings);return}
    if(data.action==="warm-monaco"){const worker=navigator.serviceWorker?.controller;if(worker)worker.postMessage({type:"N3XN_MONACO_WARM_ALL"});else appRoot?.dispatchEvent(new CustomEvent("dexx-monaco-progress",{detail:{phase:"error",error:"This page is not controlled by the FetchProxy service worker."}}));return}
    if(data.action==="monaco-status"){const worker=navigator.serviceWorker?.controller;if(worker)worker.postMessage({type:"N3XN_MONACO_STATUS"});else appRoot?.dispatchEvent(new CustomEvent("dexx-monaco-progress",{detail:{phase:"error",error:"This page is not controlled by the FetchProxy service worker."}}));return}
    if(data.action==="ready"){window.__DEXX_IDENTITY_OVERRIDE__=data.identity||{};if(data.settings)applySettings(data.settings)}
  }
  function mountSettingsApp(host, kind) {
    if(!host?.attachShadow)return null;
    let root;
    try{root=host.shadowRoot||host.attachShadow({mode:"closed"})}catch(error){console.warn("[DexX Eruda] Could not create settings Shadow DOM:",error);return null}
    host.style.cssText="width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;overflow:hidden!important;padding:0!important;margin:0!important;background:#080b12!important;box-sizing:border-box!important;";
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
      if(action==="toggleSettings")openDexXTab();else if(action==="toggleF5"){activeSettings.extraInfo=!activeSettings.extraInfo;renderF5(activeSettings)}else if(action==="reload")location.reload();else if(action==="back")history.back();else if(action==="forward")history.forward();else if(action==="devtools")window.eruda?.show?.();else window.dispatchEvent(new CustomEvent("N3XN_DEXX_ACTION",{detail:{action}}));
      break;
    }
  },true);
  window.addEventListener("resize",()=>{applyStyle(activeSettings);});
  window.addEventListener("online",()=>renderF5(activeSettings));window.addEventListener("offline",()=>renderF5(activeSettings));
  const api={
    open:openDexXTab,close:()=>{try{window.eruda?.hide?.()}catch(_){}},get:()=>window.__DEXX_SETTINGS__||null,
    mountInto(host){if(!host?.appendChild)return false;erudaApp=mountSettingsApp(host,"eruda");return !!erudaApp},
    unmount(){if(erudaApp){erudaApp.dispose?.();erudaApp.root.replaceChildren();erudaApp=null}}
  };
  window.__DEXX_FETCHPROXY_SETTINGS__=api;
  const syncWindowSettings=()=>{if(window.__DEXX_SETTINGS__)applySettings(window.__DEXX_SETTINGS__)};
  navigator.serviceWorker?.addEventListener("controllerchange",syncWindowSettings);
  window.addEventListener("pageshow",syncWindowSettings);
  window.addEventListener("focus",syncWindowSettings);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)syncWindowSettings()});
  mount();
})();