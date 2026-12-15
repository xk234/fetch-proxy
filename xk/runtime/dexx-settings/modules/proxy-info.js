/* DexX settings module: current proxy/session diagnostics. */
(() => {
 const r=window.__DEXX_SETTINGS_MODULES__||(window.__DEXX_SETTINGS_MODULES__={});
 r.proxyInfo={label:"Proxy Info",render(root,c){
  const section=c.section(root,"Active proxy session"),dl=c.el("dl",{class:"dxp-info-list"});
  const rows=[["Target URL",c.target],["Target origin",c.siteKey],["FetchProxy origin",location.origin],["Document URL",location.href],["Service worker",navigator.serviceWorker?.controller?"Controlling this document":"No active controller"],["Online",navigator.onLine?"Yes":"No"],["Frame",window.top===window?"Top-level document":"Embedded document"],["User-Agent",navigator.userAgent]];
  for(const [k,v] of rows){dl.append(c.el("dt",{},k),c.el("dd",{},String(v)))}section.append(dl);
  const runtime=c.section(root,"Runtime status"),out=c.el("pre",{class:"dxp-data-output"},"Checking service worker…");runtime.append(out);const refresh=c.button("Refresh diagnostics");root.append(refresh);
  const inspect=async()=>{const lines=[];try{const regs=await navigator.serviceWorker.getRegistrations();lines.push("Registrations: "+regs.length);for(const reg of regs)lines.push("Scope: "+reg.scope+" · active: "+(reg.active?.state||"none"))}catch(e){lines.push("Registration lookup failed: "+e.message)}
   try{const worker=navigator.serviceWorker.controller;if(worker){const version=await new Promise(resolve=>{const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();resolve("No response")},1800);channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data?.version||"Unknown")};worker.postMessage({type:"XK_SW_PING"},[channel.port2])});lines.push("Worker version: "+version)}else lines.push("Worker version: unavailable (no controller)")}catch(e){lines.push("Worker ping failed: "+e.message)}out.textContent=lines.join("\n")};
  refresh.addEventListener("click",inspect);inspect();
 }};
})();