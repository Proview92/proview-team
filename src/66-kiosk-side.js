/* ===== Kiosk: today's checklist at the side of the names (29 Nov 2026) =====
   To look at only, so nobody has to scan in just to see what is left. Ticking a task still needs your name or QR code. */
function kSideHtml(){ const d=today(); const L=by(tasksOn(d),t=>(t.time||'99:99')+String(S.tasks.indexOf(t)).padStart(5,'0')); if(!L.length)return '';
  const done=L.filter(t=>taskState(t,d)==='done').length;
  const rows=L.map(t=>{ const dn=taskState(t,d)==='done', n=(t.list||[]).length, any=!t.asg||t.asg.mode==='any';
    const sub=[t.time?esc(t.time):'', !dn&&n&&any?tkStepsDone(t,d,'')+' of '+n+' steps':'', !dn&&t.needPh&&!tkPhotosOf(t,d).length?'Photo needed':''].filter(Boolean).join(' · ');
    return `<li class="${dn?'dn':''}"><i>${dn?ic('check'):''}</i><div><b>${esc(t.title||'Task')}</b>${sub?`<small>${sub}</small>`:''}</div></li>` }).join('');
  return `<aside class="kside" aria-label="Today's checklist"><h2>Today's checklist<span>${done} of ${L.length} done</span></h2><ul>${rows}</ul><p>To tick a task, tap your name or scan your QR code.</p></aside>` }
