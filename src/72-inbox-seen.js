/* Inbox: a payslip leaves the inbox once its owner has looked at it (3 Dec 2026).
   Before, it stayed counted for 45 days however many times it was opened.
   What has been seen is kept on the person's own record, so it follows them across devices. */
function paySeenMark(ids){ const m=me(); if(!m||!ids||!ids.length)return; const mine=new Set(S.payslips.filter(d=>d.pid===m.id).map(d=>d.id)); const cur=new Set(m.seenPay||[]); let ch=false; ids.forEach(i=>{ if(mine.has(i)&&!cur.has(i)){cur.add(i);ch=true} }); if(!ch)return; m.seenPay=[...cur].filter(i=>mine.has(i)).slice(-80); commit() }
(function(){ const ii=inboxItems; inboxItems=function(){ const m=me(); const seen=new Set((m&&m.seenPay)||[]); return ii().filter(it=>it.t!=='pay'||!seen.has(it.id)) };
  const g=A.go; A.go=function(d){ if(d&&d.k==='mypay'){ const m=me(); if(m)paySeenMark(S.payslips.filter(x=>x.pid===m.id).map(x=>x.id)) } return g.apply(this,arguments) };
  const dl=A.dlDoc; A.dlDoc=function(d){ try{ paySeenMark([d.id]); render() }catch(e){} return dl.apply(this,arguments) } })();

/* the Tablet login has no time off page (6 Dec 2026) */
{ const _vt=V.timeoff; V.timeoff=()=>isTablet(me())?`<div class="card">${empty('Not for this login','The Tablet login does not take time off.')}</div>`:_vt() }
