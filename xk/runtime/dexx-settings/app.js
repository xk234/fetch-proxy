import { render as renderWindow } from "./modules/window.js?v=4.9.19";
import { render as renderIdentity } from "./modules/identity-keybinds.js";
import { render as renderSiteData } from "./modules/site-data.js";
import { render as renderProxyInfo } from "./modules/proxy-info.js";
import { render as renderOffline } from "./modules/offline-monaco.js";
import { render as renderF5Cursor } from "./modules/f5-cursor.js?v=4.9.37";
import { render as renderErudaUI } from "./modules/eruda-ui.js?v=4.9.35";
import { render as renderTheme } from "./modules/theme.js?v=4.9.35";

const GLOBAL_KEY="n3xn_dexx_window_defaults_v1";
const SITE_KEY="n3xn_dexx_site_window_settings_v1";
const IDENTITY_KEY="n3xn_dexx_identity_overrides_v1";
const KEYBINDS_KEY="n3xn_dexx_keybinds_v1";
const F5_POSITION_KEY="n3xn_dexx_f5_position_v1";
const defaults={theme:{preset:"hacker",name:"Hacker · Black / Green",bg:"#020704",panel:"#050d08",surface:"#09170d",raised:"#0d2112",text:"#c8ffd5",muted:"#69a87b",accent:"#39ff14",accent2:"#00d978",border:"#174b27",success:"#39ff14",warning:"#d6ff3f",danger:"#ff496c",code:"#010503",glow:true,gradient:false,animations:true,blur:12,radius:8,font:"ui-monospace, SFMono-Regular, Menlo, monospace",compact:false},language:"en-US",region:"US",englishFirst:true,webrtc:"ask",f5Mode:"hover-eruda",cloak:true,brightness:100,contrast:100,saturation:100,zoom:100,graphics:"auto",dock:"bottom",extraInfo:true,fps:true,f5Location:true,f5Title:true,f5Network:true,f5Viewport:true,f5ShowHeading:true,f5ShowTitle:true,f5ShowLocation:true,f5ShowViewport:true,f5ShowNetwork:true,f5ShowLanguage:true,f5ShowWebRTC:true,f5ShowCloak:false,f5ShowFps:true,f5DestinationLimit:32,f5TextMode:"custom",f5TextColor:"#39ff14",f5TextOpacity:70,f5Background:"#000000",f5Opacity:5,f5Font:"custom",f5CustomFont:"sans-serif",f5FontSize:24,f5FontWeight:900,f5LineHeight:1.5,f5LetterSpacing:0,f5TextShadow:true,f5TextShadowValue:"0 1px 3px #000",f5BorderColor:"#174b27",f5BorderWidth:0,f5BorderStyle:"double",f5Shape:"rounded",f5Radius:20,f5Padding:15,f5PaddingX:15,f5Fit:"wide",f5MaxHeight:70,f5Shadow:true,f5ShadowValue:"0 6px 24px #000",f5Blur:5,f5Wrap:true,f5AutoFit:true,f5RememberPosition:true,f5PositionScope:"global",f5LockedOpacity:5,f5IdleOpacity:18,erudaButton:{enabled:true,height:70,transparency:30,size:48,opacity:100,radius:15,offset:12,background:"#020704",iconColor:"#39ff14",borderColor:"#174b27",borderWidth:0,shadow:true,rememberPosition:true,position:"bottom-right",panelBackground:"#050d08",accent:"#39ff14",blur:12},cursor:{enabled:true,url:"",size:33,opacity:100,hotspotX:0,hotspotY:0,rotation:0,blend:"normal"},deviceProfile:"auto",userAgent:"",titleOverride:"",faviconOverride:"",webrtcPolicyVersion:1,hackerThemeVersion:3};

export function mountDexXSettings(root,bridge={}) {
  if(!root?.appendChild)throw new TypeError("DexX settings require a ShadowRoot or element.");
  if(root.querySelector?.("[data-dexx-settings-app]"))return root.__dexxSettingsInstance||null;
  const doc=root.ownerDocument||document,win=doc.defaultView||window;
  const app=doc.createElement("main");app.id="app";app.className="dexx-settings-app";app.dataset.dexxSettingsApp="1";app.setAttribute("aria-label","DexX window settings");
  const style=doc.createElement("link");style.rel="stylesheet";style.href="/xk/runtime/dexx-settings/app.css";
  const header=doc.createElement("header");header.className="top";
  const brand=doc.createElement("div"),strong=doc.createElement("strong"),small=doc.createElement("small");
  strong.textContent="DEXX WINDOW SETTINGS";small.textContent="GLOBAL DEFAULTS / THIS WINDOW";brand.append(strong,small);
  const close=doc.createElement("button");close.type="button";close.id="close";close.setAttribute("aria-label","Close settings");close.textContent="×";header.append(brand,close);
  const tabs=doc.createElement("nav");tabs.id="tabs";tabs.setAttribute("aria-label","Settings modules");
  const content=doc.createElement("section");content.id="content";
  const footer=doc.createElement("footer");footer.id="status";footer.setAttribute("role","status");footer.textContent="Loading settings…";
  app.append(header,tabs,content,footer);root.append(style,app);
  const GLOBAL_READ=(key,fallback)=>{try{return JSON.parse(win.localStorage.getItem(key)||"null")??fallback}catch(_){return fallback}};
  const write=(key,value)=>{try{win.localStorage.setItem(key,JSON.stringify(value))}catch(error){status("Could not save settings: "+error.message)}};
  let global={...defaults,...GLOBAL_READ(GLOBAL_KEY,{})},sites=GLOBAL_READ(SITE_KEY,{})||{},identity=GLOBAL_READ(IDENTITY_KEY,{})||{},keybinds=GLOBAL_READ(KEYBINDS_KEY,{})||{};
  // One-time migration: move existing saved defaults to the requested hacker-green look
  // without discarding unrelated window settings or an already-customized theme.
  if((global.hackerThemeVersion||0)<3){
    global={...global,f5TextMode:"custom",f5TextColor:"#39ff14",f5FontSize:(!global.f5FontSize||global.f5FontSize<=10)?24:global.f5FontSize,f5BorderColor:"#174b27",
      theme:global.theme||defaults.theme,
      erudaButton:{...defaults.erudaButton,...(global.erudaButton||{}),transparency:30,background:"#020704",iconColor:"#39ff14",borderColor:"#174b27",borderWidth:0,panelBackground:"#050d08",accent:"#39ff14",blur:12},
      webrtcPolicyVersion:global.webrtcPolicyVersion||1,hackerThemeVersion:3};
    try{win.localStorage.setItem(GLOBAL_KEY,JSON.stringify(global));const migratedSites={...sites};let changed=false;for(const[key,value]of Object.entries(migratedSites)){if(value&&Number(value.f5FontSize)>0&&Number(value.f5FontSize)<=10){migratedSites[key]={...value,f5FontSize:24};changed=true}}if(changed){sites=migratedSites;win.localStorage.setItem(SITE_KEY,JSON.stringify(sites))}}catch(_){}
  }
  // Existing saved "allow" was the only prior WebRTC policy. Move it to Ask once so the new prompt is the safe global default.
  if(!global.webrtcPolicyVersion){if(global.webrtc==="allow")global.webrtc="ask";global.webrtcPolicyVersion=1;try{win.localStorage.setItem(GLOBAL_KEY,JSON.stringify(global))}catch(_){}}
  let scope="global",captureAction=null,active="window",disposed=false;
  const target=(()=>{try{return new URL(bridge.target||doc.querySelector('meta[name="xk-proxy-target"]')?.content||win.location.href).href}catch(_){return win.location.href}})();
  const siteKey=(()=>{try{return new URL(target).hostname.toLowerCase()}catch(_){return win.location.hostname}})();
  const $=id=>app.querySelector("#"+id);
  const status=value=>{if(!disposed)footer.textContent=String(value)};
  const el=(tag,attrs={},value)=>{const n=doc.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k==="class")n.className=v;else n.setAttribute(k,String(v))}if(value!==undefined)n.textContent=String(value);return n};
  const button=(label,cls="")=>el("button",{type:"button",class:cls},label);
  const section=(parent,label)=>{const s=el("section",{class:"section"});s.append(el("h3",{},label));parent.append(s);return s};
  const note=value=>el("p",{class:"note"},value);
  const select=(parent,label,options)=>{const wrap=el("label",{class:"field"},label),control=el("select");for(const[v,t]of options)control.append(el("option",{value:v},t));wrap.append(control);parent.append(wrap);return control};
  const input=(parent,label,type="text",placeholder="")=>{const wrap=el("label",{class:"field"},label),control=el("input",{type,placeholder});wrap.append(control);parent.append(wrap);return control};
  const checkbox=(parent,label)=>{const wrap=el("label",{class:"check"}),control=el("input",{type:"checkbox"});wrap.append(control,el("span",{},label));parent.append(wrap);return control};
  const range=(parent,label,min,max)=>{const wrap=el("label",{class:"field"}),head=el("span",{class:"range-head"}),name=el("span",{},label),out=el("output",{},"100%"),control=el("input",{type:"range",min,max,step:5});head.append(name,out);wrap.append(head,control);parent.append(wrap);control.addEventListener("input",()=>out.textContent=control.value+"%");return control};
  const post=data=>{try{bridge.post?.(data)}catch(error){status("Settings action failed: "+error.message)}};
  const applyTheme=theme=>{const t=theme||defaults.theme;const tokens={"--n3xn-eruda-bg":t.bg,"--n3xn-eruda-panel":t.panel,"--n3xn-eruda-surface":t.surface,"--n3xn-eruda-raised":t.raised,"--n3xn-eruda-text":t.text,"--n3xn-eruda-muted":t.muted,"--n3xn-eruda-accent":t.accent,"--n3xn-eruda-accent-2":t.accent2,"--n3xn-eruda-border":t.border,"--n3xn-eruda-code":t.code,"--n3xn-eruda-font":t.font,"--n3xn-eruda-radius":(t.radius??8)+"px"};for(const[k,v]of Object.entries(tokens)){if(v){app.style.setProperty(k,v);try{root.host?.style?.setProperty(k,v)}catch(_){}}}app.style.colorScheme=["#eee9dc","#f8f4e9","#fffdf5"].includes(String(t.bg||"").toLowerCase())?"light":"dark";win.__DEXX_THEME__={...t};win.dispatchEvent(new win.CustomEvent("N3XN_DEXX_THEME_CHANGED",{detail:{...t}}))};
  applyTheme(global.theme||defaults.theme);
  const ctx={el,button,section,note,select,input,checkbox,range,win,applyTheme,defaults,GLOBAL_KEY,SITE_KEY,IDENTITY_KEY,KEYBINDS_KEY,F5_POSITION_KEY,target,siteKey,
    get scope(){return scope},set scope(v){scope=v==="window"?"window":"global"},
    get global(){return global},set global(v){global=v},get sites(){return sites},set sites(v){sites=v},
    get identity(){return identity},set identity(v){identity=v},get keybinds(){return keybinds},set keybinds(v){keybinds=v},
    read:GLOBAL_READ,write,status,post,
    effective(){return {...global,...(sites[siteKey]||{})}},
    saveScope(values){if(scope==="global"){global={...defaults,...global,...values};write(GLOBAL_KEY,global)}else{sites[siteKey]={...(sites[siteKey]||{}),...values};write(SITE_KEY,sites)}post({action:"apply",settings:this.effective(),targetOrigin:new URL(target).origin,scope:"window"});status("Saved "+scope+" settings · "+siteKey+" · new requests and supported page controls updated")},
    saveIdentity(){write(IDENTITY_KEY,identity);post({action:"identity",identity,settings:this.effective()});status("Saved title / favicon overrides")},
    saveKeybinds(){write(KEYBINDS_KEY,keybinds);post({action:"keybinds",keybinds});status("Saved global keyboard shortcuts")},
    resetPosition(){try{win.localStorage.removeItem(F5_POSITION_KEY)}catch(_){}post({action:"reset-position",which:"f5"});status("Reset F5 overlay position")}
  };
  const modules=[["window","Window Settings",renderWindow],["identity","Identity & Keybinds",renderIdentity],["site","Site Data",renderSiteData],["proxy","Proxy Info",renderProxyInfo],["offline","Offline & Monaco",renderOffline],["f5cursor","F5 & Cursor",renderF5Cursor],["erudaui","Eruda Appearance",renderErudaUI],["theme","Theme",renderTheme]];
  function render(id){active=id;const page=el("div",{class:"module"});content.replaceChildren(page);const mod=modules.find(x=>x[0]===id);if(mod)try{mod[2](page,ctx)}catch(error){page.append(el("pre",{class:"danger"},error.message||error))}for(const tab of tabs.children)tab.setAttribute("aria-selected",String(tab.dataset.id===id))}
  for(const[id,label]of modules){const tab=button(label);tab.dataset.id=id;tab.setAttribute("aria-selected","false");tab.addEventListener("click",()=>render(id));tabs.append(tab)}
  close.hidden=bridge.hideClose===true;
  close.addEventListener("click",()=>post({action:"close"}));
  const onKeydown=event=>{if(!captureAction)return;event.preventDefault();event.stopImmediatePropagation();if(event.key==="Escape"){captureAction=null;render("identity");return}if(["Shift","Control","Alt","Meta"].includes(event.key))return;keybinds[captureAction]={code:event.code,ctrl:event.ctrlKey,alt:event.altKey,shift:event.shiftKey,meta:event.metaKey};captureAction=null;ctx.saveKeybinds();render("identity")};
  const onWindowMessage=event=>{if(event.data?.type==="N3XN_MONACO_PROGRESS")win.dispatchEvent(new win.CustomEvent("dexx-monaco-progress",{detail:event.data}))};
  const onCapture=event=>{captureAction=event.detail?.action||null;status("Press a key combination…")};
  root.addEventListener("N3XN_DEXX_SETTINGS_CAPTURE",onCapture);
  const onServiceWorkerMessage=event=>{if(event.data?.type==="N3XN_MONACO_PROGRESS")win.dispatchEvent(new win.CustomEvent("dexx-monaco-progress",{detail:event.data}))};
  win.addEventListener("keydown",onKeydown,true);win.addEventListener("message",onWindowMessage);win.navigator.serviceWorker?.addEventListener("message",onServiceWorkerMessage);
  render("window");
  post({action:"ready",target,settings:ctx.effective(),identity,keybinds});
  const instance={root,app,ctx,dispose(){if(disposed)return;disposed=true;win.removeEventListener("keydown",onKeydown,true);win.removeEventListener("message",onWindowMessage);win.navigator.serviceWorker?.removeEventListener("message",onServiceWorkerMessage);root.removeEventListener("N3XN_DEXX_SETTINGS_CAPTURE",onCapture);app.remove();style.remove()}};
  try{Object.defineProperty(root,"__dexxSettingsInstance",{value:instance,configurable:true})}catch(_){}
  return instance;
}
