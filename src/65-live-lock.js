/* ===== A live business never gets made-up data (29 Nov 2026) =====
   "Load test data", "Reset to starting setup" and "Start with my own team" are for trying the app in a browser on its own.
   On a live, signed-in business they are not shown, and do nothing if reached another way: they would mix made-up records into real ones or wipe real ones. */
const liveSite=()=>{ try{ return typeof SYNC!=='undefined'&&!!SYNC.on }catch(e){ return false } };
/* Proview's own demo business (its id ends in "demo") keeps "Load test data", for showing the app to new operators */
const demoSite=()=>{ try{ return liveSite()&&typeof CL!=='undefined'&&!!CL.site&&/(^|-)demo$/.test(String(CL.site.id||'')) }catch(e){ return false } };
['demoLoad','resetDemo','clearAll'].forEach(k=>{ const f=A[k]; if(typeof f==='function')A[k]=function(){ if(liveSite()&&!(k==='demoLoad'&&demoSite())){ toast('Not available on a live business.'); return } return f.apply(this,arguments) } });
