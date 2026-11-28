/* ===== Cover needs, quicker to set up (28 Nov 2026) =====
   Watching the owner add seven needs took three minutes: every new one started again from Mon to Fri 09:00 to 17:00
   and "General work", and three kitchen needs were saved under the wrong role. Now:
   - the role comes first and the name writes itself ("KITCHEN weekdays"),
   - one form can add the weekday need and the weekend need together, each with its own times and head count,
   - a new need starts from the last one saved, and every need has a Copy button. */
const cvDays=d=>{ const a=(d||[]).map(Number).sort((x,y)=>x-y), k=a.join(''); if(k==='0123456')return 'Every day'; if(k==='01234')return 'Mon to Fri'; if(k==='56')return 'Sat, Sun'; return a.map(i=>DN[i]).join(', ') };
const cvTag=d=>{ const k=(d||[]).map(Number).sort((x,y)=>x-y).join(''); return k==='0123456'?'every day':k==='01234'?'weekdays':k==='56'?'weekend':cvDays(d) };
A.coverEdit=d=>{ if(typeof rotaCan==='function'&&!rotaCan()){ toast('Only a manager can change the rota.'); return } const r=d.id?S.cover.find(x=>x.id===d.id):null; const src=r||(d.copy&&S.cover.find(x=>x.id===d.copy))||S.cover[S.cover.length-1]||null;
  const loc0=(S.locations.find(l=>!l.archived)||{}).id, acts=S.activities.filter(a=>!a.archived);
  const c=r||{id:uid(),name:'',days:d.copy&&src?src.days.slice():[0,1,2,3,4],from:src?src.from:'09:00',to:src?src.to:'17:00',n:d.copy&&src?src.n:1,brkN:src?src.brkN:1,brkM:src?src.brkM:30,g:d.copy&&src?src.g:'',act:d.copy&&src?src.act:(acts[0]||{}).id||'',loc:src?src.loc:loc0,hol:src?src.hol!==false:true};
  const blk=(k,title,on,days,from,to,n)=>`<div class="cvb${on?'':' off'}" data-cvb="${k}"><div class="cvb-h">${r?`<b>${title}</b>`:`<label class="sw2"><input type="checkbox" name="${k}_on" ${on?'checked':''} data-i="cvOn" aria-label="${title}"><i></i></label><b>${title}</b>`}</div><div class="cvb-b"><div class="lab"><span>Days</span>${cks(k+'_days',DN.map((x,i)=>[i,x]),days)}</div><div class="f3">${lab('From',`<input type="time" name="${k}_from" value="${from}">`)}${lab('To',`<input type="time" name="${k}_to" value="${to}">`)}${lab('People needed',`<input type="number" name="${k}_n" min="1" value="${n}" inputmode="numeric">`)}</div></div></div>`;
  const body=`<div class="f2">${lab('Role',sel('act',[['','Any role']].concat(acts.map(a=>[a.id,a.name])),c.act))}${lab('Name (optional)',inp('name',r?c.name:'','placeholder="Written for you if left empty" autocomplete="off"'))}</div>
   ${r?blk('a','When',true,c.days,c.from,c.to,c.n):blk('a','First set of days',true,c.days,c.from,c.to,c.n)+blk('b','Second set of days, for example the weekend',false,[5,6],c.from,c.to,c.n)}
   <details class="cvmore"><summary>Breaks, group, location and public holidays</summary><div class="f2">${lab('Breaks',`<input type="number" name="brkN" min="0" value="${c.brkN}" inputmode="numeric">`)}${lab('Break minutes',`<input type="number" name="brkM" min="0" value="${c.brkM}" inputmode="numeric">`)}</div><div class="f2">${lab('Group',sel('g',[['','Anyone']].concat(S.groups.map(g=>[g.id,g.name])),c.g))}${lab('Location',sel('loc',S.locations.filter(l=>!l.archived).map(l=>[l.id,l.name]),c.loc))}</div>${tgl('hol',c.hol,'Applies on public holidays')}</details>
   ${r?`<div style="margin-top:12px"><button class="btn bad" data-a="coverDel" data-id="${r.id}">${ic('trash')}Delete</button></div>`:''}`;
  openPanel({title:r?'Edit cover need':'Add cover need',saveLabel:'Save',wide:true,body,
    save:v=>{ const role=(ACT(v.act)||{}).name||'Cover'; const sets=[]; for(const k of (r?['a']:['a','b'])){ if(!r&&!v[k+'_on'])continue; const days=(v[k+'_days']||[]).map(Number).sort((x,y)=>x-y); const lbl=k==='a'?'the first set':'the second set';
        if(!days.length){ toast('Choose at least one day for '+lbl+'.'); return false } if(mins(v[k+'_from'])==null||mins(v[k+'_to'])==null||v[k+'_from']===v[k+'_to']){ toast('Enter start and end times for '+lbl+'.'); return false }
        sets.push({days,from:v[k+'_from'],to:v[k+'_to'],n:Math.max(1,Number(v[k+'_n'])||1)}) }
      if(!sets.length){ toast('Switch on at least one set of days.'); return false }
      if(sets.length===2&&sets[0].days.some(x=>sets[1].days.includes(x))&&sets[0].from===sets[1].from&&sets[0].to===sets[1].to){ toast('Both sets cover the same day and times. Change one of them.'); return false }
      const nm=(v.name||'').trim(); const common={brkN:Math.max(0,v.brkN||0),brkM:Math.max(0,v.brkM||0),g:v.g||'',act:v.act||'',loc:v.loc||loc0,hol:!!v.hol};
      sets.forEach((s2,i)=>{ const name=nm?(sets.length>1?nm+' '+cvTag(s2.days):nm):role+' '+cvTag(s2.days); const n={...(r||{}),id:r?r.id:uid(),name,...s2,...common}; if(r)Object.assign(r,n); else S.cover.push(n) });
      commit(); toast(r?'Saved':sets.length>1?'2 cover needs added':'Cover need added'); A.rotaRules(); return false }}) };
I.cvOn=el=>{ const b=el.closest('.cvb'); if(b)b.classList.toggle('off',!el.checked) };
