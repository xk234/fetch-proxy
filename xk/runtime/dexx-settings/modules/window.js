/* DexX settings module: language, region, device profile and per-window overrides. */
(() => {
 const r=window.__DEXX_SETTINGS_MODULES__||(window.__DEXX_SETTINGS_MODULES__={});
 r.window={label:"Window Settings",render(root,c){
  const scopes=c.el("div",{class:"dxp-scope-tabs"}),g=c.button("Global defaults"),w=c.button("This window");scopes.append(g,w);root.append(scopes);
  const languages=[["en-US","English (United States)"],["en-GB","English (United Kingdom)"],["en-CA","English (Canada)"],["es-ES","Spanish"],["fr-FR","French"],["de-DE","German"],["pt-BR","Portuguese"],["ja-JP","Japanese"],["ko-KR","Korean"],["zh-CN","Chinese (Simplified)"],["auto","Browser default"]];
  const profiles=[["auto","Auto-detect"],["chromebook","Chromebook"],["laptop","Laptop"],["pc","PC / desktop"],["phone","Phone"],["tablet","Tablet"],["windows","Windows desktop"]];
  const page=c.section(root,"Language & region"),lang=c.select(page,"Preferred language",languages),region=c.select(page,"Region",["US","GB","CA","AU","NZ","IE","IN","MX","BR","FR","DE","ES","JP","KR","TW","CN","NL","SE","NO","SG"].map(x=>[x,x])),english=c.checkbox(page,"Prefer English where supported");
  const dev=c.section(root,"Device compatibility"),profile=c.select(dev,"Device profile",profiles),ua=c.input(dev,"User-Agent override","Leave blank to use browser default");
  const actions=c.el("div",{class:"dxp-actions"}),save=c.button("Save settings","dxp-primary"),reset=c.button("Reset scope");actions.append(save,reset);root.append(actions);
  root.append(c.note("Global defaults are used for newly opened proxied documents. This-window values override them for this target origin. Native browser identity and some headers cannot be changed by page JavaScript."));
  const values=()=>c.scope==="global"?c.global:{...c.global,...(c.sites[c.siteKey]||{})};
  const render=()=>{const v=values();lang.value=v.language||"en-US";region.value=v.region||"US";english.checked=v.englishFirst!==false;profile.value=v.deviceProfile||"auto";ua.value=v.userAgent||"";g.setAttribute("aria-pressed",String(c.scope==="global"));w.setAttribute("aria-pressed",String(c.scope==="window"));};
  g.addEventListener("click",()=>{c.scope="global";render()});w.addEventListener("click",()=>{c.scope="window";render()});
  save.addEventListener("click",async()=>{const v={language:lang.value||"en-US",region:region.value||"US",englishFirst:english.checked,deviceProfile:profile.value||"auto",userAgent:ua.value.trim().slice(0,512)};try{if(c.scope==="global"){c.global=v;await c.write(c.GLOBAL_KEY,v)}else{c.sites[c.siteKey]=v;await c.write(c.WINDOW_KEY,c.sites)}c.emit();c.setStatus("Saved "+c.scope+" settings · applies to new document requests")}catch(e){c.setStatus("Save failed: "+e.message)}});
  reset.addEventListener("click",async()=>{try{if(c.scope==="global"){c.global={...c.defaults};await c.write(c.GLOBAL_KEY,c.global)}else{delete c.sites[c.siteKey];await c.write(c.WINDOW_KEY,c.sites)}render();c.emit();c.setStatus("Reset "+c.scope+" settings")}catch(e){c.setStatus("Reset failed: "+e.message)}});
  render();
 }};
})();