/* Phone: a panel opened from the side menu used to open underneath the menu, so it looked like nothing happened
   (Who's in/out, 30 Nov 2026). Any panel now closes the side menu first. */
(function(){ const op=openPanel; openPanel=function(o){ if(U.mo){ U.mo=false; const a=document.querySelector('.app'); if(a)a.classList.remove('mo'); render() } return op.apply(this,arguments) } })();
