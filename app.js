(()=>{
// 万字堂 第 1 期。没有后台：金币、选号、预测都记在这台手机里。
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
// h('div.card',{onclick:f},[子…])：做一个元素
function h(sel,a,kids){
  const [tag,...cls]=sel.split('.'),e=document.createElement(tag||'div');
  if(cls.length)e.className=cls.join(' ');
  if(a!=null&&(typeof a!=='object'||Array.isArray(a)||a instanceof Node)){kids=a;a=null}
  for(const k in a||{}){const v=a[k];if(v==null||v===false)continue;if(k.slice(0,2)==='on')e.addEventListener(k.slice(2),v);else if(k==='html')e.innerHTML=v;else e.setAttribute(k,v===true?'':v)}
  for(const c of [].concat(kids==null?[]:kids))if(c!=null&&c!==false)e.append(c.nodeType?c:String(c));
  return e;
}
const fmt=n=>Math.round(n).toLocaleString('en-US');
const pad2=n=>String(n).padStart(2,'0');
const CALM=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const zz=ms=>new Promise(r=>setTimeout(r,ms));
const touched=()=>!navigator.userActivation||navigator.userActivation.hasBeenActive;
const buzz=x=>{if(S.snd&&touched())try{navigator.vibrate&&navigator.vibrate(x)}catch(e){}};
// 安全随机：0 到 n-1，每个一样机会
function fair(n){const m=Math.floor(4294967296/n)*n,a=new Uint32Array(1);do crypto.getRandomValues(a);while(a[0]>=m);return a[0]%n}
const draw4=()=>[fair(10),fair(10),fair(10),fair(10)];
// 马来西亚时间（UTC+8）
const MY=8*36e5;
// 测试用：只在本机，?t=毫秒 定住开始时间，&x=倍数 让时间走快
const TQ=/^(127\.0\.0\.1|localhost)$/.test(location.hostname)?new URLSearchParams(location.search):null,T0=TQ&&+TQ.get('t')||0,TX=TQ&&+TQ.get('x')||1,TB=Date.now();
const now=()=>T0?T0+(Date.now()-TB)*TX:Date.now();
const ymd=t=>new Date(t+MY).toISOString().slice(0,10);
const WD=['星期日','星期一','星期二','星期三','星期四','星期五','星期六'];
const wd=d=>new Date(d+'T00:00:00Z').getUTCDay();
const dNice=d=>{const [y,m,x]=d.split('-');return +m+' 月 '+ +x+' 日'};
// 存档
const KEY='wz1';
const S0=()=>({v:1,ok:0,snd:1,big:0,coin:1000,gift:'',picks:[],bets:[],q:null,slip:[],ops:['M','K','T'],day:'',mk:[],last:null});
let S=S0();
const okLine=l=>l&&/^\d{3,4}$/.test(l.n)?{n:l.n,b:+l.b||0,s:+l.s||0,a:+l.a||0,c:+l.c||0,x:+l.x||0,xt:[...'123SC'].filter(t=>String(l.xt||'').includes(t)).join('')||'1',box:['B','I'].includes(l.box)?l.box:'',o:/^[MKTSG]{1,5}$/.test(l.o||'')?l.o:''}:null;
function load(){try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(o&&o.v===1&&typeof o.coin==='number'&&Array.isArray(o.picks)&&Array.isArray(o.bets))S=Object.assign(S0(),o)}catch(e){}
  S.picks=S.picks.filter(t=>t&&Array.isArray(t.lines)&&t.dates&&Array.isArray(t.ops)&&t.lines.every(okLine));S.picks.forEach(t=>t.lines=t.lines.map(okLine));
  S.slip=(Array.isArray(S.slip)?S.slip:[]).map(okLine).filter(Boolean);if(!Array.isArray(S.mk))S.mk=[];
  if(!(S.day==='w'||Array.isArray(S.day)&&S.day.length&&S.day.every(d=>/^\d{4}-\d\d-\d\d$/.test(d))))S.day='';
  if(!Array.isArray(S.ops)||!S.ops.length)S.ops=['M','K','T'];S.slip.forEach(l=>l.o=l.o||S.ops.join(''));if(!S.last||!Array.isArray(S.last.r)||!S.last.r.length)S.last=null;S.coin=Math.max(0,Math.min(1e12,Math.floor(S.coin)||0))}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
// 每天送 1,000 金币（照马来西亚的日期）
const GIFT=1000;
function gift(){const d=ymd(now());if(S.gift===d)return 0;S.gift=d;const first=!S.giftN;S.giftN=(S.giftN||0)+1;if(first){save();return 0}S.coin+=GIFT;save();return GIFT}
// 规则：五家、开彩时间、玩法赔率（照官方公布的，单位是金币）、对奖、预测题目和价钱。纯计算，测试直接跑它。
// 代号照 站主 给的：M 万能、K 大马彩、T 多多、S 新加坡、G 豪龙
const OPS=[['M','万能','Magnum 4D'],['K','大马彩','Da Ma Cai 1+3D'],['T','多多','Sports Toto 4D'],['S','新加坡','Singapore Pools 4D'],['G','豪龙','Grand Dragon 4D']];
const opName=k=>(OPS.find(o=>o[0]===k)||[,k])[1];
const DRAW_MIN={S:18*60+30},DEF_MIN=19*60,CLOSE_MIN=15;        // 新加坡 6:30 开，别家 7:00；开前 15 分钟截止
const DAILY={G:1};                                               // 豪龙每天开
const drawMin=op=>DRAW_MIN[op]||DEF_MIN;
const drawAt=(d,op)=>Date.parse(d+'T00:00:00Z')-MY+drawMin(op)*6e4;
// 某一家下一次开彩：{d,at,close,w}
function nextDraw(t,op,special){
  for(let i=0;i<10;i++){const d=ymd(t+i*864e5),w=wd(d),at=drawAt(d,op);
    if(drawDay(d,op,special)&&at-CLOSE_MIN*6e4>t)return {d,at,close:at-CLOSE_MIN*6e4,w}}
}
// 七天里面，这一家还可以买的是哪几天：平常 3 天（三、六、日），有特别开彩就 4 天；豪龙 7 天
const drawDay=(d,op,special)=>{const w=wd(d);return !!(DAILY[op]||w===0||w===3||w===6||(op!=='S'&&(special||[]).includes(d)))};
const closeAt=(d,op)=>drawAt(d,op)-CLOSE_MIN*6e4;
function weekOf(t,op,special){const out=[];for(let i=0;i<8;i++){const d=ymd(t+i*864e5),c=closeAt(d,op);if(c>t&&c<=t+7*864e5&&drawDay(d,op,special))out.push(d)}return out}
// 一张票买了哪一家、哪一天：dates 里一天就写日子，几天就写一排。k 是记成绩用的名字
const legs=tk=>tk.ops.flatMap(op=>{const d=tk.dates[op];return Array.isArray(d)?d.map(x=>({op,d:x,k:op+x})):[{op,d,k:op}]});
const legN=(tk,op)=>Array.isArray(tk.dates[op])?tk.dates[op].length:tk.ops.includes(op)?1:0;
// 赔率（每 1 金币；大、小跟官方公布的一样）
const RATE={B:{1:2500,2:1000,3:500,S:180,C:60},S:{1:3500,2:2000,3:1000}};
// 三个字：A 只看头奖后面三个字，C 看头奖、二奖、三奖后面三个字（赔率照 站主 给的表）
const RATE3={a:800,c:266.66};
// Super A（4A）：四个字，五种奖分开买，买哪一种就只看哪一种（站主 给的表：A1 A2 A3 赔 7,250，D4 E4 赔 725）。一行里 x 是每种多少，xt 是买哪几种
const RATE4={1:7250,2:7250,3:7250,S:725,C:725},XT='123SC',XC={1:'4A',2:'4B',3:'4C',S:'4D',C:'4E'},xN=l=>(l.x||0)*(l.xt||'1').length;
const TIER={1:'头奖',2:'二奖',3:'三奖',S:'特别奖',C:'安慰奖'};
// iBox：1 金币包全部排列，奖金照官方表除开
const IBOX={24:{B:{1:105,2:42,3:21,S:8,C:3},S:{1:146,2:84,3:42}},12:{B:{1:209,2:84,3:42,S:15,C:5},S:{1:292,2:167,3:84}},
            6:{B:{1:417,2:167,3:84,S:30,C:10},S:{1:584,2:334,3:167}},4:{B:{1:625,2:250,3:125,S:45,C:15},S:{1:875,2:500,3:250}}};
// 一个号码（三个字或四个字）的全部不同排列
function perms(n){const out=new Set(),a=[...n];(function f(p,r){if(!r.length){out.add(p);return}r.forEach((c,i)=>f(p+c,r.filter((_,j)=>j!==i)))})('',a);return [...out]}
// 一行：{n 号码（3 或 4 个字）, b 大, s 小, a A, c C, x 4A, xt 4A 买哪几种奖, box ''普通 'B'套 'I'iBox}
// 套 = 每一种排列都写一行，每行都赔足；iBox 只管大、小，A 和 C 照写的号码算。一家要多少金币：
const amts=l=>(l.b||0)+(l.s||0)+(l.a||0)+(l.c||0)+xN(l);
const lineCost=l=>amts(l)*(l.box==='B'?perms(l.n).length:1);
const inOp=(l,op)=>!l.o||l.o.includes(op);                         // 这一行有没有买这一家（旧的票没写，就是全部都买）
const nums=l=>(l||[]).filter(x=>x);
// 一个四字号码在一期里中什么：'1' '2' '3' 'S' 'C' 或 null
function hit(n,dr){if(!dr)return null;const i=dr.p.indexOf(n);if(i>=0)return String(i+1);if(nums(dr.s).includes(n))return 'S';if(nums(dr.c).includes(n))return 'C';return null}
const full=dr=>!!dr&&dr.p.length===3&&nums(dr.p).length===3&&nums(dr.s).length===10&&nums(dr.c).length===10;
const tail=n=>n.slice(-3);
// 一行在一期赢多少：{w 金币（零头不算）, hits:[{bet 'b''s''a''c', t 哪个奖, n 开出的号码, w}]}
function winOf(l,dr){const R={w:0,hits:[]};if(!dr)return R;
  const P=perms(l.n),k=P.length,bx=k>1?l.box:'',add=(bet,t,n,w)=>{if(w>0){R.w+=w;R.hits.push({bet,t,n,w})}};
  if(l.n.length===4&&(l.b||l.s)){const tb=bx==='I'?IBOX[k]:RATE;
    for(const x of bx?P:[l.n]){const t=hit(x,dr);if(!t)continue;add('b',t,x,(l.b||0)*(tb.B[t]||0));add('s',t,x,(l.s||0)*(tb.S[t]||0))}}
  if(l.a||l.c)for(const x of bx==='B'?P:[l.n])dr.p.forEach((q,i)=>{if(tail(q)!==tail(x))return;if(!i)add('a','1',q,(l.a||0)*RATE3.a);add('c',String(i+1),q,(l.c||0)*RATE3.c)});
  if(l.x&&l.n.length===4)for(const x of bx==='B'?P:[l.n]){const t=hit(x,dr);if(t&&(l.xt||'1').includes(t))add('x',t,x,l.x*RATE4[t])}
  R.w=Math.floor(R.w+1e-6);return R}
const topHit=hits=>hits.slice().sort((a,b)=>b.w-a.w)[0]||null;
const betName=x=>(x.bet==='b'?'大 · ':x.bet==='s'?'小 · ':'')+hitName(x);
const hitName=x=>x.bet==='a'?'A · 头奖三个字':x.bet==='c'?'C · '+TIER[x.t]+'三个字':x.bet==='x'?XC[x.t]+' · '+TIER[x.t]:TIER[x.t];
// 照他们单上的写法：4A5-4B5-4C5-4D5-4E5
const xCode=l=>[...(l.xt||'1')].map(t=>XC[t]+l.x).join('-');
const xName=t=>t===XT?'五种奖':t==='123'?'头二三奖':t.length===1?TIER[t]:[...t].map(k=>({1:'头',2:'二',3:'三',S:'特',C:'安'})[k]).join('')+'奖';
// 电脑随机开一期（只给「试开」看样子用）
function randDraw(op,d){const u=new Set();while(u.size<23)u.add(String(fair(1e4)).padStart(4,'0'));const a=[...u];return {d,op,no:'',p:a.slice(0,3),s:a.slice(3,13),c:a.slice(13)}}
// —— 预测题目：都是看一组四个数字 a[0..3] ——
const QS=[
 ['sum18','四个数字加起来会<b>超过 18</b> 吗？',a=>a[0]+a[1]+a[2]+a[3]>18],
 ['pair','会不会有<b>两个一样的数字</b>？',a=>new Set(a).size<4],
 ['odd','最后一个数字是<b>单数</b>吗？',a=>a[3]%2===1],
 ['big1','第一个数字会<b>大过 5</b> 吗？',a=>a[0]>5],
 ['has8','会不会出现 <b>8</b>？',a=>a.includes(8)],
 ['has0','会不会出现 <b>0</b>？',a=>a.includes(0)],
 ['head','头两个数字加起来，会<b>大过</b>后两个吗？',a=>a[0]+a[1]>a[2]+a[3]],
 ['twin','会不会有<b>两个一样的数字连在一起</b>？',a=>a[0]===a[1]||a[1]===a[2]||a[2]===a[3]],
 ['step','会不会有<b>连号</b>（像 3 4 或 7 6）？',a=>Math.abs(a[0]-a[1])===1||Math.abs(a[1]-a[2])===1||Math.abs(a[2]-a[3])===1],
 ['low','四个数字会不会<b>全部小过 7</b>？',a=>a.every(x=>x<7)],
 ['sum12','四个数字加起来会<b>不到 12</b> 吗？',a=>a[0]+a[1]+a[2]+a[3]<12],
 ['big3','会不会有<b>三个以上大过 4</b> 的数字？',a=>a.filter(x=>x>4).length>=3],
 ['ends','<b>头尾两个数字</b>会一样吗？',a=>a[0]===a[3]],
 ['max9','最大的那个数字是 <b>9</b> 吗？',a=>Math.max(...a)===9],
 ['even2','会不会<b>刚好两个双数</b>？',a=>a.filter(x=>x%2===0).length===2],
 ['mid','中间两个数字加起来会<b>超过 9</b> 吗？',a=>a[1]+a[2]>9],
];
const P0={};(()=>{for(const q of QS){let c=0;for(let n=0;n<1e4;n++){const a=[n/1000|0,(n/100|0)%10,(n/10|0)%10,n%10];if(q[2](a))c++}P0[q[0]]=c/1e4}})();
const qOf=k=>QS.find(q=>q[0]===k);
const LB=320;
const mkNew=k=>{const p=P0[k];return {k,y:LB*Math.log(p),n:LB*Math.log(1-p)}};
const mkP=m=>{const a=Math.exp(m.y/LB),b=Math.exp(m.n/LB);return a/(a+b)};
function mkBuy(m,side,amt){const a=Math.exp(m.y/LB),b=Math.exp(m.n/LB),T=(a+b)*Math.exp(amt/LB),me=side?a:b,ot=side?b:a,sh=LB*Math.log((T-ot)/me);if(side)m.y+=sh;else m.n+=sh;return sh}
const mkQuote=(m,side,amt)=>mkBuy({y:m.y,n:m.n},side,amt);
function pickQs(n){const pool=QS.filter(q=>P0[q[0]]>.12&&P0[q[0]]<.88).map(q=>q[0]),out=[];while(out.length<n&&pool.length)out.push(pool.splice(fair(pool.length),1)[0]);return out}
// 声音全部现场算：柜台机器的按键、打印机、印章、转轮、铜钟、金币。没有用任何录音档。
const sfx=(()=>{
  let ac,out;
  // 总出口的安全阀：平常照原样，几个声音叠在一起太响时柔和收住，不会破音
  const valve=(c,o)=>{const g=c.createGain(),w=c.createWaveShaper(),k=new Float32Array(2049);for(let i=0;i<2049;i++){const x=(i/1024-1)*2.125,a=Math.abs(x);k[i]=Math.sign(x)*(a<.6?a:.6+.34*Math.tanh((a-.6)/.34))}g.gain.value=.4;w.curve=k;w.oversample='2x';o.connect(g).connect(w).connect(c.destination)};
  const on=()=>S.snd&&(ac||touched()||TQ)&&(ac||(()=>{try{ac=new (window.AudioContext||window.webkitAudioContext)();out=ac.createDynamicsCompressor();out.threshold.value=-10;valve(ac,out)}catch(e){}})(),ac&&(ac.state==='suspended'&&ac.resume(),1));
  const ring=(f,t,d,g,type='sine')=>{const o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.value=f;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.004);v.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(v).connect(out);o.start(t);o.stop(t+d+.02)};
  const noise=(t,d,g,f,q=1)=>{const n=Math.ceil(ac.sampleRate*d),b=ac.createBuffer(1,n,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.2);const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),v=ac.createGain();s.buffer=b;fl.type='bandpass';fl.frequency.value=f;fl.Q.value=q;v.gain.value=g;s.connect(fl).connect(v).connect(out);s.start(t)};
  const bell=(f,t,g,d=1.6)=>{[[1,1],[2.01,.5],[2.74,.34],[4.07,.2],[5.43,.12]].forEach(([m,a],i)=>ring(f*m,t,d/(1+i*.5),g*a))};
  const drum=(t,g,f=70)=>{const o=ac.createOscillator(),v=ac.createGain();o.frequency.setValueAtTime(f*2.2,t);o.frequency.exponentialRampToValueAtTime(f,t+.09);v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.0001,t+.5);o.connect(v).connect(out);o.start(t);o.stop(t+.55);noise(t,.06,g*.5,900,.7)};
  const coin=(t,g)=>{const f=2400+Math.random()*1800;ring(f,t,.22,g*.5);ring(f*1.48,t,.16,g*.3);noise(t,.03,g*.4,6000,2)};
  // 打印机的马达：低沉的嗡，跟着一行一行抖
  const motor=(t,d,g)=>{const o=ac.createOscillator(),v=ac.createGain(),m=ac.createOscillator(),mg=ac.createGain(),lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;o.type='sawtooth';o.frequency.value=96;m.type='square';m.frequency.value=18;mg.gain.value=g*.45;m.connect(mg).connect(v.gain);
    v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.012);v.gain.setValueAtTime(g,t+d-.02);v.gain.linearRampToValueAtTime(0,t+d);o.connect(lp).connect(v).connect(out);o.start(t);o.stop(t+d+.02);m.start(t);m.stop(t+d+.02)};
  const dots=(t,d)=>{for(let i=0;i<Math.floor(d/.055);i++)noise(t+i*.055,.034,.62,2300+(i%3)*520,2.2)};
  const P=f=>(...a)=>{if(on())try{f(ac.currentTime+.01,...a)}catch(e){}};
  return {
    tap:P(t=>{noise(t,.035,1.6,1800,1.2);ring(520,t,.05,.2)}),
    key:P(t=>{const f=1180+Math.random()*120;noise(t,.018,2.3,3200,2);noise(t+.03,.014,.85,2100,2);ring(f,t,.03,.19,'square')}),   // 按下去一声，弹回来一声
    fn:P(t=>{noise(t,.03,2.4,1500,1.4);ring(620,t,.05,.32,'triangle');noise(t+.036,.014,.8,1700,2)}),
    led:P((t,i=0,yes=1)=>{noise(t,.02,2,2600,2);ring([523,587,659,784,880][i]*(yes?1:.5),t,.16,yes?.46:.36,'triangle')}),
    feed:P(t=>{motor(t,.2,.16);dots(t,.2);noise(t+.2,.03,.7,1400,1.5)}),                            // 纸走一行
    add:P(t=>{motor(t,.2,.16);dots(t,.2);ring(1320,t+.2,.1,.2);ring(1760,t+.25,.12,.16)}),
    print:P(t=>{motor(t,1.1,.2);dots(t,1.1);noise(t+1.13,.13,.9,3800,.6);noise(t+1.19,.08,.6,6000,.8)}),   // 一行一行印，最后撕纸
    stamp:P(t=>{drum(t,.8,84);noise(t,.05,1.6,620,.8);noise(t+.014,.05,.7,1700,1)}),
    whoosh:P(t=>{const n=Math.ceil(ac.sampleRate*.26),b=ac.createBuffer(1,n,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n);const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),v=ac.createGain();s.buffer=b;fl.type='bandpass';fl.Q.value=1.1;fl.frequency.setValueAtTime(500,t);fl.frequency.exponentialRampToValueAtTime(3600,t+.24);v.gain.value=.7;s.connect(fl).connect(v).connect(out);s.start(t)}),
    err:P(t=>{ring(196,t,.12,.3,'triangle');ring(156,t+.11,.2,.32,'triangle');noise(t,.03,.8,700,1)}),
    reel:P((t,d=.9)=>{let x=0,g=.028;while(x<d){noise(t+x,.022,.75,1300+Math.random()*500,2.4);x+=g;g*=1.045}}),       // 转轮，越转越慢
    stop:P((t,i=0)=>{drum(t,.55,105);noise(t,.03,1.1,900,1.2);bell(392*Math.pow(1.122,i*2),t+.015,.2,1.1)}),
    fall:P(t=>{const n=Math.ceil(ac.sampleRate*.22),b=ac.createBuffer(1,n,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*Math.pow(i/n,1.6);const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),v=ac.createGain();s.buffer=b;fl.type='bandpass';fl.Q.value=1.4;fl.frequency.setValueAtTime(1900,t);fl.frequency.exponentialRampToValueAtTime(520,t+.2);v.gain.value=.66;s.connect(fl).connect(v).connect(out);s.start(t)}),   // 球掉下来的风声
    land:P((t,i=0)=>{const tok=(t,g)=>{noise(t,.02,g*1.5,2300,1.4);ring(642,t,.07,g*.62,'triangle');ring(1310,t,.045,g*.36);ring(203,t,.11,g*.7)};drum(t,.46,96);tok(t,1);tok(t+.31,.36);tok(t+.455,.17);tok(t+.523,.08);bell(392*Math.pow(1.122,i*2),t+.012,.2,1.2)}),   // 落在黑漆盘上，再弹三下
    gild:P((t,n=4)=>{for(let i=0;i<n;i++){bell([784,988,1175,1568][4-n+i],t+i*.07,.15,1.1);noise(t+i*.07,.05,.5,7800,3)}}),   // 一颗一颗变金
    pick:P(t=>{noise(t,.05,1.7,1200,1);ring(330,t,.09,.4)}),
    buy:P(t=>{coin(t,.5);coin(t+.07,.4)}),
    tick:P(t=>{noise(t,.03,2.5,2600,3);ring(2000,t,.03,.14)}),
    last:P((t,i)=>{noise(t,.04,1.4,2200,2);ring(300+(i||0)*40,t,.12,.3)}),
    close:P(t=>{drum(t,.8,64);bell(196,t+.02,.25,2.2)}),
    roll:P(t=>{for(let i=0;i<9;i++)noise(t+i*.11,.05,.7,900+Math.random()*700,2)}),
    ball:P((t,i)=>{drum(t,.55,90);bell(392*Math.pow(1.122,i*2),t+.03,.34,1.8)}),
    yes:P(t=>{bell(523,t,.3,1.2);bell(784,t+.12,.26,1.4)}),
    no:P(t=>{drum(t,.5,58);ring(110,t,.4,.12)}),
    cash:P((t,n=8)=>{for(let i=0;i<n;i++)coin(t+i*.055+Math.random()*.02,.5)}),
    // 雪橇铃，和《铃儿响叮当》头一句（1857 年的老歌，早就没有版权）
    sleigh:P(t=>{for(let i=0;i<4;i++){noise(t+i*.17,.05,.9,7200,3);noise(t+i*.17+.02,.05,.5,9400,4);ring(3150,t+i*.17,.09,.05);ring(4210,t+i*.17,.08,.04)}}),
    jingle:P(t=>{let x=0;for(const [f,b] of [[659,1],[659,1],[659,2],[659,1],[659,1],[659,2],[659,1],[784,1],[523,1.5],[587,.5],[659,3]]){ring(f*2,t+x,.5,.17);ring(f*4,t+x,.26,.06);ring(f*6.02,t+x,.12,.03);x+=b*.19}for(let i=0;i<15;i++){noise(t+i*.19,.045,i%2?.3:.5,7600,3)}}),
    big:P(t=>{drum(t,.72,60);drum(t+.18,.62,60);bell(262,t+.3,.33,2.6);bell(392,t+.42,.29,2.6);bell(523,t+.54,.29,2.8);for(let i=0;i<22;i++)coin(t+.6+i*.05,.45)}),
  };
})();
// 外框：换页、logo、金币、提示、弹出层、年龄确认、大字
const V=()=>$('#v'),OV=()=>$('#ov');
const WIDE=matchMedia('(min-width:960px)');
const lg=(op,cls)=>h('span.lg.'+op+(cls?'.'+cls:''),h('img',{src:'./img/lg-'+op.toLowerCase()+'.png',alt:opName(op),draggable:'false'}));
const plate=(n,c='q')=>h('div.pl.'+c.split(' ').join('.'),[...String(n)].map(d=>h('i',d)));
const drawOf=(d,op)=>DATA().draws.find(x=>x.d===d&&x.op===op);
const slots=(n,big,cur)=>h('div.slots'+(big?'.big':''),[0,1,2,3].map(i=>h('i'+(cur&&i===n.length?'.cur':''),n[i]||'')));
// 金币：hold = 先不讲出来的（等对奖演完才加上去）
let coinShown=-1,coinHold=0;
function coinUI(anim){const e=$('#coin'),to=Math.max(0,S.coin-coinHold);if(!anim||coinShown<0||CALM()){coinShown=to;e.textContent=fmt(to);return}
  const from=coinShown,t0=performance.now();coinShown=to;if(to!==from){const c=$('.coin');c.classList.remove('bump');void c.offsetWidth;c.classList.add('bump')}
  (function f(t){const k=Math.min(1,Math.max(0,(t-t0)/700)),v=from+(to-from)*(1-Math.pow(1-k,3));if(coinShown!==to)return;e.textContent=fmt(v);if(k<1)requestAnimationFrame(f)})(t0)}
function toast(msg,gold){$$('.toast').forEach(t=>t.remove());const t=h('div.toast'+(gold?'.g':''),{role:'status'},msg);OV().append(t);setTimeout(()=>t.classList.add('out'),2200);setTimeout(()=>t.remove(),2600)}
// 弹出来的一张纸。o={onClose,key 键盘,cls,lock 不能点外面关}
const sheets=[];
// 弹出来的时候，手机最上面那条（时间、电池）也跟着变暗。安卓有用；iPhone 的 Safari 自己决定，改不到
const barUI=()=>{const s=$$('.shade').pop(),m=$('meta[name=theme-color]');m.content=!s?'#d9282f':s.classList.contains('full')?'#eceef2':s.classList.contains('tkv')?'#3b151c':'#661c23'};
function sheet(kids,o){o=typeof o==='function'?{onClose:o}:o||{};const box=h('div.sheet',{role:'dialog','aria-modal':'true',tabindex:-1},kids),bg=h('div.shade'+(o.cls?'.'+o.cls:''),{onclick:e=>{if(e.target===bg&&!o.lock)close()}},box),me={close,key:o.key,lock:o.lock};
  function close(){const i=sheets.indexOf(me);if(i<0)return;sheets.splice(i,1);bg.remove();barUI();o.onClose&&o.onClose()}
  sheets.push(me);OV().append(bg);barUI();box.focus({preventScroll:true});return close}
function gate(){if(S.ok)return;const me={lock:1,close(){}};const bg=h('div.shade.full',h('div.sheet.gate',{role:'dialog','aria-modal':'true'},[
  h('div.seal.lg2','万'),h('h1','万字堂'),
  h('p','这里只给 21 岁以上的成年人。'),
  h('p.dim','免费玩，不收钱。金币不能买、不能换钱，只是好玩，请不要拿来赌钱。号码以各家官方公布的为准，本站不是任何博彩公司的官方网站。'),
  h('button.btn.pri.wide',{type:'button',onclick:()=>{S.ok=1;save();sfx.pick();sheets.splice(sheets.indexOf(me),1);bg.remove();barUI();afterGate()}},'我满 21 岁，进去'),
  h('a.btn.sec.wide',{href:'about:blank'},'我还没满，离开')]));sheets.push(me);OV().append(bg);barUI()}
// 金币雨：先画好十六个角度，掉下来只是贴图
function coins(n=70,on){if(CALM())return;const W=innerWidth,H=innerHeight,D=Math.min(2,devicePixelRatio||1),c=h('canvas.fx'),g=c.getContext('2d');c.width=W*D;c.height=H*D;OV().append(c);g.scale(D,D);
  const R=26,K=16,SP=Array.from({length:K},(_,i)=>{const k=document.createElement('canvas');k.width=k.height=R*2+8;const x=k.getContext('2d'),cs=Math.cos(i/K*Math.PI),w=Math.max(.09,Math.abs(cs));x.translate(R+4,R+4);
    x.save();x.scale(w,1);x.fillStyle='#8a5a08';x.beginPath();x.arc(0,2.5,R,0,7);x.fill();const f=x.createLinearGradient(-R,-R,R,R);f.addColorStop(0,'#fff0b0');f.addColorStop(.45,'#f3bd2a');f.addColorStop(1,'#c4860f');x.fillStyle=f;x.beginPath();x.arc(0,0,R,0,7);x.fill();
    x.strokeStyle='rgba(122,78,4,.55)';x.lineWidth=2.6;x.beginPath();x.arc(0,0,R*.76,0,7);x.stroke();x.fillStyle='rgba(122,78,4,.72)';x.font='700 '+R*.95+'px "PingFang SC",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('万',0,1);x.restore();return k});
  const A=Array.from({length:n},()=>({x:W*(.04+.92*Math.random()),y:-30-Math.random()*H*.75,vx:(Math.random()-.5)*70,vy:90+Math.random()*160,s:.34+Math.random()*.42,a:Math.random()*K,w:(7+Math.random()*12)*(Math.random()<.5?-1:1),b:0}));
  const bx=on&&on.isConnected?on.getBoundingClientRect():null;                 // 掉到卡片上沿会弹开，不会盖住字
  let t0=performance.now(),L=t0;(function f(t){const dt=Math.min(.033,Math.max(0,(t-L)/1000));L=t;g.clearRect(0,0,W,H);let live=0;
    for(const p of A){p.vy+=1150*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.w*dt;if(bx&&p.vy>0&&p.x>bx.left-6&&p.x<bx.right+6&&p.y>bx.top-9&&p.y<bx.top+26){p.y=bx.top-9;p.vy*=-(.3+Math.random()*.25);p.vx+=(p.x-(bx.left+bx.width/2))*1.5+(Math.random()-.5)*90;p.h=(p.h||0)+1}if(p.y>H-14&&!p.b&&p.vy>0){p.b=1;p.vy*=-.34;p.vx*=1.5}if(p.y<H+60)live++;const k=SP[((Math.floor(p.a)%K)+K)%K],z=k.width*p.s;g.drawImage(k,p.x-z/2,p.y-z/2,z,z)}
    if(live&&t-t0<5200&&c.isConnected)requestAnimationFrame(f);else c.remove()})(t0)}
const VIEWS={};let curView='',curSub='';
function go(){if(/^#d\//.test(location.hash))readShared();const [t,sub]=(location.hash||'#home').slice(1).split('/'),id=VIEWS[t]?t:'home';curView=id;curSub=sub||'';keyHandler=null;
  $$('.tabs a').forEach(a=>{a.classList.toggle('on',a.dataset.t===id);a.dataset.t===id?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  $$('.toast').forEach(t=>t.remove());while(sheets.length&&!sheets[sheets.length-1].lock)sheets[sheets.length-1].close();
  const v=V();v.textContent='';v.className='scr v-'+id;VIEWS[id](v);scrollTo(0,0);SNOW.scan()}
const redraw=()=>{const y=scrollY,v=V();v.textContent='';VIEWS[curView](v);scrollTo(0,y);SNOW.scan()};
const bigUI=()=>{document.documentElement.classList.toggle('bigt',!!S.big);$('#big').setAttribute('aria-pressed',S.big?'true':'false')};
// 每秒跳一次的东西（倒数）登记在这里，换页就清掉
let ticks=[];setInterval(()=>{const cur=ticks;ticks=[];const keep=cur.filter(f=>{try{return f()!==false}catch(e){return false}});ticks=keep.concat(ticks)},250);   // 跳的时候新登记的不能丢
const onTick=f=>{ticks.push(f);f()};
// 成绩资料
const DATA=()=>window.WZ_DATA||{draws:[],special:[]};
const latest=op=>DATA().draws.filter(x=>x.op===op).sort((a,b)=>a.d<b.d?1:-1)[0];
const cd=ms=>{let s=Math.max(0,Math.floor(ms/1000));const hh=Math.floor(s/3600),m=Math.floor(s%3600/60);s%=60;return [pad2(Math.min(hh,99)),pad2(m),pad2(s)]};
// 节日气氛：照日期自己换，右上角的雪花键可以关。圣诞＝飘雪、积雪、彩灯、圣诞帽。
// 以后农历新年（羊年）：在 FEST 加一行，写完整日期（例如 2027-01-16 到 2027-02-20），再写那时飘什么、挂什么
const FEST=[{id:'xmas',from:'12-01',to:'01-03'}];
const festAt=t=>{const d=ymd(t);return FEST.find(({from:a,to:b})=>{const x=a.length===5?d.slice(5):d;return a<=b?x>=a&&x<=b:x>=a||x<=b})||null};
const xmasT=t=>(festAt(t)||{}).id==='xmas',festOn=()=>S.fest!==0&&!!festAt(now());
const SNOW=(()=>{
  const SEL='.night,.rc,.mks,.card:not(.wl),.wlw,.mc,.tabs,.drums',keep=new Map(),R=(a,b)=>a+Math.random()*(b-a),seed=s=>()=>(s=s*16807%2147483647)/2147483647;
  let cv,g,W=0,H=0,D=1,raf=0,last=0,fr=0,sy=0,F=[],P=[],B=[],blue,white,pat,vis=[],grow=0;
  // 雪花：四种小碎片、两种六角的，一套蓝（白底用），一套白（对奖那种满版颜色用）
  function sprites(col){return Array.from({length:6},(_,i)=>{const c=document.createElement('canvas'),x=c.getContext('2d'),big=i>3,r=big?7:3.6,z=r*2+4;c.width=c.height=Math.ceil(z*D);x.scale(D,D);x.translate(z/2,z/2);x.fillStyle=x.strokeStyle=col;
    if(big){x.lineWidth=1.2;x.lineCap='round';for(let k=0;k<6;k++){x.rotate(Math.PI/3);x.beginPath();x.moveTo(0,0);x.lineTo(0,-r);const m=i===4?.55:.4;x.moveTo(-r*.3,-r*(m+.3));x.lineTo(0,-r*m);x.lineTo(r*.3,-r*(m+.3));x.stroke()}}
    else{const q=seed(i*977+131);x.beginPath();for(let k=0;k<7;k++){const a=k/7*Math.PI*2,m=r*(.5+q()*.5);x.lineTo(Math.cos(a)*m,Math.sin(a)*m*.82)}x.closePath();x.fill()}return {c,z}})}
  function speck(){const c=document.createElement('canvas'),x=c.getContext('2d'),q=seed(4711);c.width=c.height=96;for(let i=0;i<210;i++){x.fillStyle=q()<.55?'rgba(120,170,220,'+(.12+q()*.2)+')':'rgba(255,255,255,'+(.4+q()*.5)+')';x.beginPath();x.arc(q()*96,q()*96,.5+q()*.8,0,7);x.fill()}return x.createPattern(c,'repeat')}
  const spawn=(p,top)=>{const big=Math.random()<.17;p.k=big?4+(Math.random()*2|0):Math.random()*4|0;p.s=big?R(.62,1.1):R(.5,1.05);p.vy=R(26,44)*(.6+p.s*.55);p.ph=R(0,6.3);p.w=R(.6,1.4);p.a=R(0,6.3);p.sp=R(-.9,.9);p.o=big?R(.5,.8):R(.62,.95);p.x=R(-10,W+10);p.y=top?R(-40,-10):R(0,H);p.L=null;
    if(Math.random()<.5&&vis.length){const l=vis[Math.random()*vis.length|0];p.L=l;p.x=l.x+R(.04,.96)*l.w;if(top)p.y=Math.max(-12,Math.min(l.y-60,p.y))}return p};
  // —— 积雪：每一块的上沿一条，跟着那一块走 ——
  function pile(el){const w=el.offsetWidth,tab=el.matches('.tabs');if(w<40||!el.offsetHeight||tab&&innerWidth>=960)return null;const full=el.getBoundingClientRect().left<4,pad=full?0:3,wide=innerWidth>=960,
      max=tab?8:el.matches('.mc')?wide?14:10:el.matches('.drums')?14:wide?14:10,r=tab?0:Math.min(24,parseFloat(getComputedStyle(el).borderTopLeftRadius)||0),n=Math.max(9,Math.round(w/7)),h0=max+16,key=el.className.replace(/ ?(on|bump)\b/g,'')+[...el.parentNode.children].filter(x=>x.className===el.className).indexOf(el)+(el.closest('.rv')?'r':'')+n;
    const q=seed([...key].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)&0x7ffffff|1),a=q()*6,b=q()*6,c=q()*6,d=q()*6,wv=i=>.52+.25*Math.sin(i*.19+a)+.16*Math.sin(i*.47+b)+.07*Math.sin(i*1.07+c);
    const c2=h('canvas.pile',{'aria-hidden':'true'});c2.width=Math.ceil((w+pad*2)*D);c2.height=h0*D;c2.style.cssText=`left:${-pad}px;top:${-(max+4)}px;width:${w+pad*2}px;height:${h0}px`;
    const tp=Float32Array.from({length:n},(_,i)=>max*(.42+.58*wv(i))),old=keep.get(key),l={el,cv:c2,g:c2.getContext('2d'),w,n,max,r,pad,h0,tp,ov:Float32Array.from({length:n},(_,i)=>1.2+3.6*Math.max(0,.5+.5*Math.sin(i*.37+d)+.25*Math.sin(i*.9+b))),h:old||tp.map(v=>v*(CALM()?1:.5)),fix:tab||!!el.closest('.rv'),flat:tab,x:0,y:0};
    keep.set(key,l.h);el.prepend(c2);el.__p=l;draw(l);return l}
  function draw(l){const {g:x,w,n,h,ov,max,r,pad,h0,flat}=l,T=max+4,a=flat?-6:r?r*.26:-1.5,sp=w-2*a,xs=i=>pad+a+i/(n-1)*sp,drop=u=>{const d=Math.max(0,Math.min(u,w-u));return d<r?r-Math.sqrt(r*r-(r-d)*(r-d)):0},dp=i=>drop(a+i/(n-1)*sp),
      ed=i=>{const e=Math.min(1,Math.min(i,n-1-i)/(n-1)*sp/13);return Math.sqrt(1-(1-e)*(1-e))},top=i=>T+dp(i)-h[i]*ed(i)-.5,bot=i=>T+dp(i)+ov[i]*ed(i)*Math.min(1,.35+h[i]/max),e0=i=>r?T+dp(i)+.6:(top(i?n-2:1)+bot(i?n-2:1))/2,m=n-2;
    // 两头是圆的，像真的雪堆
    const path=dy=>{x.beginPath();x.moveTo(xs(0),e0(0)+dy);x.quadraticCurveTo(xs(0),top(1)+dy,xs(1),top(1)+dy);for(let i=2;i<=m;i++)x.quadraticCurveTo(xs(i-1),top(i-1)+dy,(xs(i-1)+xs(i))/2,(top(i-1)+top(i))/2+dy);x.lineTo(xs(m),top(m)+dy);x.quadraticCurveTo(xs(n-1),top(m)+dy,xs(n-1),e0(n-1)+dy);
      x.quadraticCurveTo(xs(n-1),bot(m)+dy,xs(m),bot(m)+dy);for(let i=m;i>1;i--)x.quadraticCurveTo(xs(i),bot(i)+dy,(xs(i)+xs(i-1))/2,(bot(i)+bot(i-1))/2+dy);x.lineTo(xs(1),bot(1)+dy);x.quadraticCurveTo(xs(0),bot(1)+dy,xs(0),e0(0)+dy);x.closePath()};
    x.setTransform(D,0,0,D,0,0);x.clearRect(0,0,w+pad*2,h0);path(1.7);x.fillStyle='rgba(26,60,104,.2)';x.fill();path(0);const f=x.createLinearGradient(0,T-max,0,T+5);f.addColorStop(0,'#fff');f.addColorStop(.5,'#edf5fd');f.addColorStop(1,'#c2daf1');x.fillStyle=f;x.fill();x.fillStyle=pat;x.fill();x.lineWidth=.9;x.strokeStyle='rgba(126,170,212,.75)';x.stroke();l.d=h.slice()}
  function scan(){if(!cv)return;for(const el of $$(SEL)){const l=el.__p;if(l&&l.cv.parentNode===el){if(Math.abs(l.w-el.offsetWidth)<2)continue;l.cv.remove()}el.__p=null;pile(el)}
    const up=!!$('.rv,.tkv,.fin');cv.classList.toggle('up',up);cv.__w=!!$('.rv,.tkv');vis=[];const t=performance.now(),dt=Math.min(1,(t-grow)/1000);grow=t;
    for(const el of $$(SEL)){const l=el.__p;if(!l)continue;const r=el.getBoundingClientRect();l.x=r.left;l.y=r.top;l.vw=r.width;if(r.top>-20&&r.top<H+20&&r.width)vis.push(l);let m=0;for(let i=0;i<l.n;i++){l.h[i]+=(l.tp[i]-l.h[i])*dt/16;m=Math.max(m,Math.abs(l.h[i]-l.d[i]))}if(m>.3)draw(l)}
    if($('.rv'))vis=vis.filter(l=>l.el.closest('.rv'))}
  // 一震，雪掉下来：k 多少，x 只掉那附近
  function shake(el,k=.6,px){const l=el&&el.__p;if(!l||!raf)return;const r=el.getBoundingClientRect(),z=r.width/l.w;let add=0;for(let i=0;i<l.n;i++){const u=i/(l.n-1)*r.width,c=px==null?1:Math.max(0,1-Math.abs(r.left+u-px)/46);if(!c)continue;const d=l.h[i]*Math.min(.96,k*c*R(.6,1.2));l.h[i]-=d;add+=d;
      if(d>.4&&P.length<150)for(let j=0;j<(d>3?2:1);j++)if(Math.random()<.75)P.push({x:r.left+u+R(-4,4),y:r.top-l.h[i]*z+R(-3,3),vx:R(-26,26),vy:R(-46,20),s:R(.35,.95),k:Math.random()*4|0,t:0,e:R(.7,1.5)})}if(add)draw(l)}
  const put=(p,x,y,s,o)=>{const q=(cv.__w?white:blue)[p.k],z=q.z*s,b=z*.75+1;g.globalAlpha=o;if(p.sp){const c=Math.cos(p.a)*D,n=Math.sin(p.a)*D;g.setTransform(c,n,-n,c,x*D,y*D);g.drawImage(q.c,-z/2,-z/2,z,z);g.setTransform(D,0,0,D,0,0)}else g.drawImage(q.c,x-z/2,y-z/2,z,z);B.push(x-b,y-b,b*2)};
  function loop(t){raf=requestAnimationFrame(loop);const dt=Math.min(.05,Math.max(0,(t-last)/1000));last=t;if(fr++%9===0)scan();const dy=scrollY-sy;sy=scrollY;if(dy)for(const l of vis)if(!l.fix)l.y-=dy;
    for(let i=0;i<B.length;i+=3)g.clearRect(B[i],B[i+1],B[i+2],B[i+2]);B.length=0;const wind=Math.sin(t/7100)*11+Math.sin(t/2700)*6;
    for(const p of F){p.ph+=p.w*dt;p.a+=p.sp*dt;p.x+=(wind+Math.sin(p.ph)*13)*dt*(.6+p.s*.5);p.y+=p.vy*dt-dy*(p.L?1:.5);const l=p.L;
      if(l){if(!l.el.isConnected||p.y>l.y+18)p.L=null;else{const u=(p.x-l.x)/l.vw;if(u>0&&u<1){const i=Math.round(u*(l.n-1));if(p.y>l.y-l.h[i]){const s=p.s*(p.k>3?1.5:1);for(let j=-2;j<3;j++)if(l.h[i+j]!==undefined)l.h[i+j]=Math.min(l.tp[i+j]*1.3+1,l.h[i+j]+s*[.25,.7,1,.7,.25][j+2]);spawn(p,1);continue}}}}
      if(p.y>H+14||p.y<-90||p.x<-40||p.x>W+40){spawn(p,1);continue}put(p,p.x,p.y,p.s,p.o)}
    for(let i=P.length-1;i>=0;i--){const p=P[i];p.t+=dt;if(p.t>p.e||p.y>H){P.splice(i,1);continue}p.vy+=330*dt;p.vx*=1-1.6*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;put(p,p.x,p.y,p.s,Math.min(1,(p.e-p.t)*2.4))}g.globalAlpha=1}
  function size(){W=innerWidth;H=innerHeight;D=Math.min(2,devicePixelRatio||1);cv.width=W*D;cv.height=H*D;g=cv.getContext('2d');g.setTransform(D,0,0,D,0,0);blue=sprites('#8fbbe6');white=sprites('#fff');pat=speck();B=[];$$('.pile').forEach(e=>e.remove());scan()}
  function lights(){const e=$('.lts');if(!e)return;const w=innerWidth,n=Math.max(7,Math.round(w/48)),s=w/n,C=[['#ffd92e','#a87b00','#fff6c8'],['#8781ff','#2b2794','#dedcff'],['#ff574d','#9c0b0b','#ffd6d2'],['#4db1ff','#0a5497','#d6edff'],['#ffb14a','#8c4a10','#ffe9cc']];let o='';
    for(let i=0;i<n;i++)o+=`<path class="wi" d="M${(i*s).toFixed(1)} 0q${(s/2).toFixed(1)} 13 ${s.toFixed(1)} 0"/>`;
    for(let i=0;i<n;i++){const c=C[i%5],a=[-9,6,-4,10,-7,5][i%6];o+=`<g transform="translate(${((i+.5)*s).toFixed(1)} 6) rotate(${a})"><g class="bl b${i*2%5}"><circle cy="9" r="13" fill="url(#ha${i%5})"/></g><path d="M0 2.6c3.6 1.6 4.6 5 4 7.6C3.4 13 1.6 15 0 15.6-1.6 15-3.4 13-4 10.200-4.600 7.600-3.600 4.200 0 2.600z" fill="${c[1]}"/><path class="bl b${i*2%5}" d="M0 2.6c3.6 1.6 4.6 5 4 7.6C3.4 13 1.6 15 0 15.6-1.6 15-3.4 13-4 10.200-4.600 7.600-3.600 4.200 0 2.600z" fill="${c[0]}"/><path d="M-1.7 6.200c-.8 1.300-.9 2.800-.5 4" stroke="#fff" stroke-width="1.300" stroke-linecap="round" fill="none" opacity=".85"/><rect x="-2.300" y="-1" width="4.600" height="4.300" rx="1.100" fill="#235c3a"/></g>`}
    e.innerHTML=`<svg width="${w}" height="30" aria-hidden="true"><defs>${C.map((c,i)=>`<radialGradient id="ha${i}"><stop offset="0" stop-color="${c[0]}" stop-opacity=".62"/><stop offset="1" stop-color="${c[0]}" stop-opacity="0"/></radialGradient>`).join('')}</defs>${o}</svg>`}
  let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(cv){size();lights()}},120)});
  // 手指按到哪里，那里的雪掉一点；直接按在雪上就掉多一点
  document.addEventListener('pointerdown',e=>{if(!raf)return;const el=e.target.closest&&e.target.closest(SEL);if(!el||!el.__p)return;const y=e.clientY-el.getBoundingClientRect().top;shake(el,y<26?.9:.3,e.clientX);const m=el.closest('.mc');if(m&&m!==el)shake(m,.3,e.clientX)},{passive:true});
  return {start(){if(cv)return;cv=h('canvas.snow',{'aria-hidden':'true'});document.body.append(cv);size();lights();if(CALM())return;const n=Math.round(Math.min(110,24+W*H/16500));F=Array.from({length:n},()=>spawn({},0));last=performance.now();sy=scrollY;raf=requestAnimationFrame(loop)},
    stop(){cancelAnimationFrame(raf);raf=0;if(cv)cv.remove();cv=null;F=[];P=[];$$('.pile').forEach(e=>e.remove());const l=$('.lts');if(l)l.textContent=''},scan,shake,get n(){return [F.length,P.length,vis.length]}}
})();
const shakeSnow=(sel,k,x)=>SNOW.shake(typeof sel==='string'?$(sel):sel,k,x);
function festUI(){const f=festAt(now()),on=festOn(),b=$('#fx');document.documentElement.classList.toggle('xmas',!!(on&&f.id==='xmas'));b.hidden=!f;b.setAttribute('aria-pressed',on?'true':'false');on?SNOW.start():SNOW.stop()}
// 开彩：大家看惯的成绩卡，每家一条自己的招牌色，右边放各家 logo
let homeOp='all',homeDay='',chk='';
const badge=(op,sm)=>h('span.badge.'+op+(sm?'.sm':''),op);
const dLong=d=>{const [y,m,x]=d.split('-');return `${x}-${m}-${y}`};
const days=()=>[...new Set(DATA().draws.map(x=>x.d))].sort().reverse();
const ic=p=>h('span.i',{html:'<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>'});
const IC={prev:'<path d="M15 5l-7 7 7 7"/>',next:'<path d="M9 5l7 7-7 7"/>',cal:'<rect x="4" y="5.5" width="16" height="15" rx="2.5"/><path d="M4 10.5h16M8.5 3v4M15.5 3v4"/>',find:'<circle cx="11" cy="11" r="6"/><path d="m20 20-4.6-4.6"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',tk:'<path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z"/><path d="M10 10v4M14 10v4"/>',rate:'<path d="M5 19 19 5"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',again:'<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3.5V8h-4.5"/>'};
// 自己的票在这一期中了哪几个号码 → 成绩卡上圈出来
function marks(dr){const m=new Set();if(chk&&hit(chk,dr))m.add(chk);
  for(const tk of S.picks)if(legs(tk).some(g=>g.op===dr.op&&g.d===dr.d))for(const l of tk.lines)if(inOp(l,dr.op))winOf(l,dr).hits.forEach(x=>m.add(x.n));return m}
// 一眼看完：五家的头二三奖放在一张小表，按一行就滑到那一家
const glance=L=>h('section.gl',[h('div.glh',[h('span',homeDay?dNice(homeDay):'一眼看完'),h('i','头奖'),h('i','二奖'),h('i','三奖')])].concat(L.map(dr=>{const m=marks(dr);return h('button.'+dr.op,{type:'button','aria-label':opName(dr.op)+' 头奖 '+dr.p[0]+'，看全部',onclick:()=>{sfx.tap();const e=$('.rc.'+dr.op);e&&scrollTo({top:e.getBoundingClientRect().top+scrollY-($('.top').offsetHeight+14),behavior:CALM()?'auto':'smooth'})}},[h('span',[lg(dr.op,'xs'),homeDay?h('em',opName(dr.op)):h('em'+(dr.d===ymd(now())?'.on':''),dr.d===ymd(now())?'今晚':'周'+WD[wd(dr.d)].slice(2))]),...dr.p.map((n,i)=>h('b'+(i?'':'.p1')+(m.has(n)?'.hitn':''),n))])})));
// 看最新成绩的时候，今天有开的那几家标清楚：今晚开的，还是上一期的
const when=dr=>{if(homeDay)return null;const t=now(),d=ymd(t);return dr.d===d?h('i.tn.on','今晚'):opensOn(dr.op,d)?h('i.tn','上一期'):null};
// 一张成绩卡
function resCard(dr){if(!dr)return null;
  const o=OPS.find(o=>o[0]===dr.op),m=marks(dr),k=n=>n&&m.has(n)?'.hitn':'',cells=(L,mid)=>L.map((n,i)=>h('b'+(n?k(n):'.x')+(mid&&i===10?'.st':''),n||'----'));
  return h('article.rc.'+dr.op,[
    h('header.ob.'+dr.op,[h('div.nm',[h('b',[o[1]+' 4D',when(dr)]),h('small',WD[wd(dr.d)].replace('星期','周')+' '+dLong(dr.d)+(dr.no?' · 第 '+dr.no.replace(/\/20(\d\d)$/,'/$1')+' 期':''))]),lg(dr.op,'end')]),
    h('div.p3',[['头奖','1st'],['二奖','2nd'],['三奖','3rd']].map(([a,b],i)=>h('div.pr'+(i?'':'.p1'),[h('span',[a,h('i',b)]),h('b'+k(dr.p[i]).replace('.hitn','.hitn'),dr.p[i])]))),
    h('div.sh',['特别奖',h('i','SPECIAL')]),h('div.g5',cells(dr.s,dr.s.length===13)),
    h('div.sh',['安慰奖',h('i','CONSOLATION')]),h('div.g5',cells(dr.c)),
    dr.j?h('div.jp',[h('span','积宝 1'),h('b',dr.j[0]),h('span','积宝 2'),h('b',dr.j[1])]):null]);
}
function findHits(n){return DATA().draws.map(dr=>({dr,t:hit(n,dr)})).filter(x=>x.t).sort((a,b)=>a.dr.d<b.dr.d?1:-1)}
// 号码键盘（弹出来用的），电脑键盘也可以直接打
function numPad(get,set){return h('div.pad',[1,2,3,4,5,6,7,8,9].map(d=>h('button',{type:'button',onclick:()=>{if(get().length<4){set(get()+d);sfx.key()}}},d)).concat([
  h('button.w',{type:'button',onclick:()=>{set(draw4().join(''));sfx.pick()}},'随机'),
  h('button',{type:'button',onclick:()=>{if(get().length<4){set(get()+'0');sfx.key()}}},0),
  h('button.w',{type:'button',onclick:()=>{set(get().slice(0,-1));sfx.fn()}},'删')]))}
function askNum(title,cb){let s='',done=0;const sl=h('div'),upd=()=>{sl.textContent='';sl.append(slots(s,1,1));if(s.length===4&&!done){done=1;setTimeout(()=>{close();cb(s)},200)}},set=x=>{if(!done){s=x;upd()}};
  const close=sheet([h('h2',title),sl,numPad(()=>s,set),h('p.demo.kb','电脑上可以直接按键盘的数字')],{key:e=>{if(/^\d$/.test(e.key)){set((s+e.key).slice(0,4));sfx.key()}else if(e.key==='Backspace'){set(s.slice(0,-1));sfx.fn()}else return;e.preventDefault()}});upd()}
// 日历：有开彩的日子点着各家的颜色
// 今天的截止了、成绩还没到的那几家
const opensOn=(op,d)=>drawDay(d,op,DATA().special);
const openNow=()=>{const t=now(),d=ymd(t);return OPS.map(o=>o[0]).filter(op=>opensOn(op,d)&&t>=drawAt(d,op)-CLOSE_MIN*6e4&&!full(drawOf(d,op)))};
// 有新成绩就换上：开彩那段时间每分钟看一次，平时十分钟一次
// 放在别的网址（ENS）的那一份不会每期重放，新成绩去普通网址拿；拿不到就用自己带着的
const DU=/(^|\.)github\.io$|^127\.0\.0\.1$|^localhost$/.test(location.hostname)?'./data/latest.js':'https://tingwei30.github.io/wanzi/data/latest.js';
let ndT=Date.now();
async function newData(f){const t=Date.now();if(!f&&t-ndT<(openNow().length?55e3:6e5))return;ndT=t;try{const r=await fetch(DU+'?'+t,{cache:'no-store'});if(!r.ok)return;const s=await r.text(),o=JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1));if(!Array.isArray(o.draws)||o.draws.length<20||JSON.stringify(o)===JSON.stringify(DATA()))return;window.WZ_DATA=o;settle();if(!sheets.length&&(curView==='home'||curView==='stat'))redraw();await mkSettle();showNext()}catch(e){}}
setInterval(()=>{if(!document.hidden)newData()},2e4);
if(DU[0]!=='.')setTimeout(()=>newData(1),600);
function calSheet(){const D=DATA().draws,by={};D.forEach(x=>(by[x.d]=by[x.d]||[]).push(x.op));const all=days(),lo=(all[all.length-1]||ymd(now())).slice(0,7),hi=(all[0]||ymd(now())).slice(0,7);let ym=(homeDay||all[0]||ymd(now())).slice(0,7);
  const box=h('div.cal'),mv=n=>{const [y,m]=ym.split('-').map(Number),t=new Date(Date.UTC(y,m-1+n,1));ym=t.toISOString().slice(0,7);sfx.tap();draw()};
  const draw=()=>{const [y,m]=ym.split('-').map(Number),f=new Date(Date.UTC(y,m-1,1)).getUTCDay(),n=new Date(Date.UTC(y,m,0)).getUTCDate();box.textContent='';
    box.append(h('div.calh',[h('button.ib',{type:'button','aria-label':'上个月',disabled:ym<=lo,onclick:()=>mv(-1)},ic(IC.prev)),h('b',y+' 年 '+m+' 月'),h('button.ib',{type:'button','aria-label':'下个月',disabled:ym>=hi,onclick:()=>mv(1)},ic(IC.next))]),
      h('div.calg',[...'日一二三四五六'].map(c=>h('span.wk',c)).concat(Array.from({length:f},()=>h('span')),Array.from({length:n},(_,i)=>{const d=ym+'-'+pad2(i+1),o=by[d];
        return h('button'+(d===homeDay?'.on':''),{type:'button',disabled:!o,'aria-label':dNice(d)+(o?'，有成绩':''),onclick:()=>{homeDay=d;homeOp='all';sfx.pick();close();redraw()}},[h('b',i+1),h('span.ds',(o||[]).map(op=>h('i.'+op)))])}))))};
  draw();const close=sheet([h('h2','选一天看成绩'),box,h('div.key5',OPS.map(o=>h('span',[h('i.'+o[0]),o[1]]))),h('button.btn.sec.wide',{type:'button',onclick:()=>{homeDay='';sfx.tap();close();redraw()}},'回到最新成绩')])}
VIEWS.home=v=>{
  const t=now(),sp=DATA().special,N=OPS.map(o=>Object.assign(nextDraw(t,o[0],sp),{op:o[0]})),at=[...new Set(N.map(x=>x.at))].sort((a,b)=>a-b),live=openNow(),CD=[],wait=S.picks.filter(k=>!k.done).length,logos=L=>h('span.ls',L.map(o=>lg(o,'xs')));
  const dd=days(),i=homeDay?dd.indexOf(homeDay):-1,k0=Math.round((Date.parse(N.find(x=>x.at===at[0]).d)-Date.parse(ymd(t)))/864e5);
  v.append(h('section.night',[h('ul.nl',(live.length?[h('li.now',[h('b','正在开彩'),logos(live),h('em','等成绩')])]:[]).concat(at.map(a=>{const G=N.filter(x=>x.at===a),d=G[0].d,k=Math.round((Date.parse(d)-Date.parse(ymd(t)))/864e5),e=k?h('em',k===1?'明天':k+' 天后'):h('div.cdn');if(!k)CD.push([e,a]);return h('li',[h('b',(k?WD[G[0].w]:'今晚')+' '+(new Date(a+MY).toISOString().slice(11,16)==='18:30'?'6:30':'7:00')),logos(G.map(x=>x.op)),e])}))),
    wait?h('a.wt',{href:'#pick/mine'},['你有 ',h('b',wait),' 张票等开彩',ic(IC.next)]):h('a.wt',{href:'#pick'},[['写今晚的单','写明天的单'][k0]||'写下一期的单',ic(IC.next)])]));
  if(CD.length)onTick(()=>{if(curView!=='home'||!CD[0][0].isConnected)return false;for(const [e,a] of CD){const lf=a-now();if(lf<=CLOSE_MIN*6e4){redraw();return false}const c=cd(lf);if(e.dataset.s!==c.join()){e.dataset.s=c.join();e.replaceChildren(...c.flatMap((x,k)=>[k?h('i',':'):null,h('b',x)].filter(Boolean)))}}});
  v.append(h('div.bar1',[h('div.dn',[h('button.ib',{type:'button','aria-label':'前一次开彩',disabled:i>=dd.length-1,onclick:()=>{homeDay=dd[i+1];sfx.tap();redraw()}},ic(IC.prev)),
      h('button.dl',{type:'button',onclick:()=>{sfx.tap();calSheet()}},[ic(IC.cal),h('b',homeDay?dNice(homeDay)+'（'+WD[wd(homeDay)].slice(2)+'）':'最新成绩')]),
      h('button.ib',{type:'button','aria-label':'后一次开彩',disabled:i<0,onclick:()=>{homeDay=i>0?dd[i-1]:'';sfx.tap();redraw()}},ic(IC.next))]),
    h('button.btn.sec.ck',{type:'button',onclick:()=>{sfx.tap();askNum('对一对你的号码',n=>{chk=n;redraw();sfx[findHits(n).length?'yes':'no']()})}},[ic(IC.find),'对号码'])]));
  v.append(h('div.seg',{role:'group','aria-label':'看哪一家'},[h('button.all'+(homeOp==='all'?'.on':''),{type:'button',onclick:()=>{homeOp='all';sfx.tap();redraw()}},'全部')].concat(OPS.map(o=>h('button'+(o[0]===homeOp?'.on':''),{type:'button',onclick:()=>{homeOp=homeOp===o[0]?'all':o[0];sfx.tap();redraw()}},[lg(o[0],'xs'),o[1]])))));
  requestAnimationFrame(()=>{const g=v.querySelector('.seg'),o=g&&g.querySelector('.on');if(o)g.scrollLeft=o.offsetLeft-g.offsetLeft-(g.clientWidth-o.offsetWidth)/2});      // 选到的那一家滑到看得见的地方
  if(chk){const hs=findHits(chk);v.append(h('div.chk'+(hs.length?'.y':''),[h('b.cn',chk),h('div.ct',hs.length?hs.slice(0,3).map(x=>h('button',{type:'button',onclick:()=>{homeDay=x.dr.d;homeOp='all';sfx.tap();redraw()}},['中过 ',h('b',opName(x.dr.op)+' '+TIER[x.t]),' · '+dNice(x.dr.d)])):'最近 30 天没有开过'),h('button.ib',{type:'button','aria-label':'收起来',onclick:()=>{chk='';sfx.tap();redraw()}},ic(IC.x))]))}
  const ops=homeOp==='all'?OPS.map(o=>o[0]):[homeOp],L=ops.map(op=>homeDay?drawOf(homeDay,op):latest(op)).filter(Boolean);
  if(TQ&&TQ.get('lay')==='b'&&homeOp==='all'&&L.length>1)v.append(glance(L));                              // 排版备选：先给 站主 看，他点头才打开
  v.append(L.length?h('div.cards'+(L.length===1?'.one':''),L.map(resCard).concat(homeOp==='all'&&!homeDay?[guessCard()]:[])):h('div.card.empty',homeDay?opName(homeOp)+' '+dNice(homeDay)+' 没有开彩':'这一家的成绩还没有接上。'));
  v.append(h('p.legal',{html:'成绩在开彩以后才更新，以各家官方公布为准。<br>各家的名字和 logo 属于各家公司，放在这里只是让你认得是哪一家；本站不是任何一家的官方网站。<br>只给 21 岁以上的成年人。免费游戏，金币不能买、不能换钱，请不要拿来赌钱。'}));
};
// 3D 开彩球：对奖的时候四颗球一颗一颗掉进黑漆盘，中了变成金球。没有模型档，全部现场算；开不了 WebGL2 就用回转轮
const BALL=(()=>{
  const RO=[0,2,7.2],TA=[0,.25,0],F=1.62,G=34.6,RB=.47,REST=.33,ND=[.31,.145,.068],NH=[.42,.09,.02];   // 镜头、重力、球、弹三下
  const HEX=x=>[1,3,5].map(i=>Math.pow(parseInt(x.slice(i,i+2),16)/255,2.2)),COL={M:['#ffe600','#15161a'],K:['#1e1a4d','#1c1850'],T:['#d40101','#b80404'],S:['#0b72bf','#0a5796'],G:['#7a1f24','#7a1f24']};
  const VS='#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}';
  const COM=`#version 300 es
precision highp float;precision highp int;out vec4 O;uniform vec2 C;uniform float W;uniform vec3 BG;
const vec3 RO=vec3(0.,2.,7.2),L=vec3(-.2729,.8528,.4435);const float F=1.62;
vec3 dir(vec2 f){vec2 u=(f-C)/W;return normalize(vec3(u.x,u.y*.9717,-u.y*.2362)+F*vec3(0.,-.2362,-.9717));}
float bx(vec3 d,vec3 n,vec3 u,vec2 s,float f){float k=dot(d,n);if(k<=0.)return 0.;vec3 q=d/k-n;vec2 a=smoothstep(s+f,s-f,abs(vec2(dot(q,u),dot(q,cross(n,u)))));return a.x*a.y;}
vec3 lamp(vec3 d){return vec3(1.,.985,.96)*3.4*bx(d,normalize(vec3(-.18,1.,.02)),vec3(1,0,0),vec2(.60,.30),.05)+vec3(.95,.98,1.)*1.8*bx(d,normalize(vec3(-1.,.35,.5)),vec3(0,1,0),vec2(.62,.10),.03)+vec3(1.,.95,.88)*1.5*bx(d,normalize(vec3(1.,.28,.35)),vec3(0,1,0),vec2(.55,.09),.03);}
vec3 env(vec3 d){return mix(BG*.34,BG*.92+.05,smoothstep(-.5,.7,d.y))+lamp(d);}
vec3 envS(vec3 d){return mix(BG*.42,BG*.85+.22,smoothstep(-.7,.8,d.y))+vec3(1.,.98,.95)*.62*smoothstep(.2,1.,dot(d,L));}
vec3 enc(vec3 c){c=min(c,vec3(3.));c=mix(c,(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14)*1.08,smoothstep(.55,1.4,max(c.r,max(c.g,c.b))));return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;
  // 盘子：黑漆，四个圆窝镶金圈，前面两条金线夹一条回纹。每一家只算一次，存成一张图
  const TRAY=COM+`
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float smx(float a,float b,float k){float h=clamp(.5-.5*(a-b)/k,0.,1.);return mix(a,b,h)+k*h*(1.-h);}
vec2 map(vec3 p){float x=clamp(floor(p.x+2.),0.,3.)-1.5;vec3 q=vec3(p.x-x,p.y-.33,p.z);float t=box(p-vec3(0.,-.30,0.),vec3(2.04,.30,.62),.11);t=smx(t,-(length(q)-.488),.03);
 vec2 rp=vec2(length(max(abs(p.xz)-vec2(1.85,.43),0.))-.19,p.y+.13);float g=min(length(rp)-.022,length(rp+vec2(0.,.32))-.022);g=min(g,length(vec2(length(q.xz)-.345,p.y-.006))-.022);return g<t?vec2(g,2.):vec2(t,1.);}
vec3 nor(vec3 p){vec2 e=vec2(.0012,0.);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float ao(vec3 p,vec3 n){float s=0.,k=1.;for(int i=1;i<5;i++){float h=.02*float(i*i)+.01;s+=(h-map(p+n*h).x)*k;k*=.62;}return clamp(1.-1.9*s,0.,1.);}
float hit(vec3 o,vec3 d,float far){float t=0.;for(int i=0;i<72;i++){float h=map(o+d*t).x;if(h<.0012)return t;t+=h*.95;if(t>far)break;}return -1.;}
vec3 envT(vec3 d){return mix(BG*.12,BG*.40+.02,smoothstep(-.3,.8,d.y))+lamp(d);}
const int K[7]=int[7](64,95,81,85,93,65,127);
vec3 mat(vec3 p,vec3 d,vec3 n,float id,out vec3 rf){float a=ao(p,n),nv=max(dot(n,-d),0.),nl=max(dot(n,L),0.),f=.04+.96*pow(1.-nv,5.);
 if(id>1.5){rf=vec3(1.,.80,.44)*mix(.25,1.,a);return vec3(.05,.03,.008);}
 rf=vec3(f*.8+.012)*mix(.2,1.,a);vec3 c=mix(vec3(.010,.010,.012),vec3(.020,.018,.020),.5+.5*sin(p.x*3.+sin(p.x*17.+p.z*31.)*.6))*(envS(n)*a*.6+nl*1.1);
 if(n.z>.9&&abs(p.x)<1.93){vec2 q=vec2((p.x+1.915)/.0345,(p.y+.4105)/.0345);ivec2 i=ivec2(floor(q));int x=i.x%8;if(i.y>=0&&i.y<7&&x<7&&i.x>=0&&i.x<111&&((K[i.y]>>(6-x))&1)==1){float w=.5+.5*sin(p.x*1.5+1.1);c=vec3(.80,.50,.15)*(.16+.95*w*w*w)+vec3(.05,.03,.01);rf*=.6;}}
 return c;}
vec4 ray(vec2 f){vec3 d=dir(f);float t=hit(RO,d,12.);if(t<0.){float tp=(-.62-RO.y)/d.y;if(d.y>=0.)return vec4(0.);vec3 g=RO+d*tp;float s=smoothstep(1.35,0.,length(max(abs(g.xz-vec2(.08,-.05))-vec2(1.8,.42),0.)));s*=smoothstep(0.,.07,min(f.x,2.*C.x-f.x)/W)*smoothstep(0.,.05,f.y/W);return vec4(0.,0.,0.,.60*s*s);}
 vec3 p=RO+d*t,n=nor(p),rf,e;vec3 c=mat(p,d,n,map(p).y,rf),r=reflect(d,n);float t2=hit(p+n*.006,r,3.);if(t2>0.){vec3 q=p+n*.006+r*t2,m=nor(q),r2;e=mat(q,r,m,map(q).y,r2)+r2*envT(reflect(r,m));}else e=envT(r);return vec4(enc(c+rf*e),1.);}
void main(){vec4 c=vec4(0.);for(int i=0;i<9;i++){vec4 s=ray(gl_FragCoord.xy+(vec2(i%3,i/3)-1.)/3.);c+=vec4(s.rgb*s.a,s.a);}O=c/9.;}`;
  // 球：射线直接跟圆球算，每一格只有几十个算式，手机也跟得上
  const BALLS=COM+`uniform vec4 B[4];uniform vec4 X[4];uniform mat3 Q[4];uniform vec3 INK;uniform sampler2D T,A;
vec2 mark(vec3 d,float n,float px){vec3 a=abs(d);vec2 u;float z=.5;if(a.z>=a.x&&a.z>=a.y){u=vec2(d.x*sign(d.z),d.y)/a.z;z=1.;}else if(a.x>=a.y)u=vec2(-d.z*sign(d.x),d.y)/a.x;else u=vec2(d.x,-d.z*sign(d.y))/a.y;
 px*=(1.+dot(u,u))/z;u/=z;float r=length(u),w=px*1.1+.002,ring=smoothstep(w,-w,abs(r-.83)-.034);vec2 t=u/1.96+.5;float g=max(abs(u.x),abs(u.y))<.78?textureLod(A,vec2((n+t.x)/10.,1.-t.y),max(0.,log2(px*130.)-.35)).r:0.;return vec2(max(smoothstep(.12,.88,g),ring),g);}
vec3 gold(vec3 d){float y=d.y;vec3 c=mix(vec3(.62,.50,.34),vec3(1.75,1.55,1.25),smoothstep(.02,.80,y));c=mix(vec3(.030,.014,.004),c,smoothstep(-.10,.10,y));c+=vec3(.95,.62,.26)*smoothstep(-.20,-.62,y)*smoothstep(-1.05,-.55,y);return c+lamp(d)*vec3(1.,.95,.85)*1.15;}
vec3 skin(int i,vec3 p,vec3 n,vec3 d,float px){float nv=max(dot(n,-d),.0),nl=max(dot(n,L),0.),a=1.-.40*(1.-n.y)*exp(-max(p.y,0.)*2.4),s=1.;
 for(int j=0;j<4;j++){if(j==i)continue;vec3 v=B[j].xyz-p;float l=length(v),b=dot(v,L),q=B[j].w;a*=1.-max(dot(n,v)/l,0.)*q*q/(l*l)*.9;if(b>0.)s*=smoothstep(-.14,.20,sqrt(max(l*l-b*b,0.))-q);}
 vec3 r=reflect(d,n);float f=.04+.96*pow(1.-nv,5.);vec2 k=mark(transpose(Q[i])*n,X[i].x,px/max(nv,.22));vec3 e=r.y<0.?env(r)*mix(1.,.30,exp(-p.y*1.5)*smoothstep(0.,-.35,r.y)):env(r);
 vec3 al=mix(vec3(.93,.925,.905),INK,k.x),c=al*(envS(n)*a*.62+vec3(1.,.985,.95)*(nl*.72*s+.10*smoothstep(0.,1.,.5+.5*dot(n,L))))+al*BG*.10*(1.-abs(n.y))+f*mix(.35,1.,a)*e;
 float y=X[i].y*1.5-.25-(n.y*.5+.5),m=X[i].y<=0.?0.:smoothstep(-.10,.10,y);
 if(m>0.){vec3 F0=mix(vec3(1.,.66,.17),vec3(.035,.018,.012),k.x),z=(F0+(1.-F0)*pow(1.-nv,5.)*.6)*gold(r)*mix(.5,1.,a)+mix(vec3(.10,.055,.008),vec3(.006,.002,.001),k.x);c=mix(c,z,m);}
 if(X[i].y>0.&&X[i].y<1.)c+=vec3(1.5,1.0,.42)*exp(-y*y*170.);return c;}
void main(){vec2 fc=gl_FragCoord.xy;vec3 d=dir(fc);vec4 s=texelFetch(T,ivec2(fc),0);float PX=1./(W*F),tp=(.006-RO.y)/d.y;
 // 盘面：球的影子，和黑漆里倒映的球
 if(s.a>.5&&d.y<0.){vec3 p=RO+d*tp;if(abs(p.x)<2.02&&abs(p.z)<.60){float o=1.,x=abs(fract(p.x)-.5),in_=smoothstep(.36,.38,length(vec2(x,p.z)));vec3 r=vec3(d.x,-d.y,d.z),e=vec3(0.);float f=.052+.75*pow(1.+d.y,5.);
   for(int j=0;j<4;j++){vec3 v=B[j].xyz-p;float l=length(v),q=B[j].w,b=dot(v,L),k=dot(v,r);if(l>6.)continue;o*=1.-v.y/l*q*q/(l*l)*.95;if(b>0.)o*=1.-.55*(1.-smoothstep(-.16,.24,sqrt(max(l*l-b*b,0.))-q))/(1.+max(b-1.,0.));
     float h=sqrt(max(l*l-k*k,0.));if(k>0.&&h<q+.03){vec3 n=normalize(r*(k-sqrt(max(q*q-h*h,0.)))-v);vec3 w=mix(vec3(.93,.925,.905)*(envS(n)*.62+max(dot(n,L),0.)*.7),vec3(1.,.62,.18)*(.10+.75*max(dot(n,L),0.)+.5*smoothstep(-.9,-.1,n.y)),X[j].y);e+=w*f*smoothstep(q+.03,q-.03,h);}}
   float R=length(vec2(x,p.z)),gl=X[int(clamp(floor(p.x+2.),0.,3.))].w;vec3 c=pow(s.rgb,vec3(2.2))*mix(1.,o,.86)+e*in_+vec3(1.,.60,.18)*gl*(1.6*exp(-pow((R-.350)/.020,2.))+.42*exp(-pow((R-.350)/.085,2.))*step(.33,R));s.rgb=pow(clamp(c,0.,1.),vec3(1./2.2));}}
 for(int i=0;i<4;i++){int N=X[i].z>.02?int(min(8.,2.+X[i].z*45.)):1;vec4 o=vec4(0.);for(int k=0;k<N;k++){vec3 c=B[i].xyz;c.y+=X[i].z*((float(k)+.5)/float(N)-.5);vec3 q=RO-c;float r=B[i].w,b=dot(q,d),D=dot(q,q)-b*b,px=max(-b,.1)*PX,v=b>0.?0.:clamp(.5+(r-sqrt(D))/px,0.,1.);if(v<=0.)continue;float t=-b-sqrt(max(r*r-D,0.));vec3 p=RO+d*t;
   if(tp>0.&&tp<t){vec2 z=(RO+d*tp).xz;z.x-=float(i)-1.5;v*=1.-smoothstep(.318,.318+px*1.6,length(z));}if(v<=0.)continue;o+=vec4(enc(skin(i,p,normalize(p-c),d,px/r)),1.)*v;}
  o/=float(N);s=s*(1.-o.a)+o;}
 O=s;}`;
  let cv,g,P=[],tex,fb,sz='',bad=0,low=(navigator.deviceMemory||8)<=3?1:0,ready=0;
  const prog=s=>{const p=g.createProgram();[[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,s]].forEach(([t,c])=>{const x=g.createShader(t);g.shaderSource(x,c);g.compileShader(x);g.attachShader(p,x)});g.linkProgram(p);return p};
  function digits(){const a=document.createElement('canvas');a.width=2560;a.height=256;const x=a.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,2560,256);x.fillStyle='#fff';x.textAlign='center';x.font='700 236px "Helvetica Neue",Arial,sans-serif';
    for(let i=0;i<10;i++){const m=x.measureText(i);x.fillText(i,i*256+128+(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,128+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)}
    const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,a);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return t}
  // 先编好程式（问要不要对奖的时候就先做），开演才不会顿一下
  function warm(){if(bad||(cv&&!g.isContextLost()))return;try{ready=0;cv=h('canvas.kq',{'aria-hidden':'true'});cv.addEventListener('webglcontextlost',()=>{const p=cv.parentNode;p&&p.classList.add('tx')});g=cv.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});if(!g){bad=1;return}
      P=[TRAY,BALLS].map(prog)}catch(e){bad=1}}
  function prep(){warm();if(bad)return 0;if(ready)return 1;try{const dg=digits();tex=g.createTexture();fb=g.createFramebuffer();sz='';P=P.map(p=>{if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error('球：'+g.getProgramInfoLog(p));return {p,u:n=>g.getUniformLocation(p,n)}});g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,dg);g.activeTexture(g.TEXTURE0);g.bindVertexArray(g.createVertexArray());ready=1;return 1}
    catch(e){console.warn(e);bad=1;return 0}}
  const rot=(a,b,c)=>{const cx=Math.cos(a),sx=Math.sin(a),cy=Math.cos(b),sy=Math.sin(b),cz=Math.cos(c),sz=Math.sin(c);return [cy*cz,cy*sz,-sy,sx*sy*cz-cx*sz,sx*sy*sz+cx*cz,sx*cy,cx*sy*cz+sx*sz,cx*sy*sz-sx*cz,cx*cy]};
  function stage(host,bowl){if(!prep())return null;bowl.prepend(cv);let W=0,H=0,cx=0,cy=0,d=1,op='M',num=[0,0,0,0],t0=0,h0=5,t1=.5,raf=0,won=[0,0,0,0],T=null,gone=0,ms=0,nf=0,last=0;
    const GAP=.30,at=i=>t1+i*GAP,frozen=()=>T!=null?T:(performance.now()-t0)/1e3;
    function size(){const a=host.getBoundingClientRect(),b=bowl.getBoundingClientRect();d=Math.min(low?1.25:2,Math.max(1,devicePixelRatio||1));W=b.width;const up=b.top-a.top+b.height/3,dn=W*.345;H=up+dn;const w=Math.round(W*d),hh=Math.round(H*d);
      cv.style.cssText=`width:${W}px;height:${H}px;bottom:${b.height*2/3-dn}px`;if(cv.width!==w)cv.width=w;if(cv.height!==hh)cv.height=hh;cx=w/2;cy=dn*d;const U=up/W;h0=2+(U*6.996-F*1.7006)/(F*.9717+U*.2362)-REST+RB+.7;t1=Math.sqrt(2*h0/G)}
    const common=q=>{g.useProgram(q.p);g.uniform2f(q.u('C'),cx,cy);g.uniform1f(q.u('W'),W*d);g.uniform3fv(q.u('BG'),HEX(COL[op][0]))};
    function tray(){const k=cv.width+'x'+cv.height;g.bindTexture(g.TEXTURE_2D,tex);if(sz!==k){sz=k;g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,cv.width,cv.height,0,g.RGBA,g.UNSIGNED_BYTE,null);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST)}
      g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,tex,0);g.viewport(0,0,cv.width,cv.height);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.enable(g.SCISSOR_TEST);g.scissor(0,0,cv.width,Math.ceil(cy+W*d*.02));common(P[0]);g.drawArrays(g.TRIANGLES,0,3);g.disable(g.SCISSOR_TEST);g.bindFramebuffer(g.FRAMEBUFFER,null)}
    // 第 i 颗球在 t 秒的高度和速度
    function fall(t){if(t<0)return [40,0];if(t<t1)return [h0-.5*G*t*t,-G*t];let u=t-t1;for(let i=0;i<3;i++){if(u<ND[i]){const v=G*ND[i]/2;return [Math.max(0,v*u-.5*G*u*u),v-G*u]}u-=ND[i]}return [0,0]}
    function draw(){const t=frozen(),b=[],x=[],m=[];let k=0;for(let i=0;i<4;i++){const u=t-i*GAP,q=Math.min(1,Math.max(0,u/(t1+.66))),e=(1-q)**3,s=i%2?1:-1,[y,v]=fall(u),w=won[i]?frozen()-won[i]:-1,z=Math.min(1,Math.max(0,w/.40)),hop=w>0&&w<.40?.30*4*z*(1-z):0,fly=gone?Math.max(0,t-gone-i*.03):0,o=w>.40&&w<.62?.05*4*((w-.40)/.22)*(1-(w-.40)/.22):0;
        b.push(i-1.5,REST+y+hop+o+52*fly*fly,0,RB);x.push(num[i],w<0?0:Math.min(1,.001+w/.46),Math.min(.2,(Math.abs(v)+104*fly)/170),gone?0:Math.min(1.4,(u>t1?1.1*Math.exp(-(u-t1)*7):0)+(w>.40?.38+1.1*Math.exp(-(w-.40)*5):0)));m.push(...rot(-.265+e*8*s,-Math.atan((i-1.5)/7.2)+e*5,e*2.4));const c=u-t1;if(c>0&&c<.2)k+=Math.exp(-c*20)*Math.sin(c*52)}
      const q=P[1];common(q);g.viewport(0,0,cv.width,cv.height);g.uniform1i(q.u('T'),0);g.uniform1i(q.u('A'),1);g.uniform4fv(q.u('B'),b);g.uniform4fv(q.u('X'),x);g.uniformMatrix3fv(q.u('Q'),false,m);g.uniform3fv(q.u('INK'),HEX(COL[op][1]));g.drawArrays(g.TRIANGLES,0,3);cv.style.transform=k?`translateY(${(k*W*.007).toFixed(2)}px)`:''}
    const busy=()=>{const t=frozen();return t<t1+3*GAP+.75||won.some(w=>w&&t-w<1.4)||(gone&&t-gone<.5)},loop=n=>{raf=0;if(!cv.isConnected)return;if(last&&n-last<250){ms+=n-last;nf++}last=n;draw();if(busy()&&T==null)raf=requestAnimationFrame(loop)},go=()=>{if(!raf){last=0;raf=requestAnimationFrame(loop)}};
    const onR=()=>{size();tray();draw()};addEventListener('resize',onR);
    return {at,settle:()=>t1+3*GAP+.45,show(o,n){if(nf>30&&ms/nf>26){if(low&&ms/nf>42)bad=1;low=1}ms=nf=0;bowl.classList.toggle('tx',g.isContextLost());op=o;num=[...n].map(Number);won=[0,0,0,0];gone=0;bowl.setAttribute('aria-label','头奖 '+n);bowl.dataset.n=n;bowl.dataset.w='';size();tray();t0=performance.now();go();return t0},win(j){let c=0;for(let i=j;i<4;i++)if(!won[i])won[i]=frozen()+.001+.07*c++;bowl.dataset.w=won.map((w,i)=>w?i:'').join('');go();return c},out(){gone=frozen();go()},
      freeze(t){T=t;draw()},end(){removeEventListener('resize',onR);cancelAnimationFrame(raf);cv.remove()}}}
  return {warm,prep,stage}
})();
// 写单机：屏幕是一张大表，一行一个号码。号码 → 大 小 A C 4A → 下一行 … 写完一次过打票。
const MAXAMT=999,MAXLINE=30,MAXTK=200;
const FS=['n','b','s','a','c','x'],AM=['b','s','a','c','x'],FN={n:'号码',b:'大',s:'小',a:'A',c:'C',x:'4A'};
const xNote=l=>xCode(l)+'（'+xName(l.xt)+'）',xTag=t=>t.length===1?XC[t]:'×'+t.length,amTxt=(l,f)=>f!=='x'?FN[f]+l[f]:l.xt==='1'?xCode(l):xNote(l);
const PK0=()=>({n:'',b:0,s:0,a:0,c:0,x:0,xt:'1',box:'',o:'',f:'n',fresh:1,i:-1});   // i：正在改第几行，-1 是最下面新的一行
let pk=PK0(),draft=null,auto=0,busy=0,ui=null;                            // draft：写到一半跑去改别行，先放着。auto：「同上」一直开着
const slip=()=>S.slip,selOps=()=>S.ops.join(''),nowOps=()=>pk.i<0?selOps():pk.o;
const boxK=n=>n.length>=3?perms(n).length:0;
const can=(f,n=pk.n)=>n.length!==3||(f!=='b'&&f!=='s'&&f!=='x');            // 三个字只能买 A、C
const fit=p=>({n:p.n,b:can('b',p.n)?p.b:0,s:can('s',p.n)?p.s:0,a:p.a,c:p.c,x:can('x',p.n)?p.x||0:0,xt:p.xt||'1',box:boxK(p.n)>1&&(p.box!=='I'||p.n.length===4)?p.box:'',o:p.o});
const lineNow=()=>fit({...pk,o:nowOps()}),good=l=>l.n.length>=3&&amts(l)>0,rowCost=(l,D=dayMap())=>lineCost(l)*[...l.o].reduce((a,o)=>a+(D[o]||[]).length,0);
const live=()=>{const l=lineNow(),L=slip().slice();if(good(l))pk.i<0?L.push(l):L[pk.i]=l;return L};   // 连正在写的那行一起算
const slipTotal=(L=live(),D=dayMap(opsNow(L)))=>L.reduce((a,l)=>a+rowCost(l,D),0);
const boxName=l=>l.box==='B'?'套'+perms(l.n).length:l.box==='I'?'iBox':'';
const opsIn=L=>OPS.map(o=>o[0]).filter(o=>L.some(l=>l.o.includes(o)));
const dateOf=op=>nextDraw(now(),op,DATA().special);
// —— 买哪几天 —— S.day：'' 每家的下一期；'w' 整个礼拜；或者自己选的日子 ['2026-12-27',…]
const SPD=()=>DATA().special||[],sameL=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const opsNow=(L=live())=>L.length?opsIn(L):[...nowOps()];
const weekSet=ops=>{const m=ops.filter(o=>!DAILY[o]);const a=[...new Set((m.length?m:ops).flatMap(o=>weekOf(now(),o,SPD())))].sort(),e=ymd(Date.parse(a[0])+7*864e5);return a.filter(d=>d<e)};      // 有别家的时候，豪龙跟着别家开的那几天。从第一天算七天，最多 4 天
const nextMap=ops=>Object.fromEntries(ops.map(o=>[o,[dateOf(o).d]]));
// 每一家买哪几天：{M:['2026-12-27',…],…}。选的日子全部截止了，就回到下一期
function dayMap(ops=opsNow()){if(!S.day)return nextMap(ops);const t=now(),W=weekSet(ops),D=Object.fromEntries(ops.map(o=>[o,S.day==='w'?weekOf(t,o,SPD()).filter(d=>W.includes(d)):S.day.filter(d=>drawDay(d,o,SPD())&&closeAt(d,o)>t)]));
  if(ops.some(o=>D[o].length))return D;S.day='';return nextMap(ops)}
const daysIn=D=>[...new Set(Object.values(D).flat())].sort();
const manyD=G=>G.length+' 天'+(G.length<5?'：'+G.map(g=>wk1(g.d)).join(' '):'');      // 4 天：日 二 三 六
const wk1=d=>WD[wd(d)].slice(2),dm=d=>+d.slice(8)+'/'+ +d.slice(5,7);
const dWk=d=>dNice(d).replace(/ /g,'\u00a0')+'（'+WD[wd(d)].slice(2)+'）';
const byDate=G=>{const g={};G.forEach(x=>(g[x.d]=g[x.d]||[]).push(x.op));return Object.keys(g).sort().map(d=>({d,ops:g[d]}))};      // G：legs(票)
// 这张单几时开。每家下一期可能不同天
const whenTxt=D=>{const t=ymd(now()),G=byDate(legs({ops:Object.keys(D),dates:D}));if(S.day&&G.length>1)return '买 '+manyD(G);if(G.length===1)return G[0].d===t?'今晚开彩':dWk(G[0].d)+'开';
  return G.length>2&&innerWidth<380?'分 '+G.length+' 天开，票上有写':G.map(g=>g.ops.join('')+' '+(g.d===t?'今晚':+g.d.slice(8)+'/'+ +g.d.slice(5,7))).join(' · ')};
const short=v=>v<1e4?fmt(v):(v/1e4).toFixed(1).replace(/\.0$/,'')+'万';
// —— 液晶数字：七段，没亮的也看得到一点影子，像计算机 ——
const SG=(()=>{const H=y=>`M1.9 ${y}l1.1-1.1h6l1.1 1.1-1.1 1.1h-6z`,W=(x,y)=>`M${x} ${y}l1.1 1.1v5.6l-1.1 1.1-1.1-1.1v-5.6z`;return {a:H(1.6),g:H(10.5),d:H(19.4),f:W(1.4,2.2),b:W(10.6,2.2),e:W(1.4,11.1),c:W(10.6,11.1)}})();
const SON={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg','_':'d'};
const seg7=ch=>`<svg viewBox="-1.4 0 14.4 21" class="sg${ch==='_'?' cur':''}" aria-hidden="true"><g transform="translate(.9 0) skewX(-4)">${Object.keys(SG).map(k=>`<path d="${SG[k]}"${(SON[ch]||'').includes(k)?' class="l"':''}/>`).join('')}</g></svg>`;
const lcdNum=(s,len,right,cur)=>{let a=[...s];if(cur&&a.length<len)a=right?(a.length?a:['_']):a.concat('_');while(a.length<len)right?a.unshift(' '):a.push(' ');return a.map(seg7).join('')};
const HINT={n:()=>auto?'打号码就自动照抄，按「同上」停':slip().length>1&&!pk.n&&!amts(pk)&&pk.i<0&&!S.day&&!S.picks.some(t=>dayN(t)>1)?'要买整个礼拜，按上面的「哪天」':pk.n.length===3?'三个字买 A、C；四个字才有大、小':S.last&&!pk.n&&!amts(pk)&&pk.i<0?'打号码，按「同上」就照抄':'打 4 个字，或打 3 个字买 A、C',
  b:()=>'大：23 个奖都赔，头奖 1 赔 2,500',s:()=>'小：只赔头二三奖，头奖 1 赔 3,500',
  a:()=>'A：头奖后面三个字'+(pk.n.length>2?' '+tail(pk.n):'')+'，1 赔 800',c:()=>'C：头二三奖后三个字，1 赔 266.66',
  x:()=>{const t=pk.xt;return 'Super A：1 赔 '+(/[123]/.test(t)?'7,250':'')+(/[123]/.test(t)&&/[SC]/.test(t)?'／':'')+(/[SC]/.test(t)?'725':'')}};
// —— 液晶下面那行字：讲话、提醒，有时候带一个「全部改」 ——
const flash=k=>{const e=ui&&ui.keys[k];if(e){e.classList.add('kd');setTimeout(()=>e.classList.remove('kd'),90)}};
let sayT=0,sayNext='';
function say(t,er,act){if(!ui)return;clearTimeout(sayT);ui.act=act||null;ui.hint.textContent=t;ui.lh.classList.toggle('er',!!er);if(act){ui.bx.textContent='全部改';ui.bx.className='go'}const U=ui;sayT=setTimeout(()=>{if(U===ui)lcdUI()},act?7000:er?2800:3600)}
function bad(msg,f){sfx.err();buzz([20,40,20]);if(f&&can(f)){pk.f=f;pk.fresh=1}lcdUI();say(msg,1);const e=ui.lcd;e.classList.remove('shake');void e.offsetWidth;e.classList.add('shake')}
// —— 按键 ——
function press(d){if(busy)return;
  if(pk.f==='n'){if(pk.fresh||pk.n.length>=4){pk.n='';pk.fresh=0}pk.n+=d;if(pk.n.length===4){pk.f='b';pk.fresh=1}}
  else{const v=(pk.fresh?0:pk[pk.f])*10+ +d;
    if(v>MAXAMT){if(!pk.pre){bad('一格最多 '+MAXAMT);return}Object.assign(pk,{n:String(v).padStart(4,'0'),b:0,f:'b',fresh:1,pre:0})}   // 按了 iBox 又打四个字＝换一个号码
    else{pk[pk.f]=v;pk.fresh=0}}
  sfx.key();buzz(7);if(auto&&pk.i<0&&pk.n.length===autoLen()&&pk.f===(autoLen()===4?'b':'n')&&!amts(pk)){lcdUI();same();return}lcdUI()}
const autoLen=()=>S.last&&S.last.r.some(r=>r.b||r.s||r.x)?4:S.last&&S.last.len||4;
function del(){if(busy)return;if(pk.f==='n'){if(!pk.n){sfx.err();return}pk.n=pk.n.slice(0,-1);pk.fresh=0}else if(pk[pk.f]){pk[pk.f]=pk.fresh?0:Math.floor(pk[pk.f]/10);pk.fresh=0}else{pk.f='n';pk.fresh=0}sfx.fn();buzz(7);lcdUI()}
function setF(f){if(busy)return;if(!can(f)){bad('三个字只能买 A、C');return}pk.f=f;pk.fresh=1;pk.pre=0;sfx.fn();buzz(7);lcdUI()}
function step(k){if(busy)return;let j=FS.indexOf(pk.f)+k;while(FS[j]&&!can(FS[j]))j+=k;if(j>=FS.length)nextRow();else if(j>=0)setF(FS[j])}      // 4A 过去就是下一行
function wipe(){if(busy)return;auto=0;const i=pk.i,n=pk.n;if(i>=0){slip().splice(i,1);save();backNew();tabUI()}else pk=PK0();sfx.pick();buzz(20);lcdUI();if(i>=0)say('拿掉了 '+n)}
function setNum(n){if(pk.i<0&&good(lineNow()))keepRow();if(pk.n!==n)pk.n=n;pk.f='b';pk.fresh=1;pk.pre=0;sfx.pick();buzz(12);tabUI();if(auto&&pk.i<0&&!amts(pk)){same();return}lcdUI()}
function lucky(){if(busy)return;const n=draw4().join('');if(pk.i<0&&good(lineNow())){pk.n=n;pk.f='b';pk.fresh=1;sfx.pick();buzz(12);lcdUI()}else setNum(n)}
function putNum(n){if(busy)return;if(pk.i>=0&&!keepRow())return;setNum(n)}
// 哪几家：每一行可以不一样。上面已经写了几行，就问要不要一起改
function togOp(op){if(busy)return;const cur=nowOps(),on=cur.includes(op);if(on&&cur.length===1){bad('至少买一家');return}
  const o=OPS.map(x=>x[0]).filter(x=>x===op?!on:cur.includes(x)).join('');if(pk.i<0)S.ops=[...o];else pk.o=o;save();sfx.led(OPS.findIndex(x=>x[0]===op),!on);buzz(8);lcdUI();
  if(slip().some((l,i)=>i!==pk.i&&l.o!==o))say(pk.i<0?'新的一行买 '+o+'，上面没变':'这行买 '+o+'，别行没变',0,()=>{slip().forEach(l=>l.o=o);S.ops=[...o];if(pk.i>=0)pk.o=o;save();sfx.add();buzz(16);lcdUI();tabUI();say('全部改成 '+o+' 了')})}
// 套、iBox：一颗键一种，再按一次就取消。刚写完 8383 就按 iBox，帮他再开一行 8383
function togBox(t){if(busy)return;const L=slip(),z=L[L.length-1];
  if(pk.i<0&&!pk.n&&!amts(pk)&&!pk.box&&z&&boxK(z.n)>1&&z.box!==t&&(t==='B'||z.n.length===4)&&!auto){pk=Object.assign(PK0(),{n:z.n,box:t,f:z.n.length===4?'b':'a',pre:z.n.length===4?1:0});sfx.led(t==='I'?3:1,1);buzz(8);lcdUI();say(z.n+' 再写一行 '+(t==='I'?'iBox':'套')+'，写多少？');return}
  const n=pk.n,k=boxK(n);
  if(t==='I'&&n.length===3){bad('iBox 要四个字，三个字用「套」');return}
  if(k===1){bad(n+' 只有一种排列，不用套');return}
  pk.box=pk.box===t?'':t;sfx.led(t==='I'?3:1,!!pk.box);buzz(8);lcdUI();
  if(pk.box)say(t==='B'?(k?k+' 种':'全部')+'排列都买，哪种中都赔足':'价钱不变，'+(k?k+' 种':'全部')+'排列，奖金除开')}
// —— 一行一行 ——
// 上一个号码是怎么写的（同一个号码写了几行，就几行一起记）
function learn(){const L=slip();let i=L.length;if(!i)return;const n=L[i-1].n;while(i&&L[i-1].n===n)i--;S.last={sel:selOps(),len:n.length,r:L.slice(i).slice(-6).map(({b,s,a,c,x,xt,box,o})=>({b,s,a,c,x,xt,box,o}))}}
const backNew=()=>{pk=draft||PK0();draft=null};
// 把正在写的那行收好：空的就算了，没写完就提醒，回 false
function keepRow(){const l=lineNow(),i=pk.i;
  if(!pk.n&&(i<0||!amts(pk))){if(i>=0){slip().splice(i,1);save()}backNew();return true}
  if(l.n.length<3){bad(l.n?'号码要 4 个字，或 3 个字买 A、C':'先写号码','n');return false}
  if(!amts(l)){bad(S.last&&i<0?'写多少？一样就按「同上」':l.n.length===3?'A 或 C 要写多少':'大、小、A、C、4A 至少写一格',l.n.length===3?'a':'b');return false}
  if(i<0&&slip().length>=MAXLINE){bad('一张单最多 '+MAXLINE+' 行，先打票');return false}
  if(i<0){slip().push(l);pk=PK0()}else{slip()[i]=l;backNew()}learn();save();return true}
function nextRow(){if(busy)return;const i=pk.i;if(i<0&&!pk.n){bad('先写号码','n');return}if(!keepRow())return;sfx.add();buzz(16);shakeSnow('.mc',.22);lcdUI();tabUI(i<0?1:0)}
// 按表里的一格，就去改那一格
function goRow(i,f){if(busy)return;if(i!==pk.i){let j=i;
    if(pk.i<0){if(good(lineNow())){if(!keepRow())return}else if(pk.n||amts(pk))draft=pk}else{const was=slip().length,at=pk.i,d=draft;draft=null;if(!keepRow()){draft=d;return}draft=d;if(slip().length<was&&at<j)j--}
    auto=0;const l=slip()[j];pk={...l,f:'n',fresh:1,i:j}}
  if(!can(f))f='a';pk.f=f;pk.fresh=1;sfx.fn();buzz(7);lcdUI();tabUI();say('改好按「好了」，不要就「清掉」')}
function goNew(){if(busy||pk.i<0)return;if(!keepRow())return;sfx.fn();lcdUI();tabUI()}
function upDown(k){const L=slip().length,i=pk.i<0?L:pk.i,j=i+k;if(j<0||j>L)return;j===L?goNew():goRow(j,pk.f)}
// 同上：上一个号码怎么写，这个就怎么写。自己先写了的格子不动
const like=n=>{const m=S.last;if(!m)return [];const sel=selOps();return m.r.map((r,j)=>{const x={...r,n,o:sel===m.sel?r.o:sel};if(!j&&pk.i<0){AM.forEach(f=>{if(pk[f])x[f]=pk[f]});if(pk.x)x.xt=pk.xt;if(pk.box)x.box=pk.box}return x})};
function same(){if(busy)return;
  if(pk.i>=0){const u=slip()[pk.i-1];if(!u){bad('上面没有了');return}Object.assign(pk,{b:u.b,s:u.s,a:u.a,c:u.c,x:u.x||0,xt:u.xt||'1',box:u.box,o:u.o});sfx.fn();buzz(7);lcdUI();say('照上面那行抄好了');return}
  if(!S.last){bad('先写一行，下一个就能按「同上」');return}
  if(!pk.n){auto=auto?0:1;pk=PK0();sfx.led(4,!!auto);buzz(8);lcdUI();return}
  if(pk.n.length<3){bad('号码要 4 个字，或 3 个字买 A、C','n');return}
  const P=like(pk.n),R=P.map(fit).filter(amts);if(!R.length){bad('上一个没写 A、C，不能照抄','a');return}
  if(slip().length+R.length>MAXLINE){bad('一张单最多 '+MAXLINE+' 行，先打票');return}
  slip().push(...R);S.last={sel:selOps(),len:pk.n.length===3&&!P.some(r=>r.b||r.s||r.x)?3:4,r:P.map(({b,s,a,c,x,xt,box,o})=>({b,s,a,c,x,xt,box,o}))};save();pk=PK0();sfx.add();buzz(16);shakeSnow('.mc',.22);lcdUI();tabUI(R.length)}
function writeAgain(tk){S.slip=S.slip.concat(tk.lines.map(l=>({...l,o:l.o||tk.ops.join('')}))).slice(0,MAXLINE);S.ops=[...S.slip[S.slip.length-1].o];S.day=tk.w?'w':'';pk=PK0();draft=null;learn();save();sfx.add();sayNext='照这张票写好了，看过再打票';if(curView==='pick'&&!curSub)redraw();else location.hash='#pick'}
const lastTk=()=>S.picks[S.picks.length-1];
// —— 日历键：买哪几天 ——
function dayUI(D){const ds=daysIn(D),n=S.day?ds.length:1,t=ymd(now()),d=ds[0];ui.dk.classList.toggle('on',n>1);ui.dkb.textContent=n>1?n+' 天':d===t?'今晚':'周'+wk1(d);ui.dks.textContent=n>1?ds.slice(0,4).map(wk1).join('')+(n>4?'…':''):dm(d);
  ui.dk.setAttribute('aria-label','买哪几天，现在'+(n>1?'买 '+n+' 天：'+ds.map(x=>WD[wd(x)]).join('、'):d===t?'买今晚':'买'+WD[wd(d)]))}
// 选了几天：跟整个礼拜一样就记 'w'，跟下一期一样就清掉
function setDays(a,ops){a=[...a].sort();S.day=!a.length||sameL(a,daysIn(nextMap(ops)))?'':sameL(a,weekSet(ops))?'w':a;save()}
function setWeek(){if(busy)return;const ops=opsNow();S.day=S.day==='w'?'':'w';save();sfx.led(4,!!S.day);buzz(8);lcdUI();tabUI();say(S.day?'整个礼拜买 '+daysIn(dayMap(ops)).length+' 天':'只买下一期')}
function daySheet(){if(busy)return;sfx.tap();const box=h('div.dyb');
  const draw=()=>{const L=live(),ops=opsNow(L),t=now(),W=weekSet(ops),D=dayMap(ops),on=daysIn(D),all=sameL(on,W),A=[...new Set(W.concat(daysIn(nextMap(ops))))].sort(),sp=SPD(),tot=slipTotal(L,D),
      set=(a,i,v)=>{setDays(a,ops);sfx.led(i,v);buzz(8);draw();lcdUI();tabUI()};
    box.replaceChildren(h('button.dwk'+(all?'.on':''),{type:'button','aria-pressed':all?'true':'false',onclick:()=>set(all?[]:W,4,!all)},[h('i.dck'),h('b','整个礼拜'),h('span',W.length+' 天都买')]),
      h('ul.dyl'+(A.length>5?'.g2':''),A.map((d,i)=>{const v=on.includes(d);return h('li',h('button.dy'+(v?'.on':''),{type:'button','aria-pressed':v?'true':'false',onclick:()=>{if(v&&on.length===1){sfx.err();buzz([20,40,20]);toast('至少买一天');return}set(v?on.filter(x=>x!==d):on.concat(d),i%5,!v)}},
        [h('i.dck'),h('span.dnm',[h('b',d===ymd(t)?'今晚':WD[wd(d)]),h('small',[dm(d),sp.includes(d)&&!DAILY[ops.join('')]?h('em','特别开彩'):null])]),h('span.dbs',ops.filter(o=>drawDay(d,o,sp)&&closeAt(d,o)>t).map(o=>badge(o,1)))]))})),
      h('p.dyt',L.length?['买 '+on.length+' 天，一共 ',h('b',fmt(tot)),' 金币']:['买 '+on.length+' 天'+(on.length>1?'，价钱乘 '+on.length:'')]),...(no=>no.length?[h('p.dim',no.map(opName).join('、')+'那天没有开，不算钱')]:[])(L.length?ops.filter(o=>!D[o].length):[]))};
  draw();const close=sheet([h('h2','买哪几天？'),box,h('button.btn.pri.wide',{type:'button',onclick:()=>{sfx.tap();close()}},'好了')],{cls:'dys',key:e=>{if(e.key==='Enter'){close();e.preventDefault()}}})}
// 4A 买哪几种奖：每种分开算钱
function tierSheet(){if(busy)return;sfx.tap();const box=h('div.dyb');
  const draw=()=>{const all=pk.xt===XT,set=(t,i,v)=>{pk.xt=[...XT].filter(k=>t.includes(k)).join('');sfx.led(i,v);buzz(8);draw();lcdUI()};
    box.replaceChildren(h('ul.dyl',[...XT].map((k,i)=>{const v=pk.xt.includes(k);return h('li',h('button.dy'+(v?'.on':''),{type:'button','aria-pressed':v?'true':'false',onclick:()=>{if(v&&pk.xt.length===1){sfx.err();buzz([20,40,20]);toast('至少买一种');return}set(v?pk.xt.replace(k,''):pk.xt+k,i,!v)}},
        [h('i.dck'),h('span.dnm',h('b',XC[k]+' '+TIER[k])),h('span.xp',['1 赔 ',h('b',fmt(RATE4[k]))])]))})),
      h('button.dwk'+(all?'.on':''),{type:'button','aria-pressed':all?'true':'false',onclick:()=>set(all?'1':XT,4,!all)},[h('i.dck'),h('b','五种都买'),h('span','价钱乘 5')]),
      h('p.dyt',pk.x?['每种 '+fmt(pk.x)+'，买 '+pk.xt.length+' 种，一家 ',h('b',fmt(xN(pk)*(pk.box==='B'?boxK(pk.n)||1:1))),' 金币']:['买几种，价钱就乘几。开在没买的奖，不算中。']))};
  draw();const close=sheet([h('h2','Super A 买哪种奖？'),box,h('button.btn.pri.wide',{type:'button',onclick:()=>{sfx.tap();close()}},'好了')],{cls:'dys',key:e=>{if(e.key==='Enter'){close();e.preventDefault()}}})}
// 键盘最上面一排：直接跳去大、小、A、C、Super A 那一格。已经在 Super A 再按一次，就选买哪种奖
function superA(){if(busy)return;if(!can('x')){bad('三个字只能买 A、C');return}if(pk.f==='x')tierSheet();else setF('x')}
// —— 画面 ——
// 正在写的那行、下面的话、几颗键的灯
function lcdUI(){if(!ui)return;clearTimeout(sayT);AM.forEach(f=>{const b=ui.keys['f'+f];if(b){b.classList.toggle('cur',pk.f===f);b.classList.toggle('off',!can(f))}});ui.xs.textContent=pk.xt===XT?'五种全买':pk.xt.length>1?'买 '+pk.xt.length+' 种':XC[pk.xt]+' '+TIER[pk.xt];const l=lineNow(),o=nowOps(),ed=pk.i>=0;
  ui.o.replaceChildren(...ltr(o));ui.now.classList.toggle('w',!!(pk.n||amts(pk)));
  FS.forEach(f=>{const e=ui.f[f],on=pk.f===f,ok=can(f);e.classList.toggle('on',on);e.classList.toggle('na',!ok);e.setAttribute('aria-pressed',on?'true':'false');
    const val=f==='n'?pk.n:ok&&pk[f]?String(pk[f]):'';e.setAttribute('aria-label',FN[f]+' '+(val||'空'));e.lastChild.innerHTML=lcdNum(val,f==='n'?4:3,f!=='n',on&&(f==='n'?!pk.fresh||!pk.n:!val))});
  const tg=pk.box&&(l.box||!pk.n)?pk.box:'';ui.tg.textContent=tg==='B'?'套':tg==='I'?'iBox':'';ui.f.n.classList.toggle('t',!!tg);
  const L=live(),D=dayMap(opsNow(L)),c=good(l)?rowCost(l,D):0;ui.ct.textContent=c?short(c):'';dayUI(D);
  ui.act=null;ui.lh.classList.remove('er');ui.hint.textContent=HINT[pk.f]();const X4=pk.f==='x';ui.bx.textContent=X4?xName(pk.xt)+' · 换':l.box==='B'?'套 ×'+boxK(pk.n):'赔率';ui.bx.className=X4||l.box==='B'?'bx':'';
  [['box','B'],['ibox','I']].forEach(([k,t])=>{const e=ui.keys[k],on=pk.box===t;e.classList.toggle('lit',on);e.setAttribute('aria-pressed',on?'true':'false')});
  OPS.forEach(x=>{const on=o.includes(x[0]),e=ui.op[x[0]];e.classList.toggle('on',on);e.setAttribute('aria-pressed',on?'true':'false')});
  // 同上键：写着会抄什么
  const R=like(pk.n).map(r=>pk.n.length>2?fit(r):r).filter(amts),K=ui.keys.same,has=!!S.last&&(ed?pk.i>0:R.length>0);K.classList.toggle('has',has);K.classList.toggle('rdy',!ed&&R.length>0&&pk.n.length>2);K.classList.toggle('lit',!!auto);K.setAttribute('aria-pressed',auto?'true':'false');
  const bit=(r,F)=>F.filter(f=>r[f]).map(f=>h('i',f==='x'?'4A '+r.x+(r.xt!=='1'?xTag(r.xt):''):FN[f]+r[f])),row=r=>{const t=r.box==='B'?'套':r.box==='I'?'iBox':'';const P=bit(r,['b','s']),Q=bit(r,['a','c']);return (!t?[P,Q]:P.length+Q.length<3?[[h('i',t),...P,...Q]]:[[h('i',t),...P],Q]).concat([bit(r,['x'])]).filter(g=>g.length)},G=R.map(row),Z=G.slice(1).flat();      // 最多三行，键不会撑大
  ui.samec.replaceChildren(...(ed?[h('span',h('i',pk.i>0?'抄上面那行':'上面没有'))]:R.length?G[0].concat(G[0].length+Z.length<4?Z:[[h('i','还有 '+(R.length-1)+' 行')]]).map(g=>h('span',g)):[h('span',h('i',S.last?'没有 A、C':'先写一行'))]));
  ui.keys.add.classList.toggle('rdy',c>0);ui.addt.textContent=ed?'好了':'下一行';ui.addc.textContent=c?'这行 '+short(c):'写好就按';
  const t=slipTotal(L,D);ui.tn.textContent=L.length?L.length+' 行':'';ui.td.textContent=whenTxt(D);ui.tt.textContent=fmt(t);ui.pr.disabled=!L.length&&!pk.n;ui.pr.classList.toggle('rdy',!!L.length)}
// 行高照屏幕分，刚刚好放满几行，不会切掉半行
function fitRows(){if(!ui||!ui.g.isConnected)return;const a=ui.g.clientHeight;if(a<60)return;ui.g.style.setProperty('--rh',a/Math.max(2,Math.floor(a/40))+'px');upHint()}
const upHint=()=>ui&&ui.g.classList.toggle('up',ui.g.scrollTop>4);
const rowRO=window.ResizeObserver?new ResizeObserver(()=>{if(curView==='pick'&&ui){fitRows();showNow()}}):null;      // 网址栏收起、开关下雪、转方向，都会重新分
function showNow(){if(pk.i<0)ui.g.scrollTop=ui.g.scrollHeight;else{const t=ui.now.offsetTop,H=ui.g.clientHeight,r=ui.now.offsetHeight;if(t<ui.g.scrollTop)ui.g.scrollTop=t;else if(t+r>ui.g.scrollTop+H)ui.g.scrollTop=t+r-H}upHint()}
// 五家写成 MKT / SG 两行，不会剩一个字母
const ltr=o=>o.length>4?[o.slice(0,3),h('wbr'),o.slice(3)]:[o];
// 整张表。nw：刚加了几行，闪一下
function tabUI(nw){if(!ui)return;const L=slip(),D=dayMap(),row=(l,i)=>h('button.rw'+(nw&&i>=L.length-nw?'.nw':''),{type:'button','aria-label':'改 '+(l.box?boxName(l)+' ':'')+l.n,onpointerdown:md,onclick:e=>{const c=e.target.closest('[data-f]');goRow(i,c?c.dataset.f:'n')}},
    [h('i.o',ltr(l.o)),h('b',{'data-f':'n'},[l.box?h('u',l.box==='B'?'套':'iBox'):null,l.n]),...AM.map(f=>h('span'+(l[f]?'':'.z'),{'data-f':f},l[f]?f==='x'&&l.xt!=='1'?[String(l.x),h('small',xTag(l.xt))]:String(l[f]):'·')),h('em',short(rowCost(l,D)))]);
  const A=L.map((l,i)=>i===pk.i?ui.now:row(l,i));if(pk.i<0)A.push(ui.now);else A.push(h('button.rw.plus',{type:'button',onclick:goNew},draft?'继续写 '+(draft.n||'新的一行'):'＋ 新的一行'));
  if(!L.length&&lastTk())A.push(h('button.rw.ag',{type:'button',onclick:()=>writeAgain(lastTk())},[ic(IC.again),'照上一张再写（'+lastTk().lines.length+' 行）']));
  ui.g.replaceChildren(...A);showNow()}
const md=e=>{if(e.pointerType==='mouse')e.preventDefault()};         // 电脑上按完，键盘还是给写单机用
const kc=t=>h('kbd',{'aria-hidden':'true'},t);                      // 电脑上才看得到：键盘按哪一颗
const key=(k,cls,kids,f)=>{const b=h('button.k'+(cls?'.'+cls:''),{type:'button',onclick:f,onpointerdown:md},kids);ui.keys[k]=b;return b};
VIEWS.pick=v=>{
  busy=0;ui={keys:{},f:{},op:{}};if(pk.i>=slip().length)backNew();
  ui.hint=h('span');ui.xs=h('small');ui.bx=h('em');ui.tn=h('span');ui.td=h('p');ui.tt=h('b');ui.o=h('i.o');ui.ct=h('em');ui.tg=h('u');
  const cell=f=>ui.f[f]=h('button.lc.'+f,{type:'button',onclick:()=>setF(f),onpointerdown:md},[f==='n'?ui.tg:null,h('div.dg')]);
  ui.now=h('div.rw.now',{role:'group','aria-label':'正在写的一行'},[ui.o,...FS.map(cell),ui.ct]);ui.g=h('div.g',{onscroll:()=>upHint()});
  ui.lh=h('button.lh',{type:'button',onclick:()=>{const f=ui.act;if(f){ui.act=null;f()}else if(pk.f==='x')tierSheet();else rateSheet()}},[ui.hint,ui.bx]);ui.hint.setAttribute('aria-live','polite');
  ui.lcd=h('div.lcd',h('div.sc',[h('div.gh',{'aria-hidden':'true'},['哪家','号码','大','小','A','C','4A','金币'].map(x=>h('span',x))),ui.g,ui.lh]));
  ui.pr=h('button.pr',{type:'button',onclick:printTicket},'打票');ui.addt=h('b');ui.addc=h('small');ui.samec=h('small');ui.paper=h('div.paper');ui.dkb=h('b');ui.dks=h('small');ui.dk=h('button.dk',{type:'button',onclick:daySheet,onpointerdown:md},[h('i','哪天'),ui.dkb,ui.dks]);
  const D=d=>key(d,'',String(d),()=>press(d)),nT=S.picks.length;
  ui.mc=h('section.mc',{'aria-label':'写单机'},[h('div.out',ui.paper),h('div.slot'),
    h('div.mops',{role:'group','aria-label':'这一行买哪几家，这张单买哪几天'},OPS.map(o=>ui.op[o[0]]=h('button.'+o[0],{type:'button','aria-label':o[1],onclick:()=>togOp(o[0]),onpointerdown:md},[h('i.led'),lg(o[0]),h('span',o[1])])).concat(ui.dk)),
    ui.lcd,
    h('div.lip',[h('div.tot2',[ui.tn,h('div',[ui.tt,h('span','金币')]),ui.td]),h('button.tb',{type:'button',onclick:()=>{sfx.tap();mineSheet()}},[ic(IC.tk),h('span','我的票'),nT?h('em',S.picks.filter(k=>!k.done).length||nT):null]),ui.pr]),
    h('div.keys',[...[['b','大','B'],['s','小','S'],['a','A','A'],['c','C','C']].map(a=>key('f'+a[0],'fn.fk',[a[1],kc(a[2])],()=>setF(a[0]))),key('fx','fn.fk.sa',[h('b','Super A'),ui.xs,kc('F')],superA),D(1),D(2),D(3),key('box','fn.tg',[h('i.led'),h('span','套 Box'),kc('*')],()=>togBox('B')),key('del','fn',ic('<path d="M9 5h10a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 19 19H9l-6-7z"/><path d="m11.5 9.5 5 5M16.5 9.5l-5 5"/>'),del),
      D(4),D(5),D(6),key('ibox','fn.tg',[h('i.led'),h('span','iBox'),kc('**')],()=>togBox('I')),key('next','fn',['下一格',kc('空格')],()=>step(1)),D(7),D(8),D(9),key('same','same',[h('i.led'),h('b','同上'),ui.samec,kc('=')],same),key('add','add',[ui.addt,ui.addc,kc('Enter')],nextRow),
      key('rnd','fn','随机',lucky),D(0),key('clr','fn',['清掉',kc('Esc')],wipe)])]);
  ui.keys.del.setAttribute('aria-label','删一个字');
  ui.mine=h('div.mw');
  v.append(h('div.wlw',h('aside.card.wl',[h('h2','赔率和玩法'),rateEl()])),h('div.desk',ui.mc),h('aside.wr',WIDE.matches?[h('section.card',[h('h2','我的票'),ui.mine]),h('section.card',[h('h2','上一期'),h('p.dim','按号码，就写进机器里'),lastEl()])]:[]));
  if(WIDE.matches)mineUI();if(rowRO){rowRO.disconnect();rowRO.observe(ui.g)}fitRows();lcdUI();tabUI();if(sayNext&&S.ok){say(sayNext);sayNext=''}if(curSub==='mine'&&!WIDE.matches)mineSheet();
  keyHandler=e=>{const k=e.key,K=k.toLowerCase();if(/^\d$/.test(k)){flash(+k);press(+k)}else if(k==='Backspace'||k==='Delete'){flash('del');del()}else if(k==='Enter'||k==='+'){flash('add');nextRow()}else if(k==='='||k==='.'){flash('same');same()}else if(k==='ArrowUp')upDown(-1);else if(k==='ArrowDown')upDown(1)
    else if(k===' '||k==='Tab'&&!e.shiftKey||k==='ArrowRight'){flash('next');step(1)}else if(k==='Tab'||k==='ArrowLeft')step(-1);else if(k==='Escape'){flash('clr');wipe()}else if(k==='*'){const t=pk.box==='B'&&pk.n.length!==3?'I':pk.box||'B';flash(t==='I'?'ibox':'box');togBox(t)}else if(K==='x'){flash('box');togBox('B')}else if(K==='i'||k==='/'){flash('ibox');togBox('I')}else if(K==='p')printTicket();else if(K==='w')setWeek();else if(K==='f'){flash('fx');superA()}else if('bsacn'.includes(K)&&K.length===1)setF(K);else return;e.preventDefault()};
};
WIDE.addEventListener('change',()=>{if(curView==='pick')redraw()});
const rateSheet=()=>{sfx.tap();sheet([h('h2','赔率和玩法'),rateEl()])};
// 电脑右边：上一期头二三奖，按一下就抄进机器
const lastEl=()=>h('ul.lst',OPS.map(o=>[o,latest(o[0])]).filter(x=>x[1]).map(([o,dr])=>h('li',[lg(o[0],'xs'),h('span',dr.d.slice(8)+'/'+dr.d.slice(5,7)),...dr.p.slice(0,3).map(n=>h('button',{type:'button','aria-label':'写 '+n,onclick:()=>putNum(n)},n))])));
// 赔率表
function rateEl(){const T=(hd,rows)=>h('table.rt',[h('thead',h('tr',hd.map(x=>h('th',x)))),h('tbody',rows.map(r=>h('tr',r.map((x,i)=>h(i?'td':'th',x)))))]),f=fmt;
  return h('div.rates',[h('p.demo','写 1 金币，中了拿回多少金币'),
    T(['','头奖','二奖','三奖','特别','安慰'],[[['大',h('small','四个字')],f(2500),f(1000),f(500),180,60],[['小',h('small','四个字')],f(3500),f(2000),f(1000),'-','-'],[['A',h('small','三个字')],800,'-','-','-','-'],[['C',h('small','三个字')],'266.66','266.66','266.66','-','-'],[['4A',h('small','四个字')],f(7250),f(7250),f(7250),725,725]]),
    h('dl.how2',[h('dt','大'),h('dd','23 个奖都算，最容易中。'),h('dt','小'),h('dd','只算头奖、二奖、三奖，赔多一点。'),h('dt','A'),h('dd','头奖后面三个字。开 1399，399 就中。'),h('dt','C'),h('dd','头奖、二奖、三奖都看，中一个赔一次。'),
      h('dt','4A'),h('dd','也叫 Super A。四个字，五种奖分开买：4A 头奖、4B 二奖、4C 三奖、4D 特别奖、4E 安慰奖。买几种，价钱就乘几。没有选就是买 4A 头奖。'),
      h('dt','套'),h('dd','号码的每一种排列都买，中哪一种都赔足。1399 有 12 种，价钱就是 12 倍。'),h('dt','iBox'),h('dd','价钱不变，全部排列包在一起，奖金照下面的表除开。A、C、4A 还是照写的号码算。'),h('dt','哪天'),h('dd','平常买下一期。按「哪天」可以一次买整个礼拜，或者自己选几天，买几天就乘几天。')]),
    T(['iBox 大','头奖','二奖','三奖','特别','安慰'],[24,12,6,4].map(k=>[k+' 排列',...['1','2','3','S','C'].map(t=>IBOX[k].B[t])])),
    T(['iBox 小','头奖','二奖','三奖'],[24,12,6,4].map(k=>[k+' 排列',...['1','2','3'].map(t=>IBOX[k].S[t])])),
    h('p.demo','大、小、iBox 跟官方公布的一样。每天送 '+fmt(GIFT)+' 金币，不用钱；金币不能换钱。')])}
// 票：打出来、收起来、开彩以后一家一家对奖
const fmt2=w=>Number.isInteger(w)?fmt(w):w.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const canCancel=tk=>!tk.done&&!Object.keys(tk.res||{}).length&&legs(tk).every(g=>now()<closeAt(g.d,g.op));      // 几天的票，第一天截止以后就不能退
const calc=(tk,dr,op)=>{let win=0;const hits=[];tk.lines.forEach((l,i)=>{if(!inOp(l,op))return;winOf(l,dr).hits.forEach(x=>{win+=x.w;hits.push({i,bet:x.bet,t:x.t,n:x.n,w:x.w})})});return {win:Math.floor(win+1e-6),hits:hits.slice(0,80)}};      // 先全部加起来，最后才去掉零头
// 每一行买的几家可以不一样
const opsOf=(l,tk)=>l.o||tk.ops.join(''),mixed=tk=>new Set(tk.lines.map(l=>opsOf(l,tk))).size>1,dayN=tk=>new Set(legs(tk).map(g=>g.d)).size,resOf=(tk,op,d)=>(tk.res||{})[Array.isArray(tk.dates[op])?op+d:op],
  rowsTxt=tk=>{const n=tk.ops.map(o=>legN(tk,o)),d=dayN(tk),R=tk.lines.length+' 行';return mixed(tk)?R+(d>1?' · '+d+' 天':''):R+' × '+(n.every(x=>x===n[0])?tk.ops.length+' 家'+(n[0]>1?' × '+n[0]+' 天':''):n.reduce((a,x)=>a+x,0)+' 期')},
  tkRow=(l,tk)=>lineCost(l)*[...opsOf(l,tk)].reduce((a,o)=>a+legN(tk,o),0),
  tkHits=(tk,i)=>legs(tk).flatMap(g=>((tk.res||{})[g.k]||{}).hits?tk.res[g.k].hits.filter(x=>x.i===i).map(x=>({op:g.op,d:g.d,...x})):[]),
  dayWin=(tk,g)=>{const R=g.ops.map(op=>resOf(tk,op,g.d)),w=R.reduce((a,r)=>a+(r?r.win:0),0);return w?'+'+fmt(w):R.every(r=>r)?'没中':''},      // 几天的票：哪一天中了多少
  dayTag=(tk,g)=>dayWin(tk,g)||(SPD().includes(g.d)&&g.ops.some(o=>!DAILY[o])?'特别开彩':'');
function ticketEl(tk){const mx=mixed(tk),hr=i=>tkHits(tk,i),G=byDate(legs(tk)),many=G.length>1,AX=tk.lines.some(l=>l.x),F2=AX?AM:AM.slice(0,4),NC=F2.length+2,TG=G.map(g=>many?dayTag(tk,g):''),tg=TG.some(Boolean);
  return h('div.tk'+(xmasT(tk.t)?'.xm':''),[h('i.five'),xmasT(tk.t)?h('i.cane'):null,h('div.tkh',[h('b','万字堂'),h('span','免费票 · 只用金币')]),
    h('ul.tkd'+(many?tg?'.n.t3':'.n':''),G.map((g,i)=>{const w=TG[i];return h('li',[h('span',g.ops.map(op=>badge(op,1))),h('b',many?dm(g.d)+'（'+wk1(g.d)+'）':dWk(g.d)),tg?h('em'+(w[0]==='+'?'.gain':''),w):null])})),
    h('table.tkt'+(AX?'.x5':''),[h('thead',h('tr',['号码',...F2.map(f=>FN[f]),'金币'].map(x=>h('th',x)))),
      h('tbody',tk.lines.flatMap((l,i)=>[mx&&(!i||opsOf(l,tk)!==opsOf(tk.lines[i-1],tk))?h('tr.og',h('td',{colspan:NC},[...opsOf(l,tk)].map(op=>badge(op,1)))):null,h('tr',[h('td',[l.n,l.box?h('i',boxName(l)):null]),...F2.map(f=>h('td'+(l[f]?'':'.z'),l[f]||'·')),h('td',fmt(tkRow(l,tk)))]),
        l.x&&l.xt!=='1'?h('tr.xr',h('td',{colspan:NC},xNote(l))):null,...hr(i).map(x=>h('tr.hr',h('td',{colspan:NC},h('div',[h('span',(many?dm(x.d)+' ':'')+opName(x.op)+' '+betName(x)+(x.n!==l.n?' '+x.n:'')),h('b','+'+fmt2(x.w))]))))]))]),
    h('div.tks',[h('span',rowsTxt(tk)),h('b',[fmt(tk.total),h('small',' 金币')])]),
    tk.done||tk.win?h('div.tks.rs',[h('span',tk.done?'开彩结果':'到现在'),h('b'+(tk.win?'.gain':'.loss'),tk.win?'中 +'+fmt(tk.win):'没中')]):null,
    h('div.tkf',[stampEl(tk),h('p',['票号 '+tk.id,h('br'),new Date(tk.t+MY).toISOString().slice(0,16).replace('T',' '),h('br'),'金币不能买、不能换钱。只是好玩，请不要拿来赌钱。'])])])}
const stampDay=tk=>dayN(tk)>1?'一共 '+dayN(tk)+' 天':dLong(legs(tk)[0].d).slice(0,5);
const stampEl=tk=>h('div.stamp'+(tk.done?tk.win?'.w':'.l':''),{html:`<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54"/><circle cx="60" cy="60" r="46"/><text x="60" y="${tk.done&&tk.win?80:68}" class="${tk.done&&tk.win?'xl':''}">${tk.done?tk.win?'中':'没中':'已打票'}</text>${tk.done&&tk.win?'':`<text x="60" y="90" class="sm">${stampDay(tk)}</text><text x="60" y="38" class="sm">万字堂</text>`}${xmasT(tk.t)?[20,100].map(x=>`<path d="M${x} 54v12m-5.200-9 10.400 6m0-6-10.400 6" stroke-width="1.600"/>`).join(''):''}</svg>`});
// 打票：机器往下滑，纸从上面一格一格走出来，撕下来，盖章
async function printTicket(){if(busy||!ui)return;while(pk.n||pk.i>=0)if(!keepRow())return;
  const L=slip(),D=dayMap(opsNow(L)),tot=slipTotal(L,D);pk=PK0();draft=null;auto=0;lcdUI();tabUI();if(!L.length){bad('先写一行，再打票');return}
  const z=L.find(l=>![...l.o].some(o=>D[o].length));if(z){bad(opName(z.o[0])+'那天没有开，换一天');return}
  if(S.coin<tot){bad('金币不够，还差 '+fmt(tot-S.coin));return}
  const ops=opsIn(L).filter(o=>D[o].length),U=ui,tk={id:(Math.floor(now()/1000)%1e8).toString(36).toUpperCase()+fair(1296).toString(36).toUpperCase().padStart(2,'0'),t:now(),ops,dates:Object.fromEntries(ops.map(o=>[o,D[o].length>1?D[o]:D[o][0]])),lines:L.map(l=>({...l,o:[...l.o].filter(o=>D[o].length).join('')})),total:tot};if(S.day==='w')tk.w=1;
  busy=1;S.slip=[];S.day='';S.coin-=tot;S.picks.push(tk);if(S.picks.length>MAXTK)S.picks=S.picks.slice(-MAXTK);save();coinUI(1);U.pr.classList.add('go');buzz([10,45,10,45,10,45,10,45,10]);let Y=0;
  if(!CALM()){const P=U.paper;P.replaceChildren(h('div.ph',[h('b','万字堂'),...byDate(legs(tk)).map((g,_,A)=>h('span',[h('em',g.ops.join(' ')),' '+(A.length>1?dm(g.d)+'（'+wk1(g.d)+'）':dWk(g.d))]))]),
      h('ul.pl2',tk.lines.flatMap((l,i)=>[mixed(tk)&&(!i||l.o!==tk.lines[i-1].o)?h('li.og',[...l.o].join(' ')):null,h('li',[h('b',l.n),h('span.d',[l.box?h('i',boxName(l)):null,...AM.filter(f=>l[f]).map(f=>h('span',f==='x'?h('em',xCode(l)):[FN[f],h('em',l[f])]))]),h('span.ct',fmt(tkRow(l,tk)))])])),
      h('div.pf',[h('div',[h('span',rowsTxt(tk)),h('b',fmt(tot))]),h('p','票号 '+tk.id),h('p','免费票 · 只用金币')]));
    const H=P.offsetHeight,E='cubic-bezier(.3,.8,.3,1)';Y=Math.max(0,Math.round(Math.min(H+16,U.mc.offsetHeight*.66)-(U.mc.getBoundingClientRect().top-$('.top').getBoundingClientRect().bottom)));
    P.style.transform=`translateY(${H}px)`;U.mc.animate([{transform:'none'},{transform:`translateY(${Y}px)`}],{duration:320,easing:E,fill:'forwards'});await zz(200);
    sfx.print();for(let i=0;i<7;i++)setTimeout(()=>U===ui&&shakeSnow(U.mc,.3),i*150);P.animate([{transform:`translateY(${H}px)`},{transform:'none'}],{duration:1100,easing:'steps(22,end)',fill:'forwards'});await zz(1160);
    P.animate([{transform:'none'},{transform:'translateY(-8px) rotate(-.8deg)',offset:.35},{transform:'translateY(-70px) rotate(-2deg)',opacity:0}],{duration:280,easing:'ease-in',fill:'forwards'});await zz(260)}
  else sfx.print();
  busy=0;if(curView!=='pick'||U!==ui)return;redraw();if(Y)ui.mc.animate([{transform:`translateY(${Y}px)`},{transform:'none'}],{duration:420,easing:'cubic-bezier(.3,.8,.3,1)'});ticketSheet(tk,1)}
// 看一张票。fresh = 刚打出来的
function ticketSheet(tk,fresh){const w=h('div.tkw'+(fresh?'.new':''),ticketEl(tk)),wz=h('div.tkz',{onscroll:()=>more()},w),more=()=>wz.classList.toggle('tkmo',w.offsetHeight+12-wz.clientHeight-wz.scrollTop>6),b=(t,f,c='sec')=>h('button.btn.'+c,{type:'button',onclick:f},t);
  const keep=async()=>{const to=WIDE.matches?$('.wr h2'):$('.tb');if(fresh&&to&&!CALM()){const a=w.getBoundingClientRect(),z=to.getBoundingClientRect();sfx.whoosh();wz.classList.remove('tkmo');wz.classList.add('fly');w.animate([{transform:'none',opacity:1},{transform:`translate(${z.left+z.width/2-a.left-a.width/2}px,${z.top+z.height/2-a.top-a.height/2}px) scale(.08) rotate(8deg)`,opacity:.4}],{duration:380,easing:'cubic-bezier(.5,0,.8,.4)',fill:'forwards'});await zz(340);to.classList.add('bump');setTimeout(()=>to.classList.remove('bump'),400)}else sfx.tap();close()};
  const cancel=()=>{if(!canCancel(tk)){toast('已经截止，不能退了');return}S.picks=S.picks.filter(x=>x!==tk);S.coin+=tk.total;save();sfx.feed();coinUI(1);close();toast('退回 '+fmt(tk.total)+' 金币');redraw()};
  const acts=fresh?[b('收好',keep,'pri'),b('先试开一次',()=>{close();trial(tk)})]:tk.done?[b('关掉',()=>{sfx.tap();close()},'pri'),b('照这张再写',()=>{close();writeAgain(tk)})]:[b('关掉',()=>{sfx.tap();close()},'pri'),b('先试开一次',()=>{close();trial(tk)}),canCancel(tk)?b('退票',cancel):null,b('照这张再写',()=>{close();writeAgain(tk)})];
  const close=sheet([wz,shareEl(tk),h('div.acts',acts),fresh?h('p.demo','「先试开」是电脑随机号码，先看怎么对奖，不算数'):null],{cls:'mid.tkv'});more();if(window.ResizeObserver)new ResizeObserver(()=>more()).observe(wz);setTimeout(BALL.warm,1600);
  if(fresh)setTimeout(()=>{if(w.isConnected){sfx.stamp();buzz(35)}},CALM()?0:430)}
const restDays=tk=>new Set(legs(tk).filter(g=>!(tk.res||{})[g.k]).map(g=>g.d)).size;      // 还有几天没开
function mineEl(){const L=S.picks.slice().reverse();if(!L.length)return h('p.demo','还没有票。写好单，按「打票」，票就收在这里。');
  return h('ul.mine',L.slice(0,40).map(tk=>h('li',h('button',{type:'button',onclick:()=>{sfx.tap();ticketSheet(tk)}},[h('div.tx',[h('b',(N=>N.slice(0,4).join('\u2002')+(N.length>4?' …':''))([...new Set(tk.lines.map(l=>l.n))])),h('span',(G=>G.length>1?tk.ops.join('')+' · '+manyD(G):G.map(g=>g.ops.join('')+' · '+dWk(g.d)).join('，'))(byDate(legs(tk)))),h('span',rowsTxt(tk)+' · '+fmt(tk.total)+' 金币')]),
    tk.done?h('em'+(tk.win?'.gain':'.loss'),tk.win?'+'+fmt(tk.win):'没中'):h('em.w8',tk.win?'+'+fmt(tk.win):restDays(tk)&&Object.keys(tk.res||{}).length?'还有 '+restDays(tk)+' 天':'等开彩'),ic(IC.next)]))))}
const mineUI=()=>ui&&ui.mine.replaceChildren(mineEl());
function mineSheet(){sheet([h('h2','我的票'),mineEl()],{cls:'tall'})}
// —— 对奖 ——
// 算新开的；seen=0 的是还没演给他看的
function settle(){let ch=false;const out=[];coinHold=0;
  for(const tk of S.picks){if(!tk.done){tk.res=tk.res||{};let all=true;
      for(const g of legs(tk)){if(tk.res[g.k])continue;const dr=drawOf(g.d,g.op);if(!full(dr)){all=false;continue}const r=calc(tk,dr,g.op);tk.res[g.k]={win:r.win,hits:r.hits,seen:0};tk.win=(tk.win||0)+r.win;S.coin+=r.win;ch=true}
      if(all){tk.done=1;ch=true}}
    for(const g of legs(tk)){const r=(tk.res||{})[g.k],dr=drawOf(g.d,g.op);if(r&&r.seen===0){if(!dr){r.seen=1;ch=true;continue}out.push({tk,op:g.op,k:g.k,dr,win:r.win,hits:r.hits});coinHold+=r.win}}}
  if(ch)save();return out.sort((a,b)=>a.dr.d<b.dr.d?-1:a.dr.d>b.dr.d?1:0)}      // 几天一起开：先开的先对
function seenAll(list){list.forEach(x=>{const r=(x.tk.res||{})[x.k||x.op];if(r)r.seen=1});save();coinHold=0}
function askReveal(list){if(!list.length||$('.ask'))return;setTimeout(BALL.warm,220);const n=new Set(list.map(x=>x.tk)).size,ops=OPS.map(o=>o[0]).filter(o=>list.some(x=>x.op===o));
  const close=sheet([h('h1.won','开彩了'),h('div.lsr',ops.map(op=>lg(op))),h('p','你有 '+n+' 张票开了，一家一家来对'),
    h('button.btn.pri.wide',{type:'button',onclick:()=>{close();reveal(list)}},'对奖'),h('button.btn.sec.wide',{type:'button',onclick:()=>{close();sumUp(list)}},'直接看结果')],{lock:1,cls:'mid.ask'})}
// 开出来、还没给他看的，一样一样来：先对票，再看猜的题
function showNext(){if(!S.ok||sheets.length||busy||document.hidden)return;const L=settle();L.length?askReveal(L):mkShow()}
const trial=tk=>reveal(tk.ops.map(op=>{const L=legs(tk).filter(g=>g.op===op),dr=randDraw(op,(L.find(g=>!(tk.res||{})[g.k])||L[0]).d);return Object.assign({tk,op,dr},calc(tk,dr,op))}),1);
const drumEl=()=>{const s=h('div.st',Array.from({length:50},(_,i)=>h('i',i%10)));return {e:h('div.dm',s),s}};
async function reveal(list,isTrial){
  const G=[];list.forEach(x=>{let g=G.find(y=>y.dr===x.dr);if(!g)G.push(g={op:x.op,dr:x.dr,L:[],win:0});x.tk.lines.forEach((l,i)=>{if(!inOp(l,x.op))return;const hs=x.hits.filter(q=>q.i===i);g.L.push({l,hs,w:hs.reduce((a,q)=>a+q.w,0)})});g.win+=x.win});
  const Q=G.length<7?G:(W=>G.filter(g=>W.has(g)))(new Set([...G.filter(g=>g.win).slice(-6),...G.filter(g=>!g.win).reverse()].slice(0,6)));if(!isTrial)seenAll(list);if(CALM()){sumUp(list,isTrial);return}
  let stop=0,wake=null;const W=ms=>stop?Promise.resolve():new Promise(r=>{const t=setTimeout(r,ms);wake=()=>{clearTimeout(t);r()}}),skip=()=>{stop=1;wake&&wake()};
  const B3=BALL.prep(),bowl=h('div.bowl',{role:'img'}),cnt=h('span'),logo=h('div.rvl'),nm=h('h2'),D=[0,1,2,3].map(drumEl),two=h('div.r23'),ls=h('ul.rvn'),sum=h('b','0'),me={lock:1,close:skip,key:e=>{if([' ','Enter','Escape'].includes(e.key)){skip();e.preventDefault()}}};
  const bg=h('div.rv',{role:'dialog','aria-modal':'true','aria-label':'对奖'},[h('div.rvt',[cnt,h('button',{type:'button',onclick:skip},'跳过')]),h('div.rvm',[logo,nm,h('p.rl','头奖'),B3?bowl:h('div.drums',D.map(d=>d.e)),two,ls]),h('div.rvs',[h('span','一共中'),sum,h('span','金币')])]);
  sheets.push(me);OV().append(bg);barUI();let tot=0;const st=B3&&BALL.stage(bg,bowl),till=(t0,s)=>W(Math.max(0,t0+s*1000-performance.now()));
  for(let gi=0;gi<Q.length&&!stop;gi++){const g=Q[gi];bg.className='rv '+g.op+(st?' d3':'');cnt.textContent=(isTrial?'试开 · 随机号码，不算数':'对奖')+(Q.length>1?'　'+(gi+1)+' / '+Q.length:'');
    logo.replaceChildren(lg(g.op,'xl'));logo.animate([{transform:'scale(.6)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:260,easing:'cubic-bezier(.2,1.4,.4,1)'});nm.textContent=opName(g.op)+' 4D · '+dWk(g.dr.d);
    two.style.opacity=0;two.replaceChildren(h('span',['二奖 ',h('b',g.dr.p[1])]),h('span',['三奖 ',h('b',g.dr.p[2])]));
    const t1=tot,up=()=>{sum.textContent=fmt(Math.min(Math.floor(tot+1e-6),t1+g.win));sum.parentNode.classList.add('on')};let nr=Math.min(8,g.L.length),show,li;const lay=()=>{const cut=g.L.length-nr;show=cut?g.L.filter(x=>x.w).concat(g.L.filter(x=>!x.w)).slice(0,nr):g.L;li=show.map(x=>h('li',[h('b',x.l.n),x.l.box?h('i',boxName(x.l)):null,h('em',x.w?'+'+fmt2(x.w):'')]));ls.replaceChildren(...li,...(cut?[h('li.mo','还有 '+cut+' 行')]:[]));const [tp,md,ft]=bg.children,ok=ls.offsetTop+ls.offsetHeight<=ft.offsetTop-4&&logo.offsetTop>=tp.offsetTop+tp.offsetHeight-10;li.forEach(e=>{e.lastChild.textContent=''});return ok};
    while(!lay()&&nr>1)nr--;let rest=g.win-show.reduce((a,x)=>a+x.w,0);
    if(st){const q=st.show(g.op,g.dr.p[0]);for(let i=0;i<4&&!stop;i++){await till(q,st.at(i)-.2);if(!stop)sfx.fall();await till(q,st.at(i));if(!stop){sfx.land(i);buzz(14)}}await till(q,st.settle())}
    else{D.forEach((d,i)=>{const z=+g.dr.p[0][i];d.e.classList.remove('ok','win');d.s.animate([{transform:'translateY(0)'},{transform:`translateY(${-(30+z)*2}%)`}],{duration:620+i*190,easing:'cubic-bezier(.12,.62,.24,1.02)',fill:'forwards'})});
    sfx.reel(1.05);await W(560);for(let i=0;i<4&&!stop;i++){sfx.stop(i);buzz(14);D[i].e.classList.add('ok');await W(i<3?190:240)}}
    if(stop)break;two.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:200,fill:'forwards'});await W(160);
    for(let i=0;i<li.length&&!stop;i++){const x=show[i];if(x.w){li[i].classList.add('hit');x.hs.forEach(q=>{const k=q.bet==='a'||q.bet==='c';if(q.t==='1'){if(st){const n=st.win(k?1:0);n&&sfx.gild(n)}else D.forEach((d,j)=>(j||!k)&&d.e.classList.add('win'))}else if(q.t==='2'||q.t==='3')two.children[+q.t-2].classList.add('win')});li[i].lastChild.textContent='+'+fmt2(x.w);tot+=x.w;up();x.w>=2000?sfx.big():sfx.cash(8);buzz([20,30,40]);await W(850)}else{li[i].classList.add('no');await W(70)}}
    if(rest>.005&&!stop){tot+=rest;up()}tot=t1+g.win;
    await W(g.win?900:520);if(st&&!stop&&gi<Q.length-1){sfx.whoosh();st.out();await W(330)}}
  st&&st.end();sheets.splice(sheets.indexOf(me),1);bg.remove();barUI();sumUp(list,isTrial)}
function sumUp(list,isTrial){if(!isTrial)seenAll(list);
  const tot=list.reduce((a,x)=>a+x.win,0),H=list.flatMap(x=>x.hits.map(q=>({op:x.op,d:x.dr.d,...q}))).sort((a,b)=>b.w-a.w),top=H[0],big=top&&top.w>=2000,done=()=>{close();coinUI(1);if(curView==='pick'||curView==='home')redraw();if(!isTrial)setTimeout(showNext,420)};
  const n=h('b','0'),d0=list.map(x=>x.dr.d).sort()[0],many=new Set(list.map(x=>x.dr.d)).size>1&&!isTrial,rest=isTrial?0:new Set(list.flatMap(x=>legs(x.tk).filter(g=>!(x.tk.res||{})[g.k]&&drawAt(g.d,g.op)>now()).map(g=>g.d))).size;
  const close=sheet([isTrial?h('p.eye','试开 · 随机号码，不算数'):null,h('h1.won'+(tot?'':'.g0'),tot?'中了 '+hitName(top):'这次没中'),
    tot?plate(top.bet==='a'||top.bet==='c'?tail(top.n):top.n,'g'):null,
    tot?h('ul.hl',H.slice(0,6).map(x=>h('li',[lg(x.op,'xs'),h('span',(many?dm(x.d)+' ':'')+opName(x.op)+' '+betName(x)),h('b','+'+fmt2(x.w))])).concat(H.length>6?h('li.mo','还有 '+(H.length-6)+' 个奖'):[])):null,
    tot?h('p.pay',[isTrial?'真的话拿到 ':'拿到 ',n,' 金币']):h('p.dim',isTrial?'金币没有变。真的成绩等 '+dWk(d0)+'开彩。':'每天会再送 '+fmt(GIFT)+' 金币，只是好玩。'),
    tot&&isTrial?h('p.dim','试开不算数，金币没有变。真的成绩等 '+dWk(d0)+'开彩。'):null,
    rest?h('p.dim','票还有 '+rest+' 天没开，开了会自动对。'):null,
    h('button.btn.pri.wide',{type:'button',onclick:done},isTrial?'知道了':tot?'收下':'知道了')],{lock:1,cls:'mid.fin'});
  if(tot){const t0=performance.now(),ms=CALM()?1:900;(function f(t){const k=Math.min(1,Math.max(0,(t-t0)/ms));n.textContent=fmt(tot*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f)})(t0);big?sfx.big():sfx.cash(10);if(festOn()&&xmasT(now()))setTimeout(()=>sfx.jingle(),big?1500:750);coins(big?110:46,$('.fin .sheet'))}else sfx.no()}
// 把票发给别人。发照片：现画一张票；发文字：先复制好，再开手机的分享。两种都写明只用金币
const SITE='https://mkt4d.eth.limo/';
// SITE 的 QR（25×25，先算好的，一行一个数字）
const QRM=`1111111010000010101111111
1000001000100110001000001
1011101011101111101011101
1011101001000111001011101
1011101001001010001011101
1000001011000010001000001
1111111010101010101111111
0000000001000000100000000
1010001101111001000100101
0101000001101101101101011
0000101001000111010011101
1010010110111010111111000
1010111001001001101100001
0101100001101101111100011
1110001001101101101001101
0011100000111011100111000
1100101101000000111110010
0000000011100100100010001
1111111010010000101010001
1000001000100010100010011
1011101000111011111110001
1011101000101100000010110
1011101010001000100111011
1000001001111010110110000
1111111010101110111001001`.split('\n');
const ICS={pic:'<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="m4.5 17.5 4.700-4.5 3.300 3 3-2.700 5 4.200"/>',txt:'<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11.5L7 20v-4h-.5A2.5 2.5 0 0 1 4 13.5z"/><path d="M8 8.5h8M8 11.700h5"/>'};
const NOTE1='金币不能买、不能换钱。',NOTE2='只是好玩，请不要拿来赌钱。';
// —— 照着写的连结：#d/号码+套+大.小.A.C+哪几家_…（有 4A 就多一格 .多少x买哪几种，1 头 2 二 3 三 4 特别 5 安慰），跟上一行一样就只写号码；后面 /w 是整个礼拜，/1227.1230 是自己选的几天 ——
const md4=d=>d.slice(5,7)+d.slice(8);
const tkLink=tk=>{let p='';return SITE+'#d/'+tk.lines.map(l=>{const t=(l.box||'N')+[l.b,l.s,l.a,l.c].join('.')+(l.x?'.'+l.x+'x'+[...l.xt].map(t=>XT.indexOf(t)+1).join(''):'')+opsOf(l,tk),s=t===p?l.n:l.n+t;p=t;return s}).join('_')+(tk.w?'/w':dayN(tk)>1?'/'+daysIn(Object.fromEntries(tk.ops.map(o=>[o,[].concat(tk.dates[o])]))).map(md4).join('.'):'')};
// 朋友发来的连结：把单写进机器里，他自己看过再打票
function readShared(){if(!/^#d\//.test(location.hash))return;const m=/^#d\/([\w.]{3,1200})(?:\/(w|\d{4}(?:\.\d{4}){0,9}))?$/.exec(location.hash);history.replaceState(null,'',location.pathname+location.search+'#pick');if(!m)return;let p=null;const L=[];
  for(const s of m[1].split('_')){const q=/^(\d{3,4})(?:([BIN])(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\.(\d{1,3})x([1-5]{1,5}))?([MKTSG]{1,5}))?$/.exec(s);if(!q)continue;
    if(q[2])p={b:+q[3],s:+q[4],a:+q[5],c:+q[6],x:+q[7]||0,xt:[...(q[8]||'1')].map(i=>XT[i-1]).join(''),box:q[2]==='N'?'':q[2],o:OPS.map(o=>o[0]).filter(o=>q[9].includes(o)).join('')};if(!p)continue;const l=okLine(fit({...p,n:q[1]}));if(l&&amts(l))L.push(l)}
  if(!L.length)return;if(JSON.stringify(S.slip.slice(-L.length))!==JSON.stringify(L)){if(S.slip.length>=MAXLINE){sayNext='这张单满 '+MAXLINE+' 行了，先打票，再开朋友的单';return}S.slip=S.slip.concat(L).slice(0,MAXLINE)}
  S.ops=[...S.slip[S.slip.length-1].o];if(m[2]==='w')S.day='w';else if(m[2]){const o=opsIn(S.slip),a=weekSet(o).filter(d=>m[2].split('.').includes(md4(d)));if(a.length)setDays(a,o)}learn();save();sayNext='朋友的单写好了，看过再打票'}
// —— 文字 ——
function tkText(tk){const G=byDate(legs(tk)),many=G.length>1,mx=mixed(tk),out=['万字堂 · 免费票（只用金币）'];
  G.forEach(g=>{const w=many&&dayTag(tk,g);out.push((many?dm(g.d)+'（'+wk1(g.d)+'）':dWk(g.d).replace(/\u00a0/g,' '))+' '+g.ops.join('')+(w?'　'+w:''))});out.push('');
  tk.lines.forEach((l,i)=>{if(mx&&(!i||opsOf(l,tk)!==opsOf(tk.lines[i-1],tk)))out.push('【'+opsOf(l,tk)+'】');out.push(l.n+(l.box?' '+boxName(l):'')+'　'+AM.filter(f=>l[f]).map(f=>amTxt(l,f)).join(' '));
    tkHits(tk,i).slice(0,6).forEach(x=>out.push('　中：'+(many?dm(x.d)+' ':'')+opName(x.op)+' '+betName(x)+(x.n!==l.n?' '+x.n:'')+' +'+fmt2(x.w)))});
  out.push('',rowsTxt(tk)+'，一共 '+fmt(tk.total)+' 金币');if(tk.done||tk.win)out.push((tk.done?'开彩结果：':'到现在：')+(tk.win?'中 +'+fmt(tk.win)+' 金币':'没中'));
  out.push('票号 '+tk.id,'','照这张写：',tkLink(tk),'','21 岁以上才可以玩。'+NOTE1+NOTE2);return out.join('\n')}
// —— 照片：1080 宽，长短照票上有几行 ——
function tkPic(tk){const c=h('canvas'),g=c.getContext('2d'),cs=getComputedStyle(document.documentElement),V1=k=>cs.getPropertyValue('--'+k).trim(),NF=V1('num'),ZF=V1('zh');
  const W=1080,PX=44,L=100,R=W-L,Y0=54,INK='#1d1e1a',DIM='#6b6c64',RED='#d2232a',G=byDate(legs(tk)),many=G.length>1,mx=mixed(tk),xm=xmasT(tk.t),win=tk.done&&tk.win;
  const F=(s,w,f)=>{g.font=w+' '+s+'px '+f};
  // 写字：al 靠哪边，sp 字和字中间多几点，max 太长就缩小
  const T=(t,x,y,s,{w=400,f=ZF,col=INK,al='left',sp=0,max=0}={})=>{t=String(t);F(s,w,f);const wd0=()=>g.measureText(t).width+sp*(t.length-1);while(max&&wd0()>max&&s>18)F(--s,w,f);const n=wd0();let q=al==='right'?x-n:al==='center'?x-n/2:x;g.fillStyle=col;g.textAlign='left';g.textBaseline='alphabetic';
    if(al==='right'&&/）$/.test(t))q+=s*.4;if(!sp)g.fillText(t,q,y);else for(const ch of t){g.fillText(ch,q,y);q+=g.measureText(ch).width+sp}return n};
  const RR=(x,y,w,h0,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h0,r);g.arcTo(x+w,y+h0,x,y+h0,r);g.arcTo(x,y+h0,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
  const dash=y=>{g.strokeStyle='#aeab9f';g.lineWidth=3;g.setLineDash([11,9]);g.beginPath();g.moveTo(L,y);g.lineTo(R,y);g.stroke();g.setLineDash([])};
  const bdg=(op,x,y,s)=>{RR(x,y,s,s,s*.24);g.fillStyle=V1(op);g.fill();g.font='900 '+Math.round(s*.62)+'px '+NF;g.fillStyle=op==='M'?V1('Mt'):op==='G'?V1('Gt'):'#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(op,x+s/2,y+s*.53)};
  const paint=H=>{let y=0;
    // 底：红，四边一条金线
    let k=g.createLinearGradient(0,0,0,H);k.addColorStop(0,'#dc2d33');k.addColorStop(1,'#8c1218');g.fillStyle=k;g.fillRect(0,0,W,H);k=g.createRadialGradient(W/2,H*.3,60,W/2,H*.3,900);k.addColorStop(0,'rgba(255,190,120,.34)');k.addColorStop(1,'rgba(255,190,120,0)');g.fillStyle=k;g.fillRect(0,0,W,H);
    RR(16,16,W-32,H-32,26);g.strokeStyle='#f2cd7c';g.lineWidth=4;g.stroke();
    const PB=H-316;                                                        // 纸到这里
    g.save();g.shadowColor='rgba(50,0,4,.5)';g.shadowBlur=44;g.shadowOffsetY=20;g.fillStyle='#fffefa';g.beginPath();g.moveTo(PX,Y0);g.lineTo(W-PX,Y0);g.lineTo(W-PX,PB);const N=31,st=(W-PX*2)/N;for(let i=0;i<N;i++){g.lineTo(W-PX-st*(i+.5),PB+17);g.lineTo(W-PX-st*(i+1),PB)}g.closePath();g.fill();g.restore();
    OPS.forEach((o,i)=>{g.fillStyle=V1(o[0]);g.fillRect(PX+i*(W-PX*2)/5,Y0,(W-PX*2)/5+1,20)});y=Y0+20;
    if(xm){g.save();g.beginPath();g.rect(PX,y,W-PX*2,26);g.clip();g.fillStyle='#fff';g.fillRect(PX,y,W-PX*2,26);g.fillStyle=RED;for(let x=PX-40;x<W;x+=48){g.beginPath();g.moveTo(x,y+26);g.lineTo(x+24,y+26);g.lineTo(x+42,y);g.lineTo(x+18,y);g.fill()}g.restore();y+=26}
    y+=86;T('万字堂',L,y,60,{w:600,sp:10});T('免费票 · 只用金币',R,y-2,38,{al:'right',col:DIM});y+=30;
    const TG=G.map(q=>many?dayTag(tk,q):''),DX=TG.some(Boolean)?200:0;
    G.forEach((q,qi)=>{const s=many?62:70;q.ops.forEach((op,i)=>bdg(op,L+i*(s+12),y+8,s));const w=TG[qi],up=w[0]==='+';
      if(many){T(dm(q.d)+'（'+wk1(q.d)+'）',R-DX,y+8+s*.7,42,{w:600,al:'right'});if(w)T(w,R,y+8+s*.7,up?42:35,{w:up?700:400,f:up?NF:ZF,al:'right',col:up?RED:DIM,max:DX-14})}
      else T(dWk(q.d),R,y+8+s*.7,44,{w:600,al:'right'});y+=s+18});
    y+=14;dash(y);const AX=tk.lines.some(l=>l.x),F2=AX?AM:AM.slice(0,4),CX=AX?[R-510,R-423,R-336,R-249,R-162]:[R-468,R-368,R-268,R-168];F2.forEach((f,i)=>T(FN[f],CX[i],y+52,37,{col:DIM,al:'right'}));T('号码',L,y+52,37,{col:DIM});T('金币',R,y+52,37,{col:DIM,al:'right'});y+=74;dash(y);y+=12;
    let hn=0;tk.lines.forEach((l,i)=>{if(mx&&(!i||opsOf(l,tk)!==opsOf(tk.lines[i-1],tk))){[...opsOf(l,tk)].forEach((op,j)=>bdg(op,L+j*56,y+14,46));y+=62}
      const n=T(l.n,L,y+66,62,{w:700,f:NF,sp:4});if(l.box)T(boxName(l),L+n+14,y+64,35,{w:600,col:RED});F2.forEach((f,j)=>T(l[f]||'·',CX[j],y+63,46,{w:l[f]?700:400,f:NF,al:'right',col:l[f]?INK:'#b9b6aa'}));T(fmt(tkRow(l,tk)),R,y+63,46,{w:700,f:NF,al:'right',max:AX?138:150});y+=90;if(l.x&&l.xt!=='1'){T(xNote(l),L,y+22,35,{col:DIM});y+=42}
      tkHits(tk,i).forEach(x=>{if(hn++>39)return;RR(L,y,R-L,60,12);g.fillStyle='#fdeceb';g.fill();T((many?dm(x.d)+' ':'')+opName(x.op)+' '+betName(x)+(x.n!==l.n?' '+x.n:''),L+22,y+42,35,{col:'#8c1218',max:560});T('+'+fmt2(x.w),R-22,y+43,40,{w:700,f:NF,al:'right',col:RED,max:250});y+=70})});
    y+=12;dash(y);y+=88;T(rowsTxt(tk),L,y-4,44,{col:INK,max:430});T('金币',R,y-3,40,{al:'right'});T(fmt(tk.total),R-94,y,74,{w:700,f:NF,al:'right',max:340});
    if(tk.done||tk.win){y+=76;T(tk.done?'开彩结果':'到现在',L,y-2,44);T(tk.win?'中 +'+fmt(tk.win):'没中',R,y,tk.win?70:50,{w:700,f:tk.win?NF+','+ZF:ZF,al:'right',col:tk.win?RED:DIM,max:520})}
    y+=34;dash(y);
    // 印章
    const cx=L+140,cy=y+170,sc=tk.done&&!tk.win?'#7d7f78':RED;g.save();g.translate(cx,cy);g.rotate(-.21);g.globalAlpha=win?.95:.88;g.strokeStyle=sc;g.lineWidth=9;g.beginPath();g.arc(0,0,134,0,7);g.stroke();g.lineWidth=4;g.beginPath();g.arc(0,0,114,0,7);g.stroke();
    if(win)T('中',0,50,140,{w:700,col:sc,al:'center'});else{T(tk.done?'没中':'已打票',0,21,60,{w:700,col:sc,al:'center',sp:2});T('万字堂',0,-52,30,{w:600,col:sc,al:'center',sp:2});T(stampDay(tk),0,76,30,{w:600,col:sc,al:'center',sp:1})}g.restore();
    const tx=L+326;[['票号 '+tk.id,36],[new Date(tk.t+MY).toISOString().slice(0,16).replace('T',' '),36],[NOTE1,36],[NOTE2,36]].forEach(([t,s],i)=>T(t,tx,y+88+i*58,s,{col:DIM,max:R-tx}));y+=340;
    // 下面：QR 和网址
    const Q=Math.round(y)+62,m=7,qp=25,qs=25*m+qp*2,q0=L-28;RR(q0,Q,qs,qs,22);g.fillStyle='#fff';g.fill();g.fillStyle='#15130a';QRM.forEach((r,j)=>[...r].forEach((v,i)=>{if(v==='1')g.fillRect(q0+qp+i*m,Q+qp+j*m,m,m)}));
    const bx=q0+qs+36;T('万字堂',bx,Q+66,58,{w:700,col:'#fff',sp:9});T('mkt4d.eth.limo',bx,Q+131,48,{w:700,f:NF,col:'#ffe08a'});T('21 岁以上 · 免费玩 · 不是真的投注单',bx,Q+191,35,{col:'#fff',max:R+28-bx});
    if(xm){g.fillStyle='rgba(255,255,255,.85)';let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;for(let i=0;i<64;i++){const e=i%2?rnd()*(PX-6)+8:W-8-rnd()*(PX-6),z=2+rnd()*4;g.beginPath();g.arc(e,30+rnd()*(H-60),z,0,7);g.fill()}for(let i=0;i<16;i++){g.beginPath();g.arc(q0+qs+20+rnd()*(R-q0-qs),PB+30+rnd()*26,2+rnd()*3,0,7);g.fill()}}
    return y+316};
  c.width=W;c.height=8;const H=Math.ceil(paint(4000));c.height=H;paint(H);return c}
function picFile(tk){const u=tkPic(tk).toDataURL('image/png'),b=atob(u.split(',')[1]),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return {u,f:new File([a],'wanzi-'+tk.id+'.png',{type:'image/png'})}}
// —— 发 ——
const finger=()=>matchMedia('(pointer:coarse)').matches;
async function sendPic(tk){sfx.tap();buzz(8);let P;try{P=picFile(tk)}catch(e){toast('照片画不出来，用「发文字」吧');return}
  if(finger()&&navigator.canShare&&navigator.canShare({files:[P.f]}))try{await navigator.share({files:[P.f]});return}catch(e){if(e&&e.name==='AbortError')return}
  picSheet(P)}
// 没有分享功能的浏览器（微信、脸书里面开的，还有电脑）：把照片放大给他，按住就能发、能存
function picSheet(P){const pc=!finger(),b=(t,f,c)=>h('button.btn.'+c,{type:'button',onclick:f},t),save=()=>{sfx.tap();const a=h('a',{href:P.u,download:P.f.name});document.body.append(a);a.click();a.remove();toast('存好了')},
    copy=async()=>{sfx.tap();try{await navigator.clipboard.write([new ClipboardItem({'image/png':P.f})]);toast('照片复制好了，去 WhatsApp 贴上')}catch(e){toast('这个浏览器不能复制，用「存照片」')}};
  const close=sheet([h('img.tkp',{src:P.u,alt:'票的照片'}),h('p.demo',pc?'复制以后，去 WhatsApp、微信贴上就发出去了':'按住照片，就可以发给朋友，或者存起来'),h('div.acts',pc?[b('复制照片',copy,'pri'),b('存照片',save,'sec'),b('关掉',()=>{sfx.tap();close()},'sec')]:[b('好了',()=>{sfx.tap();close()},'pri'),b('存照片',save,'sec')])],{cls:'mid.tkv'})}
function oldCopy(t){const e=h('textarea',{readonly:true});e.value=t;e.style.cssText='position:fixed;left:0;top:0;opacity:0';document.body.append(e);e.select();e.setSelectionRange(0,t.length);let ok=false;try{ok=document.execCommand('copy')}catch(x){}e.remove();return ok}
async function sendText(tk){sfx.tap();buzz(8);const t=tkText(tk);let p;try{p=navigator.clipboard.writeText(t).then(()=>true,()=>oldCopy(t))}catch(e){p=Promise.resolve(oldCopy(t))}      // 先复制好：微信不在分享名单里，就用贴的
  if(finger()&&navigator.share)try{await navigator.share({text:t});return}catch(e){}
  toast(await p?'文字复制好了，去 WhatsApp、微信贴上':'复制不到，用「发照片」吧')}
const shareEl=tk=>h('div.acts.shr',[['发照片',ICS.pic,sendPic],['发文字',ICS.txt,sendText]].map(([t,i,f])=>h('button.btn.sec',{type:'button',onclick:()=>f(tk)},[ic(i),t])));
// 千字图：打字找号码。资料另外一个档（data/dict.js，两本各一千个，开这一页才去拿）。万字图是近年别人编的书，没有同意不放。
// 只放「号码、中文名」，是民间流传的说法；一行 = 一本，用 | 隔开，第几个就是几号。
let qz={book:'gym',q:'',n:60},qzS=0;                                         // qzS：0 还没拿 1 正在拿 2 好了 -1 拿不到
const BOOKS=[['gym','观音千字图','000–999',3],['tpk','大伯公千字图','000–999',3]],QD={},QV='1';
const QHOT=['蛇','龙','鱼','猫','狗','老虎','钱','黄金','车','火','水','血','婴儿','结婚','棺材','鬼','飞机','屋','花','牙'];
function qzLoad(){if(qzS)return;qzS=1;const s=document.createElement('script'),done=ok=>{qzS=ok?2:-1;if(!ok)s.remove();if(curView==='qzt')redraw()};s.src='./data/dict.js?v='+QV;
  s.onload=()=>{const D=window.WZ_DICT;if(!D)return done(0);BOOKS.forEach(b=>{QD[b[0]]=String(D[b[0]]||'').split('|').map((t,i)=>[String(i).padStart(b[3],'0'),t]).filter(e=>e[1])});done(BOOKS.every(b=>QD[b[0]].length>900))};s.onerror=()=>done(0);document.head.append(s)}
function qzFind(book,q){const L=QD[book]||[];q=q.trim();if(!q)return L;if(/^\d+$/.test(q))return L.filter(e=>e[0].indexOf(q)===0);
  const rank=e=>e[1]===q?0:e[1].indexOf(q)===0?1:2;return L.filter(e=>e[1].includes(q)).sort((a,b)=>rank(a)-rank(b)||a[1].length-b[1].length||(a[0]<b[0]?-1:1))}
// 千字图是三个字：前面加一个字，就变成四个字的号码，写进单里
function qzPick(e){sfx.tap();const close=sheet([h('div.qzh',[plate(e[0],'q s'),h('b',e[1])]),h('p.stp','前面加哪一个字？'),h('div.qzd',[...'0123456789'].map(d=>h('button',{type:'button',onclick:()=>{close();putNum(d+e[0]);location.hash='#pick';toast('写进去了：'+d+e[0]+'。只买后面三个字，就下 A、C')}},[h('i',d),e[0]]))),h('p.dim','千字图是三个字。加一个字就是四个字的号码；只想买后面三个字，写单时下 A、C。')])}
VIEWS.qzt=v=>{qzLoad();
  const list=h('ul.dict'),tabs=BOOKS.map(b=>{const c=h('span',b[2]),e=h('button',{type:'button',onclick:()=>{if(qz.book===b[0])return;qz.book=b[0];qz.n=60;sfx.tap();fill()}},[h('b',b[1]),c]);e.c=c;return e}),hot=h('div.qzc'),
    inp=h('input',{type:'search',placeholder:'找「蛇」，或输入号码',value:qz.q,'aria-label':'找千字图',autocomplete:'off',enterkeyhint:'search',maxlength:12,oninput:e=>{qz.q=e.target.value.slice(0,12);qz.n=60;fill(1)}});
  const mark=(t,q)=>{const i=q&&!/^\d+$/.test(q)?t.indexOf(q):-1;return i<0?t:[t.slice(0,i),h('mark',q),t.slice(i+q.length)]};
  function fill(typed){list.textContent='';const q=qz.q.trim();
    if(qzS<2){tabs.forEach((e,i)=>{e.c.textContent=BOOKS[i][2];e.classList.toggle('on',BOOKS[i][0]===qz.book)});list.append(h('li.none',qzS<0?['现在拿不到千字图的资料。',h('button.btn.sec',{type:'button',onclick:()=>{qzS=0;sfx.tap();redraw()}},'再试一次')]:'正在拿千字图的资料…'));return}
    const N=BOOKS.map(b=>qzFind(b[0],q).length);if(typed&&q&&!/^\d+$/.test(q)&&!N[BOOKS.findIndex(b=>b[0]===qz.book)]){const i=N.findIndex(n=>n);if(i>=0)qz.book=BOOKS[i][0]}   // 这一本没有、别本有，就换过去
    tabs.forEach((e,i)=>{e.classList.toggle('on',BOOKS[i][0]===qz.book);e.setAttribute('aria-pressed',BOOKS[i][0]===qz.book);e.c.textContent=q?N[i]+' 个':BOOKS[i][2];e.c.classList.toggle('ct',!!q);e.classList.toggle('zero',!!q&&!N[i])});
    const L=qzFind(qz.book,q);if(!L.length){list.append(h('li.none',/^\d+$/.test(q)?(q.length>3?'千字图只有三个字，从 000 到 999。':'这一本 '+q+' 没有放字，换一个号码试试。'):'两本都找不到「'+q+'」，换一个字试试，像「蛇」「车」。'));return}
    L.slice(0,qz.n).forEach(e=>list.append(h('li',[plate(e[0],'q s'),h('div.tx',h('b',mark(e[1],q))),h('button.use',{type:'button',onclick:()=>qzPick(e)},'用这个号')])));
    if(L.length>qz.n)list.append(h('li.none.more',h('button.btn.sec',{type:'button',onclick:()=>{qz.n+=120;sfx.tap();const y=scrollY;fill();scrollTo(0,y)}},'再看多一点（还有 '+fmt(L.length-qz.n)+' 个）')))}
  if(qzS===2)hot.append(h('span','常找的'),...QHOT.filter(w=>BOOKS.some(b=>qzFind(b[0],w).length)).map(w=>h('button',{type:'button',onclick:()=>{qz.q=w;qz.n=60;inp.value=w;sfx.tap();fill(1)}},w)));
  v.append(h('div',[h('h1.ttl','千字图'),h('p.sub','梦到什么、看到什么，打字就找到号码')]),
    h('label.search',[h('span',{html:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.2-4.2"/></svg>'}),inp]),hot,
    h('div.books',tabs),list,h('p.legal','千字图是民间流传的说法，不同地方印的书可能不一样。只当好玩，开彩是随机的，不能保证开什么。'));
  fill();
};
// 过往成绩 · 分析：全部从手上的成绩算，没有的不编
let st={n:''};
VIEWS.stat=v=>{
  const D=DATA().draws;
  v.append(h('div',[h('h1.ttl','过往成绩 · 分析'),h('p.sub','查一个号码开过几次，看哪些数字常开')]));
  // 查一个号码
  const box=h('div.card'),show=()=>{box.textContent='';const hs=st.n.length===4?findHits(st.n):null;
    box.append(h('h2','查一个号码'),h('div.row',[h('button.slotbtn',{type:'button','aria-label':'输入号码',onclick:ask},slots(st.n)),h('button.btn.sec',{type:'button',onclick:ask},st.n.length===4?'换一个':'输入')]),
      hs?(hs.length?h('ul.tl',hs.map(x=>h('li',[h('b',x.dr.d),h('span',opName(x.dr.op)+' · '+TIER[x.t])]))):h('p.miss','手上的成绩里没有开过 '+st.n)):h('p.demo','看这个号码在哪一期、哪一家开过'))};
  const ask=()=>{sfx.tap();askNum('查一个号码',n=>{st.n=n;show();sfx[findHits(n).length?'yes':'tap']()})};
  show();v.append(box);
  // 数字出现几次（首奖、二奖、三奖）
  const c=Array(10).fill(0);D.forEach(x=>x.p.forEach(n=>[...n].forEach(d=>c[+d]++)));const mx=Math.max(1,...c),hot=c.indexOf(Math.max(...c));
  v.append(h('div.card',[h('h2','头三奖里，每个数字出现几次'),h('div.bars',{'aria-hidden':'true'},c.map((n,i)=>h('div'+(i===hot&&n?'.hot':''),[h('em',n),h('i',{style:'height:'+Math.round(n/mx*82)+'%'}),h('span',i)]))),
    h('p.demo','照最近 30 天五家一共 '+D.length+' 期的成绩算。')]));
  v.append(h('button.btn.sec.wide',{type:'button',onclick:()=>{location.hash='#home';setTimeout(calSheet,60)}},[ic(IC.cal),'选日期看过往成绩']));
  v.append(h('p.note','开彩是随机的。过去的成绩只能当参考，不能保证下一期。'));
};
// 预测局 · 快开：手机自己开一组四个数字。大家先猜「会」还是「不会」，价钱跟着大家下的变。
const QLEN={120:95,300:270},REVEAL=[1.2,3.4,5.6,8.2],SHOWN=10.2;       // 下注几秒；四颗球第几秒开；第几秒算开完
let qs={n:3,len:120,nm:[]};
const Q=()=>S.q;
const qChip=i=>Q().solo?S.coin:Q().chip[i];
const qAdd=(i,x)=>{if(Q().solo)S.coin=Math.max(0,S.coin+x);else Q().chip[i]=Math.max(0,Q().chip[i]+x)};
const cleanName=(s,i)=>{s=[...String(s||'').replace(/[\u0000-\u001f<>&"'`]/g,'').trim()].slice(0,6).join('');return s||'玩家 '+(i+1)};
function qStart(){const n=qs.n;S.q={n,solo:n===1,nm:Array.from({length:n},(_,i)=>n===1?'我':cleanName(qs.nm[i],i)),chip:Array(n).fill(1000),len:qs.len,rd:0,who:0,log:[]};qRound()}
function qRound(){const q=Q();q.rd++;q.ph='bet';q.ms=pickQs(3).map(mkNew);q.pos=[];q.res=null;q.pay=null;q.end=now()+QLEN[q.len]*1000;q.t0=0;
  if(!q.solo)q.chip=q.chip.map(c=>c<50?100:c);save()}
// 时间到：开号码、算钱（一次算完存起来，画面慢慢演）
function qDraw(){const q=Q();if(q.ph!=='bet')return;q.res=draw4();q.t0=now();q.ph='draw';
  q.out=q.ms.map(m=>qOf(m.k)[2](q.res)?1:0);q.pay=Array(q.n).fill(0);q.cost=Array(q.n).fill(0);
  q.pos.forEach(p=>{q.cost[p.pl]+=p.amt;if(q.out[p.qi]===p.side)q.pay[p.pl]+=Math.floor(p.sh)});
  q.pay.forEach((x,i)=>qAdd(i,x));q.log.push({rd:q.rd,res:q.res.join(''),net:q.pay.map((x,i)=>x-q.cost[i])});save()}
function qBuy(qi,side){const q=Q(),m=q.ms[qi],pl=q.who,have=qChip(pl);if(q.ph!=='bet')return;
  if(have<10){toast(q.solo?'金币不够了，明天会再送':q.nm[pl]+' 没有筹码了');return}
  let amt=Math.min(50,have);const info=h('p.pay'),row=h('div.chips');
  const upd=()=>{row.textContent='';[10,50,100,'全部'].forEach(a=>{const v=a==='全部'?have:a;if(v>have)return;row.append(h('button'+(v===amt?'.on':''),{type:'button',onclick:()=>{amt=v;sfx.tap();upd()}},a==='全部'?'全部':a))});
    info.textContent='';info.append('猜中拿回 ',h('b',fmt(Math.floor(mkQuote(m,side,amt)))),'，猜错就没有')};
  const close=sheet([h('p.eye',q.nm[pl]+' 猜'),h('p.q',{html:qOf(m.k)[1]}),h('h1.side',side?'会':'不会'),h('div.stp','下多少'),row,info,
    h('button.btn.pri.wide',{type:'button',onclick:()=>{if(Q().ph!=='bet'||now()>=Q().end){close();return}const sh=mkBuy(m,side,amt);qAdd(pl,-amt);q.pos.push({pl,qi,side,amt,sh});save();sfx.buy();close();coinUI(1);redraw()}},'确定')]);upd()}
const quickView=v=>{
  const q=Q();
  if(!q){ // 开一桌
    const names=h('div.names'),drawN=()=>{names.textContent='';if(qs.n>1)for(let i=0;i<qs.n;i++)names.append(h('input',{type:'text',maxlength:6,placeholder:'玩家 '+(i+1),value:qs.nm[i]||'','aria-label':'第 '+(i+1)+' 个人的名字',autocomplete:'off',oninput:e=>{qs.nm[i]=e.target.value}}))};
    v.append(h('div',[h('h1.ttl','多人快开'),h('p.sub','手机每一局开四个数字。先猜，再一起等开')]),
      h('div.card',[h('div.stp',[h('em',1),'几个人']),h('div.chips.c5',[1,2,3,4,5,6,7,8,9,10].map(n=>h('button'+(n===qs.n?'.on':''),{type:'button',onclick:()=>{qs.n=n;sfx.tap();redraw()}},n))),names,
        h('p.demo',qs.n===1?'一个人玩，用自己的金币':'一台手机传着玩，每人 1,000 筹码，跟自己的金币分开')]),
      h('div.card',[h('div.stp',[h('em',2),'多久开一局']),h('div.chips',[[120,'两分钟'],[300,'五分钟']].map(a=>h('button'+(a[0]===qs.len?'.on':''),{type:'button',onclick:()=>{qs.len=a[0];sfx.tap();redraw()}},a[1])))]),
      h('button.btn.pri.wide',{type:'button',onclick:()=>{if(qs.n===1&&S.coin<10){toast('金币不够了，明天会再送');return}sfx.pick();qStart();redraw()}},'开始'),
      h('p.note','只用金币和筹码，不能换钱。只是好玩，请不要拿来赌钱。'));drawN();return}
  const head=h('div.qh',[h('div',[h('h1.ttl','第 '+q.rd+' 局'),h('p.sub',q.solo?'一个人玩':q.n+' 个人 · '+(q.len===120?'两分钟':'五分钟')+'一局')]),h('button.lnk',{type:'button',onclick:()=>{const c=sheet([h('h2','结束这一桌？'),h('p.dim',q.ph==='bet'?'这一局下的会退回去。':''),h('button.btn.pri.wide',{type:'button',onclick:()=>{if(Q().ph==='bet')Q().pos.forEach(p=>qAdd(p.pl,p.amt));Q().ph='end';save();c();coinUI(1);redraw()}},'结束，看排名'),h('button.btn.sec.wide',{type:'button',onclick:()=>c()},'继续玩')])}},'结束')]);
  if(q.ph==='end'){const rk=q.nm.map((nm,i)=>({nm,c:qChip(i)})).sort((a,b)=>b.c-a.c);
    v.append(h('div',[h('h1.ttl',q.solo?'这一桌玩完了':'排名'),h('p.sub','一共玩了 '+q.log.length+' 局')]),
      h('div.card.lb',h('ol',rk.map((r,i)=>h('li',[h('i',i+1),h('b',r.nm),h('span',fmt(r.c))])))),
      h('button.btn.pri.wide',{type:'button',onclick:()=>{S.q=null;save();sfx.pick();redraw()}},'再开一桌'));if(!q.solo&&rk.length>1&&!q.cheer){q.cheer=1;save();sfx.big()}return}
  v.append(head);
  if(q.ph==='bet'){
    const tm=h('b.tm'),bar=h('i');
    v.append(h('div.clock',[h('span','离开号码还有'),tm,h('div.bar',bar)]));
    onTick(()=>{if(curView!=='bet'||!tm.isConnected||Q()!==q||q.ph!=='bet')return false;const ms=q.end-now();
      if(ms<=0){sfx.close();qDraw();redraw();return false}const s=Math.ceil(ms/1000);if(tm.textContent!==String(s)){tm.textContent=s;if(s<=5)sfx.last(5-s);tm.classList.toggle('hurry',s<=10)}bar.style.transform='scaleX('+Math.max(0,ms/(QLEN[q.len]*1000))+')'});
    if(!q.solo)v.append(h('div.who',q.nm.map((nm,i)=>h('button'+(i===q.who?'.on':''),{type:'button',onclick:()=>{q.who=i;save();sfx.tap();redraw()}},[h('b',nm),h('span',fmt(qChip(i)))]))),h('p.demo.c','轮到谁下，就点谁的名字'));
    q.ms.forEach((m,qi)=>{const p=Math.max(1,Math.min(99,Math.round(mkP(m)*100))),mine=q.pos.filter(x=>x.qi===qi);
      v.append(h('article.card.mk',[h('p.q',{html:qOf(m.k)[1]}),h('div.odds',[h('button',{type:'button',onclick:()=>qBuy(qi,1)},[h('span','会'),h('b',p)]),h('button',{type:'button',onclick:()=>qBuy(qi,0)},[h('span','不会'),h('b',100-p)])]),
        mine.length?h('ul.pos',mine.map(x=>h('li',[h('b',q.nm[x.pl]),h('span',(x.side?'会':'不会')+' · 下 '+fmt(x.amt)+'，中了拿 '+fmt(Math.floor(x.sh)))]))):h('p.how','数字是现在的价钱：下这么多，猜中拿回 100')]))});
    v.append(h('button.btn.sec.wide',{type:'button',onclick:()=>{sfx.close();qDraw();redraw()}},'不等了，现在开'));return}
  // 开号码 / 开完
  const el=()=>{const t=(now()-q.t0)/1000;return t<0?SHOWN:t},ballsE=h('div.balls.big'),stage=h('div.hero.stage',[h('p.eye',q.ph==='done'?'这一局开出':'开号码'),ballsE]),rest=h('div.after');
  const bs=q.res.map(()=>{const b=h('b','?'),i=h('i',b);ballsE.append(i);return {i,b,on:0}});
  v.append(stage,rest);
  const finish=()=>{if(rest.childNodes.length)return;stage.firstChild.textContent='这一局开出';
    q.ms.forEach((m,qi)=>{const yes=q.out[qi],mine=q.pos.filter(x=>x.qi===qi);
      rest.append(h('article.card.mk.done',[h('p.q',{html:qOf(m.k)[1]}),h('p.ans'+(yes?'.y':''),yes?'会':'不会'),
        mine.length?h('ul.pos',mine.map(x=>h('li',[h('b',q.nm[x.pl]),x.side===yes?h('span.gain','猜中 +'+fmt(Math.floor(x.sh))):h('span.loss','猜错 −'+fmt(x.amt))]))):null]))});
    const net=q.pay.map((x,i)=>x-q.cost[i]);
    rest.append(h('div.card.lb',[h('h2',q.solo?'这一局':'这一局以后'),h('ol',q.nm.map((nm,i)=>({nm,i,c:qChip(i)})).sort((a,b)=>b.c-a.c).map((r,k)=>h('li',[h('i',k+1),h('b',r.nm),net[r.i]?h('em'+(net[r.i]>0?'.gain':'.loss'),(net[r.i]>0?'+':'−')+fmt(Math.abs(net[r.i]))):null,h('span',fmt(r.c))])))]),
      h('button.btn.pri.wide',{type:'button',onclick:()=>{sfx.pick();qRound();redraw()}},'下一局'));
    if(q.ph!=='done'){q.ph='done';save();coinUI(1);const best=Math.max(...net);best>0?(best>=300?sfx.big():sfx.cash(8)):q.pos.length&&sfx.no()}};
  if(q.ph==='done'||el()>=SHOWN){bs.forEach((x,i)=>{x.b.textContent=q.res[i];x.i.classList.add('set')});finish();return}
  sfx.roll();
  onTick(()=>{if(curView!=='bet'||!ballsE.isConnected||Q()!==q)return false;const t=el();
    bs.forEach((x,i)=>{if(x.on)return;if(t>=REVEAL[i]){x.on=1;x.b.textContent=q.res[i];x.i.classList.remove('spin');x.i.classList.add('set','pop');sfx.ball(i)}else{x.i.classList.add('spin');x.b.textContent=fair(10)}});
    if(t>=SHOWN){finish();return false}});
};
// 预测 · 今天的题目：猜真的事情。价钱（1–99）就是照最新资料算出来的机会，猜中一份拿回 100。开了自动结算，只用金币。
const CITY={KL:'吉隆坡',PG:'槟城',JB:'新山',IP:'怡保',MK:'马六甲',KT:'关丹',KC:'古晋',KK:'亚庇',SG:'新加坡',GT:'云顶',CH:'金马仑'},CK=Object.keys(CITY),CBX='https://api.exchange.coinbase.com/products/BTC-USD/';
const LL={KL:[3.139,101.6869],PG:[5.4141,100.3288],JB:[1.4927,103.7414],IP:[4.5975,101.0901],MK:[2.1896,102.2501],KT:[3.8077,103.326],KC:[1.5533,110.3592],KK:[5.9804,116.0735],SG:[1.3521,103.8198],GT:[3.4236,101.7932],CH:[4.4721,101.3801]};
const URL_W='https://api.open-meteo.com/v1/forecast?latitude='+CK.map(c=>LL[c][0])+'&longitude='+CK.map(c=>LL[c][1])+'&daily=temperature_2m_max,precipitation_sum&timezone=Asia%2FKuala_Lumpur&past_days=7&forecast_days=3';
const LV={k:null,sd:0,p:0,w:null,old:{},t:{},bad:{}};               // k 比特币每 15 分钟的价钱，p 现价，w 三个城市每天的天气
// 拿资料：太密不拿，失败了慢慢再试
async function pull(key,url,every,use){const t=Date.now();if(LV.t[key]&&t-LV.t[key]<every)return false;LV.t[key]=t;const c=new AbortController(),tm=setTimeout(()=>c.abort(),9000);
  try{const r=await fetch(url,{signal:c.signal});if(!r.ok)throw Error(r.status);use(await r.json());LV.bad[key]=0;return true}
  catch(e){LV.bad[key]=(LV.bad[key]||0)+1;LV.t[key]=t-every+Math.min(every,12000*LV.bad[key]);return false}finally{clearTimeout(tm)}}
const rowsK=j=>j.map(r=>({t:r[0]*1000,o:+r[3],c:+r[4]})).filter(r=>r.o>0&&r.c>0).sort((a,b)=>a.t-b.t);
const pullK=()=>pull('k',CBX+'candles?granularity=900',24e4,j=>{const k=rowsK(j);if(k.length<20)throw Error('少');LV.k=k;const R=k.slice(-97).map((x,i,a)=>i?Math.log(x.c/a[i-1].c):0).slice(1);LV.sd=Math.max(.0006,Math.sqrt(R.reduce((a,x)=>a+x*x,0)/R.length))});
const pullP=()=>pull('p',CBX+'ticker',8000,j=>{if(!(+j.price>0))throw Error('空');LV.p=+j.price});
const pullW=()=>pull('w',URL_W,18e5,j=>{if(!Array.isArray(j)||j.length<3)throw Error('少');LV.w=j.map(x=>x.daily)});
// 其他的币：一样跟 Coinbase 拿，拿得比较疏
const ALT={ETH:'以太币',SOL:'索拉纳',XRP:'瑞波币',DOGE:'狗狗币'},AK=Object.keys(ALT),AL={},cbx=s=>'https://api.exchange.coinbase.com/products/'+s+'-USD/';AK.forEach(s=>AL[s]={k:null,sd:0,p:0});
const sdOf=k=>{const R=k.slice(-97).map((x,i,a)=>i?Math.log(x.c/a[i-1].c):0).slice(1);return Math.max(.0006,Math.sqrt(R.reduce((a,x)=>a+x*x,0)/R.length))};
const pullAK=s=>pull('k'+s,cbx(s)+'candles?granularity=900',24e4,j=>{const k=rowsK(j);if(k.length<20)throw Error('少');AL[s].k=k;AL[s].sd=sdOf(k)}),pullAP=s=>pull('p'+s,cbx(s)+'ticker',2e4,j=>{if(!(+j.price>0))throw Error('空');AL[s].p=+j.price});
const pullA=()=>Promise.all(AK.flatMap(s=>[pullAK(s),pullAP(s)])).then(r=>r.some(Boolean)),aOpen=(s,t)=>{const x=AL[s].k&&AL[s].k.find(r=>r.t===t);return x?x.o:LV.old[s+t]||0};
const pOpen=t=>{const x=LV.k&&LV.k.find(r=>r.t===t);return x?x.o:LV.old[t]||0};
const wxV=(y,c,d)=>{const w=LV.w&&LV.w[CK.indexOf(c)],i=w?w.time.indexOf(d):-1,v=i<0?null:w[y==='r'?'precipitation_sum':'temperature_2m_max'][i];return typeof v==='number'?v:null};
const phi=z=>{const t=1/(1+.2316419*Math.abs(z)),d=.3989423*Math.exp(-z*z/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p};
// —— 今晚开彩的题库：[机会, 题目, 怎么算中, 短句] ——
const MK3=['M','K','T'],most=n=>Math.max(...[...n].map(c=>n.split(c).length-1));
const DQ={h8:[.3439,o=>o+'头奖，四个字里会有 8 吗？',p=>p[0].includes('8')],rep:[.496,o=>o+'头奖，会有两个字一样吗？像 1399',p=>new Set(p[0]).size<4],sum:[.4665,o=>o+'头奖，四个字加起来会超过 18 吗？',p=>[...p[0]].reduce((a,x)=>a+ +x,0)>18],
  odd:[.5,o=>o+'头奖会是单数吗？',p=>+p[0][3]%2===1],big:[.5,o=>o+'头奖，开头的字会是 5 以上吗？',p=>+p[0][0]>=5],hd:[.28,o=>o+'头奖、二奖、三奖，会有两个号码开头一样吗？',p=>new Set(p.slice(0,3).map(n=>n[0])).size<3],
  tri:[.5799,o=>o+' 23 个奖里，会有三个字一样的号码吗？像 8882',(p,all)=>all.some(n=>most(n)>=3)],m7:[.271,()=>'万能、大马彩、多多的头奖，会有 7 开头的吗？',p=>p.some(n=>n[0]==='7')],
  h4:[.3439,o=>o+'头奖，四个字里会有 4 吗？',p=>p[0].includes('4')],p2:[.1,o=>o+'头奖，前面两个字会一样吗？像 7712',p=>p[0][0]===p[0][1]],mid:[.6,o=>o+'头奖，四个字加起来会在 13 到 22 之间吗？',p=>{const s=[...p[0]].reduce((a,x)=>a+ +x,0);return s>=13&&s<=22}],
  s3:[.28,o=>o+'头奖、二奖、三奖，会有两个号码最后一个字一样吗？',p=>new Set(p.slice(0,3).map(n=>n[3])).size<3],ev2:[.5,o=>o+'头奖、二奖、三奖，会有两个以上是双数吗？',p=>p.slice(0,3).filter(n=>+n[3]%2===0).length>=2],z0:[.2064,o=>o+' 23 个奖里，会有 00 开头的号码吗？像 0058',(p,all)=>all.some(n=>n.slice(0,2)==='00')],
  cmp:[.5,()=>'万能的头奖，号码会比大马彩的头奖大吗？',p=>+p[0]>+p[1]],dup3:[.28,()=>'万能、大马彩、多多的头奖，会有两个最后一个字一样吗？',p=>new Set(p.slice(0,3).map(n=>n[3])).size<3]};
// e0–e9：猜头奖最后一个字。FQ 是最上面那几题的题库（照旧），XQ 是几家一起看的，OG 是一家一家猜的三组（每组出一题）
const dq=k=>DQ[k]||(/^e\d$/.test(k)?[.1,o=>o+'头奖，最后一个字会是 '+k[1]+' 吗？',p=>p[0][3]===k[1]]:null);
const FQ=['h8','rep','sum','odd','big','hd','tri','m7'],XQ={m7:MK3,dup3:MK3,cmp:['M','K']},OG=[['h8','h4','rep','p2'],['sum','mid','odd','big'],['hd','s3','ev2','tri','z0']];
const hash=s=>{let x=2166136261;for(const c of s)x=Math.imul(x^c.charCodeAt(0),16777619);x^=x>>>13;x=Math.imul(x,1540483477);return (x^x>>>15)>>>0};
function mkDay(){const t=now(),N=OPS.map(o=>Object.assign(nextDraw(t,o[0],DATA().special),{op:o[0]})),d=N.map(x=>x.d).sort()[0],on=N.filter(x=>x.d===d);return {t,d,on,ops:on.map(x=>x.op)}}
const dQ=(k,L,D)=>{const x=D.on.filter(z=>L.includes(z.op)),T=dq(k);return {id:'d'+D.d+k+L.join(''),c:'d',q:(D.d===ymd(D.t)?'今晚':WD[wd(D.d)])+T[1](L.length>1?'':opName(L[0])),lg:L[0],n:L.length,at:Math.max(...x.map(z=>z.at)),close:Math.min(...x.map(z=>z.close)),r:{k,ops:L,d:D.d},p:()=>T[0]}};
function drawQs(){const D=mkDay(),{d,ops}=D,multi=MK3.every(o=>ops.includes(o)),used=[];
  const F=FQ.filter(k=>k!=='m7'||multi).sort((a,b)=>hash(d+a)-hash(d+b)).slice(0,ops.length>2?3:2).map(k=>{const m=k==='m7',left=ops.filter(o=>!used.includes(o)),pool=left.length?left:ops,op=m?null:pool[hash(d+k+'op')%pool.length];if(op)used.push(op);return dQ(k,m?MK3:[op],D)});
  return multi?F.concat(['cmp','dup3'].map(k=>dQ(k,XQ[k],D))):F}
function opQs(op){const D=mkDay();if(!D.ops.includes(op))return [];const used=drawQs().filter(q=>q.r.ops.length===1&&q.r.ops[0]===op).map(q=>q.r.k);return OG.map(G=>G.filter(k=>!used.includes(k)).sort((a,b)=>hash(D.d+op+a)-hash(D.d+op+b))[0]).map(k=>dQ(k,[op],D))}
function tailQs(op){const D=mkDay();return D.ops.includes(op)?[...'0123456789'].map(n=>dQ('e'+n,[op],D)):[]}
// —— 比特币：一题是这个钟头，一题是每天早上、晚上 8 点 ——
const H1=36e5,usd=n=>'US$'+fmt(n),hourZh=t=>{const h=new Date(t+MY).getUTCHours();return (h<1?'半夜 ':h<6?'凌晨 ':h<12?'早上 ':h<13?'中午 ':h<18?'下午 ':'晚上 ')+(h%12||12)+' 点'};
const half=()=>{const t=now(),d0=Date.parse(ymd(t)+'T00:00:00Z')-MY,h8=d0+8*H1,h20=d0+20*H1;return t<h8?[h20-24*H1,h8]:t<h20?[h8,h20]:[h20,h8+24*H1]};
const pBtc=(K,at)=>phi(Math.log((LV.p||LV.k[LV.k.length-1].c)/K)/(LV.sd*Math.sqrt(Math.max(.05,(at-now())/9e5))));
function btcQs(){if(!LV.k)return [];const t=now(),h0=Math.floor(t/H1)*H1,[a,z]=half(),o1=pOpen(h0);let s4=a+Math.floor((t-a)/(4*H1))*4*H1;while(s4>a&&!pOpen(s4))s4-=4*H1;const o2=pOpen(s4),mk=(K,at,cl,q)=>({id:'b'+at+':'+K,c:'b',q,at,close:at-cl,r:{K},p:()=>pBtc(K,at)}),out=[];
  if(o2){const K=Math.round(o2/100)*100;out.push(mk(K,z,9e5,(new Date(z+MY).getUTCHours()===20?'今晚 8 点':ymd(z)===ymd(t)?'今早 8 点':'明早 8 点')+'，比特币会高过 '+usd(K)+' 吗？'))}
  if(o1&&h0+H1!==z){const K=Math.round(o1);out.push(mk(K,h0+H1,3e5,hourZh(h0+H1)+'，比特币会高过 '+usd(K)+' 吗？'))}return out}
const usd2=n=>'US$'+(n>=1000?fmt(Math.round(n)):n>=10?n.toFixed(2):n>=1?n.toFixed(3):n.toFixed(4)),aNow=s=>AL[s].p||AL[s].k[AL[s].k.length-1].c,pAlt=(s,K,at)=>phi(Math.log(aNow(s)/K)/(AL[s].sd*Math.sqrt(Math.max(.05,(at-now())/9e5))));
function altQs(){const t=now(),[a,z]=half(),w=new Date(z+MY).getUTCHours()===20?'今晚 8 点':ymd(z)===ymd(t)?'今早 8 点':'明早 8 点';
  return AK.map(s=>{if(!AL[s].k)return null;let s4=a+Math.floor((t-a)/(4*H1))*4*H1;while(s4>a&&!aOpen(s,s4))s4-=4*H1;const o=aOpen(s,s4);if(!o)return null;const K=+o.toPrecision(3);
    return {id:'a'+s+z+':'+K,c:'a',q:w+'，'+ALT[s]+'（'+s+'）会高过 '+usd2(K)+' 吗？',at:z,close:z-9e5,r:{y:s,K},p:()=>pAlt(s,K,z),now:()=>'现在 '+usd2(aNow(s))}}).filter(Boolean)}
// —— 明天的天气：雨一题、热一题，挑最难猜的那两个 ——
const pWx=(y,c,d,x)=>{const v=wxV(y,c,d);return y==='r'?phi(Math.log(.95*Math.max(v,.2)/x)/.7):phi((v-x-.05)/1.1)};
const WX={r:[2,5,10,20,30,50,80],t:Array.from({length:20},(_,i)=>16+i)};
function wxQs(){if(!LV.w)return [];const t=now(),d=ymd(t+864e5),z=Date.parse(d+'T00:00:00Z')-MY;if(!S.wq||S.wq.d!==d)S.wq={d,k:[]};
  if(!S.wq.f){const K=S.wq.k,best=y=>CK.filter(c=>wxV(y,c,d)!=null&&!K.some(k=>k.c===c)).flatMap(c=>WX[y].map(x=>({y,c,x,g:Math.abs(pWx(y,c,d,x)-.5)}))).sort((a,b)=>a.g-b.g)[0];   // 雨、热轮流挑最难猜的，一个地方只出一题，最多六题
    while(K.length<6){const b=best(K.length%2?'t':'r');if(!b)break;K.push({y:b.y,c:b.c,x:b.x})}if(K.length){S.wq.f=1;save()}}
  return S.wq.k.filter(k=>wxV(k.y,k.c,d)!=null).map(({y,c,x})=>({id:'w'+d+y+c+x,c:'w',q:'明天'+CITY[c]+(y==='r'?'，雨会下超过 '+x+' 毫米吗？':'，最高会超过 '+x+'°C 吗？'),at:z+24*H1+12e5,close:z-9e5,r:{y,c,x,d},p:()=>pWx(y,c,d,x)}))}
const pct=(Q,side)=>{const y=Math.max(1,Math.min(99,Math.round(Q.p()*100)));return side?y:100-y};
// —— 下、卖、结算 ——
const pNow=x=>x.c==='b'?(LV.k?pBtc(x.r.K,x.at):null):x.c==='a'?(AL[x.r.y]&&AL[x.r.y].k?pAlt(x.r.y,x.r.K,x.at):null):x.c==='w'?(wxV(x.r.y,x.r.c,x.r.d)!=null?pWx(x.r.y,x.r.c,x.r.d,x.r.x):null):dq(x.r.k)[0];   // 手上那张现在的机会
const mine=id=>S.mk.filter(x=>x.id===id&&!x.done);
function mkAsk(Q,side){const have=S.coin;if(now()>=Q.close){toast('这一题截止了');return}if(have<10){toast('金币不够了，明天会再送');return}sfx.tap();
  let amt=Math.min(100,have);const big=h('b'),pr=h('b'),row=h('div.chips.c4'),go1=h('button.btn.pri.wide',{type:'button',onclick:()=>{if(now()>=Q.close){close();toast('这一题截止了');return}const p=pct(Q,side),sh=amt*100/p,o=mine(Q.id).find(x=>x.s===side);
      if(o){o.a+=amt;o.sh+=sh}else S.mk.push({id:Q.id,c:Q.c,q:Q.q,lg:Q.lg||'',s:side,a:amt,sh,at:Q.at,cl:Q.close,r:Q.r,t:now()});S.coin-=amt;save();sfx.buy();buzz(18);close();coinUI(1);redraw()}});
  const upd=()=>{const p=pct(Q,side);pr.textContent=p;big.textContent=fmt(Math.floor(amt*100/p));go1.textContent='确定，下 '+fmt(amt)+' 金币';row.replaceChildren(...[10,50,100,500].map(a=>h('button'+(a===amt?'.on':''),{type:'button',disabled:a>have,onclick:()=>{amt=a;sfx.tap();upd()}},a)))};
  const close=sheet([h('p.q',Q.q),h('div.yn1'+(side?'.y':'.n'),[side?'会':'不会',h('span',['价钱 ',pr])]),h('div.stp','下多少金币'),row,h('p.pay',['猜中拿回 ',big]),go1]);upd();
  onTick(()=>{if(!pr.isConnected)return false;if(String(pct(Q,side))!==pr.textContent)upd()})}
function mkSell(x,Q){const v=Math.floor(x.sh*pct(Q,x.s)/100);S.mk=S.mk.filter(y=>y!==x);S.coin+=v;save();sfx.cash(3);coinUI(1);toast('卖掉了，拿回 '+fmt(v)+' 金币');redraw()}
function mkOut(x){const r=x.r;                                             // 开了没有：{v:会不会, s:结果一句话}；还不知道就是 null
  if(x.c==='d'){const L=r.ops.map(op=>drawOf(r.d,op));if(!L.every(full))return null;const one=L.length===1,all=one?[...L[0].p,...L[0].s,...L[0].c].filter(Boolean):[],f=one&&{tri:n=>most(n)>=3,z0:n=>n.slice(0,2)==='00'}[r.k],z3=f&&all.filter(f);
    return {v:dq(r.k)[2](one?L[0].p:L.map(z=>z.p[0]),all)?1:0,s:z3?(z3.length?'有 '+z3.slice(0,3).join('、'):'23 个号码都没有'):one&&['hd','s3','ev2'].includes(r.k)?'开 '+L[0].p.join('、'):'头奖开 '+L.map(z=>z.p[0]).join('、')}}
  if(x.c==='b'){const o=pOpen(x.at);return o?{v:o>r.K?1:0,s:'那时是 '+usd(o)}:null}
  if(x.c==='a'){const o=aOpen(r.y,x.at);return o?{v:o>r.K?1:0,s:'那时是 '+usd2(o)}:null}
  const v=ymd(now())>r.d?wxV(r.y,r.c,r.d):null;return v==null?null:{v:v>r.x?1:0,s:r.y==='r'?'下了 '+v+' 毫米':'最高 '+v+'°C'}}
let mkBusy=0;
async function mkSettle(){if(mkBusy)return;const due=S.mk.filter(x=>!x.done&&now()>=x.at);if(!due.length)return;mkBusy=1;
  try{if(due.some(x=>x.c==='b')){if(due.some(x=>x.c==='b'&&!pOpen(x.at))){LV.t.k=Math.min(LV.t.k||0,Date.now()-23e4);await pullK()}for(const x of due)if(x.c==='b'&&LV.k&&x.at<LV.k[0].t&&!LV.old[x.at])await pull('o'+x.at,CBX+'candles?granularity=3600&start='+new Date(x.at).toISOString()+'&end='+new Date(x.at+H1).toISOString(),6e4,j=>{const r=rowsK(j).find(y=>y.t===x.at);if(r)LV.old[x.at]=r.o})}
    for(const s of AK){const Z=due.filter(x=>x.c==='a'&&x.r.y===s);if(!Z.length)continue;if(Z.some(x=>!aOpen(s,x.at))){LV.t['k'+s]=Math.min(LV.t['k'+s]||0,Date.now()-23e4);await pullAK(s)}
      for(const x of Z)if(AL[s].k&&x.at<AL[s].k[0].t&&!LV.old[s+x.at])await pull('o'+s+x.at,cbx(s)+'candles?granularity=3600&start='+new Date(x.at).toISOString()+'&end='+new Date(x.at+H1).toISOString(),6e4,j=>{const r=rowsK(j).find(y=>y.t===x.at);if(r)LV.old[s+x.at]=r.o})}
    if(due.some(x=>x.c==='w'))await pullW()}catch(e){}
  mkBusy=0;const L=[];for(const x of due){const o=mkOut(x);if(o){x.done=1;x.o=o.v;x.rs=o.s;x.w=o.v===x.s?Math.floor(x.sh):0}else if(now()-x.at>6*864e5){x.done=1;x.o=-1;x.rs='找不到资料，退回';x.w=x.a}else continue;S.coin+=x.w;L.push(x)}
  if(!L.length)return;const old=S.mk.filter(x=>x.done);S.mk=S.mk.filter(x=>!x.done).concat(old.slice(-60));save();mkGot=mkGot.concat(L);showNext()}
let mkGot=[];                                                               // 结算了、还没给他看的
function mkShow(){if(!mkGot.length||!S.ok||sheets.length)return;const L=mkGot;mkGot=[];const tot=L.reduce((a,x)=>a+x.w,0);coinUI(1);
  const close=sheet([h('h1.won'+(tot?'':'.g0'),tot?'猜中了':'这次没猜中'),h('ul.rl2',L.slice(0,8).map(mkRow)),tot?h('p.pay',['拿到 ',h('b',fmt(tot)),' 金币']):null,h('button.btn.pri.wide',{type:'button',onclick:()=>{close();if(curView==='bet')redraw();setTimeout(showNext,420)}},tot?'收下':'知道了')],{cls:'mid.fin'});
  if(tot){sfx.cash(10);if(festOn()&&xmasT(now()))setTimeout(()=>sfx.jingle(),750);coins(tot>=1000?90:36,$('.fin .sheet'))}else sfx.no()}
const mkRow=x=>h('li',[h('p',x.q),h('span',[x.o<0?x.rs:(x.o?'会':'不会')+' · '+x.rs]),h('em'+(x.w&&x.o>=0?'.gain':'.loss'),x.o<0?'退 '+fmt(x.w):x.w?'+'+fmt(x.w):'猜「'+(x.s?'会':'不会')+'」没中')]);
function mkHist(){const L=S.mk.filter(x=>x.done).reverse(),ok=L.filter(x=>x.w&&x.o>=0).length;sfx.tap();sheet([h('h2','我猜过的'),L.length?h('p.dim',L.length+' 题，猜中 '+ok+' 题'):null,L.length?h('ul.rl2',L.slice(0,30).map(mkRow)):h('p.dim','还没有结果。猜一题，开了就会在这里。')],{cls:'tall'})}
// —— 小图：虚线上面是「会」，下面是「不会」 ——
const SV=(t,a,x)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const k in a)e.setAttribute(k,a[k]);if(x!=null)e.textContent=x;return e};
function zone(box,o){const W=box.clientWidth,H=o.h||136,T=8,B=22,s=SV('svg',{width:W,height:H,role:'img','aria-label':o.say}),GL=60,X=v=>GL+(v-o.x0)/(o.x1-o.x0)*(W-GL-8),Y=v=>T+(o.hi-v)/(o.hi-o.lo)*(H-T-B),yk=Y(o.K);
  s.append(SV('rect',{x:0,y:0,width:W,height:yk,class:'zy'}),SV('rect',{x:0,y:yk,width:W,height:H-B+4-yk,class:'zn'}));
  if(o.bars)o.bars.forEach(b=>{const w=Math.min(28,(W-GL-8)/o.bars.length-8),y=Y(b.v);s.append(SV('path',{d:`M${X(b.x)-w/2} ${Y(0)}V${Math.min(y+4,Y(0))}q0-4 4-4h${w-8}q4 0 4 4V${Y(0)}z`,class:b.f?'bf':'ba'}));s.append(SV('text',{x:X(b.x),y:Math.max(12,y-5),class:'tx m'+(b.f?' on':'')},b.t))});
  s.append(SV('line',{x1:0,x2:W,y1:yk,y2:yk,class:'zk'}),SV('text',{x:10,y:yk-22,class:'ty'},'会'),SV('text',{x:10,y:yk-6,class:'tx'},o.kt),SV('text',{x:10,y:yk+17,class:'tn'},'不会'));
  if(o.pts){const d=o.pts.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)).join(''),l=o.pts[o.pts.length-1];s.append(SV('path',{d,class:'ln'}));if(o.end)s.append(SV('line',{x1:W-1,x2:W-1,y1:0,y2:H-B+4,class:'zf'}));s.append(SV('circle',{cx:X(l[0]),cy:Y(l[1]),r:5.5,class:'dt'}))}
  (o.xs||[]).forEach(([v,t,c])=>s.append(SV('text',{x:X(v),y:H-4,class:'tx '+(c||'m')},t)));
  if(o.pts){const g=SV('g',{class:'hv'}),ln=SV('line',{y1:0,y2:H-B+4,class:'hl2'}),tx=SV('text',{y:13,class:'tx on'});g.append(ln,tx);s.append(g);const mv=e=>{const r=s.getBoundingClientRect(),q=(e.clientX-r.left)*W/r.width,p=o.pts.reduce((a,b)=>Math.abs(X(b[0])-q)<Math.abs(X(a[0])-q)?b:a),x=X(p[0]);ln.setAttribute('x1',x);ln.setAttribute('x2',x);tx.setAttribute('x',Math.max(4,Math.min(W-4,x)));tx.setAttribute('class','tx on '+(x>W*.6?'e':x<W*.4?'':'m'));tx.textContent=o.tip(p);g.classList.add('s')};s.addEventListener('pointermove',mv);s.addEventListener('pointerdown',mv);s.addEventListener('pointerleave',()=>g.classList.remove('s'))}
  box.replaceChildren(s)}
const ICQ={g:'<path d="M8 20V7M8 7 4.6 10.4M8 7l3.4 3.4M16 4v13M16 17l-3.4-3.4M16 17l3.4-3.4"/>',b:'<path d="M9.5 6.5h4.9a2.7 2.7 0 0 1 0 5.4H9.5zM9.5 11.9h5.6a2.8 2.8 0 0 1 0 5.6H9.5zM11 4.4v2.1M13.6 4.4v2.1M11 17.5v2.1M13.6 17.5v2.1"/>',r:'<path d="M7 15a4 4 0 0 1 .4-8 5 5 0 0 1 9.4 1.2A3.4 3.4 0 0 1 17 15zM8.5 18l-.8 2M12.4 18l-.8 2M16.3 18l-.8 2"/>',t:'<circle cx="12" cy="12" r="3.8"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M18 6l-1.4 1.4M7.4 16.6 6 18"/>',e:'<path d="M9.5 4 7.5 20M16.5 4l-2 16M4.5 9h16M3.5 15h16"/>',c:'<ellipse cx="12" cy="7.5" rx="6.5" ry="3"/><path d="M5.5 7.5V12c0 1.7 2.9 3 6.5 3s6.5-1.3 6.5-3V7.5M5.5 12v4.5c0 1.7 2.9 3 6.5 3s6.5-1.3 6.5-3V12"/>'};
const left=ms=>{if(ms<=0)return '截止了';const m=Math.floor(ms/6e4);return m>=60?'还有 '+Math.floor(m/60)+' 小时 '+(m%60)+' 分':m>=1?'还有 '+m+' 分钟':'还有 '+Math.ceil(ms/1000)+' 秒'};
function qCard(Q,U){const y=h('b'),n=h('b'),pc=h('b'),tm=h('span'),nw=h('span'),hold=h('div.hd'),e=h('article.mq',[h('div.mqt',[h('p.q',Q.q),h('div.pc',[pc,h('span','会的机会')])]),h('div.yn',[h('button.y',{type:'button',onclick:()=>mkAsk(Q,1)},['会',y]),h('button.n',{type:'button',onclick:()=>mkAsk(Q,0)},['不会',n])]),hold,h('p.tm2',[tm,Q.c==='d'?' · 开了自动对':'',nw])]);
  let last='';U.push(()=>{const p=pct(Q,1),off=now()>=Q.close,s=p+'|'+off;tm.textContent=left(Q.close-now());if(Q.now)nw.textContent=' · '+Q.now();if(s===last)return;const a=+last.split('|')[0];last=s;pc.textContent=p+'%';y.textContent=p;n.textContent=100-p;e.classList.toggle('off',off);e.querySelectorAll('.yn button').forEach(b=>b.disabled=off);
    if(a&&a!==p&&!CALM()){pc.animate([{transform:'translateY('+(p>a?9:-9)+'px)',opacity:.2},{transform:'none',opacity:1}],{duration:220,easing:'ease-out'})}
    hold.replaceChildren(...mine(Q.id).map(x=>h('div'+(x.s?'.y':'.n'),[h('span',['我猜「'+(x.s?'会':'不会')+'」',h('b',fmt(x.a)),' → 猜中拿 ',h('b',fmt(Math.floor(x.sh)))]),off?h('em','等结果'):h('button',{type:'button',onclick:()=>mkSell(x,Q)},'卖掉 '+fmt(Math.floor(x.sh*pct(Q,x.s)/100)))])))});return e}
// 首页最后一格：今晚开彩的头两题，按了就下
function guessCard(){const U=[],e=h('article.mks.gz',[h('h2',[h('span.iq.g',ic(ICQ.g)),'今天猜什么',h('a.mo',{href:'#bet/today'},['全部题目',ic(IC.next)])]),...drawQs().slice(0,2).map(q=>qCard(q,U))]);U.forEach(f=>f());let n0=0;onTick(()=>{if(!e.isConnected)return false;const t=Date.now();if(t-n0<1000)return;n0=t;U.forEach(f=>f())});return e}
const tab2=on=>h('div.tab2',{role:'group','aria-label':'玩哪一种'},[['today','今天的题目'],['quick','多人快开']].map(a=>h('a'+(a[0]===on?'.on':''),{href:'#bet/'+a[0],'aria-current':a[0]===on?'true':null},a[1])));
// 猜尾数：头奖最后一个字，十个字一个价钱
function tailCard(E,U){const Q0=E[0],d=Q0.r.d,hold=h('div.hd'),tm=h('span'),grid=h('div.tail10',E.map((Q,i)=>h('button',{type:'button','aria-label':'猜 '+i,onclick:()=>mkAsk(Q,1)},String(i)))),
    e=h('article.mq.tail',[h('div.mqt',[h('p.q',(d===ymd(now())?'今晚':WD[wd(d)])+opName(Q0.r.ops[0])+'头奖，最后一个字是几？'),h('div.pc',[h('b','10%'),h('span','每个字的机会')])]),grid,hold,h('p.tm2',[tm,' · 下 10，猜中拿回 100'])]);
  let last='';U.push(()=>{const off=now()>=Q0.close,M=E.flatMap((Q,i)=>mine(Q.id).filter(x=>x.s).map(x=>[x,Q,i])),s=off+'|'+M.map(m=>m[2]+':'+m[0].a).join();tm.textContent=left(Q0.close-now());if(s===last)return;last=s;e.classList.toggle('off',off);
    grid.querySelectorAll('button').forEach((b,i)=>{b.disabled=off;b.classList.toggle('on',M.some(m=>m[2]===i))});
    hold.replaceChildren(...M.map(([x,Q,i])=>h('div.y',[h('span',['我猜「'+i+'」',h('b',fmt(x.a)),' → 猜中拿 ',h('b',fmt(Math.floor(x.sh)))]),off?h('em','等结果'):h('button',{type:'button',onclick:()=>mkSell(x,Q)},'卖掉 '+fmt(Math.floor(x.sh*pct(Q,x.s)/100)))])))});return e}
let mkCat='all',mkOp='';const CATS=[['all','全部'],['d','开彩'],['c','币'],['x','天气']];
VIEWS.bet=v=>{const tab=curSub==='quick'||(!curSub&&S.q)?'quick':'today';v.classList.toggle('today',tab==='today');v.append(tab2(tab));if(tab==='quick'){quickView(v);return}
  const U=[],root=h('div.mkv'),cat=h('div.cat',{role:'group','aria-label':'看哪一种题目'}),done=S.mk.some(x=>x.done);
  v.append(h('div.mkh',[h('div',[h('h1.ttl','今天猜什么'),h('p.sub','数字是价钱：下 34，猜中拿回 100')]),done?h('button.btn.sec',{type:'button',onclick:mkHist},'我猜过的'):null]),cat,root);
  const sec=(cls,hd,kids)=>h('section.mks.'+cls,[hd,...kids]),bad=(k,t)=>h('div.mq.wait',[h('p',LV.bad[k]?t:'正在拿最新资料…'),LV.bad[k]?h('button.btn.sec',{type:'button',onclick:()=>{LV.t={};sfx.tap();feed2()}},'再试一次'):null]);
  function build(){U.length=0;const D=drawQs(),DD=mkDay();if(!DD.ops.includes(mkOp))mkOp=DD.ops[0];const B=btcQs(),A=altQs(),X=wxQs(),O=opQs(mkOp),E=tailQs(mkOp),on=c=>mkCat==='all'||mkCat===c,nd=D.length+O.length+(E.length?1:0),N={all:nd+B.length+A.length+X.length,d:nd,c:B.length+A.length,x:X.length},
      ids=new Set([...(on('d')?[...D,...O,...E]:[]),...(on('c')?[...B,...A]:[]),...(on('x')?X:[])].map(q=>q.id)),W=S.mk.filter(x=>!x.done&&!ids.has(x.id));
    cat.replaceChildren(...CATS.map(c=>h('button'+(c[0]===mkCat?'.on':''),{type:'button','aria-pressed':c[0]===mkCat,onclick:()=>{if(mkCat===c[0])return;mkCat=c[0];sfx.tap();build()}},[c[1],h('em',N[c[0]])])));
    const px=h('b.px'),df=h('span'),z1=h('div.zc'),ww=X[0]&&X[0].r,z2=h('div.zc');
    root.replaceChildren(...[W.length?sec('w',h('h2','等结果'),[h('div.wtl',W.map(x=>{const r=h('div.'+(x.s?'y':'n')),box=h('div.hd',r);let s0='';U.push(()=>{const p=now()<x.cl?pNow(x):null,Q={p:()=>pNow(x)},v=p==null?0:Math.floor(x.sh*pct(Q,x.s)/100),s=v+'';if(s===s0)return;s0=s;r.replaceChildren(h('span',['我猜「'+(x.s?'会':'不会')+'」',h('b',fmt(x.a)),' → 猜中拿 ',h('b',fmt(Math.floor(x.sh)))]),v?h('button',{type:'button',onclick:()=>mkSell(x,Q)},'卖掉 '+fmt(v)):h('em','等结果'))});return h('div.wq',[h('p',x.q),box])}))]):null,
      on('d')?sec('d',h('h2',[h('span.ls',OPS.map(o=>o[0]).filter(o=>D.some(q=>q.r.ops.includes(o))).map(o=>lg(o,'xs'))),D[0]&&D[0].r.d===ymd(now())?'今晚开彩':'下一次开彩']),D.map(q=>qCard(q,U))):null,
      on('d')&&E.length?sec('o',h('h2',[h('span.iq.g',ic(ICQ.e)),'一家一家猜']),[h('div.seg',{role:'group','aria-label':'猜哪一家'},DD.ops.map(o=>h('button'+(o===mkOp?'.on':''),{type:'button','aria-pressed':o===mkOp,onclick:()=>{if(mkOp===o)return;mkOp=o;sfx.tap();build()}},[lg(o,'xs'),opName(o)]))),tailCard(E,U),...O.map(q=>qCard(q,U))]):null,
      on('c')?sec('b',h('h2',[h('span.iq.b',ic(ICQ.b)),'比特币',h('span.lv',[px,df])]),B.length?[z1,...B.map(q=>qCard(q,U))]:[bad('k','现在拿不到比特币的价钱')]):null,
      on('c')&&A.length?sec('a',h('h2',[h('span.iq.b',ic(ICQ.c)),'其他的币']),A.map(q=>qCard(q,U))):null,
      on('x')?sec('x',h('h2',[h('span.iq.'+(ww?ww.y:'r'),ic(ICQ.r)),'明天的天气',ww?h('span.lv',CITY[ww.c]+(ww.y==='r'?'的雨量':'的气温')):null]),X.length?[z2,...X.map(q=>qCard(q,U))]:[bad('w','现在拿不到天气资料')]):null,
      h('p.legal',['价钱照机会算，会跟着最新资料变。币的价钱来自 Coinbase，天气资料来自 ',h('a',{href:'https://open-meteo.com/',target:'_blank',rel:'noopener'},'Open-Meteo.com'),'。币的题目只是猜着玩，不是投资建议。只用金币，不能换钱。'])].filter(Boolean));
    if(B.length&&on('c')){let w0=0,s0='';U.push(()=>{const p=LV.p||LV.k[LV.k.length-1].c,[a,z]=half(),K=B[0].r.K,s=[p,Math.floor(now()/6e4),z1.clientWidth].join();if(s===s0||!z1.clientWidth)return;s0=s;px.textContent=usd(p);const o=pOpen(a)||K,g=(p/o-1)*100;df.textContent=(g>=0?'▲ ':'▼ ')+Math.abs(g).toFixed(2)+'%';df.title='跟'+hourZh(a)+'比';
        const P=LV.k.filter(r=>r.t>=a&&r.t<now()).map(r=>[r.t,r.o]).concat([[Math.min(now(),z),p]]),m=Math.max(K*.004,...P.map(q=>Math.abs(q[1]-K)))*1.22;
        zone(z1,{x0:a,x1:z,lo:K-m,hi:K+m,K,kt:fmt(K),pts:P,end:1,xs:[[a,hourZh(a),'s'],[z,hourZh(z)+'揭晓','e']],tip:q=>new Date(q[0]+MY).toISOString().slice(11,16)+'  '+usd(q[1]),say:'从'+hourZh(a)+'到现在的比特币价钱，现在 '+usd(p)+'，要高过 '+usd(K)})})}
    if(ww&&X.length&&on('x')){let s1=0;U.push(()=>{if(s1===z2.clientWidth||!z2.clientWidth)return;s1=z2.clientWidth;const {y,c,x}=ww,t=now(),L=[-5,-4,-3,-2,-1,0,1].map((k,i)=>{const d=ymd(t+k*864e5),val=wxV(y,c,d);return val==null?null:{x:i,v:val,t:val>=10?Math.round(val):val.toFixed(1),f:k===1,d}}).filter(Boolean),hi=Math.max(x*1.5,...L.map(q=>q.v*1.22));
        zone(z2,{x0:-.5,x1:6.5,lo:0,hi,K:x,kt:x+' 毫米',bars:L,h:132,xs:L.map(q=>[q.x,q.f?'明天':'周'+WD[wd(q.d)].slice(2)]),say:CITY[c]+'前几天每天下多少雨，明天预报 '+L[L.length-1].v+' 毫米'})})}
    U.forEach(f=>f());SNOW.scan();const g=root.querySelector('.o .seg'),o1=g&&g.querySelector('.on');if(o1)g.scrollLeft=o1.offsetLeft-g.offsetLeft-(g.clientWidth-o1.offsetWidth)/2}
  const sig=()=>[btcQs().map(q=>q.id).join(),altQs().map(q=>q.id).join(),wxQs().map(q=>q.id).join(),drawQs().map(q=>q.id).join(),LV.bad.k?1:0,LV.bad.w?1:0].join('|');let sg='';
  async function feed2(){const r=await Promise.all([pullK(),pullP(),pullW(),pullA()]);if(!root.isConnected)return;const s=sig();if(s!==sg){sg=s;build()}else if(r.some(Boolean))U.forEach(f=>f())}
  build();sg=sig();feed2();let n0=0;
  onTick(()=>{if(curView!=='bet'||!root.isConnected)return false;const t=Date.now();if(t-n0<1000)return;n0=t;U.forEach(f=>f());if(!document.hidden)feed2()})};
setInterval(()=>{if(!document.hidden){mkSettle();showNext()}},5000);
let keyHandler=null;
// 开机
load();readShared();
addEventListener('hashchange',go);
document.addEventListener('touchstart',()=>{},{passive:true});       // iPhone 上按钮按下去才会有反应
$('#snd').addEventListener('click',()=>{S.snd=S.snd?0:1;save();sndUI();sfx.tap()});
$('#big').addEventListener('click',()=>{S.big=S.big?0:1;save();bigUI();sfx.tap();if(curView==='pick')redraw()});
const sndUI=()=>{const b=$('#snd');b.classList.toggle('off',!S.snd);b.setAttribute('aria-pressed',S.snd?'true':'false')};
sndUI();bigUI();
$('#fx').addEventListener('click',()=>{S.fest=S.fest===0?1:0;save();festUI();S.fest?sfx.sleigh():sfx.tap()});
const gave=gift(),fresh0=settle();coinUI();
function afterGate(){if(gave)toast('今天的 '+fmt(gave)+' 金币送到了',1);askReveal(fresh0);mkSettle();if((sayNext&&curView==='pick')||curView==='home'||curView==='stat')redraw()}
go();festUI();S.ok?afterGate():gate();
if(TQ){window.__names=Object.keys(sfx);window.__play=n=>sfx[n]&&(n==='ball'||n==='last'||n==='stop'?sfx[n](2):sfx[n]());window.__wz={get S(){return S},picFile,tkText,tkLink,dayMap,settle,reveal,sumUp,askReveal,trial,winOf,drawOf,coins,LV,SNOW,festAt,drawQs,btcQs,wxQs,QD,qzFind,dq,opQs,tailQs,altQs,AL,mkDay,mkSettle,newData,showNext,DQ,pct,mkOut}}   // 只在本机测试用
// 键盘：有弹出层就给弹出层，没有就给写单机
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;const tg=e.target.tagName,inp=/^(INPUT|TEXTAREA|SELECT)$/.test(tg),top=sheets[sheets.length-1];
  if(/^(BUTTON|A)$/.test(tg)&&(e.key==='Enter'||e.key===' '||e.key==='Tab'))return;                     // 正在用 Tab 走按钮的人，照平常
  if(top){if(e.key==='Escape'&&!top.lock){top.close();e.preventDefault()}else if(top.key&&!inp)top.key(e);return}
  if(keyHandler&&!inp)keyHandler(e)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){festUI();const x=gift();if(x){coinUI(1);toast('今天的 '+fmt(x)+' 金币送到了',1)}showNext();mkSettle();newData()}});
})();
