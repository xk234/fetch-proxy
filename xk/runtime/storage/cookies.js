/* Script-visible cookie jar, partitioned by target origin. Network Set-Cookie requires a credential-aware proxy transport. */
(() => {
  const X = window.__XK_PROXY__;
  if (!X || window.__XK_STORAGE_COOKIES__) return;
  window.__XK_STORAGE_COOKIES__ = true;
  const key = "__xk_cookie_jar__:" + X.origin;
  const backing = window.localStorage;
  const read = () => { try { return JSON.parse(backing.getItem(key) || "{}"); } catch (_) { return {}; } };
  const write = jar => { try { backing.setItem(key, JSON.stringify(jar)); } catch (e) { console.warn("[XK cookies] Could not persist cookie jar", e); } };
  const visible = () => Object.entries(read()).filter(([,c]) => !c.expires || c.expires > Date.now()).map(([name,c])=>name+"="+c.value).join("; ");
  const set = value => {
    const parts=String(value).split(";"), first=parts.shift(), at=first.indexOf("=");
    if(at<1)return;
    const name=first.slice(0,at).trim(), val=first.slice(at+1).trim(), jar=read(), item={value:val};
    for(const attr of parts){const [raw,v]=attr.trim().split("=");const a=raw.toLowerCase();if(a==="max-age"){const seconds=Number(v);if(Number.isFinite(seconds))item.expires=Date.now()+seconds*1000;}else if(a==="expires"){const time=Date.parse(v);if(Number.isFinite(time))item.expires=time;}else if(a==="path")item.path=v||"/";else if(a==="samesite")item.sameSite=v;}
    if(item.expires && item.expires<=Date.now()) delete jar[name]; else jar[name]=item;
    write(jar);
  };
  const descriptor=Object.getOwnPropertyDescriptor(Document.prototype,"cookie");
  try {
    Object.defineProperty(Document.prototype,"cookie",{
      configurable:true, enumerable:true,
      get(){return visible();},
      set(value){set(value);}
    });
    window.__XK_NATIVE_COOKIE_DESCRIPTOR__ = !!descriptor;
  } catch(error) { console.warn("[XK cookies] document.cookie virtualization unavailable",error); }
})();