/* DexX F5/FPS overlay renderer. Separate from settings UI and page bootstrap. */
export function createF5Overlay({win=window,doc=document,node,target=""}={}){
 if(!node)throw new TypeError("F5 overlay node is required");
 const key="n3xn_dexx_f5_position_v1";let settings={},fps=0,frames=0,last=win.performance.now(),raf=0,dragState=null;
 const clamp=(x,y)=>{const r=node.getBoundingClientRect();return{x:Math.max(0,Math.min(win.innerWidth-r.width,x)),y:Math.max(0,Math.min(win.innerHeight-r.height,y))}};
 const readPos=()=>{try{return JSON.parse(win.localStorage.getItem(key)||"null")}catch(_){return null}};
 const writePos=p=>{try{win.localStorage.setItem(key,JSON.stringify(p))}catch(_){}};
 const place=()=>{const saved=readPos(),r=node.getBoundingClientRect(),dock=settings.dock||"bottom";const fallback=dock==="top"?{x:12,y:12}:dock==="left"?{x:12,y:win.innerHeight-r.height-12}:dock==="right"?{x:win.innerWidth-r.width-12,y:win.innerHeight-r.height-12}:{x:12,y:win.innerHeight-r.height-12};const p=clamp(Number.isFinite(saved?.x)?saved.x:fallback.x,Number.isFinite(saved?.y)?saved.y:fallback.y);Object.assign(node.style,{left:p.x+"px",top:p.y+"px",right:"auto",bottom:"auto"})};
 const color=(v,f)=>typeof v==="string"&&/^(#[\da-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]{3,20})$/i.test(v.trim())?v.trim():f;
 const alphaColor=(v,a)=>{const h=String(v||"").match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);if(!h)return v;let x=h[1];if(x.length===3)x=x.split("").map(ch=>ch+ch).join("");const n=[0,2,4].map(j=>parseInt(x.slice(j,j+2),16));return "rgba("+n.join(",")+","+Math.max(0,Math.min(100,Number(a)))/100+")"};
 function underlayColor(){const r=node.getBoundingClientRect(),x=Math.max(0,Math.min(win.innerWidth-1,r.left+r.width/2)),y=Math.max(0,Math.min(win.innerHeight-1,r.top+r.height/2)),old=node.style.visibility;node.style.visibility="hidden";let el=doc.elementFromPoint(x,y),result="rgb(0,0,0)";node.style.visibility=old;for(let i=0;el&&i<12;i++,el=el.parentElement){const bg=win.getComputedStyle(el).backgroundColor;if(bg&&bg!=="transparent"&&!/rgba\([^)]*,\s*0\s*\)$/.test(bg)){result=bg;break}}return result}
 function oppositeColor(){const m=underlayColor().match(/[\d.]+/g)||[],rgb=m.slice(0,3).map(Number);if(rgb.length<3)return "#fff";const inverse=rgb.map(v=>255-v),lum=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2],contrast=lum>=Number(settings.contrastThreshold??145)?[17,17,17]:[255,255,255],mix=Math.max(0,Math.min(100,Number(settings.f5OppositeStrength??0)))/100,out=inverse.map((v,i)=>Math.round(v*(1-mix)+contrast[i]*mix));return "rgb("+out.join(",")+")"}
 function render(){
  const s=settings,show=!!(s.extraInfo||s.fps);node.hidden=!show;if(!show){if(raf){win.cancelAnimationFrame(raf);raf=0}return}
  const lines=[];
  if(s.extraInfo){
   if(s.f5ShowHeading!==false)lines.push("F5 · DEXX PAGE INFO");
   if(s.f5Title!==false&&s.f5ShowTitle!==false)lines.push("TITLE "+(doc.title||"(untitled)"));
   if(s.f5Location!==false&&s.f5ShowLocation!==false){const full=String(target),limit=Math.max(12,Math.min(80,Number(s.f5DestinationLimit??28)));lines.push("DESTINATION "+(full.length>limit?full.slice(0,limit-1)+"…":full));node.title=full.length>limit?full:"";}else node.title="";
   if(s.f5Viewport!==false&&s.f5ShowViewport!==false)lines.push("VIEWPORT "+doc.documentElement.clientWidth+" × "+doc.documentElement.clientHeight);
   if(s.f5Network!==false&&s.f5ShowNetwork!==false){const c=win.navigator.connection||win.navigator.mozConnection||win.navigator.webkitConnection,detail=c?[c.effectiveType||"unknown",c.downlink?c.downlink+" Mbps":"",c.rtt?c.rtt+" ms RTT":""].filter(Boolean).join(" · "):"connection info unavailable";lines.push("NETWORK "+(win.navigator.onLine?"online":"offline")+" · "+detail)}
   if(s.f5ShowLanguage!==false)lines.push("LANG / REGION "+(s.language||"auto")+" · "+(s.region||"US"));
   if(s.f5ShowWebRTC!==false)lines.push("WEBRTC "+String(s.webrtc||"block").toUpperCase());
   if(s.f5ShowCloak===true)lines.push("CLOAK PREFERENCE "+(s.cloak?"ON":"OFF"));
  }
  if(s.fps&&s.f5ShowFps!==false)lines.push("FPS "+fps);
  node.textContent=lines.filter(Boolean).join("\n");
  node.style.color=alphaColor((s.f5TextMode||"custom")==="opposite"?oppositeColor():color(s.f5TextColor,"#d9e2ef"),s.f5TextOpacity??100);
  node.style.backgroundColor=alphaColor(color(s.f5Background,"#080b12"),s.f5Opacity??92);
  node.style.opacity="1";
  node.style.fontFamily=s.f5Font==="custom"?(s.f5CustomFont||"system-ui,sans-serif"):(s.f5Font||"system-ui,sans-serif");
  node.style.fontSize=Math.max(8,Math.min(28,Number(s.f5FontSize??11)))+"px";node.style.fontWeight=String(s.f5FontWeight||600);
  node.style.lineHeight=String(Math.max(1,Math.min(2.4,Number(s.f5LineHeight??1.5))));node.style.letterSpacing=Math.max(-1,Math.min(4,Number(s.f5LetterSpacing??0)))+"px";
  node.style.textShadow=s.f5TextShadow===false?"none":(s.f5TextShadowValue||"0 1px 3px #000");
  node.style.borderStyle=s.f5BorderStyle||"solid";node.style.borderColor=color(s.f5BorderColor,"#ff526855");node.style.borderWidth=Math.max(0,Math.min(8,Number(s.f5BorderWidth??1)))+"px";
  const shape=s.f5Shape||"rounded";node.style.borderRadius=shape==="pill"?"999px":shape==="square"?"0":shape==="soft"?"3px":Math.max(0,Math.min(40,Number(s.f5Radius??9)))+"px";
  node.style.padding=Math.max(0,Math.min(32,Number(s.f5Padding??9)))+"px "+Math.max(0,Math.min(40,Number(s.f5PaddingX??12)))+"px";
  node.style.maxWidth=s.f5Fit==="wide"?"min(720px,calc(100vw - 24px))":s.f5Fit==="compact"?"min(280px,calc(100vw - 24px))":"min(440px,calc(100vw - 24px))";
  node.style.maxHeight=Math.max(10,Math.min(90,Number(s.f5MaxHeight??40)))+"vh";node.style.boxShadow=s.f5Shadow===false?"none":(s.f5ShadowValue||"0 6px 24px #0008");
  node.style.backdropFilter=s.f5Blur?"blur("+Math.max(0,Math.min(24,Number(s.f5Blur)))+"px)":"none";node.style.whiteSpace=s.f5Wrap===false?"pre":"pre-wrap";place();
  if(s.fps&&!raf){frames=0;last=win.performance.now();const tick=()=>{if(!settings.fps){raf=0;return}frames++;const now=win.performance.now();if(now-last>=1000){fps=Math.round(frames*1000/(now-last));frames=0;last=now;render()}raf=win.requestAnimationFrame(tick)};raf=win.requestAnimationFrame(tick)}else if(!s.fps&&raf){win.cancelAnimationFrame(raf);raf=0}
 }
 const down=e=>{if(e.button!==0||!e.isPrimary)return;const r=node.getBoundingClientRect();dragState={id:e.pointerId,sx:e.clientX,sy:e.clientY,x:r.left,y:r.top,moved:false};try{node.setPointerCapture(e.pointerId)}catch(_){}};
 const move=e=>{if(!dragState||dragState.id!==e.pointerId)return;const dx=e.clientX-dragState.sx,dy=e.clientY-dragState.sy;if(!dragState.moved&&Math.hypot(dx,dy)<5)return;dragState.moved=true;e.preventDefault();const p=clamp(dragState.x+dx,dragState.y+dy);Object.assign(node.style,{left:p.x+"px",top:p.y+"px",right:"auto",bottom:"auto"});writePos(p)};
 const up=e=>{if(!dragState||dragState.id!==e.pointerId)return;try{node.releasePointerCapture(e.pointerId)}catch(_){}dragState=null};
 node.addEventListener("pointerdown",down);node.addEventListener("pointermove",move);node.addEventListener("pointerup",up);node.addEventListener("pointercancel",up);win.addEventListener("resize",place);
 return{apply(v){settings=v||{};render()},resetPosition(){try{win.localStorage.removeItem(key)}catch(_){}place()},destroy(){if(raf)win.cancelAnimationFrame(raf);node.removeEventListener("pointerdown",down);node.removeEventListener("pointermove",move);node.removeEventListener("pointerup",up);node.removeEventListener("pointercancel",up);win.removeEventListener("resize",place)}};
}
