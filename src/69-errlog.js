/* ===== Fault log (30 Nov 2026) =====
   When the app hits a fault on someone's device, it tells the server: what went wrong, on which screen, in which version.
   Nobody has to report it or send a screenshot. Only live businesses report; nothing typed into the app is included. */
const ERRLOG={n:0,last:0,seen:{}};
const ERR_IGNORE=/^Script error\.?$|ResizeObserver loop|AbortError|The user aborted|Load failed$|NetworkError when attempting|Failed to fetch$/i;   // browser noise and being offline: not faults in the app
function errSend(kind,msg,stack){ try{ if(typeof liveSite!=='function'||!liveSite())return; msg=String(msg||'').replace(/\s+/g,' ').trim().slice(0,400); if(!msg||ERR_IGNORE.test(msg))return;
    const now=Date.now(), key=kind+'|'+msg; if(ERRLOG.seen[key]&&now-ERRLOG.seen[key]<3600000)return;       // the same fault: once an hour per device
    if(ERRLOG.n>=20||now-ERRLOG.last<5000)return;                                                         // and never a flood
    ERRLOG.seen[key]=now; ERRLOG.n++; ERRLOG.last=now; let m=null; try{ m=me() }catch(e){}
    syncPost('api/err',{kind,msg,stack:String(stack||'').slice(0,2000),page:String(U.page||'')+(U.kiosk?' (kiosk)':'')+(typeof PN!=='undefined'&&PN&&PN.title?' > '+String(PN.title).slice(0,30):''),build:typeof BUILD==='string'?BUILD:'',ua:navigator.userAgent.slice(0,250),screen:innerWidth+'x'+innerHeight,pid:m?m.id:''}) }catch(e){} }
window.addEventListener('error',e=>{ if(!e||!e.message)return; errSend('error',e.message+(e.lineno?' (line '+e.lineno+':'+e.colno+')':''),e.error&&e.error.stack) });
window.addEventListener('unhandledrejection',e=>{ const r=e&&e.reason; errSend('promise',(r&&r.message)||String(r),r&&r.stack) });
/* the server refusing or failing a request is a fault too (not: wrong PIN, signed out, licence, someone else saved first) */
(function(){ const _p=syncPost; syncPost=async function(path,body){ const r=await _p.apply(this,arguments); try{ if(path!=='api/err'&&r&&(r.s>=500||r.s===400||r.s===404))errSend('server',path+' answered '+r.s+(r.j&&r.j.error?' ('+String(r.j.error).slice(0,120)+')':''),'') }catch(e){} return r } })();
