/* DexX FetchProxy global and per-window settings surface. */
(() => {
 if(window.__DEXX_FETCHPROXY_SETTINGS__)return;
 const nativeStorage=window.localStorage,GLOBAL_KEY="n3xn_dexx_window_defaults_v1",WINDOW_KEY="n3xn_dexx_site_window_settings_v1";
 const defaults={language:"en-US",region:"US",englishFirst:true,deviceProfile:"auto",userAgent:""};
 const languages=[["en-US","English (United States)"],["en-GB","English (United Kingdom)"],["en-CA","English (Canada)"],["es-ES","Spanish"],["fr-FR","French"],["de-DE","German"],["pt-BR","Portuguese"],["ja-JP","Japanese"],["ko-KR","Korean"],["zh-CN","Chinese (Simplified)"],["auto","Browser default"]];
 const regions=["US","GB","CA","AU","NZ","IE","IN","MX","BR","FR","DE","ES","JP","KR","TW","CN","NL","SE","NO","SG"];
 const profiles=[["auto","Auto-detect"],["chromebook","Chromebook"],["laptop","Laptop"],["pc","PC / desktop"],["phone","Phone"],["tablet","Tablet"],["windows","Windows desktop"]];
 const target=(()=>{try{const meta=document.querySelector('meta[name="xk-proxy-target"]');return new URL(meta?.content||window.__XK_PROXY__?.target||location.href).origin}catch(_){return location.origin}})();
 const siteKey=(()=>{try{return new URL(target).hostname.toLowerCase()}catch(_){return target}})();
 const read=async key=>{try{return JSON.parse(nativeStorage.getItem(key)||"null")}catch(_){return null}};
 const write=async(key,value)=>{nativeStorage.setItem(key,JSON.stringify(value));};
 const el=(tag,attrs={},value)=>{const n=document.createElement(tag);for(const [k,v]of Object.entries(attrs)){if(k==="class")n.className=v;else if(k==="checked")n.checked=!!v;else n.setAttribute(k,v)}if(value!==undefined)n.textContent=value;return n};
 const panel=el("section",{id:"dexx-fetchproxy-settings","aria-label":"DexX FetchProxy settings"}),toggle=el("button",{id:"dexx-fetchproxy-settings-toggle","aria-label":"Open DexX FetchProxy settings",title:"DexX FetchProxy settings"},"D");
 const head=el("header",{class:"dxp-head"}),brand=el("div"),close=el("button",{class:"dxp-close","aria-label":"Close settings"},"×");brand.append(el("div",{class:"dxp-brand"},"DEXX FETCHPROXY"),el("div",{class:"dxp-sub"},"WINDOW / GLOBAL CONFIGURATION"));head.append(brand,close);
 const tabs=el("div",{class:"dxp-tabs"}),globalTab=el("button",{type:"button"},"Global defaults"),windowTab=el("button",{type:"button"},"This window");tabs.append(globalTab,windowTab);
 const body=el("div",{class:"dxp-body"}),status=el("div",{class:"dxp-status","role":"status"},"Loading settings…");
 const section=label=>{const s=el("section",{class:"dxp-section"});s.append(el("h3",{},label));body.append(s);return s};
 const addSelect=(host,key,label,options)=>{const wrap=el("label",{},label),select=el("select",{"data-key":key});for(const [v,t]of options)select.append(el("option",{value:v},t));wrap.append(select);host.append(wrap);return select};
 const page=section("Language & region"),language=addSelect(page,"language","Preferred language",languages),region=addSelect(page,"region","Region",regions.map(v=>[v,v]));
 const englishWrap=el("label",{class:"dxp-check"}),english=el("input",{type:"checkbox","data-key":"englishFirst"});englishWrap.append(english,el("span",{},"Prefer English where supported"));page.append(englishWrap);
 const device=section("Device compatibility"),profile=addSelect(device,"deviceProfile","Device profile",profiles),uaWrap=el("label",{},"User-Agent override (optional)"),ua=el("input",{type:"text","data-key":"userAgent",placeholder:"Leave blank to use browser default"});uaWrap.append(ua);device.append(uaWrap);
 const actions=el("div",{class:"dxp-actions"}),save=el("button",{type:"button",class:"dxp-primary"},"Save settings"),reset=el("button",{type:"button"},"Reset scope");actions.append(save,reset);body.append(actions,el("p",{class:"dxp-note"},"Global defaults apply to newly opened proxied pages. This-window values override them for this target origin. Browser restrictions may prevent changing the native User-Agent or network identity."));
 panel.append(head,tabs,body,status);
 const mount=()=>{(document.body||document.documentElement).append(toggle,panel)};
 if(document.body)mount();else document.addEventListener("DOMContentLoaded",mount,{once:true});
 let scope="global",global={...defaults},sites={};
 const render=()=>{const values=scope==="global"?global:{...global,...(sites[siteKey]||{})};language.value=values.language||"en-US";region.value=values.region||"US";english.checked=values.englishFirst!==false;profile.value=values.deviceProfile||"auto";ua.value=values.userAgent||"";globalTab.setAttribute("aria-pressed",String(scope==="global"));windowTab.setAttribute("aria-pressed",String(scope==="window"));};
 const emit=()=>{const values={...global,...(sites[siteKey]||{})};const message={type:"N3XN_DEXX_WINDOW_SETTINGS",...values,targetOrigin:target,scope:"window"};try{navigator.serviceWorker?.controller?.postMessage(message)}catch(_){}window.dispatchEvent(new CustomEvent("N3XN_DEXX_WINDOW_SETTINGS",{detail:message}));window.__DEXX_SETTINGS__={scope,global:{...global},window:{...(sites[siteKey]||{})},effective:values,target};};
 const load=async()=>{try{global={...defaults,...(await read(GLOBAL_KEY)||{})};sites=await read(WINDOW_KEY)||{};render();emit();status.textContent="Settings loaded · "+siteKey}catch(error){status.textContent="Settings storage unavailable: "+(error.message||error)}};
 const get=()=>({language:language.value||"en-US",region:region.value||"US",englishFirst:english.checked,deviceProfile:profile.value||"auto",userAgent:ua.value.trim().slice(0,512)});
 globalTab.addEventListener("click",()=>{scope="global";render()});windowTab.addEventListener("click",()=>{scope="window";render()});
 save.addEventListener("click",async()=>{const values=get();try{if(scope==="global"){global=values;await write(GLOBAL_KEY,global)}else{sites[siteKey]=values;await write(WINDOW_KEY,sites)}emit();status.textContent="Saved "+(scope==="global"?"global defaults":"this-window overrides")+" · applies to new document requests"}catch(error){status.textContent="Save failed: "+(error.message||error)}});
 reset.addEventListener("click",async()=>{try{if(scope==="global"){global={...defaults};await write(GLOBAL_KEY,global)}else{delete sites[siteKey];await write(WINDOW_KEY,sites)}render();emit();status.textContent="Reset "+scope+" settings"}catch(error){status.textContent="Reset failed: "+(error.message||error)}});
 const open=()=>{panel.classList.toggle("open");if(panel.classList.contains("open"))render()};toggle.addEventListener("click",open);close.addEventListener("click",()=>panel.classList.remove("open"));document.addEventListener("keydown",event=>{if(event.key==="Escape")panel.classList.remove("open")});
 window.addEventListener("message",event=>{if(event.data?.type==="N3XN_DEXX_WINDOW_SETTINGS_REQUEST")emit()});
 window.__DEXX_FETCHPROXY_SETTINGS__={open,close:()=>panel.classList.remove("open"),get:()=>window.__DEXX_SETTINGS__||null,mountInto(host){
  if(!host||!host.appendChild)return false;
  try{
   toggle.remove();
   panel.classList.add("dxp-embedded");
   panel.classList.remove("open");
   panel.style.setProperty("display","block","important");
   panel.style.setProperty("position","relative","important");
   panel.style.setProperty("visibility","visible","important");
   panel.style.setProperty("opacity","1","important");
   panel.style.setProperty("width","100%","important");
   panel.style.setProperty("height","auto","important");
   panel.style.setProperty("max-height","none","important");
   panel.style.setProperty("overflow","visible","important");
   panel.style.setProperty("transform","none","important");
   host.style.setProperty("display","block","important");
   host.style.setProperty("width","100%","important");
   host.style.setProperty("height","auto","important");
   host.style.setProperty("min-height","180px","important");
   host.style.setProperty("overflow","visible","important");
   const style=el("style");
   style.textContent="#dexx-fetchproxy-settings{display:block!important;visibility:visible!important;opacity:1!important;position:relative!important;inset:auto!important;width:100%!important;max-width:none!important;max-height:none!important;height:auto!important;overflow:visible!important;margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:transparent!important;backdrop-filter:none!important;animation:none!important;color:#f2f4f8;font:12px/1.5 ui-monospace,monospace;color-scheme:dark}#dexx-fetchproxy-settings *{box-sizing:border-box}#dexx-fetchproxy-settings .dxp-head{display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid #303846}#dexx-fetchproxy-settings .dxp-brand{font-weight:800;letter-spacing:.08em;color:#ff5268}#dexx-fetchproxy-settings .dxp-sub,#dexx-fetchproxy-settings .dxp-note{color:#9aa6b5;font-size:11px}#dexx-fetchproxy-settings .dxp-close{display:none}#dexx-fetchproxy-settings .dxp-tabs{display:flex;gap:6px;margin:12px 0}#dexx-fetchproxy-settings button,#dexx-fetchproxy-settings select,#dexx-fetchproxy-settings input{font:inherit;color:inherit;background:#151c28;border:1px solid #394455;border-radius:5px;padding:7px}#dexx-fetchproxy-settings button{cursor:pointer}#dexx-fetchproxy-settings button[aria-pressed=true],#dexx-fetchproxy-settings .dxp-primary{border-color:#ff5268;color:#ff8292}#dexx-fetchproxy-settings .dxp-body{display:grid;gap:12px;padding:8px 0}#dexx-fetchproxy-settings .dxp-section{display:grid;gap:8px;padding:10px;border:1px solid #303846;border-radius:6px;margin:0}#dexx-fetchproxy-settings .dxp-section h3{margin:0;color:#ff8292}#dexx-fetchproxy-settings .dxp-section label{display:grid;gap:5px}#dexx-fetchproxy-settings .dxp-check{display:flex!important;align-items:center}#dexx-fetchproxy-settings .dxp-actions{display:flex;gap:8px;flex-wrap:wrap}#dexx-fetchproxy-settings .dxp-status{padding:8px 0;color:#9aa6b5}#dexx-fetchproxy-settings .dxp-note{margin:8px 0;color:#9aa6b5}";
   host.appendChild(style);
   if(panel.parentNode!==host)host.appendChild(panel);
   else host.appendChild(panel);
   panel.dataset.dexxMounted="true";
   return true;
  }catch(error){
   try{status.textContent="Could not mount settings: "+(error.message||error)}catch(_){}
   return false;
  }
  },unmount(){panel.classList.remove("dxp-embedded");if(document.body&&!panel.isConnected)document.body.appendChild(panel);}};load();
})();