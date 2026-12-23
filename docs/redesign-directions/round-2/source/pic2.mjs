import { chromium } from "@playwright/test";
import { writeFileSync } from "fs";
const K="#0d0d0d",R="#C72B3B",T="#06CFD6",C="#EADFC4";
// one flying stork: local box about 100 x 70, beak at the right
const fly={k:`<path d="M46 38 Q30 30 20 10 Q17 3 18 -4 L23 6 L23 -7 L28 5 L30 -8 L34 7 L38 -4 L41 12 L45 4 Q50 20 58 33Z"/><path d="M54 40 Q52 54 40 66 Q36 70 30 72 L34 65 L26 68 L32 60 L24 61 L33 53 L28 52 Q40 47 44 39Z"/><path d="M36 40 Q28 39 22 43 L27 45 L24 49 Q32 48 40 45Z"/>`,
 o:`<path d="M36 41 Q46 33 60 34 Q70 35 77 30 Q83 26 88 27 Q91 28 90 31 Q86 34 80 36 Q72 41 62 44 Q48 48 36 44" fill="none" stroke-width="1.15"/><path d="M42 34 Q48 30 56 32" fill="none" stroke-width="1.1"/>`,
 r:`<path d="M90 28.2 L106 31.4 L90 31.2Z"/><path d="M26 45.5 L3 50 M27 47.5 L5 53.5" fill="none" stroke-width="1.5"/>`};
const g=(o,x,y,s,r=0)=>[["k",K],["o",K],["r",R]].map(([l,c])=>[c,`<g transform="translate(${x} ${y}) scale(${s}) rotate(${r})" fill="${l=="o"?"none":"#000"}" stroke="${l=="k"?"none":"#000"}" stroke-width="${.6/s}">${o[l]}</g>`]);
const lake=(rows)=>[T,rows.map(([x,y,w,h=1])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`).join("")];
const reed=(x,y,h,lean=0)=>`<path d="M${x} ${y} Q${x} ${y-h*.6} ${x+lean} ${y-h}" fill="none" stroke="#000" stroke-width="1.05"/><rect x="${x+lean-1}" y="${y-h-9}" width="3" height="10"/><rect x="${x+lean}" y="${y-h-12}" width="1" height="3"/>`;
const leaf=(x,y,h,l)=>`<path d="M${x} ${y} Q${x+l*.2} ${y-h*.7} ${x+l} ${y-h}" fill="none" stroke="#000" stroke-width="1.2"/>`;
const A={W:112,H:144,L:[[C,`<path d="M54.6 103 A22 22 0 1 1 97.4 103Z"/>`],lake([[44,106,62,2],[52,111,46,2],[8,110,30,1],[14,113,60,2],[4,117,40,1],[60,120,44,2],[20,122,34,2],[6,126,54,2],[66,127,40,1],[30,131,52,2],[12,135,26,1],[56,136,40,1]]),[C,`<path d="M62 109 h28 v1 h-28z M66 114 h20 v2 h-20z M70 118 h12 v1 h-12z"/>`],...g(fly,6,20,.86,-6),[K,`<g transform="translate(66 10) scale(.36) rotate(-10)">${fly.k}<path d="M34 43 Q60 42 76 32 Q86 27 91 29" fill="none" stroke="#000" stroke-width="7"/></g>`],[R,`<rect x="99" y="13" width="6" height="1"/>`],[K,reed(12,132,34,2)+reed(18,134,24,-1)+reed(7,130,20,-1)+leaf(14,132,26,8)+leaf(9,132,18,-6)]]};
const stand={k:`<path d="M40 52 Q30 50 22 58 Q12 70 4 88 Q12 88 17 83 Q17 89 24 84 Q26 89 32 81 Q44 78 48 66 Q48 56 40 52Z"/><circle cx="55.5" cy="17.5" r="1.3"/>`,
 o:`<path d="M34 53 Q46 46 49 38 Q51 30 49 22 Q48 12 56 12 Q62 13 61 19 Q59 26 60 34 Q63 48 58 62 Q53 76 38 80" fill="none" stroke-width="1.2"/>`,
 r:`<path d="M61 15.5 L84 22 L61 19.6Z"/><path d="M44 79 L43 124" fill="none" stroke-width="2"/><path d="M50 74 L60 92 L46 100" fill="none" stroke-width="1.8"/>`};
const B={W:112,H:144,L:[[C,`<circle cx="30" cy="30" r="15"/>`],...g(stand,22,6,1),lake([[10,122,34,2],[62,124,40,2],[70,120,24,1],[4,128,60,2],[50,132,54,2],[16,136,40,1]]),[K,reed(96,128,58,3)+reed(103,130,40,-1)+reed(90,126,30,-2)+leaf(99,130,44,-10)+leaf(93,128,24,8)+reed(12,128,22,-2)+leaf(15,128,28,5)]]};
const b=await chromium.launch({channel:"chrome"}); const p=await b.newPage();
for (const [n,d] of [["storks",A],["boat",B]]) {
 const r=await p.evaluate(async({W,H,L})=>{const m=Array(W*H).fill("");for(const [c,svg] of L){const s=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${svg}</svg>`,i=new Image();i.src="data:image/svg+xml,"+encodeURIComponent(s);await i.decode();const k=document.createElement("canvas");k.width=W;k.height=H;const x=k.getContext("2d");x.drawImage(i,0,0);const a=x.getImageData(0,0,W,H).data;for(let j=0;j<W*H;j++)if(a[j*4+3]>105)m[j]=c}
  const z=10,o=document.createElement("canvas");o.width=W*z;o.height=H*z;const q=o.getContext("2d");q.fillStyle="#F6F1E6";q.fillRect(0,0,o.width,o.height);
  // cloth: woven squares with a hole at each corner
  for(let a=0;a<W;a++)for(let e=0;e<H;e++){q.fillStyle=(a+e)%2?"rgba(255,255,255,.35)":"rgba(140,115,75,.035)";q.fillRect(a*z,e*z,z,z);q.fillStyle="rgba(95,75,45,.2)";q.beginPath();q.arc(a*z,e*z,1.1,0,7);q.fill()}
  let n=0;const sh=(c,f)=>{const v=[1,3,5].map(k=>parseInt(c.slice(k,k+2),16));return `rgb(${v.map(t=>Math.round(f>0?t+(255-t)*f:t*(1+f))).join()})`};
  q.lineCap="round";for(let e=0;e<H;e++)for(let a=0;a<W;a++){const c=m[e*W+a];if(!c)continue;n++;const X=a*z,Y=e*z;if(c=="#EADFC4"){const g=q.createRadialGradient(X+3.8,Y+3.6,.5,X+5,Y+5,5);g.addColorStop(0,"#fffaf0");g.addColorStop(.5,"#eadfc4");g.addColorStop(1,"#c9b98f");q.fillStyle=g;q.beginPath();q.arc(X+5,Y+5,4.7,0,7);q.fill();continue}
   q.lineWidth=5.6;q.strokeStyle=sh(c,-.16);q.beginPath();q.moveTo(X+1.7,Y+1.7);q.lineTo(X+8.3,Y+8.3);q.stroke();q.lineWidth=5.6;q.strokeStyle=c;q.beginPath();q.moveTo(X+1.7,Y+8.3);q.lineTo(X+8.3,Y+1.7);q.stroke();q.lineWidth=1.3;q.strokeStyle=sh(c,.2);q.beginPath();q.moveTo(X+2,Y+6.9);q.lineTo(X+6.9,Y+2);q.stroke()}
  const half=document.createElement("canvas");half.width=W*8;half.height=H*8;const t=half.getContext("2d");t.imageSmoothingQuality="high";t.drawImage(o,0,0,half.width,half.height);
  // a small copy, smoothed, for rows: no moire
  const sm=document.createElement("canvas");sm.width=W*2;sm.height=H*2;const y=sm.getContext("2d");y.imageSmoothingQuality="high";let cur=o;for(const f of [5,2.5]){const h=document.createElement("canvas");h.width=W*f;h.height=H*f;const u=h.getContext("2d");u.imageSmoothingQuality="high";u.drawImage(cur,0,0,h.width,h.height);cur=h}y.drawImage(cur,0,0,sm.width,sm.height);
  return [half.toDataURL("image/png"),sm.toDataURL("image/png"),n]},d);
 writeFileSync(`../out/${n}2.png`,Buffer.from(r[0].split(",")[1],"base64"));writeFileSync(`../out/${n}2s.png`,Buffer.from(r[1].split(",")[1],"base64"));console.log(n,r[2]);
}
await b.close();
