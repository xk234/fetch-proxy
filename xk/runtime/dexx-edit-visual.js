/* DexX Visual Editor engine.
 * Edits the isolated visual snapshot, keeps bounded transactional history,
 * highlights dense DOM without layout changes, reorders nodes without transforms,
 * and stores image annotations as ordinary transparent PNG overlays.
 */
export function createVisualEditor({visual,win=window,onChange=()=>{},onStatus=()=>{},isProtected=()=>false}={}){
 if(!visual)throw new TypeError("Visual editor requires a visual surface");
 const doc=visual.ownerDocument,root=visual.getRootNode?.();
 let selected=null,hovered=null,drawMode=false,drawColor="#39ff14",drawWidth=4,drawing=null,drag=null,suppressClick=false,highlightEnabled=true,dragEnabled=true,highlightStrength=16;
 let history=[],index=-1,historyBytes=0,inputTimer=0,destroyed=false;
 const MAX_STATES=40,MAX_BYTES=10*1024*1024;
 const accent=()=>{try{return win.getComputedStyle(visual).getPropertyValue("--n3xn-eruda-accent").trim()||"#39ff14"}catch(_){return"#39ff14"}};
 const blend=()=>{const a=accent();return "color-mix(in srgb, "+a+" 18%, transparent)"};
 const eligible=node=>!!node&&node.nodeType===1&&node!==visual&&visual.contains(node)&&!isProtected(node)&&!node.matches("[data-ep-overlay],[data-ep-drawing-layer],.ep-ui");
 const elementAt=(x,y)=>{let n=null;try{n=root?.elementFromPoint?.(x,y)||doc.elementFromPoint(x,y)}catch(_){}if(n&&n.nodeType!==1)n=n.parentElement;if(n&&visual.contains(n))return n;let best=null,bestArea=Infinity;for(const candidate of visual.querySelectorAll("*")){if(!eligible(candidate))continue;const r=candidate.getBoundingClientRect();if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom){const area=Math.max(1,r.width*r.height);if(area<bestArea){best=candidate;bestArea=area}}}return best};
 const clearMark=(node,attr)=>{if(!node)return;const old=node.getAttribute(attr);if(old!==null){if(old==="")node.removeAttribute(attr);else node.setAttribute(attr,old)}};
 function paintMarks(){
  visual.querySelectorAll("[data-ep-hover],[data-ep-selected]").forEach(n=>{n.removeAttribute("data-ep-hover");n.removeAttribute("data-ep-selected")});
  if(highlightEnabled&&hovered&&eligible(hovered))hovered.setAttribute("data-ep-hover","");
  if(highlightEnabled&&selected&&eligible(selected))selected.setAttribute("data-ep-selected","");
 }
 function select(node){if(!eligible(node))return false;selected=node;paintMarks();onStatus("Selected <"+node.localName+"> · drag to reorder · Alt+Backspace/Delete to remove.");return true}
 function clearSelection(){selected=null;paintMarks()}
 const selectedElement=()=>selected&&eligible(selected)?selected:null;
 function snapshot(){const clone=visual.cloneNode(true);clone.querySelectorAll("[data-ep-hover],[data-ep-selected]").forEach(n=>{n.removeAttribute("data-ep-hover");n.removeAttribute("data-ep-selected")});return clone.innerHTML}
 function commit(label="Change"){
  if(destroyed)return;const html=snapshot();if(index>=0&&history[index]===html)return;
  history=history.slice(0,index+1);historyBytes=history.reduce((n,x)=>n+x.length*2,0);
  const size=html.length*2;
  if(size>MAX_BYTES){onStatus("This page snapshot is too large for full undo history; use Export HTML before continuing.");onChange(html,label);return}
  while(history.length>=MAX_STATES||historyBytes+size>MAX_BYTES){if(history.length<=1)break;historyBytes-=history.shift().length*2;index--}
  history.push(html);historyBytes+=size;index=history.length-1;onChange(html,label);
 }
 function restore(next,kind){if(next<0||next>=history.length)return false;index=next;visual.innerHTML=history[index];selected=null;hovered=null;paintMarks();onChange(history[index],kind);onStatus(kind+" · "+(index+1)+"/"+history.length);return true}
 function undo(){return restore(index-1,"Undo")}
 function redo(){return restore(index+1,"Redo")}
 function scheduleCommit(){win.clearTimeout(inputTimer);inputTimer=win.setTimeout(()=>commit("Text edit"),350)}
 function safeTarget(target){let node=target?.nodeType===1?target:target?.parentElement;while(node&&node!==visual&&!eligible(node))node=node.parentElement;return node&&node!==visual?node:null}
 function removeSelected(){const node=selectedElement();if(!node)return false;const parent=node.parentElement;node.remove();selected=null;paintMarks();commit("Delete element");if(parent&&parent!==visual)select(parent);return true}
 function moveNode(node,before){if(!eligible(node)||!before||node===before||node.contains(before))return false;const parent=before.parentNode;if(!parent||!visual.contains(parent))return false;parent.insertBefore(node,before);select(node);commit("Move element");return true}
 function onPointerMove(e){
  if(drawing){const r=drawing.canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;const ctx=drawing.ctx;ctx.lineTo(x,y);ctx.stroke();e.preventDefault();return}
  if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.started&&Math.hypot(dx,dy)<5)return;if(!drag.started){drag.started=true;try{visual.setPointerCapture(e.pointerId)}catch(_){}}const target=safeTarget(elementAt(e.clientX,e.clientY));if(!target||target===drag.node||drag.node.contains(target))return;const r=target.getBoundingClientRect(),before=e.clientY<r.top+r.height/2?target:target.nextSibling;if(before!==drag.node&&before!==drag.node.nextSibling)target.parentNode.insertBefore(drag.node,before);paintMarks();e.preventDefault();return}
  const next=safeTarget(elementAt(e.clientX,e.clientY));if(next!==hovered){hovered=next;paintMarks()}
 }
 function finishDrag(){if(!drag)return;const changed=drag.started;drag.node.removeAttribute("data-ep-dragging");drag=null;if(changed){suppressClick=true;commit("Reorder elements")}}
 function onPointerUp(e){if(drawing){const d=drawing;drawing=null;try{d.canvas.releasePointerCapture?.(e.pointerId)}catch(_){}suppressClick=e.type!=="pointercancel";if(e.type==="pointercancel"){d.canvas.remove();onStatus("Image annotation cancelled.");return}const overlay=doc.createElement("img");overlay.alt="";overlay.src=d.canvas.toDataURL("image/png");overlay.dataset.epDrawingLayer="1";overlay.style.cssText="position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none;max-width:none";d.wrapper.appendChild(overlay);d.canvas.remove();commit("Image annotation");onStatus("Image drawing saved as an editable transparent overlay.");return}finishDrag()}
 function startDrawing(image,e){
  if(!image||image.localName!=="img")return false;
  let wrapper=image.parentElement?.matches("[data-ep-drawing-wrapper]")?image.parentElement:null;
  if(!wrapper){wrapper=doc.createElement("span");wrapper.dataset.epDrawingWrapper="1";wrapper.style.cssText="position:relative;display:inline-block;max-width:100%;vertical-align:middle";image.before(wrapper);wrapper.appendChild(image)}
  const rect=image.getBoundingClientRect();if(!rect.width||!rect.height)return false;
  const canvas=doc.createElement("canvas");canvas.dataset.epDrawingCanvas="1";canvas.width=Math.max(1,Math.round(rect.width*(win.devicePixelRatio||1)));canvas.height=Math.max(1,Math.round(rect.height*(win.devicePixelRatio||1)));
  canvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:crosshair;z-index:2;max-width:none";
  wrapper.style.width=rect.width+"px";wrapper.style.height=rect.height+"px";wrapper.appendChild(canvas);
  const ctx=canvas.getContext("2d");ctx.scale(canvas.width/rect.width,canvas.height/rect.height);ctx.strokeStyle=drawColor;ctx.lineWidth=drawWidth;ctx.lineCap="round";ctx.lineJoin="round";
  const p=canvas.getBoundingClientRect();ctx.beginPath();ctx.moveTo(e.clientX-p.left,e.clientY-p.top);ctx.stroke();
  drawing={canvas,ctx,wrapper};canvas.setPointerCapture?.(e.pointerId);return true;
 }
 const onClick=e=>{
  if(suppressClick){suppressClick=false;e.preventDefault();e.stopPropagation();return}
  if(drawMode){e.preventDefault();e.stopPropagation();return}
  if(e.altKey){const target=safeTarget(e.target);if(target){e.preventDefault();e.stopPropagation();select(target);removeSelected()}return}
  const target=safeTarget(e.target);if(target){select(target);if(!editable())e.preventDefault()}
 };
 function editable(){return visual.getAttribute("contenteditable")==="true"}
 const onInput=()=>{if(editable())scheduleCommit()};
 const onKeyDown=e=>{
  const mod=e.ctrlKey||e.metaKey;
  if(mod&&e.key.toLowerCase()==="z"){e.preventDefault();e.stopPropagation();if(e.shiftKey)redo();else undo();return}
  if((e.altKey&&e.key.toLowerCase()==="r")||(e.getModifierState?.("Fn")&&e.key.toLowerCase()==="r")){e.preventDefault();e.stopPropagation();redo();return}
  if(((e.altKey&&(e.key==="Backspace"||e.key==="Delete"))||(!editable()&&(e.key==="Backspace"||e.key==="Delete")))&&selectedElement()){e.preventDefault();e.stopPropagation();removeSelected()}
 };
 const onPointerDown=e=>{
  if(e.button!==0)return;
  if(drawMode){const target=safeTarget(e.target);if(target?.localName==="img"){e.preventDefault();e.stopPropagation();if(startDrawing(target,e))suppressClick=true;else onStatus("Could not start drawing on that image.")}return;}
  const node=selectedElement();if(!dragEnabled)return;if(editable()&&!e.altKey)return;if(!node||!node.contains(e.target)&&node!==e.target)return;
  drag={node,x:e.clientX,y:e.clientY,started:false};node.setAttribute("data-ep-dragging","");
 };
 visual.addEventListener("pointermove",onPointerMove,true);visual.addEventListener("pointerdown",onPointerDown,true);visual.addEventListener("pointerup",onPointerUp,true);visual.addEventListener("pointercancel",onPointerUp,true);
 visual.addEventListener("click",onClick,true);visual.addEventListener("input",onInput,true);visual.addEventListener("keydown",onKeyDown,true);
 const style=doc.createElement("style");style.dataset.epVisualEngine="1";style.textContent=`
 .ep-visual [data-ep-hover]{outline:1px solid color-mix(in srgb,var(--n3xn-eruda-accent,#39ff14) 45%,transparent)!important;outline-offset:-1px;background-color:color-mix(in srgb,var(--n3xn-eruda-accent,#39ff14) 5%,transparent)!important}
 .ep-visual [data-ep-selected]{outline:2px solid color-mix(in srgb,var(--n3xn-eruda-accent,#39ff14) 82%,white 18%)!important;outline-offset:-2px;box-shadow:0 0 0 3px color-mix(in srgb,var(--n3xn-eruda-accent,#39ff14) var(--ep-selection-strength,16%),transparent)!important}
 .ep-visual [data-ep-dragging]{opacity:.68!important;outline:2px dashed var(--n3xn-eruda-accent,#39ff14)!important}
 .ep-visual [data-ep-drawing-wrapper]{position:relative;display:inline-block;max-width:100%}
 `;const styleRoot=root&&root.nodeType===11?root:(doc.head||doc.documentElement);styleRoot.appendChild(style);
 const onExternalChange=()=>paintMarks();const observer=win.MutationObserver?new win.MutationObserver(onExternalChange):null;observer?.observe(visual,{childList:true,subtree:true});
 commit("Initial visual snapshot");
 return{
  select,clearSelection,selectedElement,removeSelected,undo,redo,commit,
  setDrawMode(value){drawMode=!!value;onStatus(drawMode?"Draw mode: select an image, then draw over it.":"Draw mode disabled.")},
  setDrawColor(value){drawColor=value},setDrawWidth(value){drawWidth=Math.max(1,Math.min(32,Number(value)||4))},
  setHighlightEnabled(value){highlightEnabled=!!value;paintMarks()},setDragEnabled(value){dragEnabled=!!value},setHighlightStrength(value){highlightStrength=Math.max(0,Math.min(50,Number(value)||0));visual.style.setProperty("--ep-selection-strength",highlightStrength+"%")},
  setHTML(html){visual.innerHTML=html;selected=null;history=[];historyBytes=0;index=-1;commit("Load visual snapshot")},
  syncHTML(html,label="Applied changes"){visual.innerHTML=html;selected=null;paintMarks();commit(label)},
  getHTML:snapshot,
  destroy(){destroyed=true;win.clearTimeout(inputTimer);observer?.disconnect();visual.removeEventListener("pointermove",onPointerMove,true);visual.removeEventListener("pointerdown",onPointerDown,true);visual.removeEventListener("pointerup",onPointerUp,true);visual.removeEventListener("pointercancel",onPointerUp,true);visual.removeEventListener("click",onClick,true);visual.removeEventListener("input",onInput,true);visual.removeEventListener("keydown",onKeyDown,true);style.remove();if(drawing?.canvas?.isConnected)drawing.canvas.remove()}
 };
}
