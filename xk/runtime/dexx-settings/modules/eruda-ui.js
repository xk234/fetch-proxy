/* Global Eruda launcher and panel appearance controls. */
export function render(root,c){
 const scope=c.section(root,"Global Eruda appearance");
 const enabled=c.checkbox(scope,"Apply custom Eruda appearance");
 const height=c.range(scope,"Eruda panel height (% viewport)",35,95);
 const transparency=c.range(scope,"Panel transparency (%)",20,100);
 const button=c.section(root,"Eruda floating button");
 const size=c.range(button,"Button size (px)",28,88),opacity=c.range(button,"Button opacity (%)",20,100);
 const radius=c.range(button,"Button corner radius (px)",0,44),offset=c.range(button,"Screen edge offset (px)",0,48);
 const background=c.input(button,"Button background","color"),icon=c.input(button,"Icon tint (blue by default)","color"),border=c.input(button,"Button border color","color");
 const borderWidth=c.range(button,"Border width (px)",0,6),shadow=c.checkbox(button,"Enable button shadow"),remember=c.checkbox(button,"Remember dragged button position");
 const position=c.select(button,"Default button position",[["bottom-right","Bottom right"],["bottom-left","Bottom left"],["top-right","Top right"],["top-left","Top left"]]);
 const panel=c.section(root,"Panel styling");
 const panelBackground=c.input(panel,"Panel background","color"),accent=c.input(panel,"Accent color","color"),blur=c.range(panel,"Panel background blur (px)",0,24);
 const controls=[enabled,height,transparency,opacity,background,icon,border,shadow,panelBackground,accent,blur];
 const current=()=>({...c.defaults,...c.global});
 function load(){const v=current(),e=v.erudaButton||{};enabled.checked=e.enabled!==false;height.value=e.height??70;transparency.value=e.transparency??96;opacity.value=e.opacity??100;background.value=e.background||"#101827";icon.value=e.iconColor||"#258bff";border.value=e.borderColor||"#344b6a";shadow.checked=e.shadow!==false;panelBackground.value=e.panelBackground||"#070b13";accent.value=e.accent||"#258bff";blur.value=e.blur??12;
 for(const el of controls)if(el.type==="range"){const out=el.parentElement?.querySelector("output");if(out)out.textContent=el.value+(el===height||el===transparency||el===opacity?"%":"")}}
 const actions=c.el("div",{class:"actions"}),save=c.button("Save global Eruda appearance","primary"),reset=c.button("Reset Eruda appearance");actions.append(save,reset);root.append(actions);
 save.addEventListener("click",()=>{c.global={...c.global,erudaButton:{enabled:enabled.checked,height:Number(height.value),transparency:Number(transparency.value),opacity:Number(opacity.value),background:background.value,iconColor:icon.value,borderColor:border.value,shadow:shadow.checked,panelBackground:panelBackground.value,accent:accent.value,blur:Number(blur.value)}};c.write(c.GLOBAL_KEY,c.global);c.post({action:"apply",settings:c.effective(),targetOrigin:new URL(c.target).origin,scope:"window"});c.status("Saved global Eruda appearance")});
 reset.addEventListener("click",()=>{const next={...c.global};delete next.erudaButton;c.global=next;c.write(c.GLOBAL_KEY,next);load();c.post({action:"apply",settings:c.effective(),targetOrigin:new URL(c.target).origin,scope:"window"});c.status("Reset global Eruda appearance")});
 root.append(c.note("These preferences are global defaults. Site-specific F5 settings do not override the Eruda launcher appearance."));
 load();
}
