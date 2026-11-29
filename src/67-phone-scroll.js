/* ===== Phone: tables keep their place, the page never slides sideways (29 Nov 2026) =====
   After any change the screen is redrawn. A table that was scrolled across (the rota on Friday, say) used to jump back to its start; now it stays where it was. */
(function(){ const _r=render; render=function(){ let pg=U.page, xs=[]; try{ xs=[...document.querySelectorAll('.content .tw')].map(e=>e.scrollLeft) }catch(e){}
  const out=_r.apply(this,arguments);
  try{ if(U.page===pg&&xs.some(Boolean)){ const n=[...document.querySelectorAll('.content .tw')]; if(n.length===xs.length)n.forEach((e,i)=>{ if(xs[i]&&e.scrollLeft!==xs[i])e.scrollLeft=xs[i] }) } }catch(e){}
  return out } })();
