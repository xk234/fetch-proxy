/* Target normalization and route dispatch. */
(() => {
 const X=self.XKSW,USER=/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i;
 const safeDecode=value=>{try{return decodeURIComponent(value);}catch(_){return value;}};
 const normalizeTarget=rawValue=>{
  let raw=String(rawValue||"").trim();if(!raw)throw new Error("Missing target URL.");raw=raw.replace(/\^/g,".");
  if(/^\/\//.test(raw))raw="https:"+raw;if(!/^[a-z][a-z0-9+.-]*:/i.test(raw))raw="https://"+raw;
  const target=new URL(raw);if(!["http:","https:"].includes(target.protocol))throw new Error("This static fetch transport currently supports HTTP and HTTPS targets only.");
  if(target.username||target.password)throw new Error("Credentials are not allowed in target URLs.");target.hash="";return target.href;
 };
 const githubUserTarget=(owner,path="")=>{
  owner=safeDecode(owner||"");if(!USER.test(owner))throw new Error("Invalid GitHub Pages username.");
  const rawPath=String(path||""),trailingSlash=rawPath.endsWith("/");
  const clean=rawPath.split("/").filter(Boolean).map(safeDecode).join("/");
  return "https://"+owner.toLowerCase()+".github.io/"+clean+(clean&&trailingSlash?"/":"");
 };
 const normalizeDecodedTarget=value=>{
  let decoded=String(value||"").trim().replaceAll("^",".");if(!decoded)throw new Error("Decoded target is empty.");
  const lower=decoded.toLowerCase();
  if(lower.startsWith("https://")||lower.startsWith("http://")){const u=new URL(decoded);if(!u.hostname.includes(".")&&USER.test(u.hostname))return normalizeTarget("https://"+u.hostname+".github.io"+u.pathname+u.search);}
  else{const candidate=decoded.startsWith("//")?decoded.slice(2):decoded,host=candidate.split("/")[0];if(host&&!host.includes(".")&&USER.test(host))return normalizeTarget(githubUserTarget(host,candidate.split("/").slice(1).join("/")));}
  return normalizeTarget(decoded);
 };
 const decodePayload=(pathname,prefix)=>{const raw=pathname.slice(prefix.length).replace(/\/$/,"");if(!raw)throw new Error("Missing route target.");return X.decodeRouteLayers(raw);};
 X.parseTargetRoute=url=>{
  const path=url.pathname;
  if(path.startsWith("/:u/")){const pieces=path.slice(4).split("/"),owner=pieces.shift();return{target:normalizeTarget(githubUserTarget(owner,pieces.join("/"))),kind:"user-pages"};}
  if(path.startsWith("/:x/"))return{target:normalizeDecodedTarget(decodePayload(path,"/:x/")),kind:"dexx-codec"};
  if(path.startsWith("/:xc/"))return{target:normalizeDecodedTarget(decodePayload(path,"/:xc/")),kind:"legacy-codec"};
  if(path.startsWith("/: /"))return{target:normalizeDecodedTarget(decodePayload(path,"/: /")),kind:"url"};
  if(path.startsWith("/: /".replace(" ","")))return{target:normalizeDecodedTarget(decodePayload(path,"/:/")),kind:"url"};
  return null;
 };
 X.normalizeTarget=normalizeTarget;
})();