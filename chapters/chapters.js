/* The chapter overview: one design for every Purranchise chapter, on the website and in the Sphere (his ask, 2026-11-28: "the chapter
   overviews need a singular interface design" for both). A STUDY: nothing here is published yet.
   One card per chapter, the same in both places: its picture, CHAPTER NN, the title, his line for it, editions, price and launch as chips,
   and one pink button to where it lives. The data is chapters.json (build.mjs, from codex/facts.json), so a new chapter is one data entry.
   The look is the shared one: League Gothic for titles, Nunito for the rest, the palette (pink, gold, night, ink).
     chaptersHTML(data, { media })                 the web page's markup (a grid on a desktop, a swipe row on a phone; chapters.css)
     drawChapterCard(ctx, ch, img, x, y, w)        the same card on a canvas, for a wall or a stand in a 3D world; returns its height
     drawChapterWall(canvas, data, imgs, { cols }) every card in rows on one canvas (the Sphere's wall band) */
export const TOK = { pink: "#ff5fa8", gold: "#ffd36e", night: "#120a1c", ink: "#fff7ef", night2: "#1e1230" };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const go = (ch) => (/aleatory/.test(ch.href) ? "Play on Aleatory" : /objkt\.com/.test(ch.href) ? "See it on objkt" : /teia/.test(ch.href) ? "See it on Teia" : "Open");
export const label = (ch) => (ch.n ? "Chapter " + ch.n : ch.kind || "");
const chips = (ch) => [ch.editions === "1, it is a 1/1" ? "a 1/1" : /^\d/.test(ch.editions) ? ch.editions + " editions" : ch.editions, ch.price, ch.launched].filter(Boolean);

export function chaptersHTML(data, { media = "media/" } = {}) {
  const list = data.chapters, newest = list.length - 1;
  return `<section class="chapters" aria-label="The chapters">${list.map((ch, i) => `
  <article class="chapter${i === newest ? " newest" : ""}">
    <div class="pic"><img src="${esc(media + ch.pic)}" alt="${esc(ch.title)}" loading="lazy">${i === newest ? '<i class="tag">Newest</i>' : ""}</div>
    <p class="num">${esc(label(ch))}</p><h3>${esc(ch.title)}</h3><p class="line">${esc(ch.line)}</p>
    <ul class="chips">${chips(ch).map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
    ${ch.href ? `<a class="go" href="${esc(ch.href)}" target="_blank" rel="noopener">${go(ch)}</a>` : ""}
  </article>`).join("")}
</section>`;
}

/* the canvas card: the web card's proportions at any width (w), so a wall, a stand and a phone read alike */
export function drawChapterCard(g, ch, img, x, y, w, { newest = false, rows = 5 } = {}) {   /* rows: the line's room, the same on every card so a wall's cards line up */
  const k = w / 300, pad = 16 * k, r = 18 * k, iw = w - 2 * pad;
  const rr = (X, Y, W, H, R) => { g.beginPath(); g.moveTo(X + R, Y); g.arcTo(X + W, Y, X + W, Y + H, R); g.arcTo(X + W, Y + H, X, Y + H, R); g.arcTo(X, Y + H, X, Y, R); g.arcTo(X, Y, X + W, Y, R); g.closePath(); };
  const wrap = (text, maxW) => { const out = []; let cur = ""; for (const wd of text.split(" ")) { const t = cur ? cur + " " + wd : wd; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = wd; } else cur = t; } if (cur) out.push(cur); return out; };
  g.save(); g.font = `600 ${15 * k}px Nunito, sans-serif`; const lines = wrap(ch.line, iw).slice(0, rows);
  const h = pad + iw + 14 * k + 22 * k + 46 * k + rows * 21 * k + 12 * k + 58 * k + 14 * k + 40 * k + pad;
  rr(x, y, w, h, r); g.fillStyle = TOK.night2; g.fill(); g.lineWidth = 2 * k; g.strokeStyle = newest ? TOK.gold : "rgba(255,211,110,.28)"; g.stroke();
  g.save(); rr(x + pad, y + pad, iw, iw, 12 * k); g.clip(); if (img) { const s = Math.max(iw / img.width, iw / img.height); g.drawImage(img, x + pad + (iw - img.width * s) / 2, y + pad + (iw - img.height * s) / 2, img.width * s, img.height * s); } else { g.fillStyle = TOK.night; g.fill(); } g.restore();
  if (newest) { g.font = `400 ${16 * k}px "League Gothic", sans-serif`; const tw = g.measureText("NEWEST").width + 18 * k; rr(x + pad + 10 * k, y + pad + 10 * k, tw, 26 * k, 13 * k); g.fillStyle = TOK.pink; g.fill(); g.fillStyle = TOK.ink; g.fillText("NEWEST", x + pad + 19 * k, y + pad + 29 * k); }
  let cy = y + pad + iw + 14 * k + 18 * k;
  g.fillStyle = TOK.gold; g.font = `400 ${18 * k}px "League Gothic", sans-serif`; g.fillText(label(ch).toUpperCase().split("").join(String.fromCharCode(8202)), x + pad, cy);
  cy += 44 * k; g.fillStyle = TOK.ink; g.font = `400 ${40 * k}px "League Gothic", sans-serif`; g.fillText(ch.title.toUpperCase(), x + pad, cy, iw);
  g.font = `600 ${15 * k}px Nunito, sans-serif`; g.fillStyle = "rgba(255,247,239,.86)"; cy += 8 * k; for (const l of lines) { cy += 21 * k; g.fillText(l, x + pad, cy); } cy += (rows - lines.length) * 21 * k;
  cy += 16 * k; let cx = x + pad; g.font = `700 ${12 * k}px Nunito, sans-serif`;
  let row = 0; for (const c of chips(ch)) { const cw = g.measureText(c).width + 18 * k; if (cx + cw > x + w - pad) { if (row) break; row = 1; cx = x + pad; cy += 30 * k; } rr(cx, cy, cw, 24 * k, 12 * k); g.fillStyle = "rgba(255,247,239,.08)"; g.fill(); g.fillStyle = TOK.ink; g.fillText(c, cx + 9 * k, cy + 16.5 * k); cx += cw + 6 * k; }
  if (!row) cy += 30 * k;   /* two rows of chips' room on every card, so the buttons line up */
  if (ch.href) { cy += 24 * k + 14 * k; rr(x + pad, cy, iw, 40 * k, 20 * k); g.fillStyle = TOK.pink; g.fill(); g.fillStyle = TOK.ink; g.font = `800 ${15 * k}px Nunito, sans-serif`; const t = go(ch); g.fillText(t, x + pad + (iw - g.measureText(t).width) / 2, cy + 26 * k); }
  g.restore(); return h;
}

export function drawChapterWall(canvas, data, imgs, { cols = data.chapters.length, gap = 28 } = {}) {
  const g = canvas.getContext("2d"), list = data.chapters, newest = list.length - 1, w = (canvas.width - gap * (cols + 1)) / cols;
  g.fillStyle = TOK.night; g.fillRect(0, 0, canvas.width, canvas.height);
  list.forEach((ch, i) => drawChapterCard(g, ch, imgs[ch.pic], gap + (i % cols) * (w + gap), gap + Math.floor(i / cols) * (w * 1.75 + gap), w, { newest: i === newest }));
}
