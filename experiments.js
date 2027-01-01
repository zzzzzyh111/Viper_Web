(() => {
'use strict';
const $=(s,c=document)=>c.querySelector(s), $$=(s,c=document)=>[...c.querySelectorAll(s)];
function pick(b) { $$('button',b.parentElement).forEach(a=>a.setAttribute('aria-pressed',a===b)); }
const dialog=$('dialog'), viewport=$('.zoom-content');
function show(s,kind='') {
  viewport.className='zoom-content '+kind;
  viewport.replaceChildren(s.cloneNode(true));
  $('button',viewport)?.setAttribute('tabindex','-1');
  dialog.showModal();
  viewport.scrollTo(0,0);
  document.dispatchEvent(new Event('viper-view'));
}
$('.close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
dialog.onclose=()=>document.dispatchEvent(new Event('viper-view'));
$$('.platform-picture').forEach(b=>b.onclick=()=>show($('img',b),'platform-image'));
$$('.enlarge-map').forEach(b=>b.onclick=()=>show($('svg',b),'sim-closeup'));
$('.diagram .zoom').onclick=()=>show($('.diagram img'));
const stages=[
  ['ViPER framework','Select a stage to explore the training and deployment paths.'],
  ['Geometric supervision','An auxiliary decoder predicts depth from visual features during training.'],
  ['Visibility-gated alignment','Obstacle geometry guides the encoder only when range, projection and depth checks agree.'],
  ['Policy learning','The actor learns with PPO. The critic has access to privileged information during training.'],
  ['Real-world deployment','The visual encoder, fusion network and policy produce velocity and yaw-rate commands.']
];
function highlight(index){
  $('.diagram').dataset.selected=index;
  const caption=$('.framework figcaption'), title=document.createElement('b');
  title.textContent=stages[index][0]+'. ';
  caption.replaceChildren(title,stages[index][1]);
}
let selected=0;
for(const b of $$('[data-stage],[data-region]')) {
  const idx=Number(b.dataset.stage||b.dataset.region);
  b.onclick=()=>{
    selected=selected===idx ? 0 : idx;
    pick($('[data-stage="'+selected+'"]'));highlight(selected);
  };
  b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!selected)highlight(idx);};
  b.onpointerleave=()=>highlight(selected);
}
const wipe=$('.compare input');
function split() {
  $('.compare').style.setProperty('--split',wipe.value+'%');
  wipe.setAttribute('aria-valuetext',wipe.value+'% reference, '+(100-Number(wipe.value))+'% prediction');
}
wipe.oninput=split;split();
$$('[data-depth]').forEach(b=>b.onclick=()=>{
  pick(b);
  ['rgb','reference','prediction'].forEach((name,i)=>{
    const img=$('.depth-pair .'+name);
    img.src='figures/depth-'+(Number(b.dataset.depth)+3*i)+'.jpg';
    img.alt=b.textContent+' '+name;
  });
});

// Source traces, endpoints and failure marks remain associated with their method.
let selectedMethod='all';
const filterButtons=$$('[data-filter]'), curves=$$('.sim-maps [data-method]');
const names=$$('.sim-maps figure');
const defaultDescription='Select a baseline to compare its trajectory with ViPER on the same task.';
const values={
  'all':defaultDescription,'ViPER':'Only ViPER trajectories are shown.',
  'DINO':'DINO reaches the goal indoors and outdoors, but misses it in the wooded example.',
  'TACO':'TACO reaches the indoor goal and misses the other two goals in these examples.',
  'CURL':'CURL misses the goal in all three examples.',
  'PPO':'PPO misses the goal in all three examples.',
  'DrQ-v2':'DrQ-v2 reaches the indoor goal and misses the outdoor and wooded goals in these examples.',
  'Hybrid APF':'Both methods reach all three example goals. Compare the paths and the aggregate SPL below.'
};
function compare(key){
  curves.forEach(c=>c.classList.toggle('dim', key!=='all' && c.dataset.method!=='ViPER' && c.dataset.method!==key));
  filterButtons.forEach(b=>b.classList.toggle('in-focus',b.dataset.filter===key || (key!=='all'&&b.dataset.filter==='ViPER')));
  $$('#simulation tr[data-row]').forEach(tr=>tr.classList.toggle('compared',tr.dataset.row===key));
  const cap=$('.simulations > figcaption');
  cap.replaceChildren(Object.assign(document.createElement('b'),{textContent:'Generalization to unseen environments. '}), values[key]);
}
function choose(key){
 selectedMethod=(selectedMethod===key?'all':key);
 filterButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===selectedMethod)));
 compare(selectedMethod);
}
function compareEvents(b,key){
  b.onclick=()=>choose(key);
  b.onpointerenter=e=>{if(e.pointerType==='mouse'&&selectedMethod==='all')compare(key);};
  b.onpointerleave=()=>compare(selectedMethod);
  b.onfocus=()=>{if(selectedMethod==='all' && b.matches(':focus-visible'))compare(key);};
  b.onblur=()=>compare(selectedMethod);
}
filterButtons.forEach(b=>compareEvents(b,b.dataset.filter));
function bindRows(){
  $$('#simulation tr[data-row]').forEach(row=>{
    const b=document.createElement('button'), cell=$('th',row);
    b.textContent=row.dataset.row;
    cell.replaceChildren(b);
    compareEvents(b,row.dataset.row);
    row.onpointerenter=e=>{if(e.pointerType==='mouse'&&selectedMethod==='all')compare(row.dataset.row);};
    row.onpointerleave=()=>compare(selectedMethod);
  });
  compare(selectedMethod);
}
document.addEventListener('table-changed',bindRows);bindRows();

const tip=$('.tip');
function hide(){tip.hidden=true;}
function place(el,x,y){
  tip.textContent=el.dataset.info;tip.hidden=false;
  const w=tip.offsetWidth,h=tip.offsetHeight;
  tip.style.left=Math.max(6,Math.min(x-w/2,innerWidth-w-8))+'px';
  tip.style.top=(y>h+24?y-h-13:y+18)+'px';
}
function hover(e) {
  const el=e.target.closest('[data-info]');
  if(el)place(el,e.clientX,e.clientY);
  else hide();
}
document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')hover(e);});
document.addEventListener('pointerdown',hover);
document.addEventListener('scroll',hide,{passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')hide();});
// Indoor trajectories are single flights. The bars aggregate 20 trials per method and condition.
{
  const indoor=$('#indoor-flight');
  const controls=$$('[data-condition]',indoor);
  const photos=$$('.indoor-shots figure',indoor);
  const rows=$$('tbody tr',indoor);
  const plot=$('.indoor-path',indoor);
  const rates={standard:[75,45,55],appearance:[70,0,0],lighting:[60,0,0]};

  function selectCondition(button) {
    pick(button);
    const condition=button.dataset.condition;
    const label=button.textContent;
    const src='figures/indoor/'+condition;
    photos.forEach((figure,i)=>{
      const method=$('figcaption',figure).textContent;
      const outcome=i===0||condition==='standard'?'Success':'Failure';
      const photo=$('img',figure);
      photo.src=src+'-'+method.toLowerCase()+'.png';
      photo.alt=method+' · '+label+' · '+outcome;
      const rate=rates[condition][i]+'%';
      $('.indoor-score i',rows[i]).style.width=rate;
      $('.indoor-score output',rows[i]).textContent=rate;
    });
    const path=$('.indoor-traces',plot);
    path.src=src+'-paths.png';
    path.alt='Planar trajectories · '+label;
  }
  controls.forEach(button=>button.onclick=()=>selectCondition(button));
  rows.forEach(row=>{
    const method=$('th',row).textContent;
    // Use the same swatch as the method in the simulation plots.
    const swatch=$('[data-filter="'+method+'"] i');
    row.style.setProperty('--method',swatch.style.getPropertyValue('--method'));
  });
  selectCondition($('[aria-pressed="true"]',indoor));
  viewport.addEventListener('click',event=>{
    if(event.target.closest('.indoor-detail img'))dialog.close();
  });
  for (const figure of [...photos,plot]) {
    $('button',figure).onclick=()=>{
      const enlarged=document.createElement('figure');
      const image=$('button',figure).firstElementChild.cloneNode(true);
      const caption=document.createElement('figcaption');
      caption.textContent=figure===plot?$('.indoor-traces',figure).alt:image.alt;
      enlarged.append(image,caption);
      show(enlarged,'indoor-detail');
    };
  }
}

// The wider Palm Grove composite uses the same exposures with more of the original frame.
const pictures=$$('#flight-montage figure'), viewer=document.createElement('figure');
let activePicture=0;
viewer.innerHTML='<img width="1280" height="720" alt=""><figcaption class="pager"><button type="button" aria-label="Previous flight"><svg viewBox="0 0 24 24"><path d="M16 4 8 12l8 8"/></svg></button><span aria-live="polite"></span><button type="button" aria-label="Next flight"><svg viewBox="0 0 24 24"><path d="m8 4 8 8-8 8"/></svg></button></figcaption>';
function showPicture(index){
  activePicture=(index+pictures.length)%pictures.length;
  const entry=pictures[activePicture], photo=$('img',entry), big=$('img',viewer);
  const width=Number(photo.dataset.width || photo.getAttribute('width'));
  dialog.style.setProperty('--photo-max',width+'px');
  big.width=width;big.height=width*9/16;
  big.src=photo.dataset.src||photo.src;big.alt=photo.alt;
  $('span',viewer).textContent=$('figcaption',entry).textContent;
}
const [prev,next]=$$('button',viewer);
prev.onclick=()=>showPicture(activePicture-1);
next.onclick=()=>showPicture(activePicture+1);
pictures.forEach((panel,index)=>{
  $('button',panel).onclick=()=>{
    viewport.className='zoom-content montage-detail';
    viewport.replaceChildren(viewer);
    showPicture(index);
    dialog.showModal();
    document.dispatchEvent(new Event('viper-view'));
  };
});
dialog.addEventListener('keydown',e=>{
  if(!viewport.classList.contains('montage-detail'))return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();showPicture(activePicture+(e.key==='ArrowLeft'?-1:1));
  }
});

})();
