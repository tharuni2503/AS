(function(){
  var KEY='as-intro-seen';
  var intro=document.getElementById('asIntro');
  if(!intro) return;
  var root=document.documentElement;
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var scenes=[].slice.call(intro.querySelectorAll('[data-scene]'));
  var finalEl=intro.querySelector('.as-intro__final');
  var skip=intro.querySelector('.as-intro__skip');
  var bar=intro.querySelector('.as-intro__progress span');
  var done=false, raf=null, start=null;
  var TOTAL=reduce?900:8200;
  function seen(){ try{return sessionStorage.getItem(KEY)==='1';}catch(e){return false;} }
  function mark(){ try{sessionStorage.setItem(KEY,'1');}catch(e){} }
  function cleanup(){ if(raf) cancelAnimationFrame(raf); raf=null; root.classList.remove('as-intro-lock'); }
  function finish(){ if(done) return; done=true; mark(); intro.classList.add('is-done'); intro.setAttribute('aria-hidden','true'); cleanup(); setTimeout(function(){ if(intro&&intro.parentNode) intro.parentNode.removeChild(intro); }, reduce?0:950); }
  if(seen()){ intro.parentNode&&intro.parentNode.removeChild(intro); return; }
  root.classList.add('as-intro-lock');
  if(skip) skip.addEventListener('click', function(e){ e.preventDefault(); finish(); });

  var timeline = reduce ? [{at:0,show:4}] : [{at:0,show:0},{at:1700,show:1},{at:3300,show:2},{at:4900,show:3},{at:6400,show:4}];
  function apply(t){
    var idx = 0;
    for(var i=0;i<timeline.length;i++){ if(t>=timeline[i].at) idx=i; }
    var showFinal = timeline[idx].show === 4;
    for(var j=0;j<scenes.length;j++){ scenes[j].classList.toggle('is-active', !showFinal && timeline[idx].show===j); }
    if(finalEl) finalEl.classList.toggle('is-active', showFinal);
    if(bar) bar.style.transform = 'scaleX(' + Math.min(1,t/TOTAL).toFixed(4) + ')';
  }
  function frame(ts){
    if(done) return;
    if(!start) start=ts;
    var t=ts-start;
    apply(t);
    if(t>=TOTAL){ finish(); return; }
    raf=requestAnimationFrame(frame);
  }
  try {
    apply(0);
    raf=requestAnimationFrame(frame);
    setTimeout(function(){ if(!done) finish(); }, reduce?1500:9500);
  } catch(e) {
    cleanup();
    try{ intro.parentNode&&intro.parentNode.removeChild(intro); root.classList.remove('as-intro-lock'); }catch(err){}
  }
})();