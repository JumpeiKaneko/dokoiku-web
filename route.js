const HOME=[139.765,35.685],RAD=Math.PI/180;
const mod=(a,n)=>((a%n)+n)%n;
function dest(b,d){const la=HOME[1]*RAD,t=d*RAD,h=b*RAD,s=Math.sin(la)*Math.cos(t)+Math.cos(la)*Math.sin(t)*Math.cos(h);
 return [mod(HOME[0]+Math.atan2(Math.sin(h)*Math.sin(t)*Math.cos(la),Math.cos(t)-Math.sin(la)*s)/RAD+180,360)-180,Math.asin(Math.max(-1,Math.min(1,s)))/RAD]}
function polar(lo,la){const a=HOME[1]*RAD,b=la*RAD,l=(lo-HOME[0])*RAD;
 const c=Math.sin(a)*Math.sin(b)+Math.cos(a)*Math.cos(b)*Math.cos(l);
 return [Math.acos(Math.max(-1,Math.min(1,c)))/RAD,Math.atan2(Math.sin(l)*Math.cos(b),Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(l))/RAD]}
// 向き b の大圏から7度以内の録音を、進む順に選ぶ
function stops(b,P){const c=[];
 for(const p of P){const [d,h]=p.pol||(p.pol=polar(p.lon,p.lat)),dd=d*RAD,hh=(h-b)*RAD;
  const x=Math.abs(Math.asin(Math.sin(dd)*Math.sin(hh)))/RAD; if(x>7)continue;
  const a=mod(Math.atan2(Math.sin(dd)*Math.cos(hh),Math.cos(dd))/RAD,360); if(a<4||a>354)continue; c.push({p,a,x})}
 c.sort((u,v)=>u.a-v.a); const out=[]; let pos=-8;
 for(;;){let w=c.filter(s=>s.a>=pos+15&&s.a<=pos+32); if(!w.length){const n=c.find(s=>s.a>pos+15);if(!n)break;w=[n]}
  w.sort((u,v)=>(u.x+.25*(u.a-pos)+(u.p.q?0:3))-(v.x+.25*(v.a-pos)+(v.p.q?0:3))); out.push(w[0]); pos=w[0].a}
 return out}
const DIRS=['北','北北東','北東','東北東','東','東南東','南東','南南東','南','南南西','南西','西南西','西','西北西','北西','北北西'];
const dirName=b=>DIRS[Math.round(mod(b,360)/22.5)%16];
if(typeof module!=='undefined')module.exports={HOME,dest,polar,stops,dirName,mod};
