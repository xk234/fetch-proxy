/* Global Eruda launcher/panel styling. Never override Eruda's geometry or drag handlers. */
export function createErudaAppearance(win=window){
 let settings={},root=null,style=null,timer=null;
 const css=()=>{if(!root)return;const s=settings,n=(v,d,min,max)=>Math.max(min,Math.min(max,Number(v??d))),safe=(v,d)=>/^#[0-9a-f]{3,8}$/i.test(String(v||""))?v:d;
 const alpha=Math.round(n(s.transparency,96,20,100)*2.55).toString(16).padStart(2,"0"),hex=safe(s.panelBackground,"#070b13").slice(1,7),panel="#"+hex+alpha,accent=safe(s.accent,"#258bff"),icon=safe(s.iconColor,"#258bff"),bg=safe(s.background,"#101827"),border=safe(s.borderColor,"#344b6a");
 const next=s.enabled===false?"":`
 .eruda-entry-btn{z-index:2147483647!important;opacity:${n(s.opacity,100,0,100)/100}!important;background:${bg}!important;border: ${n(s.borderWidth,1,0,6)}px solid ${border}!important;border-radius:${n(s.radius,14,0,30)}px!important;box-shadow:${s.shadow===false?"none":"0 5px 20px #0009"}!important}
 .eruda-entry-btn svg,.eruda-entry-btn svg *,.eruda-entry-btn .icon-tool,.eruda-entry-btn [class*="icon"]{color:${icon}!important;fill:${icon}!important;stroke:${icon}!important}
 .eruda-entry-btn img{filter:brightness(0) saturate(100%)}
 .eruda-container{z-index:2147483647!important;background:transparent!important;backdrop-filter:none!important;--n3xn-eruda-accent:${accent}!important;--n3xn-eruda-blue:${accent}!important}
 .eruda-container ._dev-tools{z-index:2147483647!important;background:${panel}!important;backdrop-filter:blur(${n(s.blur,12,0,24)}px)!important;-webkit-backdrop-filter:blur(${n(s.blur,12,0,24)}px)!important}
 .eruda-container .eruda-tab .active,.eruda-container .eruda-tab .active:after{border-color:${accent}!important;color:${accent}!important}
 `;
 if(style.textContent!==next)style.textContent=next};
 function attach(){const outer=win.eruda?._$el?.get?.(0);if(!outer)return false;try{outer.style.setProperty("z-index","2147483647","important")}catch(_){}root=outer.shadowRoot||outer;if(!root)return false;if(!style||!style.isConnected){style=root.querySelector("[data-dexx-eruda-appearance]");if(!style){style=win.document.createElement("style");style.dataset.dexxErudaAppearance="1";root.appendChild(style)}}css();return true}
 function apply(value={}){settings={...settings,...(value||{})};return attach()}
 const onSettings=e=>apply(e.detail||{});win.addEventListener("N3XN_DEXX_ERUDA_UI_SETTINGS",onSettings);
 if(!attach()){let attempts=0;timer=win.setInterval(()=>{if(attach()||++attempts>=40){win.clearInterval(timer);timer=null}},250)}
 return{apply,destroy(){win.removeEventListener("N3XN_DEXX_ERUDA_UI_SETTINGS",onSettings);if(timer)win.clearInterval(timer);style?.remove();style=null;root=null}};
}