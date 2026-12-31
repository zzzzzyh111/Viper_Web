(() => {
'use strict';
const fig=document.querySelector('.exploded'), q=s=>fig.querySelector(s);
const button=q('.assembly-play'), stage=q('.assembly-stage'), video=q('video');
const labels=q('.leaders'), enlarge=q('.enlarge-hardware'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
let visible=false,manual=false,started=false,fullscreen=false,raf;
function annotate(){
  const t=video.currentTime;
  labels.style.opacity=Math.min(1,Math.max(0,(.46-t)*6,(t-7.13)*6));
  if(!video.paused)raf=requestAnimationFrame(annotate);
}
function state(){
  const label=(video.ended?'Replay':video.paused?'Play':'Pause')+' Assembly';
  q('.assembly-play span').textContent=label;
  q('.assembly-play use').setAttribute('href',video.paused?'#play':'#pause');
  stage.title=label;
  stage.setAttribute('aria-label',label);
  cancelAnimationFrame(raf);annotate();
}
function start(){
  if(!video.hasAttribute('src')){video.muted=true;video.src=video.dataset.src;}
  if(video.ended)video.currentTime=0;
  started=true;
  video.play().catch(()=>{state();});
}
function sync(){
  if(document.hidden||document.querySelector('dialog[open],.flight.is-full')||!(visible||fullscreen)){
    video.pause();return;
  }
  if(!manual && !video.ended && (started||!reduced.matches) && video.paused)start();
}
video.onpause=video.onended=video.onplaying=state;
button.onclick=stage.onclick=()=>{
  manual=!video.paused;
  if(manual)video.pause();else start();
};
function expand(){
  fullscreen=!fullscreen;
  fig.classList.toggle('hardware-full',fullscreen);
  const label=fullscreen?'Close animation':'Enlarge animation';
  enlarge.setAttribute('aria-label',label);enlarge.title=label;
  q('.enlarge-hardware use').setAttribute('href',fullscreen?'#close':'#enlarge');
  document.dispatchEvent(new Event('viper-view'));
  enlarge.focus({preventScroll:true});
}
enlarge.onclick=expand;
window.addEventListener('keydown',e=>{
  if(!fullscreen)return;
  if(e.key==='Escape')expand();
  if(e.key==='Tab'){
    if(e.shiftKey && document.activeElement===stage){e.preventDefault();button.focus();}
    else if(!e.shiftKey && document.activeElement===button){e.preventDefault();stage.focus();}
  }
});
new IntersectionObserver(([entry])=>{visible=entry.intersectionRatio>.49;sync();},{threshold:[0,.5]}).observe(stage);
document.addEventListener('visibilitychange',sync);
document.addEventListener('viper-view',sync);
})();
