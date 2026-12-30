const LAND=topojson.feature(LAND_TOPO,LAND_TOPO.objects.land),BLUE='#2447b8',LIC=['パブリックドメイン','CC BY 3.0','CC BY-SA 3.0'];
const P=POINTS.map(r=>({id:r[0],lat:r[1],lon:r[2],c:r[3],t:r[4],by:r[5],l:r[6],q:r[7],k:r[8],s:r[9]||0,z:r[10]}));
const OTE={id:'ote',lat:HOME[1],lon:HOME[0],c:'大手町',t:'',by:'',k:'',s:0};
const $=i=>document.getElementById(i),EACH=21;let TOTAL=180;
let b=90,plan,t=0,on=false,cur=null,last=0,view=[HOME[0]+38,18];
function make(){const s=stops(b,P);plan=[{p:OTE,a:0},...s,{p:OTE,a:360}];plan.T=EACH;TOTAL=EACH*plan.length}
// 時間と、進んだ角度（0〜360度）を行き来する
const knots=()=>[[0,0],...plan.slice(1,-1).map((s,i)=>[(i+1.5)*plan.T,s.a]),[TOTAL-plan.T/2,360],[TOTAL,360]];
function pos(){const k=knots();for(let i=1;i<k.length;i++)if(t<=k[i][0]){const u=(t-k[i-1][0])/(k[i][0]-k[i-1][0]);return k[i-1][1]+(k[i][1]-k[i-1][1])*u}return 360}
function timeAt(a){const k=knots();for(let i=1;i<k.length;i++)if(a<=k[i][1]){const u=(a-k[i-1][1])/Math.max(1e-6,k[i][1]-k[i-1][1]);return k[i-1][0]+(k[i][0]-k[i-1][0])*u}return 0}
function turn(n){n=mod(Math.round(n),360);if(n===b)return;const a=pos();b=n;stay=0;slot=-1;calm(3);make();t=timeAt(a);label();ahead()}
function label(){const w=[];for(const s of plan)if(s.p.c&&w.at(-1)!==s.p.c)w.push(s.p.c);$('dir').textContent=dirName(b)+'を向く';$('way').replaceChildren(...w.flatMap((n,i)=>{const e=document.createElement('span');e.style.whiteSpace='nowrap';e.textContent=(i?'→ ':'')+n;return[e,' ']}));$('d').setAttribute('aria-valuenow',b);$('d').setAttribute('aria-valuetext',dirName(b));dial()}
function show(p){$('pl').textContent=p?p.c||'':'';$('ti').textContent=p?p.t:'';$('cr').innerHTML='';if(p&&p!==OTE){const a=document.createElement('a');a.href='https://archive.org/details/aporee_'+p.id;a.target='_blank';a.rel='noopener';a.textContent='radio aporee / archive.org';$('cr').append('録音：'+(p.by||'作者名の記載なし')+'　'+LIC[p.l]+'　',a)}}
// ---- 音
let ctx,out,quad,bus,lbus;const mem={},src=[];
const db=new Promise(r=>{try{const q=indexedDB.open('dokoiku-2',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch(e){r(null)}});
async function kept(k,v){const d=await db;if(!d)return;return new Promise(r=>{try{const s=d.transaction('s',v?'readwrite':'readonly').objectStore('s'),q=v?s.put(v,k):s.get(k);q.onsuccess=()=>r(q.result);q.onerror=()=>r()}catch(e){r()}})}
async function bytes(p){if(p===OTE)return Uint8Array.from(atob(OTEMACHI),c=>c.charCodeAt(0)).buffer;
 const h=await kept(p.id);if(h)return h;
 const F=(await(await fetch('https://archive.org/metadata/aporee_'+p.id+'/files')).json()).result||[],f=F.find(f=>/\.mp3$/i.test(f.name))||F.find(f=>/\.(ogg|wav|flac)$/i.test(f.name)&&f.size<15e6);if(!f)throw 0;
 const len=/:/.test(f.length)?f.length.split(':').reduce((a,v)=>a*60+ +v,0):+f.length,n=Math.min(f.size,Math.max(3e5,Math.ceil(f.size/(len||60)*(p.s+36))));
 const r=await fetch('https://archive.org/download/aporee_'+p.id+'/'+encodeURIComponent(f.name),/mp3$/i.test(f.name)?{headers:{Range:'bytes=0-'+(n-1)}}:{});if(!r.ok)throw 0;const a=await r.arrayBuffer();kept(p.id,a);return a}
const raw={};const fetchRaw=p=>raw[p.id]||(raw[p.id]=bytes(p).catch(e=>{delete raw[p.id];throw e}));
function load(p){return mem[p.id]||(mem[p.id]=(async()=>{const x=await ctx.decodeAudioData((await fetchRaw(p)).slice(0));
  // 録音ごとの音量差をそろえる。1秒ごとの大きさの中央値を使い、虫、カエル、鳥は耳につきやすいので控えめにする
  const y=x.getChannelData(0),R=x.sampleRate,from=Math.min(p.s||0,Math.max(0,x.duration-28))*R|0,to=Math.min(x.length,from+28*R),v=[];
  for(let q=from;q+R<=to;q+=R){let e=0,n=0;for(let i=q;i<q+R;i+=5){e+=y[i]*y[i];n++}v.push(Math.sqrt(e/n))}v.sort((a,b)=>a-b);
  p.g=Math.min((p===OTE||/[rsw]/.test(p.k)?.08:.056)/(v[v.length>>1]+1e-6),8);p.from=from/x.sampleRate;p.buf=x;return p})().catch(()=>{p.bad=1;delete mem[p.id]}))}
function trim(keep){for(const id in mem){const p=id==='ote'?OTE:byId[id];if(p&&p.buf&&!keep.includes(p)){p.buf=null;delete mem[id]}}}
const byId=Object.fromEntries(P.map(p=>[p.id,p]));
async function ahead(){if(!ctx)return;const my=plan,i=Math.min(plan.length-1,t/plan.T|0),q=[...plan.slice(i),...plan.slice(0,i)].map(s=>s.p);
 // 向きを変えた先の音も、先に取っておく
 for(const o of [15,-15,30,-30,45,-45]){const s=stops(mod(b+o,360),P),a=pos();if(s.length)q.push(s.reduce((u,v)=>Math.abs(v.a-a)<Math.abs(u.a-a)?v:u).p)}
 const work=async()=>{while(q.length&&my===plan){const p=q.shift();if(!p.bad)await fetchRaw(p).catch(()=>{p.bad=1})}};work();work();work()}
// ---- とどまる：同じ向きのままでいると、ときどき、雨、風、鳥のどれか1つが重なる
// WAIT=始まるまでの秒 GAP=次の機会までの秒 CHANCE=機会ごとに起きる割合 数字は雨、風、鳥の出やすさ
const WAIT=25,GAP=45,CHANCE=.5,LAYERS=[['r','雨',1],['w','風',2],['b','鳥',2]];let fx=true,slot=-1;let stay=0,lays={},lout;
function nearest(k){const m=dest(b,pos()),d=p=>d3.geoDistance([p.lon,p.lat],m),used=[cur,...Object.values(lays).map(y=>y.p)];return P.filter(p=>p.q&&p.k.includes(k)&&!p.bad&&!used.includes(p)&&!plan.some(s=>s.p===p)).reduce((u,v)=>d(v)<d(u)?v:u)}
function hush(y,sec){if(!y.src)return;const n=ctx.currentTime;y.src.g.gain.cancelScheduledValues(n);y.src.g.gain.setTargetAtTime(0,n,sec/3);y.src.n.stop(n+sec*2)}
function calm(sec){for(const k in lays)hush(lays[k],sec);lays={};layText()}
function layText(){const e=$('ly');e.replaceChildren();for(const k in lays){const y=lays[k];if(!y.src)continue;const l=document.createElement('span'),x=document.createElement('b'),a=document.createElement('a');x.textContent=y.n;a.href='https://archive.org/details/aporee_'+y.p.id;a.target='_blank';a.rel='noopener';a.textContent=(y.p.by||'作者名の記載なし')+' / '+LIC[y.p.l]+' / '+y.p.t;l.append(x,a);e.append(l)}}
function weather(){if(!fx)return;const n=Math.floor((stay-WAIT)/GAP),e=lays.e;
 if(n>slot){slot=n;if(!e&&Math.random()<CHANCE){const L=LAYERS.filter(l=>!(cur&&cur.k.includes(l[0])));let x=Math.random()*L.reduce((a,l)=>a+l[2],0);const l=L.find(l=>(x-=l[2])<0)||L[0];lays.e={n:l[1],p:nearest(l[0])}}}
 const y=lays.e;if(!y)return;if(y.p.bad){delete lays.e;return}
 if(!y.src){if(!y.p.buf){load(y.p);return}const t=ctx.currentTime,q=ctx.createBufferSource(),g=ctx.createGain();q.buffer=y.p.buf;join(q,g);g.connect(lbus);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(y.p.g*.6,t+7);q.start(t,y.p.from);y.src={n:q,g};y.end=stay+20;layText()}
 else if(stay>=y.end){hush(y,6);delete lays.e;layText()}}
$('f').onclick=()=>{fx=!fx;if(!fx&&ctx)calm(2);slot=Math.floor((stay-WAIT)/GAP);$('f').textContent='雨・風・鳥：'+(fx?'オン':'オフ');$('f').setAttribute('aria-pressed',fx)};
// 4台のときは 1=東 2=南 3=西 4=北。後半は背中側から近づく。
// Max（jweb~）の中では、左に旅の音、右に雨・風・鳥を出し、4台の音量を g の値で渡す
function gains(){const a=pos(),k=Math.max(0,Math.min(1,(a-150)/60)),v=[0,0,0,0];for(const [h,w] of [[b,Math.cos(k*Math.PI/2)],[b+180,Math.sin(k*Math.PI/2)]]){const u=mod(h-90,360)/90,i=u|0,f=u-i;v[i%4]+=w*w*Math.cos(f*Math.PI/2)**2;v[(i+1)%4]+=w*w*Math.sin(f*Math.PI/2)**2}return v.map(w=>Math.sqrt(.1+.7*w))}
// 虫やカエルの録音は、きつい高音を少し下げる。4台やMaxでは音が1本になる。左右を足すと濁るので、片側だけを使う
function join(s,g,p){if(p&&p!==OTE&&!p.k){const f=ctx.createBiquadFilter();f.type='highshelf';f.frequency.value=5000;f.gain.value=-4;f.connect(g);g=f}
 if((window.max||quad)&&s.buffer.numberOfChannels>1){const x=ctx.createChannelSplitter(2);s.connect(x);x.connect(g,0)}else s.connect(g)}
function play(p){const n=ctx.currentTime,F=6;for(const s of src.splice(0)){s.g.gain.cancelAndHoldAtTime?s.g.gain.cancelAndHoldAtTime(n):s.g.gain.cancelScheduledValues(n);s.g.gain.setTargetAtTime(0,n,F/3);s.n.stop(n+F*2)}
 const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=p.buf;join(s,g,p);g.connect(bus);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(p.g,n+F);s.start(n,p.from);src.push({n:s,g});cur=p;show(p)}
function begin(){if(navigator.audioSession)navigator.audioSession.type='playback';ctx=new(window.AudioContext||window.webkitAudioContext)();const D=ctx.destination;const low=()=>{const f=ctx.createBiquadFilter();f.type='highpass';f.frequency.value=40;return f};const lim=()=>{const c=ctx.createDynamicsCompressor();c.threshold.value=-14;c.knee.value=6;c.ratio.value=8;c.attack.value=.004;c.release.value=.25;return c};const A=low(),B=low();out=lim();lout=lim();A.connect(out);B.connect(lout);bus=A;lbus=B;lout.gn=ctx.createGain();
 if(window.max){const m=ctx.createChannelMerger(2);for(const [g,i] of [[out,0],[lout,1]]){g.channelCount=1;g.channelCountMode='explicit';g.connect(m,0,i)}m.connect(D)}
 else if(D.maxChannelCount>=4){D.channelCount=4;D.channelCountMode='explicit';D.channelInterpretation='discrete';out.channelCount=1;out.channelCountMode='explicit';const m=ctx.createChannelMerger(4);quad=[0,1,2,3].map(i=>{const g=ctx.createGain();out.connect(g).connect(m,0,i);return g});lout.channelCount=1;lout.channelCountMode='explicit';lout.gn.gain.value=.5;lout.connect(lout.gn);for(let i=0;i<4;i++)lout.gn.connect(m,0,i);m.connect(D)}else{out.connect(D);lout.connect(D)}}
// ---- 体の向き：方位の分かるスマートフォンでは、向いた方角がそのまま道すじになる
let hand=false,off=0;
function compass(){const E=window.DeviceOrientationEvent;if(!E||compass.on)return;const go=()=>{compass.on=1;const f=e=>{let h=e.webkitCompassHeading;if(h==null){if(!e.absolute||e.alpha==null)return;h=360-e.alpha}if(!on||hand)return;h=mod(h+((screen.orientation&&screen.orientation.angle)||0),360);const d=Math.abs(mod(h-b+180,360)-180),n=performance.now();if(d<15)off=0;else if(!off)off=n;else if(n-off>500){off=0;turn(Math.round(h/5)*5)}};addEventListener('ondeviceorientationabsolute'in window?'deviceorientationabsolute':'deviceorientation',f)};if(E.requestPermission)E.requestPermission().then(r=>r==='granted'&&go()).catch(()=>{});else go()}
$('b').onclick=async()=>{if(!on){hand=false;compass()}if(!ctx)begin();if(on){on=false;ctx.suspend();$('b').textContent='つづける'}else{await ctx.resume();on=true;last=ctx.currentTime;$('b').textContent='とめる';ahead()}};
// ---- 地球
const cv=$('g'),c=cv.getContext('2d'),pr=d3.geoOrthographic().clipAngle(90),path=d3.geoPath(pr,c),grat=d3.geoGraticule10();
function ring(from,to){const l=[];for(let d=from;d<to;d+=2)l.push(dest(b,d));l.push(dest(b,to));return{type:'LineString',coordinates:l}}
const seen=q=>d3.geoDistance(q,[-pr.rotate()[0],-pr.rotate()[1]])<Math.PI/2;
function draw(){const w=cv.clientWidth,h=cv.clientHeight,r=devicePixelRatio||1;if(cv.width!==(w*r|0)||cv.height!==(h*r|0)){cv.width=w*r;cv.height=h*r}
 c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h);const R=Math.min(w,h)/2-6,a=pos(),m=dest(b,a),go=dest(b,Math.min(360,a+22));
 const tl=go[1]*.75,k=.05;view[0]+=(mod(go[0]-view[0]+180,360)-180)*k;view[1]+=(tl-view[1])*k;pr.scale(R).translate([w/2,h/2]).rotate([-view[0],-view[1]]);
 const P1=(o,f,s,lw)=>{c.beginPath();path(o);if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=lw;c.stroke()}};
 P1({type:'Sphere'},'#fbfbfa','#c9c9c9',1);P1(grat,0,'#eeeeec',.7);P1(LAND,'#ededea','#bdbdbd',.7);
 c.fillStyle='#8d8d8d';for(const p of P){const q=[p.lon,p.lat];if(seen(q)){const [x,y]=pr(q);c.fillRect(x-1,y-1,2,2)}}
 c.lineJoin='round';P1(ring(0,360),0,'#aebbe6',1.6);if(a>.5)P1(ring(0,a),0,BLUE,2.8);
 const mark=plan.slice(1,-1).map((s,i)=>[s,(i+1)*plan.T]);c.font='13px "Zen Kaku Gothic New","Hiragino Sans","Noto Sans CJK JP",sans-serif';c.textBaseline='middle';
 const lab=(s,x,y,f,z)=>{c.font=(z?'700 16px':'13px')+' "Zen Kaku Gothic New","Hiragino Sans","Noto Sans CJK JP",sans-serif';c.lineWidth=4;c.strokeStyle='rgba(255,255,255,.9)';c.strokeText(s,x,y);c.fillStyle=f;c.fillText(s,x,y)};
 for(const [s] of mark){const q=[s.p.lon,s.p.lat];if(!seen(q))continue;const [x,y]=pr(q),n=s.p===cur;c.beginPath();c.arc(x,y,n?7:4,0,7);c.fillStyle=n?'#f2f26b':'#fff';c.fill();c.strokeStyle=BLUE;c.lineWidth=n?2.4:1.7;c.stroke();if(s.p.c&&!(seen(HOME)&&Math.hypot(x-pr(HOME)[0],y-pr(HOME)[1])<34))lab(s.p.c,x+11,y,n?BLUE:'#333',n)}
 if(seen(HOME)){const [x,y]=pr(HOME);c.beginPath();c.arc(x,y,6.5,0,7);c.fillStyle=BLUE;c.fill();lab('大手町',x-62,y-14,BLUE,1)}
 if(a>1&&a<359&&seen(m)){const [x,y]=pr(m);c.beginPath();c.arc(x,y,4.5,0,7);c.fillStyle=BLUE;c.fill()}}
function dial(){const s=[],T=[];for(let i=0;i<24;i++){const q=i*15*RAD,r=i%6?90:86;s.push(`<path d="M${Math.sin(q)*r} ${-Math.cos(q)*r}L${Math.sin(q)*94} ${-Math.cos(q)*94}" stroke="#aaa"/>`)}
 ['北','東','南','西'].forEach((n,i)=>T.push(`<text x="${[0,72,0,-72][i]}" y="${[-72,0,72,0][i]}" text-anchor="middle" dominant-baseline="central" font-size="14" fill="#333" stroke="#fff" stroke-width="3" paint-order="stroke">${n}</text>`));
 $('d').innerHTML=`<circle r="100" fill="#fff" stroke="#c9c9c9"/>${s.join('')}<circle r="46" fill="#f4f4f1" stroke="#d5d5d0"/><g transform="rotate(${b})"><path d="M0 -30L-15 -99.5A100 100 0 0 1 15 -99.5Z" fill="#f2f26b" opacity=".75"/><path d="M0 -26V-98" stroke="${BLUE}" stroke-width="2.4"/><ellipse cy="-14" rx="19" ry="10" fill="#1a1a1a"/><circle cy="-15" r="8.5" fill="#1a1a1a" stroke="#fff" stroke-width="1.5"/></g>${T.join('')}`}
let hold=false;const aim=e=>{const r=$('d').getBoundingClientRect();return mod(Math.atan2(e.clientX-r.x-r.width/2,-(e.clientY-r.y-r.height/2))/RAD,360)};
$('d').onpointerdown=e=>{hold=hand=true;$('d').setPointerCapture(e.pointerId);turn(Math.round(aim(e)/5)*5)};$('d').onpointermove=e=>{if(hold){const n=Math.round(aim(e)/5)*5%360;if(n!==b)turn(n)}};$('d').onpointerup=$('d').onpointercancel=()=>hold=false;
addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();hand=true;turn(b+(e.key==='ArrowRight'?15:-15))}else if(e.key===' '&&e.target!==$('b')){e.preventDefault();$('b').click()}});
function tick(){if(on){const n=ctx.currentTime,dt=n-last;const i=Math.min(plan.length-1,t/plan.T|0),p=plan[i].p;
  if(p.buf&&p!==cur&&!hold)play(p);
  if(cur||p.bad)t+=dt;last=n;if(t>=TOTAL)t=0;
  $('msg').textContent=p.buf||p===cur?'':p.bad?'この場所の音は読み込めません':'音を読み込んでいます';
  if(quad)gains().forEach((g,j)=>quad[j].gain.setTargetAtTime(g,n,.25));
  if(window.max&&n-(tick.m||0)>.05){tick.m=n;window.max.outlet('g',...gains())}
  if(cur&&!hold){stay+=dt;weather()}
  const nx=plan[i+1];if(!p.buf&&!p.bad)load(p);if(nx&&!nx.p.buf&&!nx.p.bad&&p.buf)load(nx.p);trim([p,cur,nx&&nx.p,...Object.values(lays).map(y=>y.p)])}
 draw();requestAnimationFrame(tick)}
make();label();view=[mod(dest(b,28)[0]+180,360)-180,18];tick();
