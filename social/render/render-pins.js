// Renders social images for the screensaver's fractals: pin 1000x1500 (Pinterest),
// square 1080x1080 (Instagram, Threads, Facebook, Bluesky) and wide 1200x675 (X, LinkedIn, Reddit).
// Uses the exact shader, palettes and logo from the website, so each pin shows
// what the Web Player / Windows app really draws.
//
// Usage (from the repo root):  node social/render/render-pins.js [fractalId ...]
// Output: social/fractals/<id>/{pin,square,wide}.jpg
"use strict";
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..", "..");
const app = fs.readFileSync(path.join(ROOT, "website/app.html"), "utf8");
const index = fs.readFileSync(path.join(ROOT, "website/index.html"), "utf8");

const FRAG = app.match(/const FRAG=`([\s\S]*?)`;/)[1];
const PALETTES = {};
for (const m of app.matchAll(/\{id:"(\w+)",\s*name:"\w+",\s*a:(\[[^\]]+\]),\s*b:(\[[^\]]+\]),\s*c:(\[[^\]]+\]),\s*d:(\[[^\]]+\])\}/g)) {
  const arr = s => JSON.parse(s.replace(/(^|[\[,])\s*\./g, "$10."));
  PALETTES[m[1]] = { a: arr(m[2]), b: arr(m[3]), c: arr(m[4]), d: arr(m[5]) };
}
const LOGO = index.match(/<svg aria-hidden="true" width="40" height="40"[\s\S]*?<\/svg>/)[0];
const TREE = app.match(/drawTree\(\)\{([\s\S]*?)\n  \}\n\}/)[1];

// Which fractals, how they are framed (t = animation time in seconds) and the words on the pin.
const PINS = {
  mandel: { type: 0, palette: "aurora", t: 36, title: "Mandelbrot dive", tag: "Free in the Web Player",
            line: "An endless zoom into the seahorse valley<br>of the Mandelbrot set." },
  julia:  { type: 1, palette: "ocean", t: 21, title: "Julia drift", tag: "Free in the Web Player",
            line: "A Julia set that morphs<br>as its seed circles." },
  ship:   { type: 2, palette: "ember", t: 37, title: "Burning ship", tag: "In FRACTALSCREEN Premium",
            line: "The flame-like cousin<br>of the Mandelbrot set." },
  newton: { type: 3, palette: "neon", t: 9, title: "Newton bloom", tag: "In FRACTALSCREEN Premium",
            line: "Basins of z³ − 1,<br>slowly warping and turning." },
  tree:   { type: "tree", palette: "aurora", t: 14, title: "Fractal tree", tag: "Free in the Web Player",
            line: "Six branching trees<br>swaying around a centre." },
};

const LAYOUTS = {
  pin: { w: 1000, h: 1500, art: 1080, css: `
#fade{background:linear-gradient(#10123399 0,#10123300 190px,#10123300 760px,#101233 1080px)}
.brand{left:60px;top:60px;font-size:30px}.brand svg{width:56px;height:56px}
.txt{left:60px;right:60px;bottom:150px}.tag{font-size:28px}h1{font-size:84px;margin:12px 0 20px}
.line{font-size:34px}.cta{left:60px;bottom:66px;font-size:34px}` },
  square: { w: 1080, h: 1080, art: 1080, css: `
#fade{background:linear-gradient(#10123399 0,#10123300 170px,#10123300 520px,#101233f2 900px,#101233 1080px)}
.brand{left:56px;top:54px;font-size:28px}.brand svg{width:52px;height:52px}
.txt{left:56px;right:56px;bottom:112px}.tag{font-size:24px}h1{font-size:74px;margin:8px 0 12px}
.line{font-size:30px}.cta{left:56px;bottom:52px;font-size:28px}` },
  wide: { w: 1200, h: 675, art: 675, css: `
#art{left:auto;right:0}
#fade{background:linear-gradient(90deg,#101233 0,#101233 420px,#10123300 760px)}
.brand{left:48px;top:44px;font-size:24px}.brand svg{width:44px;height:44px}
.txt{left:48px;width:520px;bottom:120px}.tag{font-size:20px}h1{font-size:64px;margin:8px 0 12px}
.line{font-size:25px}.cta{left:48px;bottom:48px;font-size:24px}` },
};

function page(id, p, L) {
  const artW = L.w === 1200 ? 900 : L.w, artH = L.art;
  const font = f => "file://" + path.join(__dirname, "fonts", f);
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Syne;font-weight:700;src:url(${font("syne-latin-700-normal.woff2")})}
@font-face{font-family:Syne;font-weight:800;src:url(${font("syne-latin-800-normal.woff2")})}
@font-face{font-family:Inst;font-weight:400;src:url(${font("instrument-sans-latin-400-normal.woff2")})}
@font-face{font-family:Inst;font-weight:600;src:url(${font("instrument-sans-latin-600-normal.woff2")})}
html,body{margin:0;width:${L.w}px;height:${L.h}px;background:#101233;color:#F1EEFF;font-family:Inst,sans-serif;overflow:hidden}
#art{position:absolute;left:0;top:0;width:${artW}px;height:${artH}px}
#fade{position:absolute;left:0;top:0;width:${L.w}px;height:${artH}px}
.brand{position:absolute;display:flex;align-items:center;gap:16px;font-family:Syne;font-weight:800;letter-spacing:.08em}
.txt{position:absolute}
.tag{font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#FFC27A}
h1{font-family:Syne;font-weight:800;line-height:1.02}
.line{line-height:1.4;color:#C9C4EE}
.cta{position:absolute;font-weight:600}
${L.css}
</style></head><body>
<canvas id="art" width="${artW*2}" height="${artH*2}"></canvas><div id="fade"></div>
<div class="brand">${LOGO}<span>FRACTALSCREEN</span></div>
<div class="txt"><div class="tag">${p.tag}</div><h1>${p.title}</h1><div class="line">${p.line}</div></div>
<div class="cta">Watch it move at fractalscreen.com</div>
<script>
const P=${JSON.stringify(PALETTES[p.palette])},T=${p.t},TYPE=${JSON.stringify(p.type)};
const cv=document.getElementById("art");
if(TYPE==="tree"){
  const palColor=(p,t)=>[0,1,2].map(i=>Math.max(0,Math.min(1,p.a[i]+p.b[i]*Math.cos(6.28318*(p.c[i]*t+p.d[i])))));
  const rgb=(c,a=1)=>"rgba("+Math.round(c[0]*255)+","+Math.round(c[1]*255)+","+Math.round(c[2]*255)+","+a+")";
  const self={t:T,palette:P,ctx:cv.getContext("2d"),c2:cv,size:c=>[c.width,c.height]};
  (function(){ ${TREE} }).call(self);
}else{
  const gl=cv.getContext("webgl",{preserveDrawingBuffer:true});
  const sh=(k,s)=>{const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);
    if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;};
  const pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,"attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,${JSON.stringify(FRAG)}));gl.linkProgram(pr);gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(pr,"p");gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const u=n=>gl.getUniformLocation(pr,n);
  gl.uniform2f(u("uRes"),cv.width,cv.height);gl.uniform1f(u("uTime"),T);gl.uniform1f(u("uType"),TYPE);
  gl.uniform3fv(u("uA"),P.a);gl.uniform3fv(u("uB"),P.b);gl.uniform3fv(u("uC"),P.c);gl.uniform3fv(u("uD"),P.d);
  gl.viewport(0,0,cv.width,cv.height);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}
document.fonts.ready.then(()=>{document.body.dataset.ready=1;});
</script></body></html>`;
}

(async () => {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PINS);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  for (const [name, L] of Object.entries(LAYOUTS)) {
    const pg = await browser.newPage({ viewport: { width: L.w, height: L.h }, deviceScaleFactor: 1 });
    for (const id of ids) {
      const p = PINS[id];
      if (!p) throw new Error("unknown fractal " + id);
      const tmp = path.join(__dirname, ".render-" + id + ".html");
      fs.writeFileSync(tmp, page(id, p, L));
      await pg.goto("file://" + tmp);
      await pg.waitForSelector("body[data-ready]");
      const out = path.join(ROOT, "social/fractals", id, name + ".jpg");
      fs.mkdirSync(path.dirname(out), { recursive: true });
      await pg.screenshot({ path: out, type: "jpeg", quality: 90 });
      fs.unlinkSync(tmp);
      console.log("wrote", path.relative(ROOT, out));
    }
    await pg.close();
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
