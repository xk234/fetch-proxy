/* DexX settings module: read-only inventory of browser-origin and DexX-owned storage. */
(() => {
 const r=window.__DEXX_SETTINGS_MODULES__||(window.__DEXX_SETTINGS_MODULES__={});
 r.siteData={label:"Site Data",render(root,c){
  root.append(c.note("Inspect the active target and storage owned by this FetchProxy origin. Proxy-origin storage is not the same as a website's native storage."));
  const target=c.section(root,"Current target partition");target.append(c.el("div",{class:"dxp-value"},c.target));
  const section=c.section(root,"Storage inventory"),out=c.el("pre",{class:"dxp-data-output"},"Reading storage…");section.append(out);
  const refresh=c.button("Refresh inventory");root.append(refresh);
  const inspect=async()=>{const lines=[];try{lines.push("localStorage keys (proxy origin): "+localStorage.length)}catch(e){lines.push("localStorage unavailable: "+e.message)}try{lines.push("sessionStorage keys (this tab): "+sessionStorage.length)}catch(e){lines.push("sessionStorage unavailable: "+e.message)}
   try{if(indexedDB.databases){const dbs=await indexedDB.databases();lines.push("IndexedDB databases (proxy origin): "+dbs.length);for(const d of dbs)lines.push("  - "+d.name+" · v"+d.version);const names=new Set(dbs.map(d=>d.name));if(names.has("dexx.01")){const db=await new Promise((ok,no)=>{const q=indexedDB.open("dexx.01");q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});try{lines.push("DexX runtime records:");for(const name of db.objectStoreNames){const n=await new Promise((ok,no)=>{const q=db.transaction(name).objectStore(name).count();q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});lines.push("  - "+name+": "+n)}}finally{db.close()}}}else lines.push("IndexedDB listing unsupported")}catch(e){lines.push("IndexedDB inspection unavailable: "+e.message)}
   out.textContent=lines.join("\n");c.setStatus("Storage inventory refreshed");
  };refresh.addEventListener("click",inspect);inspect();
  root.append(c.note("Read-only for now. Destructive cookie/storage controls will be exposed only after their target-origin and session partition boundaries are enforced."));
 }};
})();