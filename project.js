(() => {
'use strict';
const one = (selector, scope = document) => scope.querySelector(selector);
const all = (selector, scope = document) => [...scope.querySelectorAll(selector)];
function pick(b) {
  all('button', b.parentElement).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
}
function control(button, active, what) {
  one('use', button).setAttribute('href', active ? '#pause' : '#play');
  button.setAttribute('aria-label',(active ? 'Pause ' : 'Play ') + what);
}

// A blank URL leaves an ordinary text label, with no click or keyboard action.
all('[data-url]').forEach(a => {
  const url = window.VIPER_LINKS?.[a.dataset.url]?.trim();
  if (!url || !/^https?:\/\//i.test(url)) return;
  a.href = url;
  a.removeAttribute('aria-disabled');
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
});

const wall = one('.cover'), toggle = one('.wall-control'), tiles = all('.wall video');
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
let paused = reduced.matches, launched = false;
const titleToggle=one('.wall-visibility'), byline=one('.title-block');
function cleanWall(clean) {
  wall.classList.toggle('clean',clean);
  byline.inert=clean;
  const action=clean?'Show title':'Hide title';
  titleToggle.title=action;
  titleToggle.setAttribute('aria-label',action);
  titleToggle.setAttribute('aria-pressed',String(clean));
}
titleToggle.onclick=()=>cleanWall(!wall.classList.contains('clean'));
all('a[href="#top"]').forEach(link=>link.addEventListener('click',()=>cleanWall(false)));
function activeWall() {
  const r=wall.getBoundingClientRect();
  const seen=Math.min(innerHeight,r.bottom)-Math.max(0,r.top);
  return !paused && seen>Math.min(32,r.height*.05) && !document.hidden && !one('dialog[open],.is-full,.hardware-full');
}
function syncWall(){
  if(!activeWall()){
    tiles.forEach(v=>{if(!v.paused)v.pause();});
    control(toggle,false,'video wall');
    return;
  }
  // Let every first frame decode before starting the group. Each plays its own complete take.
  if(!launched && tiles.some(v=>v.readyState<3 && !v.error))return;
  launched=true;
  tiles.forEach(v=>{
    if(v.paused && !v.error)v.play().catch(()=>{
      if(!tiles.some(el=>!el.paused))control(toggle,false,'video wall');
    });
  });
}
tiles.forEach(v=>{
  v.muted=true;
  v.addEventListener('canplay',syncWall,{once:true});
  v.addEventListener('error',syncWall);
  v.addEventListener('playing',()=>control(toggle,true,'video wall'));
});
toggle.onclick=()=>{
  paused=tiles.some(v=>!v.paused);
  if(!paused)launched=true;
  syncWall();
};
reduced.addEventListener('change',()=>{paused=reduced.matches;syncWall();});
new IntersectionObserver(syncWall,{threshold:[0,.02,.055,.15,.5,1]}).observe(wall);
document.addEventListener('visibilitychange',syncWall);
window.addEventListener('pageshow',syncWall);
window.addEventListener('resize',syncWall,{passive:true});
syncWall();

const goHome=one('.back-home'), viewerDialog=one('dialog');
function updateHome(){
  const expanded=one('.is-full,.hardware-full');
  const host=viewerDialog.open?viewerDialog:document.body;
  if(goHome.parentElement!==host)host.append(goHome);
  goHome.hidden=!viewerDialog.open && !expanded && scrollY<54;
}
let ascent=0;
function stopAscent(){
  if(!ascent)return;
  cancelAnimationFrame(ascent);ascent=0;
}
function finishAscent(){
  ascent=0;
  if(location.hash!=='#top') {
    try { history.pushState(null,'','#top'); } catch { location.hash='top'; }
  }
  one('.identity').focus({preventScroll:true});
  updateHome();
  syncWall();
}
goHome.addEventListener('click',e=>{
  e.preventDefault();
  if(ascent)return;
  if(viewerDialog.open)viewerDialog.close();
  one('.flight.is-full .expand,.hardware-full .enlarge-hardware')?.click();
  cleanWall(false);
  const y=window.scrollY, duration=reduced.matches?0:Math.min(1250,410+Math.sqrt(y)*10.5);
  let first;
  function step(now){
    if(first===undefined)first=now;
    const t=duration?Math.min(1,(now-first)/duration):1;
    const fraction=(1+Math.cos(Math.PI*t))/2;
    window.scrollTo({top:y*fraction,behavior:'instant'});
    if(t<1)ascent=requestAnimationFrame(step);
    else finishAscent();
  }
  ascent=requestAnimationFrame(step);
});
['wheel','touchstart','pointerdown'].forEach(type=>window.addEventListener(type,stopAscent,{passive:true}));
window.addEventListener('keydown',e=>{
  if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' ','Escape'].includes(e.key))stopAscent();
});
document.addEventListener('viper-view',updateHome);
window.addEventListener('scroll',updateHome,{passive:true});
window.addEventListener('pageshow',updateHome);
updateHome();

const sections = all('main section:not(#bibtex)');
function navHighlight() {
  const threshold = one('nav').offsetHeight+55;
  let section = sections.filter(s => s.getBoundingClientRect().top <= threshold).pop() || sections[0];
  if(scrollY+innerHeight >= document.documentElement.scrollHeight-5) {
    const focus=sections.find(s=>'#'+s.id===location.hash && s.getBoundingClientRect().top>=threshold-60);
    section=focus||sections.at(-1);
  }
  const bar=one('.navlinks'), current=one('nav [aria-current]');
  const active=one('nav [href="#'+section.id+'"]');
  if (active && active!==current && bar.scrollWidth>bar.clientWidth) {
    bar.scrollLeft=active.offsetLeft-(bar.clientWidth-active.offsetWidth)/2;
  }
  all('nav a').forEach(a => a.hash === '#'+section.id ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
}
addEventListener('scroll', navHighlight, {passive:true});
addEventListener('resize',navHighlight);
addEventListener('hashchange',navHighlight);
navHighlight();

// Table 4.6. Scene order is indoor, outdoor, wooded. Metric order is SR, SPL, CR.
const rows=[
  ['DINO',[66.5,49.8,23.0],[.59,.41,.16],[23.7,31.8,50.7]],
  ['TACO',[51.2,29.5,16.8],[.41,.23,.11],[36.2,56.5,65.3]],
  ['CURL',[33.0,0,0],[.24,0,0],[48.8,71.7,77.8]],
  ['PPO',[23.7,0,0],[.17,0,0],[55.2,70.0,76.2]],
  ['DrQ-v2',[49.3,27.2,14.7],[.39,.20,.09],[38.8,59.0,68.0]],
  ['Hybrid APF',[73.7,57.3,52.5],[.62,.44,.38],[18.3,29.8,33.2]],
  ['ViPER',[78.8,63.2,60.5],[.72,.57,.51],[11.7,19.8,26.3]]
];
const names=['Success rate (%) ↑','Success weighted by path length ↑','Collision rate (%) ↓'];
const colors=new Map(all('[data-filter] i').map(i=>[i.parentNode.dataset.filter,i.style.getPropertyValue('--method')]));
function table(b) {
  pick(b);
  const i=Number(b.dataset.metric), body=one('#simulation tbody');
  one('#simulation caption').textContent=names[i];
  body.replaceChildren();
  rows.forEach(row=>{
    const tr=body.insertRow(), th=document.createElement('th');
    if(row[0]==='ViPER') tr.className='ours';
    tr.style.setProperty('--swatch',colors.get(row[0]));
    th.scope='row';th.textContent=row[0];tr.append(th);tr.dataset.row=row[0];
    row[i+1].forEach((value,j)=>{
      const cell=tr.insertCell();
      if(!value)cell.className="zero";
      cell.textContent=value.toFixed(i===1?2:1);
      const delta=rows.at(-1)[i+1][j]-value;
      cell.style.setProperty('--value',(value*(i===1?100:1))+'%');
      if(row[0]!=='ViPER') cell.dataset.info='ViPER − '+row[0]+' · '+(delta>0?'+':'')+delta.toFixed(i===1?2:1)+(i===1?'':' pp');
    });
  });
  document.dispatchEvent(new Event('table-changed'));
}
all('[data-metric]').forEach(b=>b.onclick=()=>table(b));
table(one('[data-metric="0"]'));

// Figure 4.24. Cell values are mean SR in percent, not percentage point changes.
function chart(id,label){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 480 266');
  svg.setAttribute('role','img');
  svg.setAttribute('aria-label',label);
  one(id).append(svg);
  function shape(type,attrs,body=''){
    const e=document.createElementNS(svg.namespaceURI,type);
    for(const key in attrs) e.setAttribute(key,attrs[key]);
    e.textContent=body;
    svg.append(e);
    return e;
  }
  const text=(x,y,str,size=15,align='middle',color='#21364a',weight=400)=>shape('text',{x,y,'font-size':size,'text-anchor':align,fill:color,'font-weight':weight},str);
  const line=(x1,y1,x2,y2,stroke='#c4d0dc',width=1)=>shape('line',{x1,y1,x2,y2,stroke,'stroke-width':width});
  return {text,line,shape,svg};
}
function obstacles(){
  const labels=['ViPER','No Gate','No Occlusion Test','Random Subset'];
  const values=[[65.8,64.3,60.6,56.7],[53.9,50.3,42.1,32.7],[62.6,59.1,50.7,42.4],[52.2,45.1,40.7,33.9]];
  const {text,shape}=chart('#obstacles','Success rates (%) with 2, 4, 6 and 8 additional obstacles. '+values.map((v,i)=>labels[i]+' '+v.join(', ')).join('. '));
  text(308,19,'Success Rate (%)',15);
  const stops=[[43,88,146],[129,182,211],[231,239,239],[251,212,149],[181,55,43]];
  values.forEach((row,i)=>{
    text(136,59+43*i,labels[i],14.6,'end','#182939',i===0?700:400);
    row.forEach((v,j)=>{
      const k=Math.min(3.999,Math.max(0,(v-30)/10)),n=Math.floor(k);
      const rgb=stops[n].map((c,u)=>Math.round(c+(stops[n+1][u]-c)*(k-n)));
      const x=147+j*81,y=33+i*43;
      shape('rect',{x,y,width:80,height:42,fill:'rgb('+rgb.join(',')+')'});
      text(x+40,y+27,v.toFixed(1),16,'middle',rgb[1]<100?'white':'#132535',i===0?700:400);
    });
  });
  [2,4,6,8].forEach((v,j)=>text(187+j*81,224,v));
  text(308,251,'Inserted Obstacles',15);
}
// Figure 4.27. Each value is the worst tested change relative to the variant's own clean baseline.
function noise(){
  const labels=['Brightness','Gaussian Noise','Motion Blur'];
  const series=['ViPER','No KL','No Sampling'];
  const colors=['#ac3b32','#6251a5','#227999'];
  const delta=[[-8.4,-21.4,-13.7],[-4.7,-18.2,-11.6],[-7.6,-21.2,-15.2]];
  const {text,line,shape}=chart('#noise','Worst success rate changes (percentage points) for ViPER, no KL, no sampling. '+delta.map((v,i)=>labels[i]+' '+v.join(', ')).join('. '));
  const x=v=>464+v*13.75;
  series.forEach((s,i)=>{
    const left=[103,211,307][i];
    shape('circle',{cx:left,cy:14,r:4.6,fill:colors[i]});
    text(left+12,19,s,15,'start',colors[i],i===0?700:400);
  });
  [-20,-15,-10,-5,0].forEach(v=>{
    line(x(v),32,x(v),204,v===0?'#81909d':'#d5dfe6');
    text(x(v),224,String(v).replace('-','−'),14);
  });
  delta.forEach((r,i)=>{
    const y=60+i*58;
    text(113,y+5,labels[i],14.5,'end');
    r.forEach((v,k)=>{
      const yy=y+17*(k-1);
      line(x(v),yy,464,yy,colors[k],1.6);
      shape('circle',{cx:x(v),cy:yy,r:4.4,fill:colors[k]});
      text(x(v)-9,yy+4.4,'−'+Math.abs(v).toFixed(1),13.5,'end',colors[k],600);
    });
  });
  text(297,251,'Success Rate Change (pp)',15);
}

obstacles();
noise();
document.addEventListener('viper-view',syncWall);
function progress(){
 const d=document.documentElement;
 one('nav i').style.transform='scaleX('+Math.max(0,Math.min(1,(scrollY-one('.cover').offsetHeight)/(d.scrollHeight-innerHeight-one('.cover').offsetHeight)))+')';
}
addEventListener('scroll',progress,{passive:true});
progress();
})();
