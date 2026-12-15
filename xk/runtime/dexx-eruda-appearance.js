/* Global Eruda launcher/panel styling. Kept outside the settings renderer. */
export function createErudaAppearance(win=window){
 let settings={},root=null,style=null,observer=null;
 const css=()=>{const s=settings;if(!root)return;
  if(!style){style=win.document.createElement("style");style.dataset.dexxErudaAppearance="1";root.appendChild(style)}
  const n=(v,d,min,max)=>Math.max(min,Math.min(max,Number(v??d)));
  const panelAlpha=Math.round(n(s.transparency,96,20,100)*2.55).toString(16).padStart(2,"0");
  style.textContent=s.enabled===false?"":`
   /* Keep Eruda's native entry-button geometry and drag implementation intact.
      Only paint properties are customized here. */
   .eruda-entry-btn{opacity:${n(s.opacity,100,20,100)/100}!important;background:${s.background||"#101827"}!important;border-color:${s.borderColor||"#344b6a"}!important;box-shadow:${s.shadow===false?"none":"0 5px 20px #0009,0 0 0 1px #258bff22"}!important}
   .eruda-entry-btn .icon-tool{color:${s.iconColor||"#258bff"}!important;fill:${s.iconColor||"#258bff"}!important;filter:${(s.iconColor||"#258bff").toLowerCase()==="#258bff"?"brightness(0) saturate(100%) invert(47%) sepia(96%) saturate(2462%) hue-rotate(198deg) brightness(103%) contrast(102%)":"none"}!important}
   /* Panel paint only: do not override Eruda's positioning or sizing internals. */
   .eruda-container{background:${(s.panelBackground||"#070b13")+panelAlpha}!important;backdrop-filter:blur(${n(s.blur,12,0,24)}px)!important;--n3xn-eruda-accent:${s.accent||"#258bff"}!important;--n3xn-eruda-blue:${s.accent||"#258bff"}!important}
   .eruda-container .eruda-tab .active,.eruda-container .eruda-tab .active:after{border-color:${s.accent||"#258bff"}!important;color:${s.accent||"#258bff"}!important}
  `;
 };
 function attach(){const eruda=win.eruda;if(!eruda)return false;const outer=eruda._$el?.get?.(0);if(!outer)return false;root=outer.shadowRoot||outer;if(!root)return false;css();return true}
 function apply(value={}){settings={...settings,...(value||{})};if(!attach())return false;css();return true}
 const onSettings=e=>apply(e.detail||{});
 win.addEventListener("N3XN_DEXX_ERUDA_UI_SETTINGS",onSettings);
 const timer=win.setInterval(()=>{if(attach()){win.clearInterval(timer);observer=new win.MutationObserver(()=>css());observer.observe(root,{childList:true,subtree:true})}},250);
 return{apply,destroy(){win.removeEventListener("N3XN_DEXX_ERUDA_UI_SETTINGS",onSettings);if(observer)observer.disconnect();style?.remove();win.clearInterval(timer)}};
}
