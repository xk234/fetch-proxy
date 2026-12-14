(() => {
 const el=id=>document.getElementById(id);let d={};try{d=JSON.parse(el("xk-error-data")?.textContent||"{}");}catch(_){}
 const put=(id,v)=>{if(el(id))el(id).textContent=String(v??"—");};
 put("title",d.title||"UPSTREAM FAILURE");put("status",d.status||502);put("message",d.message||"The request could not be completed.");put("phase",d.phase||"fetch");put("method",d.method||"GET");put("session",d.sessionId||"unbound");put("time",d.timestamp||new Date().toISOString());put("target",d.target||"—");put("request",d.request||"—");put("version",d.version||"XK");
 const trace=["ERROR: "+(d.name||"Error"),"MESSAGE: "+(d.message||"unknown"),"PHASE: "+(d.phase||"fetch"),"STATUS: "+(d.status||502),"TARGET: "+(d.target||""),"REQUEST: "+(d.request||""),"SESSION: "+(d.sessionId||""),"CLIENT: "+(d.clientId||""),"RESULTING CLIENT: "+(d.resultingClientId||""),"MODE: "+(d.requestMode||""),"DESTINATION: "+(d.destination||""),"TIME: "+(d.timestamp||""),"VERSION: "+(d.version||""),"","STACK:",d.stack||"(no stack supplied)"].join("\n");
 el("trace").textContent=trace;el("details-toggle").addEventListener("click",()=>{const n=el("trace"),show=n.hidden;n.hidden=!show;el("details-toggle").textContent=show?"− COLLAPSE TRACE":"＋ EXPAND TRACE";});
 el("copy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(trace);el("copy").textContent="✓ COPIED";}catch(_){el("copy").textContent="COPY BLOCKED";}});
 el("retry").addEventListener("click",()=>location.reload());document.title="XK // "+(d.status||502)+" "+(d.title||"FAILURE");
})();