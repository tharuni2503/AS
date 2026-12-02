(function(){
  var KEY='as-splash-seen';
  var splash=document.getElementById('asSplash');
  if(!splash) return;
  var root=document.documentElement;
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  try{ if(sessionStorage.getItem(KEY)==='1'){ splash.parentNode&&splash.parentNode.removeChild(splash); return; } }catch(e){}
  root.classList.add('as-splash-lock');
  var skip=splash.querySelector('.as-splash__skip'); if(skip) skip.addEventListener('click', function(e){ e.preventDefault(); finish(); });
  var bar=splash.querySelector('.as-splash__bar span');
  var isDesktop=window.matchMedia&&window.matchMedia('(min-width: 768px)').matches;
  var video=splash.querySelector(isDesktop ? '.as-splash__video--desktop' : '.as-splash__video--mobile');
  var videoMode=false, videoEnded=false;
  if(video && !reduce){
    splash.classList.add('as-splash--video');
    videoMode=true;
    video.muted=true; video.volume=0; video.playsInline=true; video.preload="auto";
    video.addEventListener('ended', function(){ videoEnded=true; }, {once:true});
    var p=video.play && video.play();
    if(p && p.catch) p.catch(function(){ videoMode=false; splash.classList.remove('as-splash--video'); });
    video.addEventListener('error', function(){ videoMode=false; splash.classList.remove('as-splash--video'); }, {once:true});
  }
  var target=8, shown=0, ready=false, done=false, start=Date.now(), minMs=1200, videoMax=20000;
  function setTarget(v){ if(v>target) target=v; if(target>100) target=100; }
  function render(v){ shown=v; if(bar) bar.style.transform='scaleX('+(v/100).toFixed(4)+')'; }
  function isSitePage(){ return !!document.querySelector('script[src*="assets/js/site.js"]'); }
  function appReady(){ return root.getAttribute('data-app-ready')==='true'; }
  function checkReady(){ var loaded=document.readyState==='complete'; var site=isSitePage(); if(site){ if(loaded&&appReady()){setTarget(100);ready=true;} else if(loaded){setTarget(82);} } else { if(loaded){setTarget(100);ready=true;} } }
  function finish(){ if(done) return; done=true; render(100); try{sessionStorage.setItem(KEY,'1');}catch(e){} splash.classList.add('is-done'); root.classList.remove('as-splash-lock'); setTimeout(function(){ if(splash&&splash.parentNode) splash.parentNode.removeChild(splash); }, reduce?0:750); }
  function tick(){ if(done) return; var step=(target-shown)*(reduce?1:0.12); if(Math.abs(target-shown)<0.35) step=target-shown; render(shown+step); var minOk=Date.now()-start>=minMs; var videoOk=!videoMode || videoEnded || (Date.now()-start>=videoMax); if(ready&&shown>=99.5&&minOk&&videoOk){ finish(); return; } }
  setTarget(10); if(document.readyState==='complete') setTarget(75); else if(document.readyState==='interactive') setTarget(35);
  document.addEventListener('readystatechange',function(){ if(document.readyState==='interactive') setTarget(35); if(document.readyState==='complete') setTarget(75); checkReady(); },{passive:true});
  if(document.fonts&&document.fonts.ready){ document.fonts.ready.then(function(){ setTarget(55); }).catch(function(){}); }
  window.addEventListener('load',function(){ setTarget(75); checkReady(); },{once:true,passive:true});
  new MutationObserver(function(){ checkReady(); }).observe(root,{attributes:true,attributeFilter:['data-app-ready']});
  var poll=setInterval(function(){ checkReady(); if(ready) clearInterval(poll); },120);
  window.addEventListener('load',function(){ setTimeout(function(){ if(!ready&&document.readyState==='complete'){ setTarget(100); ready=true; } },4500); },{once:true});
  render(0);
  var anim=setInterval(function(){ tick(); if(done) clearInterval(anim); }, 1000/60);
})();