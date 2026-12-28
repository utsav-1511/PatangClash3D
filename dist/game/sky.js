export function randomStream(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
// Paint the far field once per resize. Positions are anchored to angular height.
export function sunset(width,height,horizon){
  const sky=document.createElement('canvas');
  sky.width=width;sky.height=height;
  const c=sky.getContext('2d'), random=randomStream(702);
  const W=width/height*1000,H=horizon*1000;
  c.scale(height/1000,height/1000);
  const fill=(style)=>{c.fillStyle=style;c.fill()};
  function grad(y,y1,stops){
    const g=c.createLinearGradient(0,y,0,y1);
    stops.forEach(([at,s])=>g.addColorStop(at,s));return g;
  }
  const sx=W*.762, sy=H-121;
  c.fillStyle=grad(0,H+48,[[0,'#777fc1'],[.22,'#bb8cbe'],[.46,'#f49694'],[.66,'#ffad78'],[.87,'#ffd17e'],[1,'#ffe0a0']]);
  c.fillRect(0,0,W,1000);
  function light(radius,col){
    const g=c.createRadialGradient(sx,sy,0,sx,sy,radius);
    col.forEach(([at,s])=>g.addColorStop(at,s));
    c.fillStyle=g;c.fillRect(0,0,W,H+140);
  }
  light(695,[[0,'#ffeda0'],[.43,'#ffbb5e80'],[1,'#ff9e5300']]);
  function cloud(x,y,w,h,opacity){
    const points=[];
    const count=20+Math.floor(w/24);
    for(let i=0;i<=count;i++){
      let t=i/count, v=Math.sin(t*Math.PI);
      let a=(.58+.28*Math.sin(14*t+1)+random()*.28)*v;
      points.push([x+w*t,y-a*h,h*(.05+random()*.3)*v]);
    }
    c.save();c.globalAlpha=opacity;
    const path=(offset)=>{
      c.beginPath();c.moveTo(x,y);
      for(const [px,py,r] of points){
        c.bezierCurveTo(px-r,py-r+offset,px+r*.3,py-r*1.22+offset,px+r*.8,py+offset);
      }
      c.quadraticCurveTo(x+w*.5,y+h*.29,x,y);
    };
    path(0);fill('#ffdfa5');
    path(h*.09);fill(grad(y-h,y+h*.2,[[0,'#ffab93'],[.48,'#e78a98'],[.91,'#ffa387'],[1,'#ffde9c']]));
    c.fillStyle='#ffdda0';
    for(let i=0;i<6;i++){
      c.beginPath();c.ellipse(x+random()*w,y+h*(random()*.26-.08),w*(random()*.2+.09),h*.025+.45,-.017,0,Math.PI*2);c.fill();
    }
    c.restore();
  }
  for(let i=0;i<28;i++){
    const x=random()*(W+300)-300,y=40+random()*(H-50);
    cloud(x,y,65+random()*340,4+random()*14,.14+random()*.27);
  }
  cloud(-128,H-212,W*.33+88,76,.8);
  cloud(W*.22,H-177,W*.16,23,.54);
  cloud(W*.53,H-245,W*.14,19,.43);
  cloud(W*.83,H-182,W*.3,65,.7);
  cloud(-80,H-80,W*.26,42,.56);
  light(225,[[0,'#ffffc8'],[.26,'#fff88cba'],[.65,'#ffdf6f47'],[1,'#ffda6200']]);
  light(85,[[0,'#ffffe9'],[.52,'#fffcc4'],[1,'#fff69400']]);
  c.beginPath();c.arc(sx,sy,Math.min(53,W*.095),0,Math.PI*2);fill('#ffffdf');
  for(let i=0;i<3;i++){
    c.beginPath();c.moveTo(0,1000);
    for(let x=0;x<W+6;x+=5){
      const y=H+12+i*20+Math.sin(x*.013+i)*12+Math.sin(.042*x+i)*3+random()*4
         -(24+19*Math.sin(x*.023+i))*Math.min(1,Math.abs(x-sx)/380);
      c.lineTo(x,y);
    }
    c.lineTo(W,1000);fill(['#f79f7690','#e9816996','#f9ae77'][i]);
  }
  for(const [x,y,k] of [[.288,182,1],[.312,172,.63],[.332,191,.78],[.256,160,.58],[.355,173,.46],[.61,88,.59],[.627,98,.44],[.643,93,.38]]){
    c.save();c.translate(W*x,H-y);c.scale(k,k);c.rotate(random()*.7-.35);
    c.beginPath();c.moveTo(-12,-5);c.quadraticCurveTo(-4,-6,0,-1);c.quadraticCurveTo(4,-7,12,-5);
    c.quadraticCurveTo(5,-4,0,2);c.quadraticCurveTo(-4,-3,-12,-5);fill('#68395a');c.restore();
  }
  return sky;
}
