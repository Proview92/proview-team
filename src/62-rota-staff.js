/* ===== Rota for staff: reference only (28 Nov 2026) =====
   A staff login that has "Rota" ticked used to get the manager's rota: auto-generate, publish, add shift, downloads.
   Staff now get a plain view of the published rota for the whole team, gathered by group or role, their own row highlighted. Nothing can be changed.
   Managers, admins and the owner keep the full rota. The server refuses staff changes too. */
const rotaCan=()=>{ const m=me(); return !!m&&isMgr(m)&&feat(m,'rota') };
{ const _r=V.rota; V.rota=()=>rotaCan()?_r():rotaStaff() }
function rotaStaff(){ const m=me(), ws=U.t.rw||wkStart(today()), days=weekDays(ws);
  const seen=s=>s.pub||s.date<today(); const shs=S.shifts.filter(s=>s.date>=ws&&s.date<=addD(ws,6)&&seen(s));
  const has=new Set(shs.map(s=>s.pid)); const ppl=rgSort(S.people.filter(p=>!p.archived&&!p.noTrack&&(onRota(p)||has.has(p.id))));
  const head=`<tr><th class="stk">Team</th>${days.map(d=>`<th class="${d===today()?'tod':''}">${DN[dow(d)]} ${pd(d).getDate()}</th>`).join('')}<th class="r">Week</th></tr>`;
  const cell=(d,l,p)=>{ const lv=p&&leaveOn(p.id,d,true); return `<td class="${d===today()?'tod':''}">${l.map(s=>`<span class="shift ro ${s.pid?'':'open'}">${shRng(s)}${(()=>{ const x=shActName(s); return x?`<small>${esc(x)}</small>`:'' })()}</span>`).join('')}${lv&&lv.st!=='pending'?'<span class="chip purple" style="margin-bottom:3px">Leave</span>':''}</td>` };
  const rows=ppl.map((p,ix)=>{ const l=sortSh(shs.filter(s=>s.pid===p.id)); return rgHead(p,ix?ppl[ix-1]:null,9,ppl)+`<tr class="${p.id===m.id?'rme':''}"><td class="stk"><div class="who">${av(p,'sm')}<div><b>${esc(p.name)}${p.id===m.id?' (you)':''}</b></div></div></td>${days.map(d=>cell(d,l.filter(s=>s.date===d),p)).join('')}<td class="r num"><b>${l.length?(l.some(x=>!x.ne)?fd(sum(l,shMin)):plural(l.length,'shift')):''}</b></td></tr>` }).join('');
  const opens=sortSh(shs.filter(s=>!s.pid)); const openRow=opens.length?`<tr class="orow"><td class="stk"><div class="who"><div><b>Open shifts</b><small>Nobody assigned yet</small></div></div></td>${days.map(d=>cell(d,opens.filter(s=>s.date===d),null)).join('')}<td></td></tr>`:'';
  const none=!shs.length;
  return `<div class="bar rbar1">${dnav(fdm(ws)+' – '+fdy(addD(ws,6)),'rwPrev','rwNext')}${ws===wkStart(today())?'':'<button class="btn" data-a="rwToday">This week</button>'}</div>
  ${none?`<div class="card">${empty('No rota published for this week yet','It shows here as soon as your manager publishes it.')}</div>`:`<div class="card tw" id="rost"><table class="t rota rost"><thead>${head}</thead><tbody>${rows}${openRow}</tbody></table></div><p class="mut" style="margin-top:10px">This is the published rota, for reference. To change a shift, speak to your manager.</p>`}` }
/* the manager-only buttons do nothing for staff, even if one is reached another way */
['rotaAuto','rotaAutoTog','rotaRules','coverEdit','coverDel','shiftNew','shiftEdit','shiftDel','rotaMore','rotaMoreGo','rotaCopy','rotaClear','rotaPublish','rotaCsv','rotaCsvGo','rotaHtmlGo'].forEach(k=>{ const f=A[k]; if(typeof f==='function')A[k]=function(){ if(!rotaCan()){ toast('Only a manager can change the rota.'); return } return f.apply(this,arguments) } });
/* on a phone the week is wider than the screen: start with today in view */
AFTER.push(()=>{ if(U.page!=='rota'||rotaCan())return; const w=$('#rost'), t=w&&w.querySelector('th.tod'); if(!w||!t||w.dataset.sc===String(U.t.rw||''))return; w.dataset.sc=String(U.t.rw||''); const stk=w.querySelector('th.stk'); w.scrollLeft=Math.max(0,t.offsetLeft-(stk?stk.offsetWidth:0)-4) });
