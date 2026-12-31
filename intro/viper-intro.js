/* ViPER. The original 46 exposures on a transparent atlas, then the vector wordmark. */
(() => {
  'use strict';
  const file=new URL('viper-intro.webp',document.currentScript.src);
  const frames=[[2,2670,404,210,144,140],[3406,2438,418,218,132,137],[988,2414,440,230,115,133],[1240,2162,472,246,92,127],[1240,1892,507,263,69,121],[2,1882,544,283,49,114],[586,1556,580,304,33,107],[3310,1554,616,322,22,104],[1340,1546,648,339,18,103],[2,1198,673,352,24,108],[2048,1186,686,358,45,119],[516,828,698,363,69,134],[1336,824,706,368,99,154],[3082,816,712,370,133,176],[2360,808,716,371,170,200],[2360,418,720,384,207,209],[3256,2,720,401,246,209],[1812,2,718,410,285,209],[2536,2,714,409,324,209],[3256,410,708,399,361,210],[630,440,700,382,398,211],[2740,1192,690,356,432,214],[1340,1198,680,341,464,203],[1994,1550,666,332,496,185],[682,1198,652,351,525,142],[2666,1554,638,329,552,142],[2,2,622,440,578,13],[630,2,598,431,606,5],[1234,2,572,417,633,4],[1812,418,542,400,660,7],[2,448,508,376,686,16],[2,830,505,353,710,26],[3436,1192,543,340,732,33],[2,1556,577,319,753,44],[586,1866,647,300,740,57],[1994,1890,721,287,723,70],[2722,1890,790,274,711,83],[2722,2170,858,262,699,95],[2,2172,919,251,691,106],[1718,2184,965,241,691,116],[2,2430,979,233,691,124],[1434,2432,979,228,691,129],[2420,2438,979,224,691,133],[988,2666,979,215,691,142],[1974,2668,979,215,691,142],[2960,2668,979,215,691,142]];
  let asset;
  function preload(){
    if(!asset){
      const img=new Image();
      img.decoding='async';
      asset=new Promise((ok,fail)=>{
        img.onload=async()=>{
          try{await img.decode();}catch{}
          if(img.naturalWidth===3984 && img.naturalHeight===2888)ok(img);
          else fail();
        };
        img.onerror=fail;
        img.src=file.href;
      });
      asset.catch(()=>{asset=undefined;});
    }
    return asset;
  }
  preload();
  document.documentElement.classList.add('vpi-boot');
  setTimeout(()=>document.documentElement.classList.remove('vpi-boot'),2500);
  function setup(host){
    let visible=false,automatic=true,attempt=0,raf,stage;
    const still=host.querySelector('img');
    function finish(){
      cancelAnimationFrame(raf);
      if(stage){stage.remove();stage=null;}
      host.classList.remove('vpi-live','vpi-pending');
      host.classList.add('vpi-done');
    }
    async function play(){
      const token=++attempt;
      finish();
      automatic=false;
      host.classList.remove('vpi-done');
      host.classList.add('vpi-pending');
      const fallback=setTimeout(()=>{if(token===attempt)host.classList.remove('vpi-pending');},1800);
      let atlas;
      try{[atlas]=await Promise.all([preload(),still.decode().catch(()=>{})]);}
      catch{if(token===attempt)finish();return;}
      finally{clearTimeout(fallback);}
      if(token!==attempt)return;
      stage=document.createElement('canvas');
      stage.width=1692;stage.height=632;
      stage.setAttribute('aria-hidden','true');
      const ctx=stage.getContext('2d');
      if(!ctx){finish();return;}
      let elapsed=0,last=0,previous=-1;
      function tick(now){
        if(token!==attempt)return;
        if(document.hidden || !visible){last=0;raf=0;return;}
        if(last)elapsed+=Math.max(0,Math.min(65,now-last));
        last=now;
        const i=Math.floor(elapsed*0.03);
        if(i>=frames.length){finish();return;}
        if(i!==previous){
          const [sx,sy,w,h,x,y]=frames[i];
          ctx.clearRect(0,0,1692,632);
          ctx.drawImage(atlas,sx,sy,w,h,x,y,w,h);
          if(previous===-1){
            host.append(stage);
            host.classList.add('vpi-live');
            host.classList.remove('vpi-pending');
          }
          previous=i;
        }
        raf=requestAnimationFrame(tick);
      }
      continueVisible=()=>{if(stage && !raf)raf=requestAnimationFrame(tick);};
      raf=requestAnimationFrame(tick);
    }
    let continueVisible=()=>{};
    function enter(){
      if(!visible||document.hidden)return;
      if(automatic)play();
      else continueVisible();
    }
    host.addEventListener('click',play);
    document.addEventListener('visibilitychange',enter);
    if('IntersectionObserver' in window){
      new IntersectionObserver(([entry])=>{
        visible=entry.isIntersecting && entry.intersectionRatio>=.48;
        enter();
      },{threshold:[0,.48,1]}).observe(host);
    }else visible=true;
    const rect=host.getBoundingClientRect();
    if(rect.bottom>0 && rect.top<innerHeight){visible=true;enter();}
  }
  function ready(){
    document.querySelectorAll('[data-viper-intro]').forEach(setup);
    document.documentElement.classList.remove('vpi-boot');
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});
  else ready();
})();
