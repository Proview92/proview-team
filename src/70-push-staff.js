/* ===== Phone alerts for staff (19 Dec 2026) =====
   - Staff Home asks once: "Get a buzz when your rota is ready" (Turn on / Not now).
   - When the owner publishes the rota, the people who got shifts get a phone alert from the team-push function. */
function pushPrompt(){ const m=me(); if(!m||isTop(m)||!liveSite()||!pushCan())return '';
  try{ if(localStorage.getItem('pt-pushno'))return '' }catch(e){}
  if(!PUSH.ready){ pushLoad().then(()=>{ if(PUSH.key&&!PUSH.sub&&typeof render==='function'&&U.page==='home')render() }); return '' }
  if(!PUSH.key||PUSH.sub||(typeof Notification!=='undefined'&&Notification.permission==='denied'))return '';
  if(pushIOS()&&!pushStandalone())return '';
  return `<div class="card pad" style="margin-bottom:14px"><b style="font-size:18px">Get a buzz when your rota is ready</b><div style="margin-top:10px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn pri" data-a="pushOnHome">Turn on</button><button class="btn" data-a="pushNo">Not now</button></div></div>` }
A.pushOnHome=async()=>{ await A.pushOn(); render() };
A.pushNo=()=>{ try{ localStorage.setItem('pt-pushno','1') }catch(e){} render() };
{ const h=V.home; V.home=()=>pushPrompt()+h() }
async function pushPeople(ids,title,body,tag){ if(!liveSite()||!ids.length)return; try{ const h=await syncHdr(); await fetch(CL.cfg.url+'/functions/v1/team-push/api/send',{method:'POST',headers:h,body:JSON.stringify({to:ids,title,body,tag})}) }catch(e){} }
{ const f=A.rotaPublish; A.rotaPublish=function(){ const r=f.apply(this,arguments); try{
    const ws=U.t.rw||wkStart(today()); const dr=wkShifts(ws).filter(s=>!s.pub&&s.pid); const ids=dr.map(s=>s.id), who=uniq(dr.map(s=>s.pid)); let n=0;
    const iv=setInterval(()=>{ n++; const done=ids.length&&ids.every(id=>{ const s=S.shifts.find(x=>x.id===id); return s&&s.pub }); if(done){ clearInterval(iv); pushPeople(who,'Your rota is ready','Your rota for '+fdm(ws)+' to '+fdm(addD(ws,6))+' is ready. Open the app to see your shifts.','rota') } else if(n>120)clearInterval(iv) },500) }catch(e){} return r } }
