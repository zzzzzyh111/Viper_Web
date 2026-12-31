(() => {
'use strict';
// Full flights at 30 frames per second. Flight time comes from the recorded data.
const config={
  forest:{rate:1.5,n:602,labels:[0,8,16,24]},
  garage:{rate:2,n:390,labels:[0,8,16]}
};
const runs=[], reduced=matchMedia('(prefers-reduced-motion: reduce)');
let expanded=null, chosen=null, scheduled=0;
function update(){
  scheduled=0;
  const bar=document.querySelector('nav').offsetHeight, h=innerHeight-bar;
  const blocked=document.hidden || document.querySelector('dialog[open],.hardware-full');
  let best=null,score=0;
  for(const r of runs) {
    const rect=r.movie.getBoundingClientRect();
    const visible=(Math.min(rect.bottom,innerHeight)-Math.max(rect.top,bar))/Math.min(h,rect.height);
    if(visible<.45)continue;
    const weight=(r.manual?3:0)+Math.min(visible,1)-.22*Math.abs(rect.top+.5*rect.height-(bar+h*.45))/h;
    if(weight>score){score=weight;best=r;}
  }
  // Keep the opening scene on the wall until a flight comes into focus.
  if(best && !best.manual && document.querySelector('.cover').getBoundingClientRect().bottom>innerHeight*.31)best=null;
  const target=blocked ? null : expanded||best;
  if(chosen===target)return;
  chosen=target;
  for(const r of runs){
    if(r!==chosen){r.manual=false;r.movie.pause();}
    else if(!r.held && !r.grab && (!reduced.matches||r.manual))r.play();
  }
}
function schedule(){if(!scheduled)scheduled=requestAnimationFrame(update);}
function expand(r){
  const was=expanded;
  if(was){
    was.box.classList.remove('is-full');
    was.space.remove();
    was.full.setAttribute('aria-label','Enlarge replay');
    was.full.title='Enlarge replay';
    was.full.querySelector('use').setAttribute('href','#enlarge');
    expanded=null;
  }
  if(r!==was && r){
    expanded=r;
    r.space=document.createElement('div');
    r.space.style.height=r.box.getBoundingClientRect().height+'px';
    r.space.style.marginTop=getComputedStyle(r.box).marginTop;
    r.space.setAttribute('aria-hidden','true');
    r.box.after(r.space);
    r.box.classList.add('is-full');
    r.full.setAttribute('aria-label','Close enlarged replay');
    r.full.title='Close enlarged replay';
    r.full.querySelector('use').setAttribute('href','#close');
  }
  document.dispatchEvent(new Event('viper-view'));
  (expanded||was)?.full.focus({preventScroll:true});
}
addEventListener('keydown',e=>{
  if(expanded && e.key==='Escape')expand(null);
  if(expanded && e.key==='Tab'){
    const list=Array.from(expanded.box.querySelectorAll('button,input'));
    if(!e.shiftKey && document.activeElement===list[0]){e.preventDefault();list.at(-1).focus();}
    else if(!e.shiftKey && document.activeElement===list.at(-1)){e.preventDefault();list[0].focus();}
  }
});
for(const box of document.querySelectorAll('.flight')){
  const q=s=>box.querySelector(s), key=box.dataset.run, track=window.VIPER_FLIGHTS[key];
  const c=config[key], end=track.duration, final=c.n-1;
  const movie=q('video.master'), slider=q('input'), map=q('.map'), pin=q('.pin'), label=q('.time');
  const r={box,movie,play,full:q('.expand'),held:false,manual:false,grab:false};
  runs.push(r);
  const xOf=x=>key==='garage'?1-x:x;
  // The last exposure is the measured end of flight. It is less than one
  // complete sampling interval after the previous frame in both recordings.
  const seconds=i=>Math.min(end,i*c.rate/30);
  const frameOf=t=>t>seconds(final-1)+1e-8 ? final : Math.max(0,Math.round(t*30/c.rate));
  let anim=0, target=null, dragging=null, resume=false, index=0;
  movie.muted=true;
  movie.loop=false;
  slider.min=0;slider.max=end;slider.step='any';
  function draw(i){
    index=Math.max(0,Math.min(final,i));
    const t=seconds(index), pos=track.at(t);
    pin.style.left=xOf(pos.x)*100+'%';pin.style.top=pos.y*100+'%';
    map.style.setProperty('--flight-x',(index===0?0:index===final?100:100*pos.x)+'%');
    slider.value=t;slider.style.setProperty('--progress',100*(t/end)+'%');
    label.textContent=t.toFixed(2);
    slider.setAttribute('aria-valuetext',t.toFixed(2)+' of '+end.toFixed(2)+' seconds of flight');
  }
  function clock(){
    if(!r.grab && target===null && !movie.seeking)draw(Math.floor(movie.currentTime*30+1e-5));
  }
  function present(_,meta){
    if(!r.grab && target===null && !movie.seeking)draw(Math.round(meta.mediaTime*30));
    if(!movie.paused)anim=movie.requestVideoFrameCallback(present);
  }
  function tick(){clock();if(!movie.paused)anim=requestAnimationFrame(tick);}
  function cancel(){
    if(movie.cancelVideoFrameCallback)movie.cancelVideoFrameCallback(anim);
    else cancelAnimationFrame(anim);
  }
  function state(on){
    const action=on?'Pause':index===final?'Replay':'Play';
    box.classList.toggle('playing',on);
    q('.run').setAttribute('aria-label',action+' '+key+' flight');
    q('.run use').setAttribute('href',on?'#pause':'#play');
  }
  function finish(){
    r.held=true;resume=false;
    movie.pause();cancel();draw(final);state(false);
  }
  function seek(i){
    draw(i);
    if(index===final)finish();
    else if(movie.paused)state(false);
    target=index;
    if(movie.readyState>0)move();
    else if(movie.preload!=='auto'){movie.preload='auto';movie.load();}
  }
  function move(){
    if(target===null)return;
    // Seek just inside the requested frame, avoiding decoder boundary rounding.
    movie.currentTime=target===0?0:(target+.025)/30;
    target=null;
  }
  function play(){
    if(movie.error)movie.load();
    movie.play().catch(()=>{if(movie.paused)state(false);});
  }
  function toggle(){
    if(movie.paused){
      for(const other of runs)if(other!==r){other.movie.pause();other.manual=false;}
      if(index===final)seek(0);
      r.held=false;r.manual=true;chosen=r;play();
    }else{r.held=true;movie.pause();}
  }
  movie.onloadedmetadata=move;
  movie.onplaying=()=>{
    state(true);cancel();clock();
    if(movie.requestVideoFrameCallback)anim=movie.requestVideoFrameCallback(present);
    else anim=requestAnimationFrame(tick);
  };
  movie.onseeked=clock;
  movie.onpause=()=>{if(movie.paused){cancel();state(false);}};
  movie.onended=()=>{if(movie.ended)finish();};
  movie.onerror=()=>{state(false);q('.retry').hidden=false;};
  movie.onloadeddata=()=>{q('.retry').hidden=true;};
  q('.run').onclick=q('.camera').onclick=toggle;
  r.full.onclick=()=>expand(r);
  function begin(){
    if(r.grab)return;
    r.grab=true;resume=!movie.paused;r.manual=true;movie.pause();
  }
  function release(){
    if(!r.grab)return;
    r.grab=false;
    if(resume && index!==final){r.held=false;play();}else r.held=true;
  }
  slider.onpointerdown=begin;
  slider.oninput=()=>{if(!r.grab){r.held=true;movie.pause();}seek(frameOf(+slider.value));};
  slider.onchange=release;
  slider.onpointercancel=release;
  slider.onkeydown=e=>{
    if(!['Home','End','ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();r.held=true;movie.pause();
    const dir=['ArrowLeft','ArrowDown'].includes(e.key)?-1:1;
    if(e.key==='Home')seek(0);
    else if(e.key==='End')seek(final);
    else seek(index+dir*(e.shiftKey?30/c.rate:1));
  };
  addEventListener('pointerup',()=>{if(dragging===null)release();});
  function seekAtX(e){
    const rect=map.getBoundingClientRect(),x=xOf((e.clientX-rect.left)/rect.width);
    let best=0,dist=Infinity;
    for(const p of track.samples){const d=Math.abs(p[1]-x);if(d<dist){best=p[0];dist=d;}}
    seek(frameOf(best));
  }
  map.onpointerdown=e=>{
    if(e.target.closest('button')||e.button!==0)return;
    e.preventDefault();dragging=e.pointerId;map.setPointerCapture(dragging);begin();seekAtX(e);
  };
  map.onpointermove=e=>{if(e.pointerId===dragging)seekAtX(e);};
  map.onlostpointercapture=()=>{dragging=null;release();};
  [...c.labels,end].forEach(second=>{
    const p=track.at(second), b=document.createElement('button');
    b.type='button';b.className='checkpoint';
    b.style.left=xOf(p.x)*100+'%';b.style.top=p.y*100+'%';
    const txt=second===end?end.toFixed(2):String(second);
    b.textContent=txt+' s';b.setAttribute('aria-label','Seek '+key+' to '+txt+' seconds');
    b.onclick=()=>{if(movie.paused)r.held=true;seek(frameOf(second));};
    q('.nodes').append(b);
  });
  draw(0);
}

['scroll','resize','pageshow'].forEach(name=>window.addEventListener(name,schedule,{passive:true}));
['visibilitychange','viper-view'].forEach(name=>document.addEventListener(name,schedule));
schedule();
})();
