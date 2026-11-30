/* ===== Phone notifications and the daily checklist summary (30 Nov 2026) =====
   The owner wanted to hear how the day's checklists went without opening the app.
   - Settings > Tracking: a time for the summary, and a switch for notifications on this phone.
   - At that time a manager-level device that has the app open (the kiosk tablet, usually) works out the summary
     and hands it to the server, which sends it once to the phones of the owner and admins.
   - On an iPhone, notifications only work when the app has been added to the Home Screen and opened from there. */
const PUSH={key:null,sub:null,ready:false,busy:false,tried:{}};
const pushCan=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const pushIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const pushStandalone=()=>{ try{ return window.navigator.standalone===true||matchMedia('(display-mode: standalone)').matches }catch(e){ return false } };
const pushB64=s=>{ s=String(s).replace(/-/g,'+').replace(/_/g,'/'); s+='='.repeat((4-s.length%4)%4); const b=atob(s), a=new Uint8Array(b.length); for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i); return a };
async function pushReg(){ return navigator.serviceWorker.register('sw.js') }
async function pushLoad(){ if(!liveSite())return; try{ if(PUSH.key===null){ const j=await syncFetch('api/pushkey'); PUSH.key=(j&&j.key)||'' }  /* syncFetch hands back the answer already read */ }catch(e){ PUSH.key=PUSH.key||'' }
  try{ if(pushCan()){ const reg=await navigator.serviceWorker.getRegistration(); PUSH.sub=reg?await reg.pushManager.getSubscription():null } }catch(e){ PUSH.sub=null }
  PUSH.ready=true; const el=$('#pushrow'); if(el)el.outerHTML=pushRow() }
function pushRow(){ let h='';
  if(!liveSite())h='<small class="mut">Available once the business is online.</small>';
  else if(!PUSH.ready)h='<small class="mut">Checking…</small>';
  else if(!PUSH.key)h='<small class="mut">Coming soon: notifications are not switched on for this business yet.</small>';
  else if(!pushCan())h=pushIOS()&&!pushStandalone()?'<small class="mut">On iPhone: tap Share, then Add to Home Screen. Open the app from there and turn this on.</small>':'<small class="mut">This browser cannot show notifications.</small>';
  else if(Notification.permission==='denied')h='<small class="mut">Notifications are blocked for this app in the phone\'s settings.</small>';
  else if(PUSH.sub)h=`<span class="chip green">On for this device</span><button class="btn sm" data-a="pushTest">Send a test</button><button class="btn sm" data-a="pushOff">Turn off</button>`;
  else h=`<button class="btn pri" data-a="pushOn" ${PUSH.busy?'disabled':''}>${ic('bell')}Turn on for this device</button>`;
  return `<div id="pushrow" class="pushrow">${h}</div>` }
A.pushOn=async()=>{ if(PUSH.busy||!PUSH.key||!pushCan())return; PUSH.busy=true;
  try{ const perm=await Notification.requestPermission(); if(perm!=='granted'){ toast('Notifications were not allowed.'); return }
    const reg=await pushReg(); await navigator.serviceWorker.ready;
    const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushB64(PUSH.key)});
    const r=await syncPost('api/pushsub',{sub:sub.toJSON()});
    if(r.s===200){ PUSH.sub=sub; toast('Notifications are on for this device.') } else { try{ await sub.unsubscribe() }catch(e){} toast('Could not turn notifications on. Try again.') } }
  catch(e){ toast('Could not turn notifications on.') }
  finally{ PUSH.busy=false; const el=$('#pushrow'); if(el)el.outerHTML=pushRow() } };
A.pushOff=async()=>{ const s=PUSH.sub; if(!s)return; try{ await syncPost('api/pushsub',{off:s.endpoint}); await s.unsubscribe() }catch(e){} PUSH.sub=null; const el=$('#pushrow'); if(el)el.outerHTML=pushRow(); toast('Notifications are off for this device.') };
A.pushTest=async()=>{ const r=await syncPost('api/pushtest',{}); toast(r.s===200&&r.j.n>0?'Test sent. It should arrive in a few seconds.':'The test could not be sent.') };
/* the settings card */
function pushCard(){ const tt=S.tt; if(liveSite()&&!PUSH.ready)setTimeout(pushLoad,0);
  return `<div class="tg"><div class="tx"><b>Daily checklist summary</b><small>One notification after closing. Leave empty for none.</small></div><input type="time" data-bind="tt.sumAt" data-rr="0" value="${esc(tt.sumAt||'')}" aria-label="Time of the daily summary" style="width:130px"></div><div class="tg"><div class="tx"><b>Notifications on this device</b><small>Each owner or admin turns it on, on their own phone.</small></div></div>${pushRow()}` }
/* the summary itself: counts, then the names of what was missed */
function sumText(d){ const L=S.tasks.filter(t=>taskOccurs(t,d)); const st=t=>{ try{ return taskState(t,d) }catch(e){ return 'todo' } };
  const miss=L.filter(t=>st(t)!=='done').map(t=>String(t.title||'Task').slice(0,40)); const dv=(S.deliv||[]).filter(x=>x.d===d).length;
  /* short points with a dot between them, so it reads at a glance on a phone (30 Nov 2026). No line breaks: the server joins lines. */
  let body=L.length?`${L.length-miss.length} of ${L.length} checklists done`+(miss.length?' · Not done: '+miss.slice(0,4).join(', ')+(miss.length>4?' and '+(miss.length-4)+' more':''):' · Nothing missed'):'No checklists were due';
  if(dv)body+=' · '+plural(dv,'delivery problem')+' logged';
  return {title:(S.org.name||'Checklist')+': '+(d===today()?"today's":"yesterday's")+' checklist',body} }
/* which day is due: today once the time has passed; yesterday if it was missed (tablet asleep, say) */
function sumDue(now){ const at=S.tt&&S.tt.sumAt; if(!at||!/^\d\d:\d\d$/.test(at))return ''; const n=now||new Date(); const hm=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0'); const t=today(), y=addD(t,-1);
  if(hm>=at)return (S.sumSent||'')<t?t:''; return S.sumSent&&S.sumSent<y?y:'' }
async function pushTick(){ try{ if(!liveSite()||(typeof gateUp==='function'&&gateUp()))return; const m=me(); if(!m||!(isAdmin(m)||m.role==='manager'))return;
    const d=sumDue(); if(!d)return; if(PUSH.tried[d]&&Date.now()-PUSH.tried[d]<600000)return; PUSH.tried[d]=Date.now();
    const s=sumText(d); await syncPost('api/daily',{day:d,title:s.title,body:s.body}) }catch(e){} }
setInterval(pushTick,60000); setTimeout(pushTick,15000);
