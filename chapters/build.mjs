/* The chapter overview's data (his ask, 2026-11-28: "the chapter overviews need a singular interface design" on the website and in the Sphere):
   one entry per Purranchise chapter, from the Codex's facts (codex/facts.json: title, number, editions, price, launch, where, contract) and the
   front door's own line and picture for it (home/next/data.mjs SHOW, his words). A new chapter is one entry in facts.json plus its line there.
     node prancers/site/chapters/build.mjs   -> prancers/site/chapters/chapters.json */
import { readFileSync, writeFileSync } from "node:fs";
const R = (p) => new URL("../../../" + p, import.meta.url);
const F = JSON.parse(readFileSync(R("codex/facts.json"), "utf8")), data = readFileSync(R("home/next/data.mjs"), "utf8");
const OBJKT = "https://objkt.com/tokens/KT1EhGnbdTA3QyKNZNxquqwnPPM2zBhNDudH", ALEA = "https://aleatory.art/generator/";
const SHOW = {}; for (const m of data.matchAll(/^\s*"(\d{4}-\d\d-\d\d)": \["([^"]+)", "([^"]*)", "([^"]*)", (ALEA \+ "[^"]+"|OBJKT \+ "[^"]+"|"[^"]*")\]/gm))
  SHOW[m[2]] = { line: m[3], pic: m[4].replace(/^\.\.\/media\//, ""), href: eval(m[5]) };
const chapters = F.collections.filter((c) => /^\d\d$/.test(c.chapter)).sort((a, b) => a.chapter.localeCompare(b.chapter)).map((c) => {
  const s = SHOW[c.name] || SHOW[c.name.replace(/^The /, "The ").replace(/ Debut$/, " debut")] || {};
  const line = (s.line || "").replace(/^Chapter \d\d(?:, ([^.]+))?\. /, (_, w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) + ". " : ""));
  return { n: c.chapter, title: c.name, line, editions: c.editions, price: c.price, launched: /^on \d/.test(c.launched) ? c.launched.replace(/^on /, "") : c.chainFirst ? new Date(c.chainFirst).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "America/New_York" }) : c.launched.replace(/^on /, ""),   /* the Codex's own date; where it is prose, the first mint's day on chain */ where: c.platform.replace(/ \(.*\)$/, ""),
    href: s.href || (c.generator && /^KT1/.test(c.generator) ? ALEA + c.generator : ""), pic: s.pic || "" };
});
/* his newest works beyond the numbered chapters (his word, 2026-11-28: "It needs the newest additions"): milestones minted on Teia, from the
   Codex's milestones and the front door's own line and picture; never a chapter number */
const TEIA = "https://teia.art/objkt/", works = F.milestones.filter((m) => /minted on Teia/.test(m.what) && /\btoken (\d+)\b/.test(m.proof || "")).map((m) => {
  const title = (/"([^"]+)"/.exec(m.what) || [])[1], s = SHOW[title] || {}, tok = /\btoken (\d+)\b/.exec(m.proof)[1], ed = (/supply (\d+)/.exec(m.proof) || [])[1];
  return { n: "", kind: "New on Teia", title, line: s.line || "", editions: ed || "", price: "", launched: new Date(m.date + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }), where: "Teia", href: TEIA + tok, pic: s.pic || "", date: m.date };
});
chapters.push(...works.sort((a, b) => a.date.localeCompare(b.date)).map(({ date, ...w }) => w));
const missing = chapters.filter((c) => !c.line || !c.pic).map((c) => c.n + " " + c.title);
writeFileSync(new URL("chapters.json", import.meta.url), JSON.stringify({ asOf: F.asOf, chapters }, null, 1) + "\n");
console.log("chapters.json:", chapters.length, "chapters", missing.length ? "; no line or picture yet: " + missing.join(", ") : "");
