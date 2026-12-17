// Pone cada tema en su nivel (Basic / Intermediate / Advanced) y en este orden. Uso: node order.js <topics.json>
const fs = require("fs");
const file = process.argv[2];
const ORDER = {
  Basic: ["to-be", "do-does", "present-simple-continuous", "questions", "past-simple-did", "articles", "pronouns-possessives",
    "this-that", "countable-uncountable", "prepositions-time-place", "frequency-adverbs", "comparatives", "have-got", "imperatives"],
  Intermediate: ["past-simple-continuous", "present-perfect", "future", "conditionals-zero-first", "verb-ing-to", "requests-offers",
    "obligation", "ability-permission", "commonly-confused-words", "though-thought-through", "phrasal-verbs"],
  Advanced: ["present-perfect-continuous", "past-perfect", "conditionals-second-third", "passive", "advice-preferences",
    "deduction", "past-deduction", "past-regret", "mixed-modals"],
};
const topics = JSON.parse(fs.readFileSync(file, "utf8"));
const out = [];
for (const [group, slugs] of Object.entries(ORDER))
  for (const slug of slugs) {
    const t = topics.find((x) => x.slug === slug);
    if (t) out.push({ ...t, group });
  }
const lost = topics.filter((t) => !out.includes(out.find((o) => o.slug === t.slug)));
if (lost.length) throw new Error("not placed: " + lost.map((t) => t.slug));
fs.writeFileSync(file, JSON.stringify(out, null, 2)
  .replace(/"(options|answers)": \[\n\s+([\s\S]*?)\n\s+\]/g, (m, k, b) => `"${k}": [${b.split(/,\n\s+/).join(", ")}]`) + "\n");
console.log(Object.entries(ORDER).map(([g]) => g + " " + out.filter((t) => t.group === g).length).join(", "));
