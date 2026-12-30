const canvas = document.querySelector("#space");
const ctx = canvas.getContext("2d");
const motion = document.querySelector("#motion");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const {sin,cos,random,PI,sqrt} = Math;
const tau = PI*2;
const stars = Array.from({length:520},()=>[random(),random(),random()]);
let paused = reduced.matches, visible = true, time = 0, frame, last;
let x=0,y=0,tx=0,ty=0;
let width,height,radius,planet,light;

// Bake the dense dust bands and shaded sphere once per theme or size.
function texture(){
  const layer=document.createElement("canvas");
  layer.width=layer.height=1800;
  const c=layer.getContext("2d");
  c.translate(900,900);
  c.scale(350,350);
  const glow=c.createRadialGradient(0,0,.82,0,0,2.5);
  glow.addColorStop(0,"#905aff88");
  glow.addColorStop(.35,"#632aff28");
  glow.addColorStop(1,"#582fff00");
  c.fillStyle=glow;
  c.fillRect(-3,-3,6,6);
  function dust(a,b,power,size){
    c.globalAlpha=Math.min(1,power);
    c.fillStyle=light?"#5334c5":power>.69?"#fffaff":power>.32?"#ccb3ff":"#855aff";
    c.fillRect(a,b,size,size);
  }
  function rings(side){
    for(let i=0;i<75000;i++){
      const t=random()*PI*side;
      const d=1.19+random()*1.22;
      const strength=(.4+.35*sin(d*42)+.22*cos(d*123))*Math.exp(-3*(d-1.63)**2);
      dust(d*cos(t),d*sin(t)*.235+(random()-.5)**3*.25,random()*strength,.002+random()**4*.009);
    }
    for(const d of [1.39,1.67,1.7,2.13,2.48]){
      c.beginPath();
      c.ellipse(0,0,d,d*.235,0,0,side*PI,side<0);
      c.globalAlpha=d===1.67?.85:.32;
      c.lineWidth=.004;
      c.strokeStyle=light?"#5024af":"#eadaff";
      c.stroke();
    }
    c.globalAlpha=1;
  }
  rings(-1);
  const shade=c.createRadialGradient(.32,.46,0,.18,.26,1.32);
  ["#07051a","#151037","#493092","#9971ff","#fffaff"].forEach((color,i)=>shade.addColorStop([0,.52,.78,.93,1][i],color));
  c.fillStyle=shade;
  c.beginPath();
  c.arc(0,0,1,0,tau);
  c.fill();
  for(let i=0;i<165000;i++){
    const angle=random()*tau,z=random(),r=sqrt(1-z*z);
    const a=r*cos(angle),b=r*sin(angle);
    const band=b+.16*z+.035*sin(8*a+4*b)+.012*cos(21*a-7*b);
    const power=(.46-.37*b-.21*a-.31*z)*(.66+.28*sin(105*band)+.12*cos(257*band));
    c.globalAlpha=Math.min(1,random()*Math.max(0,power+.35*(1-z)**6));
    c.fillStyle=random()<.6?"#faf7ff":"#ab86ff";
    c.fillRect(a,b,.005,.005);
  }
  c.globalAlpha=1;
  rings(1);
  return layer;
}

function draw(now){
  if(!paused && visible){
    frame=requestAnimationFrame(draw);
    if(now-last<32)return;
    time+=Math.min(50,now-last||0)/1000;
    last=now;
    x+=(tx-x)*.07;
    y+=(ty-y)*.07;
  }
  ctx.clearRect(0,0,width,height);
  ctx.fillStyle=light?"#51349e":"#e1d8ff";
  stars.forEach(([a,b,s],i)=>{
    ctx.globalAlpha=(.55+.38*sin(i+time*s*2))*s;
    const px=a*width+x*s*20,py=b*height+y*s*20;
    ctx.fillRect(px,py,s*2,s*2);
    if(i%19===0){
      ctx.fillRect(px-5,py,11,1);
      ctx.fillRect(px,py-5,1,11);
    }
  });
  ctx.globalAlpha=1;
  ctx.save();
  const mobile=width<=740;
  ctx.translate((mobile ? .5:.732)*width+x*18,(mobile?height*.5+145:height*.46)+y*18+8*sin(time));
  ctx.rotate(-.38+.035*sin(time*.6)+x*.08);
  ctx.scale(radius,radius);
  const half=900/350;
  ctx.drawImage(planet,-half,-half,half*2,half*2);
  ctx.fillStyle=light?"#52259e":"#fff";
  ctx.shadowColor="#ad75ff";
  ctx.shadowBlur=9;
  for(let i=0;i<170;i++){
    const t=i*23+time*(.06+i%7*.012);
    const d=1.3+i%21*.048;
    const a=cos(t)*d,b=sin(t)*d*.235;
    if(b<0 && a*a+b*b<1)continue;
    ctx.beginPath();
    ctx.arc(a,b,i%31===0?.017:.005,0,tau);
    ctx.fill();
  }
  ctx.restore();
}
function restart(){
  cancelAnimationFrame(frame);
  last=undefined;
  motion.hidden=false;
  motion.textContent=paused?"▷  播放动效":"Ⅱ  暂停动效";
  document.body.classList.toggle("paused",paused);
  draw(performance.now());
}
function resize(){
  width=canvas.clientWidth;
  height=canvas.clientHeight;
  const ratio=Math.min(devicePixelRatio,2);
  canvas.width=width*ratio;
  canvas.height=height*ratio;
  ctx.setTransform(ratio,0,0,ratio,0,0);
  radius=width<=740?Math.min(width*.237,138):Math.min(width*.135,height*.32,260);
  const nextLight=document.documentElement.dataset.theme==="light";
  if(light!==nextLight){ light=nextLight; planet=texture(); }
  restart();
}
motion.onclick=()=>{paused=!paused;restart()};
reduced.onchange=()=>{paused=reduced.matches;restart()};
window.addEventListener("pointermove",e=>{
  tx=e.clientX/width-.5;
  ty=e.clientY/innerHeight-.5;
});
new MutationObserver(resize).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;restart()}).observe(canvas);
resize();
window.addEventListener("resize",resize);
