/* Durable state: default target plus browsing-context-scoped sticky targets. */
(() => {
 const X=self.XKSW;
 X.openDB=()=>new Promise((resolve,reject)=>{const r=indexedDB.open(X.DB_NAME,X.DB_VERSION);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(X.DB_STORE))r.result.createObjectStore(X.DB_STORE);};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 X.getState=async key=>{const db=await X.openDB();try{return await new Promise((resolve,reject)=>{const r=db.transaction(X.DB_STORE).objectStore(X.DB_STORE).get(key);r.onsuccess=()=>resolve(r.result??null);r.onerror=()=>reject(r.error);});}finally{db.close();}};
 X.setState=async(key,value)=>{const db=await X.openDB();try{await new Promise((resolve,reject)=>{const tx=db.transaction(X.DB_STORE,"readwrite");tx.objectStore(X.DB_STORE).put(value,key);tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error);});}finally{db.close();}};
 X.getStickyTarget=async()=>X.getState("target");X.setStickyTarget=async target=>X.setState("target",target);
 X.clientTargetKey=clientId=>"client-target:"+String(clientId||"");
 X.getClientStickyTarget=async clientId=>{
  if(!clientId)return null;const r=await X.getState(X.clientTargetKey(clientId));if(!r||typeof r.target!=="string")return null;
  if(Date.now()-Number(r.updatedAt||0)>2592000000){await X.setState(X.clientTargetKey(clientId),null);return null;}return r.target;
 };
 X.setClientStickyTarget=async(clientId,target)=>{if(clientId)await X.setState(X.clientTargetKey(clientId),{target,updatedAt:Date.now()});};
 X.setStickyTargetForEvent=async(event,target)=>{await X.setStickyTarget(target);const id=event?.resultingClientId||event?.clientId||"";if(id)await X.setClientStickyTarget(id,target);};
 X.resolveStickyTarget=async event=>{
  const next=event?.resultingClientId||"",source=event?.clientId||"";let target=next?await X.getClientStickyTarget(next):null;
  if(!target&&source){target=await X.getClientStickyTarget(source);if(target&&next&&next!==source)await X.setClientStickyTarget(next,target);}
  if(!target)target=await X.getStickyTarget();if(target&&next)await X.setClientStickyTarget(next,target);return target;
 };
 X.clearStickyTarget=async()=>{
  await X.setStickyTarget(null);const db=await X.openDB();
  try{await new Promise((resolve,reject)=>{const tx=db.transaction(X.DB_STORE,"readwrite"),store=tx.objectStore(X.DB_STORE),r=store.openKeyCursor();r.onsuccess=()=>{const c=r.result;if(!c)return;const key=String(c.key);if(key.startsWith("client-target:")||key.startsWith("client-session:")||key.startsWith("session:"))c.delete();c.continue();};tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error);});}finally{db.close();}
 };
 X.setWindowSettings=async(clientId,s)=>{if(!clientId||!s)return;await X.setState("window-settings:"+clientId,{language:s.language,region:s.region,englishFirst:s.englishFirst!==false,deviceProfile:s.deviceProfile||"auto",userAgent:typeof s.userAgent==="string"?s.userAgent.slice(0,512):"",targetOrigin:typeof s.targetOrigin==="string"?s.targetOrigin.slice(0,512):"",scope:s.scope==="global"?"global":"window",updatedAt:Date.now()});};
 X.getWindowSettings=async clientId=>{if(!clientId)return null;const s=await X.getState("window-settings:"+clientId);return !s||Date.now()-Number(s.updatedAt||0)>1800000?null:s;};
})();