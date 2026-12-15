export function render(root,c){
 root.append(c.note("Storage is scoped to this FetchProxy origin. This is not the same as the proxied website's native storage, and this panel does not clear unrelated browser data."));
 const target=c.section(root,"Current destination");target.append(c.el("pre",{class:"mono"},c.target));
 const section=c.section(root,"Storage inventory"),out=c.el("pre",{class:"mono"},"Reading storage inventory…");section.append(out);
 const refresh=c.button("Refresh inventory");root.append(refresh);
 const inspect=async()=>{const lines=[];try{lines.push("localStorage keys (FetchProxy origin): "+localStorage.length)}catch(e){lines.push("localStorage: "+e.message)}try{lines.push("sessionStorage keys: "+sessionStorage.length)}catch(e){lines.push("sessionStorage: "+e.message)}try{if(indexedDB.databases){const dbs=await indexedDB.databases();lines.push("IndexedDB databases: "+dbs.length);for(const db of dbs)lines.push("  "+db.name+" · v"+db.version)}else lines.push("IndexedDB list unsupported")}catch(e){lines.push("IndexedDB: "+e.message)}try{const keys=await caches.keys();lines.push("CacheStorage caches: "+keys.length);for(const key of keys)lines.push("  "+key)}catch(e){lines.push("CacheStorage: "+e.message)}out.textContent=lines.join("\n");c.status("Storage inventory refreshed")};
 refresh.addEventListener("click",inspect);inspect();
 root.append(c.note("Use Offline & Monaco to populate the full editor cache. Cookie and site-data deletion is intentionally not exposed until per-target storage partitioning is implemented."));
}