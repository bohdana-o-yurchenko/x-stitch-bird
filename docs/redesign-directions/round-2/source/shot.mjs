import { chromium } from "@playwright/test";
import { readFileSync } from "fs";
const S = "..", want = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
const m = { dbf9164a3b12186e27c105fce4e4283b: "storks.png", "2c7da0f530d718bfd7e950bb4569b1e1": "boat.png", "40ff9d56247d41c80878070da915d42e": "bird.svg", "4e02408b228e20422c125ae9ba2649f2":"storks2.png","59a546343761419b4d98c19ef4a925f8":"storks2s.png","2b73c2b8342a90360639409015be0a7e":"boat2.png","51cfeba159dce793ea9ffda46eea4e75":"boat2s.png" };
await Promise.all(want.map(async (f) => {
  const html = readFileSync(`${S}/canvas/project/${f}.dc.html`, "utf8"), [, w, h] = /"width":(\d+),"height":(\d+)/.exec(html).map(Number);
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: w < 600 ? 1.6 : 1 });
  await p.route("http://x/**", (r) => { const u = r.request().url(), id = u.split("/").pop(); return u === "http://x/" ? r.fulfill({ contentType: "text/html", body: html }) : m[id] ? r.fulfill({ path: `${S}/out/${m[id]}`, contentType: m[id].endsWith("svg") ? "image/svg+xml" : "image/png" }) : r.fulfill({ body: "" }); });
  await p.goto("http://x/", { waitUntil: "networkidle" }); await p.evaluate(() => document.fonts.ready);
  const over = await p.evaluate(() => { const o = [], W = innerWidth; for (const e of document.querySelectorAll("x-dc *")) { const r = e.getBoundingClientRect(); if (r.right > W + 1 && !e.closest("[data-scroll]")) o.push("wide " + e.tagName + " " + e.textContent.slice(0, 30)); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === "hidden" && getComputedStyle(e).textOverflow !== "ellipsis" && e.clientWidth && e.closest("button,td")) o.push("cut " + e.textContent.slice(0, 30)); } const lum=(c)=>{const a=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]},pc=(x)=>{const m=x.match(/[\d.]+/g).map(Number);return m.length<4?[...m,1]:m};
  const seen=new Set();for(const e of document.querySelectorAll("x-dc *")){if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&e.tagName!=="INPUT")continue;if(e.closest("[disabled]"))continue;let q=e,bg=null;while(q){const b=pc(getComputedStyle(q).backgroundColor);if(b[3]===1){bg=b;break}q=q.parentElement}if(!bg)continue;const cs=[pc(getComputedStyle(e).color)];if(e.placeholder)cs.push(pc(getComputedStyle(e,"::placeholder").color));for(const c of cs){const a=lum(c),b=lum(bg),k=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(k<4.5){const t="LOW "+k.toFixed(2)+" "+(e.textContent||e.placeholder).trim().slice(0,20);if(!seen.has(t)){seen.add(t);o.push(t)}}}const fs=parseFloat(getComputedStyle(e).fontSize);if(fs<13)o.push("small "+fs+" "+e.textContent.slice(0,15))}
  if(innerWidth<600)for(const e of document.querySelectorAll("button,x-dc a,label")){const r=e.getBoundingClientRect();if(r.height<43||r.width<43)o.push("tap "+Math.round(r.width)+"x"+Math.round(r.height)+" "+(e.getAttribute("aria-label")||e.textContent).slice(0,15))}
  return [document.documentElement.scrollHeight, ...o.slice(0, 14)]; });
  console.log(f, w, h, JSON.stringify(over));
  await p.screenshot({ path: `${S}/out/_${f}.png` }); await p.close();
}));
await b.close();
