/* ===== Kiosk: today's checklist at the side of the names (29 Nov 2026) =====
   To look at only, so nobody has to scan in just to see what is left. Ticking a task still needs your name or QR code. */
function kSideHtml(){ const d=today(); const L=by(tasksOn(d),t=>(t.time||'99:99')+String(S.tasks.indexOf(t)).padStart(5,'0')); if(!L.length)return '';
  const done=L.filter(t=>taskState(t,d)==='done').length;
  const rows=L.map(t=>{ const dn=taskState(t,d)==='done', n=(t.list||[]).length, any=!t.asg||t.asg.mode==='any';
    const sub=[t.time?esc(t.time):'', !dn&&n&&any?tkStepsDone(t,d,'')+' of '+n+' steps':'', !dn&&t.needPh&&!tkPhotosOf(t,d).length?'Photo needed':''].filter(Boolean).join(' · ');
    return `<li class="${dn?'dn':''}"><i>${dn?ic('check'):''}</i><div><b>${esc(t.title||'Task')}</b>${sub?`<small>${sub}</small>`:''}</div></li>` }).join('');
  return `<aside class="kside ${U.kNext&&Date.now()-U.kNext<30000?'pick':''}" data-a="kSide" role="button" tabindex="0" aria-label="Today's checklist. Tap to tick tasks"><h2>Today's checklist<span>${done} of ${L.length} done</span></h2><ul>${rows}</ul><p>${U.kNext&&Date.now()-U.kNext<30000?'<b>Now tap your name.</b>':'Tap here to tick a task, then your name and PIN.'}</p></aside>` }
/* tapping the side checklist: the next person to tap their name (and PIN) or scan their QR code lands straight on the checklist */
A.kSide=()=>{ if(!U.kiosk||U.kq)return; U.kNext=Date.now(); renderKiosk(); toast('Tap your name, then your PIN, to tick tasks.'); clearTimeout(A.kSide.t); A.kSide.t=setTimeout(()=>{ if(U.kNext&&Date.now()-U.kNext>=29000){ U.kNext=0; if(U.kiosk&&!U.kq)renderKiosk() } },30500) };
(function(){ const _rk=renderKiosk; renderKiosk=function(){ const q=U.kq; if(q&&q.pid&&q.step==='act'&&U.kNext){ const fresh=Date.now()-U.kNext<60000; U.kNext=0; if(fresh){ q.step='tasks'; U.kForce=true; setTimeout(()=>{ if(U.kq===q&&q.step==='tasks')kClose(K_IDLE) },0) } } return _rk.apply(this,arguments) } })();

