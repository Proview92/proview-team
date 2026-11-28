/* ===== Rota set-up is for the owner and admins (28 Nov 2026) =====
   A manager with "Rota" ticked prepares the week: auto-generate, add and move shifts, publish.
   Cover needs, rota rules and people's usual weeks are set-up, so they need Settings access (owner, admin, or a manager given Settings).
   The server refuses these changes from anyone else too. */
const rotaSetCan=()=>{ const m=me(); return !!m&&feat(m,'settings') };
['rotaRules','coverEdit','coverDel'].forEach(k=>{ const f=A[k]; if(typeof f==='function')A[k]=function(){ if(!rotaSetCan()){ toast('Cover needs and rota rules are set by the owner.'); return } return f.apply(this,arguments) } });
