// Sube "to-be", "past-simple-did" y "questions" a 200 ejercicios por nivel (600 por tema). Los 60
// escritos a mano (los primeros de cada tema) se quedan; el resto sale de combinar sujetos, verbos y
// patrones, con su explicación en español e inglés. Semilla fija: mismo resultado cada vez.
// Uso: node docs/generators/basics600.js backend/src/main/resources/grammar/topics.json [revision.txt]
const fs = require("fs");
const file = process.argv[2];
const PER_LEVEL = 200;
const HAND = 60;

let seed = 20261125;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// ---------- sujetos ----------
// num: "I" (am / was), "s" (is / was, does, has), "p" (are / were, do, have)
const sub = (s, num, pron, o = {}) => ({ s, num, pron, ...o });
const EASY_SUBJ = [sub("I", "I", "I"), sub("You", "p", "you"), sub("He", "s", "he"), sub("She", "s", "she"),
  sub("It", "s", "it"), sub("We", "p", "we"), sub("They", "p", "they")];
const NAMES = [sub("Tom", "s", "he", { name: 1 }), sub("Laura", "s", "she", { name: 1 }), sub("My brother", "s", "he"),
  sub("My sister", "s", "she"), sub("My mum", "s", "she"), sub("My dad", "s", "he"), sub("Our teacher", "s", "she"),
  sub("Your friend", "s", "he"), sub("My parents", "p", "they"), sub("My friends", "p", "they"),
  sub("Tom and Laura", "p", "they", { name: 1 }), sub("The children", "p", "they"), sub("Your cousins", "p", "they")];
const TRICKY = [sub("Everybody", "s", "he/she", { note: "every" }), sub("Everyone in my class", "s", "he/she", { note: "every" }),
  sub("People", "p", "they", { note: "people" }), sub("The police", "p", "they", { note: "people" }),
  sub("My brother and I", "p", "we", { note: "and" })];
const EASY_PEOPLE = EASY_SUBJ.filter((x) => x.s !== "It");
const PEOPLE = [...EASY_PEOPLE, ...NAMES];

const low = (x) => (x.s === "I" || x.name ? x.s : x.s[0].toLowerCase() + x.s.slice(1));
const BE = (x) => (x.num === "I" ? "am" : x.num === "s" ? "is" : "are");
const BENEG = (x) => (x.num === "I" ? ["'m not", "am not"] : x.num === "s" ? ["isn't", "is not"] : ["aren't", "are not"]);
const WAS = (x) => (x.num === "p" ? "were" : "was");
const DO = (x) => (x.num === "s" ? "does" : "do");
const HAVE = (x) => (x.num === "s" ? "has" : "have");
const who = (x) =>
  x.note === "every" ? `${x.s} va como singular (he/she)`
  : x.note === "people" ? `${x.s} es plural (they)`
  : x.note === "and" ? `${x.s} son dos (we)`
  : x.note === "family" ? `${x.s} va como singular (it)`
  : x.s.toLowerCase() === x.pron.toLowerCase() ? `El sujeto es ${x.pron}` : `${x.s} = ${x.pron}`;
const whoEn = (x) =>
  x.note === "every" ? `${x.s} works like singular (he/she)`
  : x.note === "people" ? `${x.s} is plural (they)`
  : x.note === "and" ? `${x.s} are two people (we)`
  : x.note === "family" ? `${x.s} works like singular (it)`
  : x.s.toLowerCase() === x.pron.toLowerCase() ? `The subject is ${x.pron}` : `${x.s} = ${x.pron}`;

const COMPS = ["tired", "hungry", "at home", "late", "busy", "from Italy", "ready", "happy", "at work", "angry",
  "cold", "OK", "in the kitchen", "on holiday", "sick", "afraid of dogs", "good at maths", "in the garden", "bored", "at school"];
// Para el pasado, solo lo que pega con un momento concreto (no "from Italy last week").
const PAST_COMPS = ["tired", "hungry", "at home", "late", "busy", "ready", "happy", "at work", "angry", "cold",
  "sick", "in the kitchen", "on holiday", "bored", "at school", "in the garden"];
// "Hay": una cosa + un sitio que pega con casi todas.
const PLACES = ["near here", "in my town", "in the centre", "outside", "in this street", "here"];
const SING_N = ["a bank", "a park", "a cat", "a bus stop", "a supermarket", "a nice restaurant", "a dog", "a cinema",
  "an old church", "a big hotel", "a car", "a school", "a hospital"];
const PLUR_N = ["two banks", "a lot of people", "many students", "some good shops", "two cats", "lots of trees",
  "some nice cafés", "three schools", "many cars", "a lot of tourists", "two cinemas", "some old houses"];
const UNC_N = ["a lot of traffic", "some water", "a lot of noise", "a lot of rubbish", "some snow", "a lot of space"];
const thing = (list) => `${pick(list)} ${pick(PLACES)}`;
const THINGS_SING = { pick: () => thing(SING_N) };
const THINGS_PLUR = { pick: () => thing(PLUR_N) };
const THINGS_UNC = { pick: () => thing(UNC_N) };

// ---------- verbos para el pasado ----------
const V = (base, past, rest, irr = 1) => ({ base, past, rest, irr });
const VERBS = [
  V("go", "went", "to the cinema"), V("have", "had", "a party"), V("see", "saw", "a great film"), V("eat", "ate", "pizza"),
  V("buy", "bought", "a new phone"), V("take", "took", "the bus"), V("make", "made", "a cake"), V("get up", "got up", "late"),
  V("come", "came", "home late"), V("say", "said", "goodbye"), V("do", "did", "the homework"), V("know", "knew", "the answer"),
  V("write", "wrote", "a letter"), V("play", "played", "football", 0), V("watch", "watched", "TV", 0),
  V("study", "studied", "for the exam", 0), V("stop", "stopped", "the car", 0), V("live", "lived", "in London", 0),
  V("work", "worked", "late", 0), V("visit", "visited", "the museum", 0), V("call", "called", "the doctor", 0),
  V("try", "tried", "sushi", 0), V("cook", "cooked", "dinner", 0), V("clean", "cleaned", "the kitchen", 0),
  V("drink", "drank", "a lot of coffee"), V("swim", "swam", "in the sea"), V("leave", "left", "early"),
  V("meet", "met", "a friend"), V("lose", "lost", "the keys"), V("find", "found", "a wallet"), V("give", "gave", "a present"),
  V("sell", "sold", "the car"), V("drive", "drove", "to work"), V("sleep", "slept", "well"), V("wear", "wore", "a jacket"),
  V("win", "won", "the match"), V("forget", "forgot", "the password"), V("send", "sent", "a message"),
  V("spend", "spent", "a lot of money"), V("fly", "flew", "to Paris"), V("run", "ran", "a marathon"),
  V("break", "broke", "a glass"), V("teach", "taught", "English"), V("catch", "caught", "the train"),
  V("hear", "heard", "a strange noise"), V("pay", "paid", "the bill"), V("read", "read", "a book"),
  V("enjoy", "enjoyed", "the party", 0), V("arrive", "arrived", "on time", 0), V("open", "opened", "the window", 0),
];
const TIMES = ["yesterday", "last night", "last week", "last summer", "two days ago", "on Monday", "in 2020", "last weekend"];
const ING = (base) => {
  const [w, ...r] = base.split(" ");
  const m = { get: "getting", run: "running", swim: "swimming", stop: "stopping", win: "winning", sit: "sitting" };
  return [m[w] || (w.endsWith("e") && w !== "see" ? w.slice(0, -1) + "ing" : w + "ing"), ...r].join(" ");
};
const fakePast = (v) => v.base === "see" ? "seen" : (v.base.split(" ")[0].endsWith("e") ? v.base.split(" ")[0] + "d" : v.base.split(" ")[0] + "ed");

// ---------- ejercicios ----------
const ex = (type, sentence, options, answers, es, en) => ({ type, sentence, ...(options ? { options } : {}), answers, explanation: es, explanationEn: en });
const words = (s) => s.toLowerCase().replace(/[.,?!]/g, "").split(/\s+/);
const once = (s, w) => words(s).filter((x) => x === w.toLowerCase()).length === 1;
const others = (right, pool) => [right, ...pool.filter((o) => o !== right).slice(0, 2)];

// ================= TO BE =================
const BEG = {
  choice: (pool) => {
    const x = pick(pool), c = pick(COMPS);
    return ex("CHOICE", `${x.s} ___ ${c}.`, others(BE(x), ["am", "is", "are"]), [BE(x)],
      `${who(x)}: ${BE(x)}. ${cap(c)} no es un verbo, así que va con be.`, `${whoEn(x)}: ${BE(x)}. ${cap(c)} isn't a verb, so it takes be.`);
  },
  type: (pool) => {
    const x = pick(pool), c = pick(COMPS);
    return ex("TYPE", `${x.s} ___ (be) ${c}.`, null, [BE(x)], `${who(x)}: ${BE(x)}.`, `${whoEn(x)}: ${BE(x)}.`);
  },
  neg: (pool) => {
    const x = pick(pool), c = pick(COMPS);
    return ex("TYPE", `${x.s} ___ (not / be) ${c}.`, null, BENEG(x), `Negativa con be: ${BENEG(x)[0]}, sin do.`, `Negative with be: ${BENEG(x)[0]}, no do.`);
  },
  q: (pool) => {
    const x = pick(pool), c = pick(COMPS);
    if (x.s === "I") return null;
    const b = cap(BE(x));
    return ex("CHOICE", `___ ${low(x)} ${c}?`, [b, cap(DO(x)), b === "Is" ? "Are" : "Is"], [b],
      `${cap(c)} no es un verbo: pregunta con be. ${b} ${low(x)} ${c}?`, `${cap(c)} isn't a verb: a question with be. ${b} ${low(x)} ${c}?`);
  },
  qType: (pool) => {
    const x = pick(pool), c = pick(COMPS);
    if (x.s === "I") return null;
    return ex("TYPE", `___ (be) ${low(x)} ${c}?`, null, [cap(BE(x))], `Pregunta con be: ${cap(BE(x))} + sujeto.`, `A question with be: ${cap(BE(x))} + subject.`);
  },
  there: () => {
    const k = Math.floor(rnd() * 3);
    const t = [THINGS_SING, THINGS_PLUR, THINGS_UNC][k].pick();
    const right = k === 1 ? "are" : "is";
    return ex("CHOICE", `There ___ ${t}.`, [right, right === "is" ? "are" : "is", "have"], [right],
      k === 1 ? "Plural: there are." : k === 2 ? "Incontable: there is." : "Singular: there is.",
      k === 1 ? "Plural: there are." : k === 2 ? "Uncountable: there is." : "Singular: there is.");
  },
  thereQ: () => {
    const plural = rnd() < 0.5;
    const t = (plural ? THINGS_PLUR : THINGS_SING).pick().replace(/^(some|a lot of|lots of) /, "any ");
    const right = plural ? "Are" : "Is";
    return ex("CHOICE", `___ there ${t}?`, [right, plural ? "Is" : "Are", "Do"], [right],
      `${plural ? "Plural" : "Singular"}: ${right} there...?`, `${plural ? "Plural" : "Singular"}: ${right} there...?`);
  },
  thereNeg: () => {
    const plural = rnd() < 0.5;
    const t = plural ? thing(PLUR_N).replace(/^(some|a lot of|lots of|many|two|three) /, "any ") : thing(SING_N);
    return ex("TYPE", `There ___ (not / be) ${t}.`, null, plural ? ["aren't", "are not"] : ["isn't", "is not"],
      `${plural ? "Plural" : "Singular o incontable"}: there ${plural ? "aren't" : "isn't"}.`, `${plural ? "Plural" : "Singular or uncountable"}: there ${plural ? "aren't" : "isn't"}.`);
  },
  short: (pool) => {
    const x = pick(pool), c = pick(COMPS);
    if (x.s === "I") return null;
    const ans = x.s === "You" ? "I" : x.pron.includes("/") ? "they" : x.pron;
    const yes = rnd() < 0.5 || ans === "I";
    const be = ans === "I" ? "am" : ["he", "she", "it"].includes(ans) ? "is" : "are";
    const right = yes ? be : be === "is" ? "isn't" : be === "are" ? "aren't" : "'m not";
    return ex("TYPE", `— ${cap(BE(x))} ${low(x)} ${c}? — ${yes ? "Yes" : "No"}, ${ans} ___.`, null, yes ? [right] : [right, `${be} not`],
      `Respuesta corta con be: ${yes ? "Yes" : "No"}, ${ans} ${right}.`, `Short answer with be: ${yes ? "Yes" : "No"}, ${ans} ${right}.`);
  },
  age: (pool) => {
    const x = pick(pool), n = 5 + Math.floor(rnd() * 70);
    return ex("CHOICE", `${x.s} ___ ${n} years old.`, [BE(x), x.num === "s" ? "has" : "have", "does"], [BE(x)],
      "La edad va con be (en español se dice tener años).", "Age uses be (Spanish uses tener).");
  },
  errForm: (pool) => {
    const x = pick(pool), c = pick(COMPS);
    const wrong = pick(["am", "is", "are"].filter((b) => b !== BE(x)));
    const s = `${x.s} ${wrong} ${c}.`;
    if (!once(s, wrong)) return null;
    return ex("ERROR", s, null, [wrong], `${who(x)}: ${BE(x)}.`, `${whoEn(x)}: ${BE(x)}.`);
  },
  errDo: (pool) => {
    const x = pick(pool), c = pick(COMPS);
    if (x.s === "I") return null;
    const q = rnd() < 0.5;
    const w = q ? cap(DO(x)) : x.num === "s" ? "doesn't" : "don't";
    const s = q ? `${w} ${low(x)} ${c}?` : `${x.s} ${w} ${c}.`;
    return ex("ERROR", s, null, [w], `${cap(c)} no es un verbo: con be, sin do. ${q ? `${cap(BE(x))} ${low(x)} ${c}?` : `${x.s} ${BENEG(x)[0]} ${c}.`}`,
      `${cap(c)} isn't a verb: be, no do. ${q ? `${cap(BE(x))} ${low(x)} ${c}?` : `${x.s} ${BENEG(x)[0]} ${c}.`}`);
  },
  pick: (pool) => {
    const x = pick(pool), c = pick(COMPS);
    if (x.s === "I") return null;
    const o = [`${cap(BE(x))} ${low(x)} ${c}?`, `${cap(DO(x))} ${low(x)} ${c}?`, `${cap(DO(x))} ${low(x)} ${BE(x)} ${c}?`];
    return ex("PICK", "Which sentence is correct?", o, [o[0]], "Con be no hay do: se da la vuelta.", "With be there's no do: swap them round.");
  },
  order: (pool) => {
    const x = pick(pool), c = pick(COMPS);
    if (x.s === "I") return null;
    const a = `${cap(BE(x))} ${low(x)} ${c}?`;
    return ex("ORDER", "Put the words in order.", a.split(" "), [a], "Pregunta con be: be + sujeto + el resto.", "A question with be: be + subject + the rest.");
  },
  rewrite: (pool) => {
    const x = pick(pool), c = pick(COMPS);
    if (x.s === "I" || x.note) return null;
    const q = rnd() < 0.5;
    const answers = q ? [`${cap(BE(x))} ${low(x)} ${c}?`] : BENEG(x).map((n) => `${x.s} ${n} ${c}.`);
    return ex("REWRITE", `${x.s} ${BE(x)} ${c}. (Make it ${q ? "a question" : "negative"}.)`, null, answers,
      `Con be: ${q ? "se da la vuelta" : "se añade not"}. ${answers[0]}`, `With be: ${q ? "swap them round" : "add not"}. ${answers[0]}`);
  },
  beOrDo: (pool) => {
    const x = pick(pool);
    if (x.s === "I") return null;
    const verb = rnd() < 0.5;
    const v = pick(["like pizza", "live near here", "work at night", "speak French", "play the guitar", "drink coffee"]);
    const c = pick(COMPS);
    const be = cap(BE(x)), d = cap(DO(x));
    const s = verb ? `___ ${low(x)} ${v}?` : `___ ${low(x)} ${c}?`;
    const right = verb ? d : be;
    return ex("CHOICE", s, [right, verb ? be : d, x.num === "s" ? (verb ? "Do" : "Are") : verb ? "Does" : "Is"], [right],
      verb ? `${v.split(" ")[0]} es un verbo normal: ${d}.` : `${cap(c)} no es un verbo: ${be}.`,
      verb ? `${v.split(" ")[0]} is a normal verb: ${d}.` : `${cap(c)} isn't a verb: ${be}.`);
  },
  tricky: () => {
    const x = pick(TRICKY), c = pick(COMPS);
    return ex("CHOICE", `${x.s} ___ ${c}.`, others(BE(x), ["is", "are", "am"]), [BE(x)], `${who(x)}: ${BE(x)}.`, `${whoEn(x)}: ${BE(x)}.`);
  },
};

// ================= PAST SIMPLE =================
const pp = (pool) => [pick(pool), pick(VERBS), pick(TIMES)];
const PG = {
  pos: (pool) => {
    const [x, v, t] = pp(pool);
    if (v.base === v.past) return null;
    const wrongs = [v.base, v.irr ? fakePast(v) : ING(v.base)];
    return ex("CHOICE", `${x.s} ___ ${v.rest} ${t}.`, [v.past, ...wrongs], [v.past],
      v.irr ? `Pasado irregular: ${v.base} → ${v.past}. En afirmativa no va did.` : `Pasado regular: ${v.base} + -ed = ${v.past}. En afirmativa no va did.`,
      v.irr ? `Irregular past: ${v.base} → ${v.past}. Positive sentences have no did.` : `Regular past: ${v.base} + -ed = ${v.past}. Positive sentences have no did.`);
  },
  typePos: (pool) => {
    const [x, v, t] = pp(pool);
    return ex("TYPE", `${x.s} ___ (${v.base}) ${v.rest} ${t}.`, null, [v.past], `Pasado de ${v.base}: ${v.past}.`, `Past of ${v.base}: ${v.past}.`);
  },
  neg: (pool) => {
    const [x, v, t] = pp(pool);
    return ex("CHOICE", `${x.s} ___ ${v.base} ${v.rest} ${t}.`, ["didn't", x.num === "s" ? "doesn't" : "don't", WAS(x) + "n't"], ["didn't"],
      `Pasado (${t}) con un verbo normal: didn't + ${v.base}.`, `Past (${t}) with a normal verb: didn't + ${v.base}.`);
  },
  typeNeg: (pool) => {
    const [x, v, t] = pp(pool);
    return ex("TYPE", `${x.s} ___ (not / ${v.base}) ${v.rest} ${t}.`, null, [`didn't ${v.base}`, `did not ${v.base}`],
      `Negativa en pasado: didn't + verbo base (${v.base}, no ${v.past}).`, `Past negative: didn't + base verb (${v.base}, not ${v.past}).`);
  },
  q: (pool) => {
    const [x, v, t] = pp(pool);
    return ex("CHOICE", `___ ${low(x)} ${v.base} ${v.rest} ${t}?`, ["Did", cap(DO(x)), cap(WAS(x))], ["Did"],
      `Pregunta en pasado (${t}): Did + sujeto + verbo base.`, `Past question (${t}): Did + subject + base verb.`);
  },
  typeQ: (pool) => {
    const [x, v, t] = pp(pool);
    return ex("TYPE", `___ ${low(x)} ___ (${v.base}) ${v.rest} ${t}?`, null, [`Did / ${v.base}`],
      `Did + sujeto + ${v.base} (el pasado ya está en did).`, `Did + subject + ${v.base} (the past is already in did).`);
  },
  afterDid: (pool) => {
    const [x, v, t] = pp(pool);
    if (v.base === v.past) return null;
    const q = rnd() < 0.5;
    const s = q ? `Did ${low(x)} ___ ${v.rest} ${t}?` : `${x.s} didn't ___ ${v.rest} ${t}.`;
    return ex("CHOICE", s, [v.base, v.past, ING(v.base)], [v.base],
      `Después de ${q ? "did" : "didn't"}, verbo base: ${v.base}, no ${v.past}.`, `After ${q ? "did" : "didn't"}, the base verb: ${v.base}, not ${v.past}.`);
  },
  errPast: (pool) => {
    const [x, v, t] = pp(pool);
    const w = v.past.split(" ")[0];
    if (v.base === v.past) return null;
    const q = rnd() < 0.5;
    const s = q ? `Did ${low(x)} ${v.past} ${v.rest} ${t}?` : `${x.s} didn't ${v.past} ${v.rest} ${t}.`;
    if (!once(s, w)) return null;
    return ex("ERROR", s, null, [w], `Después de ${q ? "did" : "didn't"} va el verbo base: ${v.base}.`, `After ${q ? "did" : "didn't"} use the base verb: ${v.base}.`);
  },
  errFake: (pool) => {
    const [x, v, t] = pp(pool);
    if (!v.irr || v.base === v.past || v.base === "see") return null;
    const w = fakePast(v);
    return ex("ERROR", `${x.s} ${w} ${v.base.split(" ").slice(1).join(" ")} ${v.rest} ${t}.`.replace(/\s+/g, " "), null, [w],
      `${v.base.split(" ")[0]} es irregular: ${v.past}.`, `${v.base.split(" ")[0]} is irregular: ${v.past}.`);
  },
  was: (pool) => {
    const x = pick(pool), c = pick(PAST_COMPS), t = pick(TIMES);
    return ex("CHOICE", `${x.s} ___ ${c} ${t}.`, [WAS(x), WAS(x) === "was" ? "were" : "was", "did"], [WAS(x)],
      `${cap(c)} no es un verbo: pasado de be. ${who(x)}: ${WAS(x)}.`, `${cap(c)} isn't a verb: past of be. ${whoEn(x)}: ${WAS(x)}.`);
  },
  wasQ: (pool) => {
    const x = pick(pool), c = pick(PAST_COMPS), t = pick(TIMES);
    const w = cap(WAS(x));
    return ex("CHOICE", `___ ${low(x)} ${c} ${t}?`, [w, "Did", w === "Was" ? "Were" : "Was"], [w],
      `Con be no hay did: ${w} ${low(x)}...?`, `With be there's no did: ${w} ${low(x)}...?`);
  },
  errDidBe: (pool) => {
    const x = pick(pool), c = pick(PAST_COMPS), t = pick(TIMES);
    return ex("ERROR", `Did ${low(x)} ${WAS(x)} ${c} ${t}?`, null, ["Did"], `Con be no hay did: ${cap(WAS(x))} ${low(x)} ${c}?`, `With be there's no did: ${cap(WAS(x))} ${low(x)} ${c}?`);
  },
  short: (pool) => {
    const [x, v, t] = pp(pool);
    const ans = x.s === "You" ? "I" : x.s === "I" ? "you" : x.pron.includes("/") ? "they" : x.pron;
    const yes = rnd() < 0.5;
    return ex("TYPE", `— Did ${low(x)} ${v.base} ${v.rest} ${t}? — ${yes ? "Yes" : "No"}, ${ans} ___.`, null, yes ? ["did"] : ["didn't", "did not"],
      `Respuesta corta a Did...?: ${yes ? "Yes, ... did" : "No, ... didn't"}.`, `Short answer to Did...?: ${yes ? "Yes, ... did" : "No, ... didn't"}.`);
  },
  wh: (pool) => {
    const x = pick(pool);
    const [w, base, rest] = pick([["Where", "go", " last summer"], ["What", "buy", " yesterday"], ["When", "arrive", ""],
      ["Why", "leave", " so early"], ["Who", "meet", " at the party"], ["What", "eat", " for dinner"], ["How", "get", " home last night"],
      ["What time", "get up", " yesterday"], ["Where", "sleep", " last night"], ["What", "say", " to you"]]);
    return ex("TYPE", `${w} ___ ${low(x)} ___ (${base})${rest}?`, null, [`did / ${base}`],
      `${w} + did + sujeto + ${base} (verbo base).`, `${w} + did + subject + ${base} (base verb).`);
  },
  pick: (pool) => {
    const [x, v, t] = pp(pool);
    if (v.base === v.past) return null;
    const o = [`Did ${low(x)} ${v.base} ${v.rest} ${t}?`, `Did ${low(x)} ${v.past} ${v.rest} ${t}?`, `${cap(DO(x))} ${low(x)} ${v.past} ${v.rest} ${t}?`];
    return ex("PICK", "Which sentence is correct?", o, [o[0]], `Did + verbo base: ${v.base}.`, `Did + base verb: ${v.base}.`);
  },
  order: (pool) => {
    const [x, v, t] = pp(pool);
    if ((v.rest + " " + t).split(" ").length > 4) return null;
    const neg = rnd() < 0.5;
    const a = neg ? `${x.s} didn't ${v.base} ${v.rest} ${t}.` : `Did ${low(x)} ${v.base} ${v.rest} ${t}?`;
    return ex("ORDER", "Put the words in order.", a.split(" "), [a], neg ? "Sujeto + didn't + verbo base." : "Did + sujeto + verbo base.", neg ? "Subject + didn't + base verb." : "Did + subject + base verb.");
  },
  rewriteNeg: (pool) => {
    const [x, v, t] = pp(pool);
    return ex("REWRITE", `${x.s} ${v.past} ${v.rest} ${t}. (Make it negative.)`, null,
      [`${x.s} didn't ${v.base} ${v.rest} ${t}.`, `${x.s} did not ${v.base} ${v.rest} ${t}.`],
      `Negativa: didn't + ${v.base} (${v.past} vuelve a ${v.base}).`, `Negative: didn't + ${v.base} (${v.past} goes back to ${v.base}).`);
  },
  rewriteQ: (pool) => {
    const [x, v, t] = pp(pool);
    if (x.s === "I" || x.s === "We") return null;
    return ex("REWRITE", `${x.s} ${v.past} ${v.rest} ${t}. (Make it a question.)`, null, [`Did ${low(x)} ${v.base} ${v.rest} ${t}?`],
      `Pregunta: Did + sujeto + ${v.base}.`, `Question: Did + subject + ${v.base}.`);
  },
};

// ================= QUESTIONS =================
// Plantillas: [palabra Wh-, clase de auxiliar, resto con {v} para el verbo]
const QT = [
  ["Where", "do", "live"], ["What time", "do", "get up"], ["How", "do", "go to work"], ["What", "do", "eat for breakfast"],
  ["What kind of music", "do", "like"], ["Why", "do", "study English"], ["How often", "do", "go to the gym"],
  ["Where", "be", "from"], ["How old", "be", ""], ["Why", "be", "so tired"], ["Where", "be", "now"], ["How", "be", "today"],
  ["What", "ing", "doing"], ["Why", "ing", "crying"], ["Who", "ing", "talking to"], ["Where", "ing", "going"], ["What", "ing", "reading"],
  ["Where", "did", "go last summer"], ["What", "did", "buy yesterday"], ["When", "did", "arrive yesterday"], ["Who", "did", "meet at the party last night"],
  ["Why", "did", "leave so early yesterday"], ["What", "did", "do last weekend"],
  ["Where", "was", "yesterday"], ["Why", "was", "late this morning"], ["How", "was", "the party"],
  ["How long", "have", "lived here"], ["Where", "have", "been"], ["What", "have", "done"],
];
const aux = (kind, x) =>
  kind === "do" ? DO(x) : kind === "be" || kind === "ing" ? BE(x) : kind === "did" ? "did" : kind === "was" ? WAS(x) : HAVE(x);
const auxPool = (kind, x) =>
  kind === "do" ? [DO(x), BE(x), x.num === "s" ? "do" : "does"]
  : kind === "be" ? [BE(x), DO(x), x.num === "s" ? "are" : "is"]
  : kind === "ing" ? [BE(x), DO(x), x.num === "s" ? "are" : "is"]
  : kind === "did" ? ["did", DO(x), WAS(x)]
  : kind === "was" ? [WAS(x), "did", WAS(x) === "was" ? "were" : "was"]
  : [HAVE(x), DO(x), x.num === "s" ? "have" : "has"];
const why = (kind) =>
  ({ do: ["verbo normal en presente: do / does", "a normal verb in the present: do / does"],
     be: ["sin otro verbo (adjetivo, lugar, edad): be", "no other verb (adjective, place, age): be"],
     ing: ["verbo en -ing (ahora): am / is / are", "an -ing verb (now): am / is / are"],
     did: ["pasado con un verbo normal: did", "past with a normal verb: did"],
     was: ["pasado sin otro verbo: was / were", "past with no other verb: was / were"],
     have: ["participio (lived, been, done): present perfect con have / has", "a past participle (lived, been, done): present perfect with have / has"] })[kind];
const qSubj = (pool) => {
  for (;;) {
    const x = pick(pool);
    if (x.s !== "I") return x;
  }
};
const QG = {
  choice: (pool) => {
    const [w, kind, rest] = pick(QT);
    const x = qSubj(pool);
    if (kind === "was" && rest === "the party") return null;
    const subj = kind === "was" && rest.startsWith("the") ? "" : low(x);
    const right = aux(kind, x);
    const opts = auxPool(kind, x);
    if (opts.length < 3) opts.push(kind === "do" ? "are" : "do");
    const s = `${w} ___ ${subj} ${rest}?`.replace(/\s+/g, " ").replace(" ?", "?");
    const [es, en] = why(kind);
    return ex("CHOICE", s, [right, ...opts.filter((o) => o !== right).slice(0, 2)], [right], `${cap(es)}. ${who(x)}.`, `${cap(en)}. ${whoEn(x)}.`);
  },
  order: (pool) => {
    const [w, kind, rest] = pick(QT);
    const x = qSubj(pool);
    if (kind === "was" && rest === "the party") return null;
    const a = `${w} ${aux(kind, x)} ${low(x)} ${rest}?`.replace(/\s+/g, " ").replace(" ?", "?");
    const [es, en] = why(kind);
    return ex("ORDER", "Put the words in order.", a.split(" "), [a], `Palabra Wh- + auxiliar + sujeto + verbo (${es}).`, `Wh- word + helper verb + subject + verb (${en}).`);
  },
  errAux: (pool) => {
    const [w, kind, rest] = pick(QT.filter((q) => q[1] !== "was" || q[2] !== "the party"));
    const x = qSubj(pool);
    const wrong = auxPool(kind, x).find((o) => o !== aux(kind, x));
    if (!wrong) return null;
    const s = `${w} ${wrong} ${low(x)} ${rest}?`.replace(/\s+/g, " ").replace(" ?", "?");
    if (!once(s, wrong)) return null;
    const [es, en] = why(kind);
    return ex("ERROR", s, null, [wrong], `Aquí va ${aux(kind, x)}: ${es}. ${who(x)}.`, `It should be ${aux(kind, x)}: ${en}. ${whoEn(x)}.`);
  },
  type: (pool) => {
    const x = qSubj(pool);
    const [w, base, rest, kind] = pick([["Where", "live", "", "do"], ["What", "eat", " for lunch", "do"], ["How", "get", " to school", "do"],
      ["Where", "go", " yesterday", "did"], ["What", "buy", " last week", "did"], ["When", "arrive", "", "did"],
      ["What", "watch", " right now", "ing"], ["Where", "go", " now", "ing"], ["Why", "laugh", " now", "ing"]]);
    const a = kind === "did" ? `did / ${base}` : kind === "ing" ? `${BE(x)} / ${ING(base)}` : `${DO(x)} / ${base}`;
    return ex("TYPE", `${w} ___ ${low(x)} ___ (${base})${rest}?`, null, [a], `${w} + ${a.replace(" / ", " + sujeto + ")}.`, `${w} + ${a.replace(" / ", " + subject + ")}.`);
  },
  rewrite: (pool) => {
    const x = qSubj(pool);
    if (x.s === "You" || x.s === "We" || x.note) return null;
    const [stmt, w, ask] = pick([
      [`${x.num === "s" ? "lives" : "live"} in Paris`, "Where", `${DO(x)} ${low(x)} live`],
      [`${x.num === "s" ? "gets" : "get"} up at seven`, "What time", `${DO(x)} ${low(x)} get up`],
      [`${x.num === "s" ? "works" : "work"} in a bank`, "Where", `${DO(x)} ${low(x)} work`],
      ["went to Rome last summer", "Where", `did ${low(x)} go last summer`],
      ["bought a new car", "What", `did ${low(x)} buy`],
      [`${BE(x)} from Mexico`, "Where", `${BE(x)} ${low(x)} from`],
      [`${BE(x)} reading a book`, "What", `${BE(x)} ${low(x)} reading`],
    ]);
    return ex("REWRITE", `${x.s} ${stmt}. (Ask with ${w}.)`, null, [`${w} ${ask}?`], `${w} + auxiliar + sujeto + verbo.`, `${w} + helper verb + subject + verb.`);
  },
  subject: () => {
    const [q, right, wrongs, es, en] = pick([
      ["Who ___ next door?", "lives", ["does live", "do live"], "Who es el sujeto: sin does.", "Who is the subject: no does."],
      ["Who ___ this song?", "wrote", ["did write", "did wrote"], "Who es el sujeto: pasado sin did.", "Who is the subject: past with no did."],
      ["What ___ at the party?", "happened", ["did happen", "did it happen"], "What es el sujeto: sin did.", "What is the subject: no did."],
      ["Who ___ the window?", "broke", ["did break", "does break"], "Who es el sujeto: sin did.", "Who is the subject: no did."],
      ["Who ___ you call last night?", "did", ["called", "do"], "You es el sujeto; who recibe la llamada: did.", "You is the subject; who receives the call: did."],
      ["Which team ___ the match?", "won", ["did win", "did won"], "Which team es el sujeto: sin did.", "Which team is the subject: no did."],
      ["What ___ you happy?", "makes", ["does make", "do make"], "What es el sujeto: sin does.", "What is the subject: no does."],
      ["How many people ___ to the party?", "came", ["did come", "did came"], "How many people es el sujeto: sin did.", "How many people is the subject: no did."],
      ["Who ___ you see at the cinema?", "did", ["saw", "does"], "You es el sujeto: Who did you see?", "You is the subject: Who did you see?"],
      ["Who ___ you English?", "teaches", ["does teach", "do teach"], "Who es el sujeto: sin does.", "Who is the subject: no does."],
      ["What ___ she want?", "does", ["wants", "do"], "She es el sujeto: What does she want?", "She is the subject: What does she want?"],
      ["Who ___ the phone?", "answered", ["did answer", "did answered"], "Who es el sujeto: sin did.", "Who is the subject: no did."],
    ]);
    return ex("CHOICE", q, [right, ...wrongs], [right], es, en);
  },
  indirect: (pool) => {
    const x = qSubj(pool);
    const [lead, w, v3, vb, rest] = pick([["Do you know", "where", "lives", "live", ""], ["Can you tell me", "what time", "starts", "start", ""],
      ["I wonder", "why", "is", "", "so tired"], ["Do you know", "what", "wants", "want", ""], ["Can you tell me", "where", "works", "work", ""]]);
    if (!vb) {
      const o = [`${w} ${low(x)} ${BE(x)} ${rest}`, `${w} ${BE(x)} ${low(x)} ${rest}`, `${w} ${DO(x)} ${low(x)} ${rest}`];
      return ex("CHOICE", `${lead} ___${lead.startsWith("I") ? "." : "?"}`, o, [o[0]], "Dentro de otra frase el orden es normal (sujeto + verbo).", "Inside another sentence the order is normal (subject + verb).");
    }
    if (w === "what time") {
      const o = ["what time the film starts", "what time does the film start", "what time starts the film"];
      return ex("CHOICE", `${lead} ___?`, o, [o[0]], "Dentro de otra pregunta: orden normal y sin does.", "Inside another question: normal order and no does.");
    }
    const verb = x.num === "s" ? v3 : vb;
    const o = [`${w} ${low(x)} ${verb}`, `${w} ${DO(x)} ${low(x)} ${vb}`, `${w} ${verb} ${low(x)}`];
    return ex("CHOICE", `${lead} ___?`, o, [o[0]], "Dentro de otra pregunta: orden normal y sin do/does.", "Inside another question: normal order and no do/does.");
  },
  prep: () => {
    const [q, right, wrongs] = pick([["Who are you talking ___?", "to", ["at", "on"]], ["Where are you ___?", "from", ["of", "to"]],
      ["What are you looking ___?", "for", ["to", "on"]], ["Who did you go ___?", "with", ["at", "of"]],
      ["What are you thinking ___?", "about", ["on", "in"]], ["Who is this present ___?", "for", ["at", "on"]],
      ["What are you afraid ___?", "of", ["from", "at"]], ["Who are you waiting ___?", "for", ["to", "at"]]]);
    return ex("CHOICE", q, [right, ...wrongs], [right], "La preposición va al final de la pregunta.", "The preposition goes at the end of the question.");
  },
  word: () => {
    const [q, right, wrongs, es] = pick([["___ bag is this?", "Whose", ["Who", "Who's"], "De quién = whose"],
      ["___ do you go to the gym? — Twice a week.", "How often", ["How long", "How many"], "Frecuencia = how often"],
      ["___ have you lived here? — For two years.", "How long", ["How often", "How much"], "Duración = how long"],
      ["___ brothers have you got?", "How many", ["How much", "How often"], "Contable = how many"],
      ["___ money do you need?", "How much", ["How many", "How often"], "Incontable = how much"],
      ["___ is your sister? — She's 18.", "How old", ["How long", "How many"], "Edad = how old"],
      ["___ one do you want, the red or the blue?", "Which", ["What", "Who"], "Elegir entre pocas = which"],
      ["___ did you call? — My mum.", "Who", ["Whose", "Which"], "Persona = who"]]);
    return ex("CHOICE", q, [right, ...wrongs], [right], `${es}.`, `${es.replace("De quién", "Of who").replace("Frecuencia", "Frequency").replace("Duración", "Duration").replace("Contable", "Countable").replace("Incontable", "Uncountable").replace("Edad", "Age").replace("Elegir entre pocas", "Choosing between a few").replace("Persona", "Person")}.`);
  },
};

// ---------- recetas ----------
const RECIPES = {
  "to-be": {
    EASY: [["choice", EASY_SUBJ, 25], ["type", EASY_SUBJ, 20], ["neg", EASY_SUBJ, 15], ["q", EASY_SUBJ, 15], ["there", null, 15],
      ["errForm", EASY_SUBJ, 12], ["age", EASY_SUBJ, 8], ["pick", EASY_SUBJ, 10], ["order", EASY_SUBJ, 10], ["rewrite", EASY_SUBJ, 10]],
    MEDIUM: [["choice", NAMES, 15], ["neg", NAMES, 12], ["qType", NAMES, 12], ["thereQ", null, 14], ["thereNeg", null, 14],
      ["short", PEOPLE, 16], ["age", NAMES, 8], ["errDo", PEOPLE, 14], ["beOrDo", PEOPLE, 15], ["pick", NAMES, 10],
      ["order", NAMES, 10]],
    HARD: [["tricky", null, 20], ["beOrDo", [...PEOPLE, ...TRICKY], 25], ["errDo", [...PEOPLE, ...TRICKY], 18],
      ["errForm", [...NAMES, ...TRICKY], 15], ["there", null, 12], ["thereQ", null, 10], ["short", [...PEOPLE, ...TRICKY], 15],
      ["rewrite", NAMES, 12], ["pick", [...NAMES, ...TRICKY], 13]],
  },
  "past-simple-did": {
    EASY: [["pos", EASY_PEOPLE, 25], ["typePos", EASY_PEOPLE, 20], ["neg", EASY_PEOPLE, 15], ["typeNeg", EASY_PEOPLE, 15], ["q", EASY_PEOPLE, 15],
      ["afterDid", EASY_PEOPLE, 15], ["was", EASY_PEOPLE, 10], ["errPast", EASY_PEOPLE, 10], ["order", EASY_PEOPLE, 7], ["pick", EASY_PEOPLE, 8]],
    MEDIUM: [["pos", NAMES, 12], ["typePos", NAMES, 15], ["typeQ", PEOPLE, 15], ["short", PEOPLE, 14], ["wasQ", PEOPLE, 14],
      ["errFake", PEOPLE, 14], ["errPast", NAMES, 12], ["wh", PEOPLE, 16], ["rewriteNeg", NAMES, 10], ["rewriteQ", NAMES, 10],
      ["order", NAMES, 8]],
    HARD: [["errDidBe", PEOPLE, 14], ["was", [...NAMES, ...TRICKY], 16], ["wasQ", [...NAMES, ...TRICKY], 12], ["errFake", [...NAMES, ...TRICKY], 16],
      ["afterDid", [...NAMES, ...TRICKY], 14], ["typeNeg", [...NAMES, ...TRICKY], 14], ["wh", PEOPLE, 14], ["typePos", TRICKY, 12],
      ["pick", [...NAMES, ...TRICKY], 12], ["rewriteQ", [...NAMES, ...TRICKY], 8], ["rewriteNeg", TRICKY, 8]],
  },
  questions: {
    EASY: [["choice", EASY_PEOPLE, 46], ["order", EASY_PEOPLE, 32], ["errAux", EASY_PEOPLE, 22], ["type", EASY_PEOPLE, 22], ["word", null, 3],
      ["prep", null, 3], ["rewrite", EASY_PEOPLE, 12]],
    MEDIUM: [["choice", NAMES, 40], ["order", NAMES, 34], ["errAux", NAMES, 22], ["type", NAMES, 25],
      ["rewrite", NAMES, 19]],
    HARD: [["subject", null, 6], ["indirect", PEOPLE, 34], ["choice", [...NAMES, ...TRICKY], 35], ["order", [...NAMES, ...TRICKY], 30],
      ["errAux", [...NAMES, ...TRICKY], 25], ["type", [...NAMES, ...TRICKY], 10]],
  },
};
const GEN = { "to-be": BEG, "past-simple-did": PG, questions: QG };

// ---------- montar ----------
const raw = fs.readFileSync(file, "utf8");
const topics = JSON.parse(raw);
const review = [];
let out = raw;
for (const slug of Object.keys(RECIPES)) {
  const topic = topics.find((t) => t.slug === slug);
  const hand = topic.exercises.slice(0, HAND);
  const keys = new Set(hand.map((e) => e.type + e.sentence + (e.options || []).join()));
  const all = [...hand];
  for (const level of ["EASY", "MEDIUM", "HARD"]) {
    const have = hand.filter((e) => e.level === level).length;
    const recipe = RECIPES[slug][level];
    const total = recipe.reduce((n, r) => n + r[2], 0);
    for (const [name, pool, count] of recipe) {
      // El reparto se ajusta para llegar justo a 200 con los escritos a mano.
      const want = Math.round((count * (PER_LEVEL - have)) / total);
      let made = 0, tries = 0;
      while (made < want) {
        if (++tries > 20000) throw new Error(`${slug} ${level}: no more ${name}`);
        const e = GEN[slug][name](pool);
        if (!e) continue;
        const key = e.type + e.sentence + (e.options || []).join();
        if (keys.has(key)) continue;
        keys.add(key);
        all.push({ type: e.type, level, sentence: e.sentence, ...(e.options ? { options: e.options } : {}), answers: e.answers, explanation: e.explanation, explanationEn: e.explanationEn });
        review.push(`${slug} ${level} ${e.type} | ${e.sentence} | ${(e.options || []).join(" / ")} => ${e.answers.join(" ; ")}`);
        made++;
      }
    }
    // Lo que falte por redondeos, con el primer tipo de la receta.
    while (all.filter((e) => e.level === level).length < PER_LEVEL) {
      const e = GEN[slug][recipe[0][0]](recipe[0][1]);
      if (!e) continue;
      const key = e.type + e.sentence + (e.options || []).join();
      if (keys.has(key)) continue;
      keys.add(key);
      all.push({ type: e.type, level, sentence: e.sentence, ...(e.options ? { options: e.options } : {}), answers: e.answers, explanation: e.explanation, explanationEn: e.explanationEn });
    }
    while (all.filter((e) => e.level === level).length > PER_LEVEL) {
      all.splice(all.map((e) => e.level).lastIndexOf(level), 1);
    }
  }
  const count = {};
  all.forEach((e) => (count[e.level] = (count[e.level] || 0) + 1));
  console.log(slug, count);
  const start = out.indexOf('"exercises": [', out.indexOf(`"slug": "${slug}"`));
  const end = out.indexOf("\n    ]\n  }", start);
  const body = JSON.stringify(all, null, 2)
    .replace(/"(options|answers)": \[\n\s+([\s\S]*?)\n\s+\]/g, (m, k, b) => `"${k}": [${b.split(/,\n\s+/).join(", ")}]`)
    .split("\n").map((l, i) => (i === 0 ? l : "    " + l)).join("\n");
  out = out.slice(0, start) + '"exercises": ' + body + out.slice(end + 6);
}
JSON.parse(out);
fs.writeFileSync(file, out);
if (process.argv[3]) fs.writeFileSync(process.argv[3], review.join("\n"));
