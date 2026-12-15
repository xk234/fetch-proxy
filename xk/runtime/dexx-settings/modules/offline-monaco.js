export function render(root,c){
 root.append(c.note("Monaco Editor 0.52.0 uses the same full npm package as n3xn VFS Beta. The service worker serves /monaco/ assets from CacheStorage first and fetches missing files from the pinned package only while online."));
 const section=c.section(root,"Offline Monaco package"),version=c.el("pre",{class:"mono"},"Pinned package: monaco-editor@0.52.0\nCore assets are warmed during service-worker installation when the network is available. Full package caching includes the published package manifest and all listed files.");section.append(version);
 const out=c.el("pre",{class:"mono"},"Full package has not been requested yet.");section.append(out);
 const warm=c.button("Cache full Monaco package offline","primary"),status=c.button("Check cache status");root.append(warm,status);
 const progress=data=>{if(!data)return;const percent=data.total?Math.round((data.completed||0)*100/data.total):0;out.textContent=["Phase: "+(data.phase||"unknown"),"Version: "+(data.version||"0.52.0"),"Files: "+(data.completed||0)+" / "+(data.total||"?"),"Cached: "+(data.cached||0),"Failed: "+(data.failed||0),data.current?"Current: "+data.current:"",data.error?"Error: "+data.error:"",data.phase==="complete"?"Full package is cached and ready for offline use.":percent+"%"].filter(Boolean).join("\n")};
 window.addEventListener("dexx-monaco-progress",e=>progress(e.detail));
 warm.addEventListener("click",()=>{c.post({action:"warm-monaco"});out.textContent="Requested full Monaco package cache. The service worker will report progress here.";});
 status.addEventListener("click",()=>{c.post({action:"monaco-status"});out.textContent="Checking cached package marker…";});
}