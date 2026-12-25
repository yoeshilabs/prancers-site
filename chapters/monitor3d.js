/* The chapter monitor: one screen of light for a 3D world. A STUDY, not published.
   His words, 2026-11-28: "one digital monitor within the screen on the sphere with a more advanced swipe and browse art focused view ... more
   futuristic"; "make the new monitor part of the sphere wall behind it"; "make it feel like a designed part of the sphere wall there. The
   border is too obviously an after thought".
   So there is no box and no frame. Given a dome, the screen is a patch of the dome itself, exactly whole LED panels of the wall (their seams
   are its edges), curved with it. The wall answers it: the ring of panels around it dims, the seam at its edge lights, and the art's own
   color spills onto the wall around it.
   Art first: the piece large in the middle, its own colors blurred edge to edge behind it (the deep layer, with parallax as you move). The
   words sit in the margins and fade in on a change, a hover or a tap, then go. The other pieces are a curved carousel over the bottom edge.
   A change is a scan of light across the screen, the old piece breaking into LED pixels at the line.
     const mon = await createMonitor({ THREE, data, media, dome: { mesh, phi: [a, b], lat: [c, d], panels: [5, 4] } })  (or { width } for a flat one)
     mon.group (add it to the scene) · mon.update(t, dt, camera) each frame · mon.bind(camera) for the pointer, touch and drag
     mon.go(i) · mon.next() · mon.prev() · mon.pick(uv) · mon.at(i, p, from, { text, strip, detail }) a held clock for films
     mon.spill (the art's color, for the wall) · mon.index · mon.cost (ms of the last redraw) */
import { TOK, label } from "./chapters.js";
const RAD = Math.PI / 180;

export async function createMonitor({ THREE, data, media = "/home/media/", width = 6, fonts = "/prancer-3d/labs/shared/fonts/", dome = null }) {
  /* the shared type, loaded here so any page can mount it */
  for (const [fam, file, weight] of [["League Gothic", "league-gothic.woff2", "400"], ["Nunito", "nunito.woff2", "400 800"]]) { try { const f = new FontFace(fam, `url(${fonts}${file})`, { weight }); document.fonts.add(await f.load()); } catch (e) {} }
  const list = data.chapters, n = list.length;
  const imgs = await Promise.all(list.map((c) => new Promise((ok) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = media + c.pic; })));

  /* the shape: a patch of the dome (whole panels), or a flat 16:9 plane */
  let geo, asp, group = new THREE.Group(); group.name = "chapter monitor";
  if (dome) {
    const [p0, p1] = dome.phi, [l0, l1] = dome.lat, Rm = (dome.radius || 30) - 0.08, sx = 48, sy = 24;
    asp = ((p1 - p0) * Math.cos((l0 + l1) / 2)) / (l1 - l0);
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= sy; j++) for (let i = 0; i <= sx; i++) { const u = i / sx, v = j / sy, phi = p1 - u * (p1 - p0), lat = l0 + v * (l1 - l0);   /* phi grows to the viewer's left, seen from inside */
      pos.push(-Rm * Math.cos(phi) * Math.cos(lat), Rm * Math.sin(lat), Rm * Math.sin(phi) * Math.cos(lat)); uv.push(u, v); }
    for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) { const a = j * (sx + 1) + i, b = a + 1, c = a + sx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    geo.computeBoundingSphere();
    group.matrixAutoUpdate = false; dome.mesh.updateMatrixWorld(true); group.matrix.copy(dome.mesh.matrixWorld);
  } else { asp = 16 / 9; geo = new THREE.PlaneGeometry(width, width / asp); }
  const panels = dome?.panels || [0, 0];

  /* the layout, in the screen's own fractions (v up): the piece, the margins for words, the carousel's band */
  const W = 2048, H = Math.round(W / asp), PH = 0.80, PY1 = 0.955, PY0 = PY1 - PH, PW = PH / asp, PX0 = 0.5 - PW / 2, PX1 = 0.5 + PW / 2, BAND = 0.19;

  /* the art as textures: two slots (the piece leaving, the piece arriving), and each piece's glow behind it, made small and soft */
  const slot = [new THREE.Texture(), new THREE.Texture()]; for (const t of slot) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; }
  const slotHas = [-1, -1];
  const glows = imgs.map((im) => { const s = document.createElement("canvas"); s.width = 28; s.height = Math.round(28 / asp); const g = s.getContext("2d"); g.fillStyle = TOK.night; g.fillRect(0, 0, s.width, s.height);
    if (im) { const k = Math.max(s.width / im.width, s.height / im.height); g.drawImage(im, (s.width - im.width * k) / 2, (s.height - im.height * k) / 2, im.width * k, im.height * k); }
    const c = document.createElement("canvas"); c.width = 448; c.height = Math.round(448 / asp); const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(s, 0, 0, c.width, c.height);   /* up from 28 px: a soft field of its own colors, in every browser */
    x.fillStyle = "rgba(18,10,28,.42)"; x.fillRect(0, 0, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; });
  /* each piece's color for the wall: its average, lifted */
  const spills = imgs.map((im) => { if (!im) return new THREE.Color(TOK.pink); const c = document.createElement("canvas"); c.width = c.height = 1; const g = c.getContext("2d"); g.drawImage(im, 0, 0, 1, 1);
    const [r, gg, b] = g.getImageData(0, 0, 1, 1).data, col = new THREE.Color().setRGB(r / 255, gg / 255, b / 255, THREE.SRGBColorSpace), hsl = {}; col.getHSL(hsl); return new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.4 + 0.15), 0.55); });

  /* the words and the carousel: one canvas with see-through ground, laid over the art */
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d");
  const ui = new THREE.CanvasTexture(cv); ui.colorSpace = THREE.SRGBColorSpace; ui.anisotropy = 8;

  const U = { uA: { value: slot[0] }, uB: { value: slot[1] }, uGA: { value: glows[n - 1] }, uGB: { value: glows[n - 1] }, uUi: { value: ui }, uWipe: { value: 1 }, uT: { value: 0 },
    uPar: { value: new THREE.Vector2() }, uRect: { value: new THREE.Vector4(PX0, PY0, PX1, PY1) }, uAsp: { value: asp }, uText: { value: 0 }, uStrip: { value: 0.75 }, uBand: { value: BAND },
    uPanels: { value: new THREE.Vector2(panels[0], panels[1]) } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D uA, uB, uGA, uGB, uUi; uniform float uWipe, uT, uAsp, uText, uStrip, uBand; uniform vec2 uPar, uPanels; uniform vec4 uRect; varying vec2 vUv;
      vec3 scene(vec2 uv, sampler2D gl, sampler2D pc, out float onPiece) {
        vec3 b = texture2D(gl, (uv - 0.5) * 0.92 + 0.5 - uPar * 0.035).rgb;                       // the deep layer: the piece's own colors, moving most
        vec2 o = uPar * 0.010, lo = uRect.xy + o, hi = uRect.zw + o, pu = (uv - lo) / (hi - lo);   // the piece, a layer nearer
        vec2 sz = (hi - lo) * vec2(uAsp, 1.0), p = (pu - 0.5) * sz; float r = 0.022; vec2 d = abs(p) - (sz * 0.5 - r);
        float sd = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r, m = 1.0 - smoothstep(-0.0015, 0.0015, sd);
        float sh = (1.0 - m) * smoothstep(0.07, 0.0, sd) * 0.55;                                    // its shadow on the glow
        onPiece = m; return mix(b * (1.0 - sh), texture2D(pc, clamp(pu, 0.0, 1.0)).rgb, m); }
      void main() { vec2 uv = vUv;
        /* the change: a slanted line of light crossing left to right; at the line the picture breaks into the wall's own LED pixels */
        float run = step(0.0001, uWipe) * step(uWipe, 0.9999), fr = mix(-0.12, 1.12, uWipe) + (uv.y - 0.5) * 0.10, near = run * (1.0 - smoothstep(0.0, 0.09, abs(uv.x - fr)));
        vec2 N = vec2(110.0 * uAsp, 110.0), q = near > 0.25 ? (floor(uv * N) + 0.5) / N : uv;
        float pa, pb; vec3 ca = scene(q, uGA, uA, pa), cb = scene(q, uGB, uB, pb); float isB = step(uv.x, fr); vec3 c = mix(ca, cb, isB); float onPiece = mix(pa, pb, isB);
        c += vec3(1.0, 0.86, 0.6) * pow(near, 3.0) * 1.1;
        /* the wall's panel seams carry on across the glow (never over the piece), and a slow band of light sweeps up */
        if (uPanels.x > 0.0) { vec2 sm = abs(fract(uv * uPanels) - 0.5); float seam = smoothstep(0.494, 0.5, max(sm.x * 1.0, sm.y)); c *= 1.0 - 0.18 * seam * (1.0 - onPiece); }
        c *= 1.0 + exp(-pow((uv.y - fract(uT / 9.0) * 1.3 + 0.15) / 0.06, 2.0)) * 0.06;
        /* the words (the margins) and the carousel (the bottom band), each faded on its own; a shade under the band while it shows */
        c *= 1.0 - 0.45 * uStrip * smoothstep(uBand + 0.03, 0.0, uv.y);
        vec4 w = texture2D(uUi, uv); c = mix(c, w.rgb, w.a * (uv.y < uBand ? uStrip : uText));
        /* the very edge falls off into the seam, so the screen ends where the wall's panel ends */
        vec2 e = min(uv, 1.0 - uv) * vec2(uAsp, 1.0); c *= smoothstep(0.0, 0.02, min(e.x, e.y)) * 0.35 + 0.65;
        gl_FragColor = vec4(c, 1.0); }` });
  const screen = new THREE.Mesh(geo, mat); screen.name = "chapter monitor screen"; group.add(screen);

  /* the words and the carousel, drawn when something changes */
  const rr = (x, y, w, hh, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + hh, r); g.arcTo(x + w, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const cover = (im, x, y, s, a = 1) => { if (!im) return; g.save(); g.globalAlpha = a; rr(x, y, s, s, s * 0.16); g.clip(); const k = Math.max(s / im.width, s / im.height); g.drawImage(im, x + (s - im.width * k) / 2, y + (s - im.height * k) / 2, im.width * k, im.height * k); g.restore(); };
  const wrap = (t, mw) => { const out = []; let cur = ""; for (const w of String(t).split(" ")) { const nx = cur ? cur + " " + w : w; if (g.measureText(nx).width > mw && cur) { out.push(cur); cur = w; } else cur = nx; } if (cur) out.push(cur); return out; };
  const goWord = (ch) => (/aleatory/.test(ch.href) ? "Play on Aleatory" : /objkt\.com/.test(ch.href) ? "See it on objkt" : /teia/.test(ch.href) ? "See it on Teia" : "Open");
  const chipsOf = (ch) => [ch.editions && (/^\d/.test(ch.editions) ? (/1\/1/.test(ch.editions) ? "a 1/1" : ch.editions + " editions") : ch.editions), ch.price, ch.launched, ch.where].filter(Boolean);
  const ML = 72, MW = PX0 * W - ML - 56, RX = PX1 * W + 56, RW = W - RX - ML, CX = W / 2, CY = H - BAND * H * 0.5 - 6, TH = 176, ARC = 0.43, SPAN = 520;
  let index = n - 1, from = index, k = 1, detail = false, goRect = null, thumbs = [];
  const draw = () => { const t0 = performance.now(), e = k * k * (3 - 2 * k), ch = list[index], newest = index === n - 1;
    g.clearRect(0, 0, W, H); g.textBaseline = "alphabetic";
    /* the left margin: what it is, the title, his line */
    let y = (1 - PY1) * H + 40; g.fillStyle = newest ? TOK.pink : TOK.gold; g.font = '400 42px "League Gothic", sans-serif';
    for (const l of wrap((newest ? "NEWEST · " : "") + label(ch).toUpperCase(), MW)) { g.fillText(l, ML, y); y += 44; }
    g.fillStyle = TOK.ink; g.font = '400 118px "League Gothic", sans-serif'; y += 86; for (const l of wrap(ch.title.toUpperCase(), MW).slice(0, 3)) { g.fillText(l, ML, y); y += 106; }
    g.font = '600 31px Nunito, sans-serif'; g.fillStyle = "rgba(255,247,239,.86)"; y -= 40; for (const l of wrap(ch.line, MW).slice(0, 9)) { y += 43; g.fillText(l, ML, y); }
    /* the right margin, on a hover or a tap: the numbers, and the way to it */
    goRect = null; g.font = '700 30px Nunito, sans-serif'; g.fillStyle = "rgba(255,247,239,.6)"; g.fillText(`${index + 1} / ${n}`, RX, (1 - PY1) * H + 40);
    if (detail) { let cy = (1 - PY1) * H + 90; g.font = '700 28px Nunito, sans-serif';
      for (const c of chipsOf(ch)) { const w = Math.min(RW, g.measureText(c).width + 36); rr(RX, cy, w, 52, 26); g.fillStyle = "rgba(255,247,239,.12)"; g.fill(); g.fillStyle = TOK.ink; g.fillText(c, RX + 18, cy + 36, RW - 36); cy += 64; }
      if (ch.href) { cy += 14; g.font = '800 30px Nunito, sans-serif'; const t = goWord(ch), w = Math.min(RW, g.measureText(t).width + 56); rr(RX, cy, w, 60, 30); g.fillStyle = TOK.pink; g.fill(); g.fillStyle = TOK.ink; g.fillText(t, RX + 28, cy + 41); goRect = [RX, cy, w, 60]; } }
    /* the carousel: the pieces round a curve, the shown one nearest and lit; it turns as the screen changes */
    const s = from + (index - from) * e; thumbs = [];
    for (let i = 0; i < n; i++) { const dx = i - s; if (Math.abs(dx) > 3.6) continue; const a = dx * ARC, sc = 0.62 + 0.38 * Math.cos(a), sz = TH * sc, x = CX + Math.sin(a) * SPAN - sz / 2, yy = CY - sz / 2 + (1 - Math.cos(a)) * 70, al = Math.max(0, 1 - Math.abs(dx) / 3.6);
      thumbs.push({ i, x, y: yy, sz, dx }); }
    thumbs.sort((p, q2) => Math.abs(q2.dx) - Math.abs(p.dx));   /* the far ones first, so the near ones lie over them */
    for (const tb of thumbs) { const lit = Math.max(0, 1 - Math.abs(tb.dx) * 1.6); cover(imgs[tb.i], tb.x, tb.y, tb.sz, Math.max(0.15, (1 - Math.abs(tb.dx) / 3.6)) * (0.55 + 0.45 * lit));
      if (lit > 0.05) { g.save(); g.globalAlpha = lit; rr(tb.x - 6, tb.y - 6, tb.sz + 12, tb.sz + 12, tb.sz * 0.18); g.lineWidth = 5; g.strokeStyle = TOK.gold; g.stroke(); g.restore(); } }
    /* the way to turn it, either side of the carousel */
    g.fillStyle = "rgba(255,247,239,.7)"; g.font = '400 84px "League Gothic", sans-serif'; g.fillText("‹", CX - SPAN - 150, CY + 28); g.fillText("›", CX + SPAN + 128, CY + 28);
    ui.needsUpdate = true; mon.cost = +(performance.now() - t0).toFixed(1); };

  /* the art's slots: the leaving piece in uA, the arriving one in uB (a texture uploads only when it holds a new piece) */
  const load = (si, i) => { if (slotHas[si] === i) return; slotHas[si] = i; slot[si].image = imgs[i] || document.createElement("canvas"); slot[si].needsUpdate = true; };
  const setArt = () => { load(0, from); load(1, index); U.uA.value = slot[0]; U.uB.value = slot[1]; U.uGA.value = glows[from]; U.uGB.value = glows[index]; };
  /* swap rather than reload: the arriving piece of the last change is the leaving one of this */
  const startChange = (i) => { const prevB = slotHas[1]; if (prevB === index) { [slot[0], slot[1]] = [slot[1], slot[0]]; [slotHas[0], slotHas[1]] = [slotHas[1], slotHas[0]]; } from = index; index = i; setArt(); };

  const spill = spills[index].clone(); let textT = 0, textHold = 0, stripA = 0.75, held = false, hover = false, wantDraw = false;
  const centre = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), tmp = new THREE.Vector3();
  const frame = () => { screen.updateMatrixWorld(true); const pa = geo.attributes.position, uvs = geo.attributes.uv, at = (u, v) => { let best = 0, bd = 9; for (let i = 0; i < uvs.count; i++) { const d = Math.abs(uvs.getX(i) - u) + Math.abs(uvs.getY(i) - v); if (d < bd) { bd = d; best = i; } } return new THREE.Vector3().fromBufferAttribute(pa, best).applyMatrix4(screen.matrixWorld); };
    centre.copy(at(0.5, 0.5)); right.copy(at(1, 0.5)).sub(at(0, 0.5)).normalize(); up.copy(at(0.5, 1)).sub(at(0.5, 0)).normalize(); };
  let framed = false;

  const mon = { group, screen, cost: 0, spill, get index() { return index; },
    go(i) { i = ((i % n) + n) % n; if (i === index) return; held = false; startChange(i); k = 0; textT = 0; textHold = 4.5; },
    next() { mon.go(index + 1); }, prev() { mon.go(index - 1); },
    /* a tap or a click at uv: a piece in the carousel goes to it, the arrows turn it, the button opens the piece's page, anywhere else shows the words */
    pick(uv) { held = false; const px = uv.x * W, py = (1 - uv.y) * H;
      if (goRect && detail && px > goRect[0] && px < goRect[0] + goRect[2] && py > goRect[1] && py < goRect[1] + goRect[3] && list[index].href) { window.open(list[index].href, "_blank", "noopener"); return; }
      if (uv.y < BAND) { if (px < CX - SPAN - 60) return mon.prev(); if (px > CX + SPAN + 60) return mon.next();
        for (const tb of [...thumbs].reverse()) if (px > tb.x && px < tb.x + tb.sz && py > tb.y && py < tb.y + tb.sz) return mon.go(tb.i); }
      detail = !detail; textHold = detail ? 1e9 : 3; wantDraw = true; },
    update(t, dt, camera) { U.uT.value = t; if (!framed) { frame(); framed = true; }
      if (camera) { tmp.copy(camera.position).sub(centre); const d = Math.max(1, tmp.length()); U.uPar.value.set(Math.max(-0.7, Math.min(0.7, tmp.dot(right) / d)), Math.max(-0.7, Math.min(0.7, tmp.dot(up) / d))); }
      if (held) return;
      if (k < 1) { k = Math.min(1, k + dt / 0.8); U.uWipe.value = k; spill.copy(spills[from]).lerp(spills[index], k * k * (3 - 2 * k)); draw(); } else if (wantDraw) { wantDraw = false; draw(); }
      textHold -= dt; const tw = hover || detail || textHold > 0 ? 1 : 0; textT += Math.sign(tw - textT) * Math.min(Math.abs(tw - textT), dt / 0.45); U.uText.value = textT * textT * (3 - 2 * textT);
      const sw = hover || detail ? 1 : 0.75; stripA += (sw - stripA) * Math.min(1, dt * 5); U.uStrip.value = stripA; },
    /* a held clock for films: piece i at change progress p (0..1) from piece `fromI`, with the words, carousel and detail as asked */
    at(i, p, fromI = i - 1, { text = 1, strip = 0.75, detail: dt2 = false } = {}) { held = true; i = ((i % n) + n) % n; fromI = ((fromI % n) + n) % n;
      if (index !== i || from !== fromI) { if (slotHas[1] === fromI) { [slot[0], slot[1]] = [slot[1], slot[0]]; [slotHas[0], slotHas[1]] = [slotHas[1], slotHas[0]]; } from = fromI; index = i; setArt(); }
      k = p; detail = dt2; U.uWipe.value = p >= 1 ? 1 : p; U.uText.value = text; U.uStrip.value = strip; spill.copy(spills[from]).lerp(spills[index], p * p * (3 - 2 * p)); draw(); },
    /* the pointer: a drag or a swipe across the screen turns it, a tap picks, a mouse over it shows the words. It takes the pointer only when it
       starts on the screen, so the world's own look and walk are untouched elsewhere */
    bind(camera, dom = window) { const ray = new THREE.Raycaster(), v = new THREE.Vector2(); let st = null, lastHover = 0;
      const hit = (e) => { if (document.pointerLockElement) v.set(0, 0); else v.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); ray.setFromCamera(v, camera); return ray.intersectObject(screen)[0] || null; };
      dom.addEventListener("pointerdown", (e) => { const h = hit(e); if (!h) return; st = { id: e.pointerId, x: e.clientX, y: e.clientY, uv: h.uv.clone(), swiped: false }; e.stopPropagation(); }, true);
      dom.addEventListener("pointermove", (e) => {
        if (st && e.pointerId === st.id) { const dx = e.clientX - st.x; if (!st.swiped && Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(e.clientY - st.y)) { st.swiped = true; dx < 0 ? mon.next() : mon.prev(); } e.stopPropagation(); return; }
        if (e.pointerType === "mouse" && performance.now() - lastHover > 90) { lastHover = performance.now(); hover = !!hit(e); } }, true);
      const end = (e) => { if (!st || e.pointerId !== st.id) return; if (!st.swiped && Math.hypot(e.clientX - st.x, e.clientY - st.y) < 12) mon.pick(st.uv); st = null; e.stopPropagation(); };
      dom.addEventListener("pointerup", end, true); dom.addEventListener("pointercancel", () => { st = null; }, true); } };
  await document.fonts.ready; setArt(); draw();
  return mon;
}

/* The wall's answer, for a dome painted by a texture (a three.js SphereGeometry of radius 30): three rings of whole panels round the screen
   step down to dark toward it, its edge is a seam like the others, and the screen's color spills onto the wall around it. Call once on the dome's material. */
export function fitDomeWall({ THREE, material, phi, lat, panel = [4 * RAD, 3 * RAD], spill }) {
  const u = { uWin: { value: new THREE.Vector4(phi[0], phi[1], lat[0], lat[1]) }, uPanel: { value: new THREE.Vector2(panel[0], panel[1]) }, uSpill: { value: spill } };
  material.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vDP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvDP = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vDP; uniform vec4 uWin; uniform vec2 uPanel; uniform vec3 uSpill;")
      .replace("#include <map_fragment>", `#include <map_fragment>
      { float phi = atan(vDP.z, -vDP.x), lat = asin(clamp(vDP.y / length(vDP), -1.0, 1.0)), pc = 0.5 * (uWin.x + uWin.y), lc = 0.5 * (uWin.z + uWin.w);
        float dp = abs(atan(sin(phi - pc), cos(phi - pc))), dl = abs(lat - lc); vec2 hw = vec2(0.5 * (uWin.y - uWin.x), 0.5 * (uWin.w - uWin.z));
        vec2 q = vec2((dp - hw.x) * cos(lat), dl - hw.y); float sd = (length(max(q, 0.0)) + min(max(q.x, q.y), 0.0)) / 0.0174533;   // degrees from the screen's edge
        /* the panels round it step down by whole panels, the way the light bars step: the nearest ring dark, the next half, the third nearly
           the wall's own (Chebyshev distance in panels, so the steps fall on the seams) */
        float px = ceil(max(dp - hw.x, 0.0) / uPanel.x - 0.0001), py = ceil(max(dl - hw.y, 0.0) / uPanel.y - 0.0001), pd = max(px, py);
        float keep = pd < 0.5 ? 1.0 : pd < 1.5 ? 0.08 : pd < 2.5 ? 0.38 : pd < 3.5 ? 0.74 : 1.0;
        vec3 c = diffuseColor.rgb * keep;
        c += uSpill * (0.14 * exp(-max(sd, 0.0) / 0.9) + 0.05 * exp(-max(sd, 0.0) / 5.0));                               // the screen's light falling on the dark panels nearest it
        c += vec3(1.0, 0.83, 0.43) * exp(-pow(max(sd, 0.0) / 0.05, 2.0)) * 0.06;                                          // its edge, a seam like the wall's others, barely lit
        diffuseColor.rgb = c; }`); };
  material.customProgramCacheKey = () => "domeWallMonitor"; material.needsUpdate = true; return u;
}
