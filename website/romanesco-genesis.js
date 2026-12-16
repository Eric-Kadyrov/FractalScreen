/* FRACTALSCREEN Fractal of the month: Romanesco Genesis.
 * A living, endlessly zooming Romanesco drawn with WebGL.
 *
 *  - Genesis: a cone is born, then new cones appear one by one along the golden-angle spiral
 *    (137.5 degrees apart), and each of them sprouts its own spiral of cones: 1, 34, 714, 14,994 buds.
 *  - Infinite zoom: the camera glides into one bud. On the way, that bud splits into a new
 *    generation of cones (recursive subdivision). When the bud fills the view it has become the
 *    whole head, the rest dissolves, and it starts again, always toward a different bud.
 *  - Slow rotation and a drifting viewpoint, so it never repeats exactly.
 *
 * The zoom is exact: every cone is built only from its parent's own frame, so a bud is a precise,
 * smaller copy of the head, and swapping the head for the bud is invisible.
 *
 *   FSRomanescoGenesis(canvas)  -> true when it runs, false when WebGL isn't available (show a still instead)
 */
(function () {
  "use strict";
  var GA = Math.PI * (3 - Math.sqrt(5));     // golden angle, 137.5 degrees
  var POINTY = 1.8;                           // height / base radius of every cone (head and buds alike)
  var PACK = 1.05, SPREAD = 0.62;             // how tightly buds pack, and how they spread down a cone
  var DEPTH = 3;                              // levels of buds below the head
  var ZOOM_SEC = 18, HOLD_SEC = 4;            // one zoom, then a pause on the new head

  function budsPer(gen) { return gen === 0 ? 34 : 21; }   // the head has 34 buds; every bud has 21

  // ---------- small vector helpers ----------
  function smoothstep(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function add(a, b, s) { return [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]; }
  function scl(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

  // The buds of one cone, in spiral order. Pure geometry: depends only on the cone's own frame.
  function budsOf(node) {
    var M = budsPer(node.gen), u = node.u, e1 = node.e, e2 = cross(u, e1), h = node.h, b = node.b;
    var apex = add(node.c, u, h), slant = Math.hypot(h, b), out = [];
    for (var n = 0; n < M; n++) {
      var t = Math.pow((n + 0.6) / M, SPREAD), t2 = Math.pow((n + 1.6) / M, SPREAD);
      var phi = n * GA + node.twist;
      var rad = add(scl(e1, Math.cos(phi)), e2, Math.sin(phi));
      var p = add(add(apex, u, -h * t), rad, b * t);
      var band = Math.PI * slant * b * (t2 * t2 - t * t);
      var r = Math.sqrt(band / Math.PI) * PACK;
      var normal = norm(add(scl(rad, h), u, b));
      var cu = norm(add(scl(normal, 0.5), u, 0.86));                // buds point out and up, hugging the cone
      var ce = norm(add(rad, cu, -dot(rad, cu)));                    // the bud's own reference direction
      out.push({ c: add(p, cu, -r * 0.25), u: cu, e: ce, h: r * POINTY, b: r, gen: node.gen + 1,
        twist: node.twist + n * 0.7, n: n, M: M, rad: rad, along: t });
    }
    return out;
  }

  // Build the whole tree as instance data.
  //  births: how each level appears. "genesis" for the first growth; otherwise births[d] = base time
  //  for the level at depth d (a level born during a zoom keeps exactly the same timing after the swap).
  //  target: index of the head's bud the next zoom flies into; it gets one extra level (born at expandBase).
  function buildTree(root, opts) {
    var hi = [], lo = [], count = 0;
    var NEVER = 1e9, PAST = -1e9;
    function push(node, d, birth, subT, inTarget, mesh) {
      var a = mesh === 0 ? hi : lo;
      a.push(node.c[0], node.c[1], node.c[2], node.u[0], node.u[1], node.u[2], node.e[0], node.e[1], node.e[2],
        node.h, node.b, birth, subT, inTarget ? 1 : 0, d, node.along == null ? 1 : 1 - 0.5 * smoothstep(0.5, 1.0, node.along));
      count++;
    }
    // The timing rule for a level born during a zoom: by the parent's place in the grandparent's
    // spiral, then by the bud's own place in the parent's spiral.
    function ruleBirth(base, iP, MP, n, M) { return base + 5.0 * (iP / MP) + 1.4 * (n / M); }
    function ruleSub(base, iP, MP) { return base + 5.0 * (iP / MP) - 0.2; }

    function walk(node, d, birth, inTarget, idx, Mparent, genesisBirth) {
      var maxD = inTarget ? DEPTH + 1 : DEPTH;
      var kids = d < maxD ? budsOf(node) : null;
      var subT = NEVER;
      if (kids) {
        if (opts.genesis && d < DEPTH) subT = genesisBirth + 1.0;
        else {
          var base = d + 1 === DEPTH + 1 ? opts.expandBase : opts.births[d + 1];
          subT = base == null ? PAST : ruleSub(base, idx, Mparent);
        }
      }
      var mesh = (d <= 2 || (inTarget && d <= 3)) ? 0 : 1;
      push(node, d, birth, subT, inTarget, mesh);
      if (!kids) return;
      var stagger = [0.085, 0.05, 0.03, 0.03][d] || 0.03;
      for (var i = 0; i < kids.length; i++) {
        var k = kids[i], kd = d + 1, kTarget = inTarget || (d === 0 && i === opts.target);
        var kb, gb = 0;
        if (opts.genesis && kd <= DEPTH) { gb = genesisBirth + 1.1 + i * stagger; kb = gb; }
        else {
          var base2 = kd === DEPTH + 1 ? opts.expandBase : opts.births[kd];
          kb = base2 == null ? PAST : ruleBirth(base2, idx, Mparent, i, kids.length);
        }
        walk(k, kd, kb, kTarget, i, kids.length, gb);
      }
    }
    var rootBirth = opts.genesis ? opts.start : PAST;
    walk(root, 0, rootBirth, false, 0, 1, rootBirth);
    return { hi: new Float32Array(hi), lo: new Float32Array(lo), count: count };
  }

  // ---------- mesh: a cone with a softly rounded body and a closed base ----------
  function coneMesh(seg, rings) {
    var pos = [], nrm = [], idx = [];
    for (var j = 0; j <= rings; j++) {
      var z = j / rings, rho = Math.pow(1 - z, 0.9), dr = j === rings ? -3 : -0.9 * Math.pow(1 - z, -0.1);
      for (var i = 0; i <= seg; i++) {
        var a = (i / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        var nz = -dr, l = Math.hypot(1, nz);
        pos.push(ca * rho, sa * rho, z);
        nrm.push(ca / l, sa / l, nz / l);
      }
    }
    var row = seg + 1;
    for (var j2 = 0; j2 < rings; j2++) for (var i2 = 0; i2 < seg; i2++) {
      var a0 = j2 * row + i2, a1 = a0 + 1, b0 = a0 + row, b1 = b0 + 1;
      idx.push(a0, a1, b1, a0, b1, b0);
    }
    var c = pos.length / 3; pos.push(0, 0, -0.08); nrm.push(0, 0, -1);   // base cap
    for (var i3 = 0; i3 < seg; i3++) idx.push(c, i3 + 1, i3);
    return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint16Array(idx) };
  }

  // ---------- matrices ----------
  function persp(fovy, asp, n, f) {
    var t = 1 / Math.tan(fovy / 2), r = 1 / (n - f);
    return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * r, -1, 0, 0, 2 * f * n * r, 0];
  }
  function lookAt(eye, at, up) {
    var z = norm(add(eye, at, -1)), x = norm(cross(up, z)), y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
  }
  // rotation matrix (rows = target axes) -> quaternion, and slerp from identity
  function quatFromRows(r) {   // r: 3x3 row-major, maps world -> canonical
    var m00 = r[0], m01 = r[1], m02 = r[2], m10 = r[3], m11 = r[4], m12 = r[5], m20 = r[6], m21 = r[7], m22 = r[8];
    var tr = m00 + m11 + m22, q;
    if (tr > 0) { var s = Math.sqrt(tr + 1) * 2; q = [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, 0.25 * s]; }
    else if (m00 > m11 && m00 > m22) { var s1 = Math.sqrt(1 + m00 - m11 - m22) * 2; q = [0.25 * s1, (m01 + m10) / s1, (m02 + m20) / s1, (m21 - m12) / s1]; }
    else if (m11 > m22) { var s2 = Math.sqrt(1 + m11 - m00 - m22) * 2; q = [(m01 + m10) / s2, 0.25 * s2, (m12 + m21) / s2, (m02 - m20) / s2]; }
    else { var s3 = Math.sqrt(1 + m22 - m00 - m11) * 2; q = [(m02 + m20) / s3, (m12 + m21) / s3, 0.25 * s3, (m10 - m01) / s3]; }
    return q;
  }
  function slerpId(q, t) {
    var w = q[3]; if (w < 0) { q = [-q[0], -q[1], -q[2], -q[3]]; w = -w; }
    var th = Math.acos(Math.min(1, w)), s = Math.sin(th);
    if (s < 1e-6) return [q[0] * t, q[1] * t, q[2] * t, 1 - t + w * t];
    var a = Math.sin((1 - t) * th) / s, b = Math.sin(t * th) / s;
    return [q[0] * b, q[1] * b, q[2] * b, a + w * b];
  }
  function quatMat(q) {   // column-major 3x3 as rows list for applying: returns 9 (row-major)
    var x = q[0], y = q[1], z = q[2], w = q[3];
    return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
      2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
      2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
  }
  function ease(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function easeZoom(t) { t = Math.max(0, Math.min(1, t)); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  // ---------- shaders (GLSL ES 1.0, instanced) ----------
  var VS = [
    "attribute vec3 aPos; attribute vec3 aNrm;",
    "attribute vec3 iC; attribute vec3 iU; attribute vec3 iE; attribute vec4 iA; attribute vec3 iB;",
    "uniform mat4 uProj, uView; uniform mat3 uRot; uniform vec3 uOff; uniform float uScale, uTime, uFade;",
    "varying vec3 vN; varying vec3 vV; varying float vAO; varying float vTip; varying float vFade; varying float vDepth;",
    "void main(){",
    "  float cav=iB.z;",
    "  float h=iA.x, b=iA.y, birth=iA.z, subT=iA.w, inT=iB.x;",
    "  float age=uTime-birth; float g=clamp(age/1.3,0.,1.); g=1.-pow(1.-g,3.); g*=1.+0.12*sin(3.14159*clamp(age/1.3,0.,1.));",
    "  float fo=smoothstep(0.,1.,uFade*(1.-inT)); g*=1.-fo;",
    "  float sub=smoothstep(subT,subT+1.8,uTime);",
    "  float bodyR=mix(0.92,0.58,sub);",
    "  vec3 e2=cross(iU,iE);",
    "  vec3 lp=vec3(aPos.xy*b*bodyR,aPos.z*h)*g;",
    "  vec3 wp=iC+iE*lp.x+e2*lp.y+iU*lp.z;",
    "  vec3 ln=vec3(aNrm.xy/(b*bodyR),aNrm.z/h);",
    "  vec3 wn=normalize(iE*ln.x+e2*ln.y+iU*ln.z);",
    "  vec3 p=uRot*wp*uScale+uOff;",
    "  vec4 vp=uView*vec4(p,1.);",
    "  vN=(uView*vec4(uRot*wn,0.)).xyz; vV=-vp.xyz; vDepth=-vp.z;",
    "  vAO=mix(0.16,1.,smoothstep(0.,0.8,aPos.z))*mix(1.,0.55,sub)*cav;",
    "  vTip=smoothstep(0.55,1.,aPos.z)*(1.-sub);",
    "  vFade=uFade*(1.-inT);",
    "  gl_Position=uProj*vp; if(g<=0.001) gl_Position=vec4(2.,2.,2.,1.);",
    "}"].join("\n");
  var FS = [
    "precision mediump float;",
    "varying vec3 vN; varying vec3 vV; varying float vAO; varying float vTip; varying float vFade; varying float vDepth;",
    "uniform vec3 uLight; uniform float uFar;",
    "void main(){",
        "  vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; vec3 L=normalize(uLight); vec3 V=normalize(vV);",
    "  float diff=max(0.,dot(N,L)); float wrap=max(0.,(dot(N,L)+0.35)/1.35);",
    "  float spec=pow(max(0.,dot(N,normalize(L+V))),28.)*0.28;",
    "  float rim=pow(1.-max(0.,dot(N,V)),3.)*0.18;",
    "  float v=(0.06+0.66*diff+0.28*wrap)*(0.12+0.88*vAO)+spec*vAO+rim*vAO;",
    "  v*=mix(1.,0.72,smoothstep(uFar*0.55,uFar,vDepth));",
    "  vec3 dark=vec3(14.,34.,8.)/255., mid=vec3(104.,152.,34.)/255., high=vec3(222.,240.,128.)/255.;",
    "  vec3 c=v<0.5?mix(dark,mid,v/0.5):mix(mid,high,clamp((v-0.5)/0.5,0.,1.));",
    "  c=mix(c,c*vec3(1.08,1.06,0.82)+vec3(0.04,0.04,0.),vTip*0.6);",
    "  c=mix(c,c*0.55+vec3(20.,22.,64.)/255.*0.45,smoothstep(0.,0.9,vFade));",
    "  gl_FragColor=vec4(c,1.);",
    "}"].join("\n");

  function start(cv) {
    var gl = null, gl2 = false, inst = null;
    var attrs = { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" };
    try { gl = cv.getContext("webgl2", attrs); gl2 = !!gl; if (!gl) gl = cv.getContext("webgl", attrs) || cv.getContext("experimental-webgl", attrs); } catch (e) { gl = null; }
    if (!gl) return false;
    if (!gl2) { inst = gl.getExtension("ANGLE_instanced_arrays"); if (!inst) return false; }
    var divisor = gl2 ? function (l, d) { gl.vertexAttribDivisor(l, d); } : function (l, d) { inst.vertexAttribDivisorANGLE(l, d); };
    var drawInst = gl2 ? function (n, c) { gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0, c); }
      : function (n, c) { inst.drawElementsInstancedANGLE(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0, c); };

    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    var A = {}, U = {};
    ["aPos", "aNrm", "iC", "iU", "iE", "iA", "iB"].forEach(function (n) { A[n] = gl.getAttribLocation(pr, n); });
    ["uProj", "uView", "uRot", "uOff", "uScale", "uTime", "uFade", "uLight", "uFar"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });

    function meshBufs(m) {
      var o = { n: m.idx.length };
      o.pos = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, o.pos); gl.bufferData(gl.ARRAY_BUFFER, m.pos, gl.STATIC_DRAW);
      o.nrm = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, o.nrm); gl.bufferData(gl.ARRAY_BUFFER, m.nrm, gl.STATIC_DRAW);
      o.idx = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW);
      o.inst = gl.createBuffer(); o.count = 0;
      return o;
    }
    var HI = meshBufs(coneMesh(22, 8)), LO = meshBufs(coneMesh(8, 3));

    // ---------- state ----------
    var rnd = (function () { var s = ((window.FS_GENESIS_SEED || Date.now()) ^ 0x9e3779b9) >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; })();
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var root = { c: [0, 0, 0], u: [0, 0, 1], e: [1, 0, 0], h: POINTY, b: 1, gen: 0, twist: 0 };
    var clock = 0, zoomStart = 0, target = 0, targetBud = null, births = {}, expandBase = 0, spin0 = 0.4;
    var SPIN = 0.045;

    function spinAt(t) { return spin0 + t * SPIN; }
    function chooseTarget(t) {   // a bud on the side facing the camera, part way down the head
      var kids = budsOf(root), best = 0, bs = -1e9, sp = spinAt(t + ZOOM_SEC * 0.35), cs = Math.cos(sp), sn = Math.sin(sp);
      for (var i = 0; i < kids.length; i++) {
        var f = (i + 0.5) / kids.length; if (f < 0.25 || f > 0.72) continue;
        var r = kids[i].rad, wy = sn * r[0] + cs * r[1];   // y after spinning about z
        var s = -wy + rnd() * 0.45;
        if (s > bs) { bs = s; best = i; }
      }
      return best;
    }
    function upload(tree) {
      [[HI, tree.hi], [LO, tree.lo]].forEach(function (p) { gl.bindBuffer(gl.ARRAY_BUFFER, p[0].inst); gl.bufferData(gl.ARRAY_BUFFER, p[1], gl.DYNAMIC_DRAW); p[0].count = p[1].length / 16; });
    }
    function rebuild(genesis) {
      target = chooseTarget(zoomStart);
      targetBud = budsOf(root)[target];
      expandBase = zoomStart + 4.0;
      upload(buildTree(root, { genesis: genesis, start: 0.3, births: births, target: target, expandBase: expandBase }));
    }
    // First growth, then zoom after it has fully grown
    zoomStart = reduce ? 1e9 : 11.5;
    rebuild(true);

    // The zoom: a similarity transform that carries the target bud onto the head's place and size
    function zoomXform(k) {
      var tb = targetBud, e2 = cross(tb.u, tb.e);
      var rows = [tb.e[0], tb.e[1], tb.e[2], e2[0], e2[1], e2[2], tb.u[0], tb.u[1], tb.u[2]];
      var q = slerpId(quatFromRows(rows), k), R = quatMat(q);
      var s = Math.exp(Math.log(1 / tb.b) * k);
      var a = add(tb.c, tb.u, tb.h * 0.45), a0 = [0, 0, POINTY * 0.45];
      var kp = ease(Math.min(1, k * 1.15));
      var p = add(a, add(a0, a, -1), kp);
      // x' = s R (x - a) + p  ->  x' = (sR) x + (p - sR a)
      var Ra = [R[0] * a[0] + R[1] * a[1] + R[2] * a[2], R[3] * a[0] + R[4] * a[1] + R[5] * a[2], R[6] * a[0] + R[7] * a[1] + R[8] * a[2]];
      return { R: R, s: s, off: add(p, Ra, -s) };
    }
    function reroot() {
      // the target bud becomes the head; levels keep their birth timing, shifted up one depth
      var tb = targetBud;
      var nb = {}; for (var d in births) nb[d - 1] = births[d]; nb[DEPTH] = expandBase; births = nb;
      root = { c: [0, 0, 0], u: [0, 0, 1], e: [1, 0, 0], h: POINTY, b: 1, gen: tb.gen, twist: tb.twist };
      zoomStart = clock + HOLD_SEC;
      rebuild(false);
    }

    var running = false, raf = 0, last = 0, visible = true;
    function frame(now) {
      raf = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
      if (!reduce) clock += dt; else clock = 12;
      var k = reduce ? 0 : easeZoom((clock - zoomStart) / ZOOM_SEC);
      if (!reduce && clock - zoomStart >= ZOOM_SEC) { reroot(); k = 0; }
      draw(k);
      if (running && !reduce) raf = requestAnimationFrame(frame);
    }
    function draw(k) {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      var w = Math.max(1, Math.round(cv.clientWidth * dpr)), h = Math.max(1, Math.round(cv.clientHeight * dpr));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);

      var Z = zoomXform(k), sp = spinAt(clock), cs = Math.cos(sp), sn = Math.sin(sp);
      // spin about the vertical axis after the zoom, so it carries on smoothly across the swap
      var S = [cs, -sn, 0, sn, cs, 0, 0, 0, 1], R = Z.R;
      var RR = [];
      for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) RR[i * 3 + j] = S[i * 3] * R[j] + S[i * 3 + 1] * R[3 + j] + S[i * 3 + 2] * R[6 + j];
      var off = [S[0] * Z.off[0] + S[1] * Z.off[1], S[3] * Z.off[0] + S[4] * Z.off[1], Z.off[2]];
      var rotCM = [RR[0], RR[3], RR[6], RR[1], RR[4], RR[7], RR[2], RR[5], RR[8]];   // column-major for GL

      var elev = (21 + 6 * Math.sin(clock * 0.041)) * Math.PI / 180, dist = 5.7, look = [0, 0, 0.8];
      var eye = [look[0], look[1] - dist * Math.cos(elev), look[2] + dist * Math.sin(elev)];
      var aspect = w / h, fov = 30 * Math.PI / 180;
      gl.uniformMatrix4fv(U.uProj, false, persp(fov, aspect, 0.03, 40));
      gl.uniformMatrix4fv(U.uView, false, lookAt(eye, look, [0, 0, 1]));
      gl.uniformMatrix3fv(U.uRot, false, rotCM);
      gl.uniform3f(U.uOff, off[0], off[1], off[2]);
      gl.uniform1f(U.uScale, Z.s);
      gl.uniform1f(U.uTime, clock);
      gl.uniform1f(U.uFade, smooth(0.5, 0.985, k));
      gl.uniform3f(U.uLight, -0.55, 0.6, 0.62);
      gl.uniform1f(U.uFar, dist + 1.8);

      [HI, LO].forEach(function (m) {
        if (!m.count) return;
        gl.bindBuffer(gl.ARRAY_BUFFER, m.pos); gl.enableVertexAttribArray(A.aPos); gl.vertexAttribPointer(A.aPos, 3, gl.FLOAT, false, 0, 0); divisor(A.aPos, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.nrm); gl.enableVertexAttribArray(A.aNrm); gl.vertexAttribPointer(A.aNrm, 3, gl.FLOAT, false, 0, 0); divisor(A.aNrm, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.inst);
        var st = 64;
        [["iC", 3, 0], ["iU", 3, 12], ["iE", 3, 24], ["iA", 4, 36], ["iB", 3, 52]].forEach(function (a) {
          var l = A[a[0]]; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, a[1], gl.FLOAT, false, st, a[2]); divisor(l, 1);
        });
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.idx);
        drawInst(m.n, m.count);
      });
    }
    function smooth(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

    function play() { if (running) return; running = true; last = 0; if (!raf) raf = requestAnimationFrame(frame); }
    function pause() { running = false; if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function update() { if (visible && !document.hidden) play(); else pause(); }
    if (typeof IntersectionObserver !== "undefined") {
      new IntersectionObserver(function (en) { visible = en[en.length - 1].isIntersecting; update(); }, { rootMargin: "100px 0px" }).observe(cv);
    }
    document.addEventListener("visibilitychange", update);
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); pause(); }, false);
    if (reduce) { running = false; requestAnimationFrame(frame); } else play();

    // for the page caption and tests
    cv.FSGenesis = { get clock() { return clock; }, get zoom() { return Math.max(0, (clock - zoomStart) / ZOOM_SEC); }, seek: function (t) { clock = t; } };
    return true;
  }

  window.FSRomanescoGenesis = function (cv) { try { return start(cv); } catch (e) { return false; } };
  window.FSRomanescoGenesis.buildTree = buildTree;   // exposed for tests
  window.FSRomanescoGenesis.budsOf = budsOf;
})();
