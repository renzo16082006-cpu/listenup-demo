// Ayudas para escribir temas de gramática. Cada tanda hace: const t = topic(...); C(...); ...; save(file).
const fs = require("fs");
const topics = [];
let cur;
const topic = (slug, title, summary, intro, introEn) => {
  cur = { slug, group: "Basic", title, summary, intro, introEn, exercises: [] };
  topics.push(cur);
};
const add = (type, level, sentence, options, answers, explanation, explanationEn) =>
  cur.exercises.push({ type, level, sentence, ...(options ? { options } : {}), answers, explanation, explanationEn });
const LV = { E: "EASY", M: "MEDIUM", H: "HARD" };
const C = (l, s, o, es, en) => add("CHOICE", LV[l], s, o, [o[0]], es, en);
const T = (l, s, a, es, en) => add("TYPE", LV[l], s, null, [].concat(a), es, en);
const E = (l, s, w, es, en) => add("ERROR", LV[l], s, null, [w], es, en);
const P = (l, o, es, en) => add("PICK", LV[l], "Which sentence is correct?", o, [o[0]], es, en);
const O = (l, a, es, en) => add("ORDER", LV[l], "Put the words in order.", a.split(" "), [a], es, en);
const M = (l, b, e, es, en) => add("MATCH", LV[l], "Match the beginnings with their endings.", b, [e.join(" | ")], es, en);
const R = (l, s, a, es, en) => add("REWRITE", LV[l], s, null, [].concat(a), es, en);

// Mete los temas nuevos (o los reemplaza) al final; order.js los coloca en su nivel.
const save = (file) => {
  for (const t of topics) {
    const n = {};
    t.exercises.forEach((e) => (n[e.level] = (n[e.level] || 0) + 1));
    console.log(t.slug, n, t.intro.length === t.introEn.length ? "" : "INTRO MISMATCH");
  }
  const all = JSON.parse(fs.readFileSync(file, "utf8")).filter((t) => !topics.some((n) => n.slug === t.slug));
  fs.writeFileSync(file, JSON.stringify([...all, ...topics], null, 2) + "\n");
};
module.exports = { topic, C, T, E, P, O, M, R, save };
