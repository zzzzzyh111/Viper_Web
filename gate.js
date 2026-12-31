// Isolated, dependency-free version of the two-cylinder camera-position example.
// Depth is computed from the geometry. Neither model predictions nor recorded
// frames are used. All lengths are in metres. The pixel sample is its center.
(() => {
'use strict';
const root=document.getElementById('viper-gate');
if(!root || root.dataset.initialized==='true')return;
const $=name=>root.querySelector('[data-vg="'+name+'"]');
const control=$('camera');
const N=64, f=64, c=32, dm=20, delta=0.5, h=2;
const obstacles=[{id:'A',x:0,z:6,r:.42},{id:'B',x:0,z:12,r:.42}];
const ctx=$('depth').getContext('2d',{alpha:false});
const img=ctx.createImageData(N,N), depths=new Float64Array(N*N), hits=new Uint8Array(N*N);
const palette=['#440154','#482475','#414487','#355f8d','#2a788e','#21918c','#22a884','#44bf70','#7ad151','#bddf26','#fde725'];
$('gradient').style.background='linear-gradient(to top,'+palette.join(',')+')';
const rgb=palette.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)));
function colour(z,offset){
 const q=Math.min(10,z/dm*10), k=Math.min(Math.floor(q),9);
 for(let j=0;j<3;j++)img.data[offset+j]=rgb[k][j]+(rgb[k+1][j]-rgb[k][j])*(q-k);
 img.data[offset+3]=255;
}
// Camera coordinates: +Z forward, +X right, +Y down. A ray is (sx Z, sy Z, Z).
function cylinder(x,sx,p){
 const a=1+sx*sx, b=(x-p.x)*sx-p.z, d=(x-p.x)**2+p.z*p.z-p.r*p.r;
 const disc=b*b-a*d;
 if(disc<0)return Infinity;
 const z=(-b-Math.sqrt(disc))/a;
 return z>0?z:Infinity;
}
function renderDepth(x){
 for(let u=0;u<N;u++){
  const sx=(u+.5-c)/f;
  const front=obstacles.map(p=>cylinder(x,sx,p));
  for(let v=0;v<N;v++){
   const sy=(v+.5-c)/f, i=v*N+u;
   let z=Math.min(dm,h/Math.abs(sy)), hit=0;
   for(let k=0;k<front.length;k++){
    if(front[k]<z){z=front[k];hit=k+1;}
   }
   depths[i]=z;hits[i]=hit;colour(z,4*i);
  }
 }
 ctx.putImageData(img,0,0);
}
function classify(p,x){
 const Z=p.z, u=f*(p.x-x)/Z+c, v=c, index=Math.floor(v)*N+Math.floor(u);
 const range=Z>0&&Z<dm, inside=u>=0&&u<N&&v>=0&&v<N;
 const d=inside?depths[index]:dm;
 return {id:p.id,Z,u,v,d,hit:hits[index],keep:range&&inside&&Z<=d+delta};
}
function plan(x,b){
 const S=13.8,X=x=>180+S*x,Y=z=>298-S*z, pt=(x,z)=>X(x)+','+Y(z);
 const a=obstacles[0], bg=obstacles[1], tint=b.keep?'#08796f':'#9e491c';
 const angle=Math.atan2(a.x-x,a.z), distance=Math.hypot(a.x-x,a.z), half=Math.asin(a.r/distance);
 const length=Math.sqrt(distance**2-a.r**2);
 const tangent=t=>pt(x+length*Math.sin(t),length*Math.cos(t));
 const end=t=>pt(x+dm*Math.tan(t),dm);
 const sector=[tangent(angle-half),end(angle-half),end(angle+half),tangent(angle+half)];
 const frustum=[pt(x,0),pt(x-dm*c/f,dm),pt(x+dm*c/f,dm)];
 let s='<g font-family="Arial, Helvetica, sans-serif" class="vg-plan-labels" font-size="19" fill="#516775">';
 s+='<polygon points="'+frustum.join(' ')+'" fill="#e6eff3" stroke="#7895a9" stroke-width="1.25"/>';
 for(let z of [0,5,10,15,20]){
  s+='<path d="M22 '+Y(z)+' H346" stroke="#c5d5df" stroke-dasharray="3 4"/>';
  s+='<text text-anchor="end" x="16" y="'+(Y(z)+6)+'">'+z+'</text>';
 }
 s+='<polygon points="'+sector.join(' ')+'" fill="#f8d8b7" opacity=".88"/>';
 s+='<path d="M'+pt(x,0)+' L'+pt(bg.x,bg.z)+'" stroke="'+tint+'" stroke-width="1.8" stroke-dasharray="5 4"/>';
 s+='<path d="M'+pt(x,0)+' L'+pt(a.x,a.z)+'" stroke="#08796f" stroke-width="1.7"/>';
 for(const [p,col,side] of [[a,'#08796f',-1],[bg,tint,1]]){
   let px=X(p.x),py=Y(p.z);
   s+='<circle cx="'+px+'" cy="'+py+'" r="'+(p.r*S)+'" fill="'+col+'" stroke="white" stroke-width="1.5"/>';
   s+='<path d="M'+(px+side*9)+' '+py+' h'+side*25+'" stroke="'+col+'"/>';
   s+='<text x="'+(px+side*40)+'" y="'+(py+7)+'" text-anchor="'+(side>0?'start':'end')+'" fill="'+col+'" paint-order="stroke" stroke="#fff" stroke-width="3.4" stroke-linejoin="round"><tspan font-weight="bold" font-size="21">'+p.id+'</tspan> · '+p.z+' m</text>';
 }
 s+='<path d="M'+X(-2.4)+' 298 H'+X(2.4)+'" stroke="#6f858f" stroke-width="2.5" stroke-linecap="round"/>';
 s+='<g transform="translate('+X(x)+' 298)"><path d="M-4 -4 L-7 -10 H7 L4 -4 Z" fill="#132d3e" stroke="#fff" stroke-width="1.4"/><rect x="-10" y="-4" width="20" height="12" rx="2" fill="#132d3e" stroke="white" stroke-width="1.4"/><text y="29" text-anchor="middle" fill="#162934">Camera</text></g>';
 $('plan').innerHTML=s+'</g>';
}
function mark(b){
 const x=Math.floor(b.u)*5,y=Math.floor(b.v)*5, dx=x<160?-1:1, tx=x+2.5+dx*55, ty=y-54;
 const d='M'+(x+2.5+dx*4)+' '+(y-2)+' L'+tx+' '+ty;
 $('projection').innerHTML='<g stroke="#0e2330" stroke-width="3.4" fill="none"><path d="'+d+'"/><rect x="'+(x-1)+'" y="'+(y-1)+'" width="7" height="7"/></g><g stroke="white" stroke-width="1.6" fill="none"><path d="'+d+'"/><rect x="'+(x-1)+'" y="'+(y-1)+'" width="7" height="7"/></g><circle cx="'+tx+'" cy="'+ty+'" r="17" fill="#142936" stroke="white" stroke-width="1.5"/><text x="'+tx+'" y="'+(ty+7)+'" text-anchor="middle" fill="white" font-size="22" font-family="Arial" font-weight="bold">B</text>';
}
function update(){
 const x=Number(control.value);
 renderDepth(x);
 const evaluated=obstacles.map(p=>classify(p,x)), b=evaluated[1];
 plan(x,b);mark(b);
 $('position').textContent=(x>0?'+':'')+x.toFixed(1).replace('-','\u2212')+' m';
 control.setAttribute('aria-valuetext',x.toFixed(1)+' meters');
 const slide=100*(x-Number(control.min))/(Number(control.max)-Number(control.min));
 control.style.setProperty('--vg-start',Math.min(50,slide)+'%');
 control.style.setProperty('--vg-end',Math.max(50,slide)+'%');
 $('compare').textContent=b.Z.toFixed(2)+(b.keep?' \u2264 ':' > ')+b.d.toFixed(2)+' + '+delta.toFixed(2);
 const summary=b.keep?'B retained':'B excluded';
 if($('verdict').textContent!==summary){
   $('verdict').textContent=summary;
   $('reason').textContent=b.keep?'Its center is visible.':'A blocks its center.';
 }
 root.dataset.keep=String(b.keep);
}
control.addEventListener('input',update);
update();
root.dataset.initialized='true';
})();
