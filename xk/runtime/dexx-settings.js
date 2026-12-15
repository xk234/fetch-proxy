/* DexX FetchProxy modular settings host. Individual panels register in /modules/. */
(() => {
 if(window.__DEXX_FETCHPROXY_SETTINGS__)return;
 const GLOBAL_KEY="n3xn_dexx_window_defaults_v1",WINDOW_KEY="n3xn_dexx_site_window_settings_v1";
 const defaults={language:"en-US",region:"US",englishFirst:true,deviceProfile:"auto",userAgent:""};
 const target=(()=>{try{const m=document.querySelector('meta[name="xk-proxy-target"]');return new URL(m?.content||window.__XK_PROXY__?.target||location.href).href}catch(_){return location.href}})();
 const siteKey=(()=>{try{return new URL(target).origin.toLowerCase()}catch(_){return location.origin}})();
 const read=async key=>{try{return JSON.parse(localStorage.getItem(key)||"null")}catch(_){return null}};
 const write=async(key,value)=>localStorage.setItem(key,JSON.stringify(value));
 const el=(tag,attrs={},value)=>{const n=document.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k==="class")n.className=v;else n.setAttribute(k,String(v))}if(value!==undefined)n.textContent=String(value);return n};
 const button=(label,cls="")=>el("button",{type:"button",class:cls},label);
 const panel=el("section",{id:"dexx-fetchproxy-settings","aria-label":"DexX FetchProxy settings"}),toggle=button("D");
 toggle.id="dexx-fetchproxy-settings-toggle";toggle.setAttribute("aria-label","Open DexX FetchProxy settings");
 const head=el("header",{class:"dxp-head"}),brand=el("div");
 brand.append(el("div",{class:"dxp-brand"},"DEXX FETCHPROXY"),el("div",{class:"dxp-sub"},"MODULAR WINDOW / GLOBAL CONFIGURATION"));
 const close=button("×","dxp-close");close.setAttribute("aria-label","Close settings");head.append(brand,close);
 const tabs=el("nav",{class:"dxp-tabs","aria-label":"DexX settings sections"}),content=el("div",{class:"dxp-content"}),status=el("div",{class:"dxp-status",role:"status"},"Loading settings…");
 panel.append(head,tabs,content,status);
 const mount=()=>{(document.body||document.documentElement).append(toggle,panel)};
 if(document.body)mount();else document.addEventListener("DOMContentLoaded",mount,{once:true});
 let scope="global",global={...defaults},sites={},active="window";
 const ctx={
  defaults,GLOBAL_KEY,WINDOW_KEY,target,siteKey,read,write,
  get scope(){return scope},set scope(v){scope=v==="window"?"window":"global"},
  get global(){return global},set global(v){global=v},
  get sites(){return sites},set sites(v){sites=v},
  setStatus(v){status.textContent=v},
  el,button,
  section(root,label){const s=el("section",{class:"dxp-section"});s.append(el("h3",{},label));root.append(s);return s},
  note(value){return el("p",{class:"dxp-note"},value)},
  select(root,label,options){const wrap=el("label",{},label),input=el("select");for(const[v,t]of options)input.append(el("option",{value:v},t));wrap.append(input);root.append(wrap);return input},
  input(root,label,placeholder){const wrap=el("label",{},label),input=el("input",{type:"text",placeholder});wrap.append(input);root.append(wrap);return input},
  checkbox(root,label){const wrap=el("label",{class:"dxp-check"}),input=el("input",{type:"checkbox"});wrap.append(input,el("span",{},label));root.append(wrap);return input},
  emit(){const values={...global,...(sites[siteKey]||{})};const message={type:"N3XN_DEXX_WINDOW_SETTINGS",...values,targetOrigin:siteKey,scope:"window"};try{navigator.serviceWorker?.controller?.postMessage(message)}catch(_){}window.dispatchEvent(new CustomEvent("N3XN_DEXX_WINDOW_SETTINGS",{detail:message}));window.__DEXX_SETTINGS__={scope,global:{...global},window:{...(sites[siteKey]||{})},effective:values,target}}
 };
 const registry=window.__DEXX_SETTINGS_MODULES__||{};
 const ids=["window","siteData","proxyInfo"].filter(id=>registry[id]&&typeof registry[id].render==="function");
 const labels={window:"Window Settings",siteData:"Site Data",proxyInfo:"Proxy Info"};
 const render=id=>{active=id;content.replaceChildren();const root=el("div",{class:"dxp-module"});content.append(root);try{registry[id].render(root,ctx)}catch(e){root.append(el("pre",{class:"dxp-data-output"},"Settings module error: "+(e.message||e)))}for(const tab of tabs.children)tab.setAttribute("aria-pressed",String(tab.dataset.module===id))};
 for(const id of ids){const tab=button(labels[id]);tab.dataset.module=id;tab.addEventListener("click",()=>render(id));tabs.append(tab)}
 const load=async()=>{try{global={...defaults,...(await read(GLOBAL_KEY)||{})};sites=await read(WINDOW_KEY)||{};ctx.emit();status.textContent="Settings loaded · "+siteKey;if(ids.length)render(ids.includes("window")?"window":ids[0]);else content.textContent="No settings modules loaded."}catch(e){status.textContent="Settings storage unavailable: "+(e.message||e)}};
 const open=()=>{panel.classList.toggle("open");if(panel.classList.contains("open")&&ids.includes(active))render(active)};
 toggle.addEventListener("click",open);close.addEventListener("click",()=>panel.classList.remove("open"));document.addEventListener("keydown",e=>{if(e.key==="Escape")panel.classList.remove("open")});
 window.addEventListener("message",e=>{if(e.data?.type==="N3XN_DEXX_WINDOW_SETTINGS_REQUEST")ctx.emit()});
 window.__DEXX_FETCHPROXY_SETTINGS__={
  open,close:()=>panel.classList.remove("open"),get:()=>window.__DEXX_SETTINGS__||null,
  mountInto(host){if(!host||!host.appendChild)return false;try{
   toggle.remove();panel.classList.add("dxp-embedded");panel.classList.remove("open");
   panel.style.cssText="display:block!important;position:relative!important;visibility:visible!important;opacity:1!important;width:100%!important;height:auto!important;max-height:none!important;overflow:visible!important;transform:none!important";
   host.style.cssText="display:block!important;width:100%!important;height:auto!important;min-height:180px!important;overflow:visible!important;box-sizing:border-box";
   const style=el("style");style.textContent="#dexx-fetchproxy-settings{display:block!important;visibility:visible!important;opacity:1!important;position:relative!important;inset:auto!important;width:100%!important;max-width:none!important;max-height:none!important;height:auto!important;overflow:visible!important;margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:transparent!important;color:#f2f4f8;font:12px/1.5 ui-monospace,monospace;color-scheme:dark}#dexx-fetchproxy-settings *{box-sizing:border-box}#dexx-fetchproxy-settings .dxp-head{display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid #303846}#dexx-fetchproxy-settings .dxp-brand{font-weight:800;letter-spacing:.08em;color:#ff5268}#dexx-fetchproxy-settings .dxp-sub,#dexx-fetchproxy-settings .dxp-note{color:#9aa6b5;font-size:11px}#dexx-fetchproxy-settings .dxp-close{display:none}#dexx-fetchproxy-settings .dxp-tabs,#dexx-fetchproxy-settings .dxp-scope-tabs{display:flex;gap:6px;margin:12px 0;flex-wrap:wrap}#dexx-fetchproxy-settings button,#dexx-fetchproxy-settings select,#dexx-fetchproxy-settings input{font:inherit;color:inherit;background:#151c28;border:1px solid #394455;border-radius:5px;padding:7px}#dexx-fetchproxy-settings button{cursor:pointer}#dexx-fetchproxy-settings button[aria-pressed=true],#dexx-fetchproxy-settings .dxp-primary{border-color:#ff5268;color:#ff8292}#dexx-fetchproxy-settings .dxp-module{display:grid;gap:12px;padding:8px 0}#dexx-fetchproxy-settings .dxp-section{display:grid;gap:8px;padding:10px;border:1px solid #303846;border-radius:6px;margin:0}#dexx-fetchproxy-settings .dxp-section h3{margin:0;color:#ff8292}#dexx-fetchproxy-settings .dxp-section label{display:grid;gap:5px}#dexx-fetchproxy-settings .dxp-check{display:flex!important;align-items:center}#dexx-fetchproxy-settings .dxp-actions{display:flex;gap:8px;flex-wrap:wrap}#dexx-fetchproxy-settings .dxp-status{padding:8px 0;color:#9aa6b5}#dexx-fetchproxy-settings .dxp-note{margin:8px 0;color:#9aa6b5}#dexx-fetchproxy-settings .dxp-data-output{white-space:pre-wrap;overflow-wrap:anywhere;max-height:360px;overflow:auto;background:#0b111b;border:1px solid #303846;border-radius:5px;padding:10px;color:#c6cfda;font:11px/1.6 ui-monospace,monospace}#dexx-fetchproxy-settings .dxp-info-list{display:grid;grid-template-columns:minmax(100px,.7fr) minmax(0,1.5fr);gap:6px 12px;margin:0}#dexx-fetchproxy-settings .dxp-info-list dt{color:#9aa6b5}#dexx-fetchproxy-settings .dxp-info-list dd{margin:0;overflow-wrap:anywhere;color:#e2e7ee}#dexx-fetchproxy-settings .dxp-value{overflow-wrap:anywhere;color:#e2e7ee}";
   host.appendChild(style);host.appendChild(panel);panel.dataset.dexxMounted="true";return true
  }catch(e){status.textContent="Could not mount settings: "+(e.message||e);return false}},
  unmount(){panel.classList.remove("dxp-embedded");if(document.body&&!panel.isConnected)document.body.appendChild(panel)}
 };
 load();
})();