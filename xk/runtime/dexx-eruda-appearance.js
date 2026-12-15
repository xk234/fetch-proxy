/* Global Eruda launcher/panel styling. Kept outside the settings renderer. */
export function createErudaAppearance(win=window){
 let settings={},root=null,style=null,timer=null;
 const css=()=>{
  if(!root)return;
  const s=settings;
  const n=(v,d,min,max)=>Math.max(min,Math.min(max,Number(v??d)));
  const panelAlpha=Math.round(n(s.transparency,96,20,100)*2.55).toString(16).padStart(2,"0");
  const panelHex=String(s.panelBackground||"#070b13").match(/^#([0-9a-f]{6})$/i);
  const panelColor=panelHex?"#"+panelHex[1]+panelAlpha:"rgba(7,11,19,"+(n(s.transparency,96,20,100)/100)+")";
  const panelBlur=n(s.blur,12,0,24);
  const next=s.enabled===false?"":`
   /* Preserve Eruda's native launcher geometry and drag implementation. */
   .eruda-entry-btn{opacity:${n(s.opacity,100,20,100)/100}!important;background:${s.background||"#101827"}!important;border-color:${s.borderColor||"#344b6a"}!important;box-shadow:${s.shadow===false?"none":"0 5px 20px #0009,0 0 0 1px #258bff22"}!important}
   .eruda-entry-btn .icon-tool{color:${s.iconColor||"#258bff"}!important;fill:${s.iconColor||"#258bff"}!important;filter:${(s.iconColor||"#258bff").toLowerCase()==="#258bff"?"brightness(0) saturate(100%) invert(47%) sepia(96%) saturate(2462%) hue-rotate(198deg) brightness(103%) contrast(102%)":"none"}!important}
   /* Paint only; Eruda owns panel visibility, position, and dimensions. */
   /* Keep the full-viewport root clear; style only the visible dev-tools panel. */
   .eruda-container{background:transparent!important;backdrop-filter:none!important;--n3xn-eruda-accent:${s.accent||"#258bff"}!important;--n3xn-eruda-blue:${s.accent||"#258bff"}!important}
   .eruda-container ._dev-tools{background:${panelColor}!important;backdrop-filter:blur(${panelBlur}px)!important;-webkit-backdrop-filter:blur(${panelBlur}px)!important}
   .eruda-container .eruda-tab .active,.eruda-container .eruda-tab .active:after{border-color:${s.accent||"#258bff"}!important;color:${s.accent||"#258bff"}!important}
  `;
  // Avoid replacing the style text node unless settings actually changed.
  // This also makes repeated apply() calls harmless.
  if(style.textContent!==next)style.textContent=next;
 };
 function attach(){
  const eruda=win.eruda;
  const outer=eruda?._$el?.get?.(0);
  if(!outer)return false;
  root=outer.shadowRoot||outer;
  if(!root)return false;
  if(!style||!style.isConnected){
   style=root.querySelector("[data-dexx-eruda-appearance]");
   if(!style){
    style=win.document.createElement("style");
    style.dataset.dexxErudaAppearance="1";
    root.appendChild(style);
   }
  }
  css();
  return true;
 }
 function apply(value={}){
  settings={...settings,...(value||{})};
  return attach();
 }
 const onSettings=e=>apply(e.detail||{});
 win.addEventListener("N3XN_DEXX_ERUDA_UI_SETTINGS",onSettings);
 // Eruda's root may not exist at module evaluation time. Poll briefly, then
 // stop; do not observe the entire Eruda subtree (that caused a self-triggering
 // MutationObserver loop when the stylesheet text was rewritten).
 if(!attach()){
  let attempts=0;
  timer=win.setInterval(()=>{
   attempts++;
   if(attach()||attempts>=40){
    win.clearInterval(timer);
    timer=null;
   }
  },250);
 }
 return{
  apply,
  destroy(){
   win.removeEventListener("N3XN_DEXX_ERUDA_UI_SETTINGS",onSettings);
   if(timer)win.clearInterval(timer);
   style?.remove();
   style=null;
   root=null;
  }
 };
}
