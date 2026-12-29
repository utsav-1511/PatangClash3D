import {clamp} from './flight.js';

// Home positions and reel locations on the two foreground terraces.
export const bots=[
  {name:'Chacha Kheench',style:'cutter',home:[6,26],reel:[9.8,17,-1],paint:[0xff5823,0x812042]},
  {name:'Vikram',style:'cutter',home:[-12,28],reel:[-14,19,-2.7],paint:[0x2656ff,0x12dfef]},
  {name:'Meera Drift',style:'glider',home:[-5,29],reel:[-11,19,-4.6],paint:[0x00bd92,0x174b65]},
  {name:'Ananya',style:'glider',home:[12,31],reel:[16,17,-5.5],paint:[0xb247fa,0xff8bcb]},
  {name:'Raju Bait',style:'bait',home:[-6,24],reel:[-8.8,19,2.7],paint:[0xffcb1f,0xdd3939]},
  {name:'Kabir',style:'bait',home:[10,23],reel:[14.3,17,.2],paint:[0x63cf20,0x005571]},
  {name:'Zoya',style:'bait',home:[3,30],reel:[6.8,17,-5.7],paint:[0xff3b9a,0x631bb7]}
];

// Cover more than the entire original sky diagonal (~39 m). Rotate a
// long-range pursuit between the cutters so an edge player still sees action.
const SEARCH=46;
function choose(self,slots,t){
  const p=self.kite.state;
  let target,best=Infinity;
  for(const other of slots){
    if(other===self||other.down||other.lock||other.grace>60)continue;
    const q=other.kite.state;
    const distance=Math.hypot(p.x-q.x,p.y-q.y);
    const intercept=!other.id&&self.id===1+Math.floor(t/6)%2&&distance>12;
    if(distance>SEARCH&&!intercept)continue;
    if(intercept)return other;
    const priority=distance+3*Math.sin(7*other.id+self.id+t*.6)
      +(self.style==='cutter'?q.tension*2:0);
    if(priority<best){best=priority;target=other}
  }
  return target;
}

// AI only steers, pulls or gives slack. The flight model determines the outcome.
export function pilot(self,slots,t){
  const {kite,id,style,home,lock}=self,p=kite.state;
  const phase=t*.93+id*2.4;
  const glider=style==='glider',bait=style==='bait';
  let x=home[0]+3*Math.cos(phase),y=home[1]+1.6*Math.sin(phase);
  let pull=false,slack=false;
  if(lock){
    const rival=lock.a===self?lock.b:lock.a;
    const edge=p.x>=rival.kite.state.x?1:-1;
    // Sweep apart so the contact stays visible while both strings are pinned.
    x=p.x+edge*(bait?3:1.6);
    y=p.y+(glider?3.2:bait ? .45 : 1.25);
    const progress=lock.elapsed/lock.duration;
    if(bait){
      slack=progress<.46;
      pull=progress>.59+.18*Math.sin(lock.start+id);
    }else if(glider){
      pull=progress>.75;
    }else{
      pull=progress>.12;
    }
    self.target=null;
  }else if(!self.grace&&t>self.huntAt){
    if(!self.target||self.target.down||self.target.lock||t>self.rethink){
      self.target=choose(self,slots,t);
      self.rethink=t+3+id*.21;
    }
    const target=self.target;
    if(target){
      // Aim past a point on the rival line, so the two lines can meet even
      // when the sails themselves are several metres apart.
      const q=target.kite.state;
      const point=target.nodes[5],side=Math.sign(point.x-self.anchor.x)||1;
      x=point.x+side*clamp(Math.abs(point.x-self.anchor.x)*.42,1.6,5)+q.vx*.22;
      y=point.y+.3*(point.y-self.anchor.y)+q.vy*.24;
      if(style==='cutter'&&Math.hypot(p.x-q.x,p.y-q.y)>12){
        x=q.x+.45*q.vx;y=q.y+.38*q.vy;
        slack=true;
      }else if(glider){
        x+=Math.sin(phase*1.6)*3.5;
        y+=2.2+3.7*Math.sin(phase);
      }else if(bait){
        const lure=Math.sin(phase*1.55);
        x+=side*lure*3.5;
        y-=lure*2;
        slack=lure<-.55;
        pull=lure>.8;
      }else{
        slack=Math.abs(x-p.x)>7;
        pull=Math.abs(x-p.x)<2.3&&Math.cos(phase)>0;
      }
    }
  }
  kite.setSteer((x-p.x)/2.5,(y-p.y)/2.2);
  kite.setPull(pull);
  kite.setSlack(slack);
}
