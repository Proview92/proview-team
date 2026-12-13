/* ===== Section heads on the rota (13 Dec 2026) =====
   A manager marked "head of" one or more sections (Kitchen, KP...) edits only those people's shifts and sends them to the owner.
   They cannot publish, auto-generate, or touch other sections. The owner's Publish sends the whole week out. */
['rotaAuto','rotaAutoTog','rotaRules','coverEdit','coverDel'].forEach(k=>{ const f=A[k]; if(typeof f==='function')A[k]=function(){ if(rotaHead()){ toast('The owner does this.'); return } return f.apply(this,arguments) } });
{ const f=A.rotaPublish; A.rotaPublish=function(){ if(rotaHead()){ toast('Use Send to '+(firstName(rotaOwner())||'the owner')+'. They publish the week.'); return } return f.apply(this,arguments) } }
{ const f=A.shiftEdit; A.shiftEdit=function(d){ const m=me(); if(rotaHead(m)){ const e=d&&d.id?S.shifts.find(x=>x.id===d.id):null; const bad=e?!headOwns(m,e):(d&&d.pid&&P(d.pid)?!headOwnsP(m,P(d.pid)):false); if(bad){ toast('That is not your section. '+(firstName(rotaOwner())||'The owner')+' changes it.'); return } } return f.apply(this,arguments) } }
{ const f=A.shiftDel; A.shiftDel=function(d){ const m=me(); if(rotaHead(m)){ const e=S.shifts.find(x=>x.id===d.id); if(e&&!headOwns(m,e)){ toast('That is not your section.'); return } } return f.apply(this,arguments) } }
{ const f=A.rotaSend; if(typeof f==='function')A.rotaSend=function(){ if(!rotaCan()){ toast('Only a manager can change the rota.'); return } return f.apply(this,arguments) } }
{ const f=A.rotaLeaveFix; if(typeof f==='function')A.rotaLeaveFix=function(){ if(!rotaCan()){ toast('Only a manager can change the rota.'); return } return f.apply(this,arguments) } }
