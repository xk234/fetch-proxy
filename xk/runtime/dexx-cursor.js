/* Animated, resizable custom cursor layer. */
export function createDexXCursor({win=window,doc=document}={}){
 const style=doc.createElement("style");style.dataset.dexxCursor="1";const image=doc.createElement("img");image.alt="";image.setAttribute("aria-hidden","true");image.draggable=false;
 Object.assign(image.style,{position:"fixed",left:"0",top:"0",width:"32px",height:"32px",pointerEvents:"none",zIndex:"2147483647",display:"none",transform:"translate(0,0)",transformOrigin:"top left"});
 (doc.head||doc.documentElement).append(style);(doc.body||doc.documentElement).append(image);let config={},active=false,loaded=false;
 const move=e=>{if(!active||e.pointerType==="touch")return;image.style.left=(e.clientX-Number(config.hotspotX||0))+"px";image.style.top=(e.clientY-Number(config.hotspotY||0))+"px"};
 const show=()=>{if(active&&loaded){image.style.display="block";style.textContent="html,body,body *{cursor:none!important}"}};
 const hide=()=>{image.style.display="none";style.textContent=""};
 image.addEventListener("load",()=>{loaded=true;show()});image.addEventListener("error",()=>{loaded=false;hide()});
 win.addEventListener("pointermove",move,{passive:true});win.addEventListener("pointerdown",move,{passive:true});
 function apply(value={}){config=value||{};const url=String(config.url||"").trim();if(!config.enabled||!url){active=false;hide();image.removeAttribute("src");return}
  if(!/^(https?:|data:image\/|blob:)/i.test(url)){active=false;hide();return}
  active=true;loaded=false;const size=Math.max(8,Math.min(128,Number(config.size??32)));image.style.width=size+"px";image.style.height=size+"px";image.style.opacity=String(Math.max(.1,Math.min(1,Number(config.opacity??100)/100)));image.style.transform="rotate("+Math.max(-180,Math.min(180,Number(config.rotation||0)))+"deg)";image.style.mixBlendMode=config.blend||"normal";image.src=url;if(image.complete&&image.naturalWidth){loaded=true;show()}else hide()
 }
 return{apply,destroy(){hide();win.removeEventListener("pointermove",move);win.removeEventListener("pointerdown",move);image.remove();style.remove()}};
}
