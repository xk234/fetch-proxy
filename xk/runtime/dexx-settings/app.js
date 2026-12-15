import { render as renderWindow } from "./modules/window.js";
import { render as renderIdentity } from "./modules/identity-keybinds.js";
import { render as renderSiteData } from "./modules/site-data.js";
import { render as renderProxyInfo } from "./modules/proxy-info.js";
import { render as renderOffline } from "./modules/offline-monaco.js";

const GLOBAL_KEY="n3xn_dexx_window_defaults_v1";
const SITE_KEY="n3xn_dexx_site_window_settings_v1";
const IDENTITY_KEY="n3xn_dexx_identity_overrides_v1";
const KEYBINDS_KEY="n3xn_dexx_keybinds_v1";
const D_POSITION_KEY="n3xn_dexx_d_position_v1";
const F5_POSITION_KEY="n3xn_dexx_f5_position_v1";
const defaults={language:"en-US",region:"US",englishFirst:true,webrtc:"block",cloak:true,brightness:100,contrast:100,saturation:100,zoom:100,graphics:"auto",dock:"bottom",buttonDock:"bottom-right",extraInfo:false,fps:false,f5Location:true,f5Title:true,f5Network:true,f5Viewport:true,deviceProfile:"auto",userAgent:"",titleOverride:"",faviconOverride:""};
const params=new URLSearchParams(location.search);
if(params.get("embed")==="eruda")$("close").hidden=true;
const target=(()=>{try{return new URL(params.get("target")||location.href).href}catch(_){return location.href}})();
const siteKey=(()=>{try{return new URL(target).hostname.toLowerCase()}catch(_){return location.hostname}})();
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||"null")??fallback}catch(_){return fallback}};
const write=(key,value)=>{localStorage.setItem(key,JSON.stringify(value))};
let global={...defaults,...read(GLOBAL_KEY,{})};
let sites=read(SITE_KEY,{})||{};
let identity=read(IDENTITY_KEY,{})||{};
let keybinds=read(KEYBINDS_KEY,{})||{};
let scope="global";
let active="window";
let captureAction=null;
const $=id=>document.getElementById(id);
const status=value=>{$("status").textContent=String(value)};
const el=(tag,attrs={},value)=>{const n=document.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k==="class")n.className=v;else n.setAttribute(k,String(v))}if(value!==undefined)n.textContent=String(value);return n};
const button=(label,cls="")=>el("button",{type:"button",class:cls},label);
const section=(root,label)=>{const s=el("section",{class:"section"});s.append(el("h3",{},label));root.append(s);return s};
const note=value=>el("p",{class:"note"},value);
const select=(root,label,options)=>{const wrap=el("label",{class:"field"},label),input=el("select");for(const[v,t]of options)input.append(el("option",{value:v},t));wrap.append(input);root.append(wrap);return input};
const input=(root,label,type="text",placeholder="")=>{const wrap=el("label",{class:"field"},label),control=el("input",{type,placeholder});wrap.append(control);root.append(wrap);return control};
const checkbox=(root,label)=>{const wrap=el("label",{class:"check"}),control=el("input",{type:"checkbox"});wrap.append(control,el("span",{},label));root.append(wrap);return control};
const range=(root,label,min,max,key)=>{const wrap=el("label",{class:"field"}),head=el("span",{class:"range-head"}),name=el("span",{},label),out=el("output",{}, "100%"),control=el("input",{type:"range",min,max,step:5});head.append(name,out);wrap.append(head,control);root.append(wrap);control.addEventListener("input",()=>out.textContent=control.value+"%");return control};
const post=(data)=>{try{parent.postMessage({type:"N3XN_DEXX_SETTINGS_APP",...data},location.origin)}catch(_){}};
const ctx={el,button,section,note,select,input,checkbox,range,defaults,GLOBAL_KEY,SITE_KEY,IDENTITY_KEY,KEYBINDS_KEY,D_POSITION_KEY,F5_POSITION_KEY,target,siteKey,
 get scope(){return scope},set scope(v){scope=v==="window"?"window":"global"},
 get global(){return global},set global(v){global=v},get sites(){return sites},set sites(v){sites=v},
 get identity(){return identity},set identity(v){identity=v},get keybinds(){return keybinds},set keybinds(v){keybinds=v},
 read,write,status,post,
 effective(){return {...global,...(sites[siteKey]||{})}},
 saveScope(values){if(scope==="global"){global={...defaults,...values};write(GLOBAL_KEY,global)}else{sites[siteKey]={...defaults,...values};write(SITE_KEY,sites)}const effective=this.effective();post({action:"apply",settings:effective,targetOrigin:new URL(target).origin,scope:"window"});status("Saved "+scope+" settings · "+siteKey+" · new requests and supported page controls updated")},
 saveIdentity(){write(IDENTITY_KEY,identity);post({action:"identity",identity,settings:this.effective()});status("Saved title / favicon overrides")},
 saveKeybinds(){write(KEYBINDS_KEY,keybinds);post({action:"keybinds",keybinds});status("Saved global keyboard shortcuts")},
 resetPosition(which){localStorage.removeItem(which==="d"?D_POSITION_KEY:F5_POSITION_KEY);post({action:"reset-position",which});status("Reset "+(which==="d"?"D button":"F5 overlay")+" position")}
};
const modules=[["window","Window Settings",renderWindow],["identity","Identity & Keybinds",renderIdentity],["site","Site Data",renderSiteData],["proxy","Proxy Info",renderProxyInfo],["offline","Offline & Monaco",renderOffline]];
function render(id){active=id;const root=el("div",{class:"module"});$("content").replaceChildren(root);const mod=modules.find(x=>x[0]===id);if(mod)try{mod[2](root,ctx)}catch(error){root.append(el("pre",{class:"danger"},error.message||error));}for(const tab of $("tabs").children)tab.setAttribute("aria-selected",String(tab.dataset.id===id))}
for(const[id,label]of modules){const tab=button(label);tab.dataset.id=id;tab.setAttribute("aria-selected","false");tab.addEventListener("click",()=>render(id));$("tabs").append(tab)}
$("close").addEventListener("click",()=>post({action:"close"}));
window.addEventListener("keydown",event=>{if(!captureAction)return;event.preventDefault();event.stopImmediatePropagation();if(event.key==="Escape"){captureAction=null;render("identity");return}if(["Shift","Control","Alt","Meta"].includes(event.key))return;keybinds[captureAction]={code:event.code,ctrl:event.ctrlKey,alt:event.altKey,shift:event.shiftKey,meta:event.metaKey};captureAction=null;ctx.saveKeybinds();render("identity")},true);
window.addEventListener("message",event=>{if(event.data?.type==="N3XN_MONACO_PROGRESS")window.dispatchEvent(new CustomEvent("dexx-monaco-progress",{detail:event.data}))});
navigator.serviceWorker?.addEventListener("message",event=>{if(event.data?.type==="N3XN_MONACO_PROGRESS")window.dispatchEvent(new CustomEvent("dexx-monaco-progress",{detail:event.data}))});
window.addEventListener("message",event=>{if(event.data?.type==="N3XN_DEXX_SETTINGS_CAPTURE"){captureAction=event.data.action;status("Press a key combination…")}});
render("window");
post({action:"ready",target,settings:ctx.effective(),identity,keybinds});
