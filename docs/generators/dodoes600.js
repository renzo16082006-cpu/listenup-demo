// Añade ejercicios generados al tema "do-does" hasta 200 por nivel (los 30 escritos a mano se quedan).
// Uso: node dodoes600.js <ruta a topics.json>
const fs = require("fs");
const file = process.argv[2];
const PER_LEVEL = 200;

// ---------- azar con semilla (mismo resultado cada vez) ----------
let seed = 20261124;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// ---------- datos ----------
const sub = (s, pron, o = {}) => ({ s, pron, third: ["he", "she", "it", "sing"].includes(o.kind || pron), ...o });
const S3 = [
  sub("He", "he"), sub("She", "she"), sub("Tom", "he", { name: 1 }), sub("Laura", "she", { name: 1 }),
  sub("My brother", "he"), sub("My sister", "she"), sub("My mum", "she"), sub("My dad", "he"),
  sub("Our teacher", "she"), sub("My best friend", "he"), sub("Your cousin", "she"), sub("Mr Brown", "he", { name: 1 }),
  sub("Anna", "she", { name: 1 }), sub("Peter", "he", { name: 1 }), sub("My boss", "he"), sub("My grandma", "she"),
  sub("My uncle", "he"), sub("Your friend", "he"), sub("Her husband", "he"), sub("His wife", "she"),
];
const SP = [
  sub("I", "I"), sub("You", "you"), sub("We", "we"), sub("They", "they"), sub("My parents", "they"),
  sub("My friends", "they"), sub("Your sisters", "they"), sub("Our neighbours", "they"),
  sub("Tom and Laura", "they", { name: 1 }), sub("My grandparents", "they"), sub("My cousins", "they"),
  sub("Your parents", "they"),
];
const EASY3 = S3.slice(0, 8);
const EASYP = SP.slice(0, 7);
// Sujetos difíciles (HARD): singulares que no lo parecen y plurales sin -s.
const T3 = [
  sub("Everybody", "he/she", { kind: "sing", tricky: "every" }), sub("Everyone in my class", "he/she", { kind: "sing", tricky: "every" }),
  sub("Each student", "he/she", { kind: "sing", tricky: "each" }), sub("Somebody in my family", "he/she", { kind: "sing", tricky: "some" }),
];
const TP = [
  sub("People", "they", { tricky: "people" }), sub("Most people", "they", { tricky: "people" }),
  sub("The police", "they", { tricky: "police" }), sub("My brother and I", "we", { tricky: "and" }),
  sub("You and your sister", "you", { tricky: "and" }), sub("Tom and his wife", "they", { name: 1, tricky: "and" }),
];
const verb = (base, s, rest, ing) => ({ base, s, rest, ing });
const VERBS = [
  verb("play", "plays", "tennis on Saturdays", "playing tennis"), verb("live", "lives", "near the station"),
  verb("work", "works", "in a hospital", "working"), verb("watch", "watches", "TV after dinner", "watching TV"),
  verb("go", "goes", "to the gym on Mondays", "going to the gym"), verb("study", "studies", "English at night", "studying"),
  verb("have", "has", "a big dog"), verb("like", "likes", "spicy food"), verb("speak", "speaks", "Italian"),
  verb("drink", "drinks", "coffee in the morning", "drinking coffee"), verb("eat", "eats", "meat", "eating"),
  verb("get up", "gets up", "early at weekends"), verb("read", "reads", "the news online", "reading"),
  verb("do", "does", "the shopping on Fridays", "doing the shopping"), verb("wash", "washes", "the car on Sundays", "washing the car"),
  verb("drive", "drives", "to work", "driving"), verb("walk", "walks", "to work"), verb("finish", "finishes", "work at six"),
  verb("teach", "teaches", "maths"), verb("cook", "cooks", "dinner every day", "cooking dinner"),
  verb("listen", "listens", "to the radio in the car", "listening to music"), verb("know", "knows", "the answer"),
  verb("need", "needs", "a new laptop"), verb("want", "wants", "a cat"), verb("understand", "understands", "French"),
  verb("take", "takes", "the bus to work"), verb("sing", "sings", "in a band", "singing"), verb("wear", "wears", "glasses"),
  verb("use", "uses", "social media"), verb("go out", "goes out", "on Friday nights"), verb("do", "does", "yoga", "doing yoga"),
  verb("fly", "flies", "to London for work"), verb("buy", "buys", "bread every morning"), verb("enjoy", "enjoys", "cooking"),
  verb("smoke", "smokes", ""), verb("earn", "earns", "a lot of money"), verb("hate", "hates", "Mondays"),
  verb("ride", "rides", "a motorbike"), verb("love", "loves", "horror films"), verb("go", "goes", "to bed late"),
  verb("spend", "spends", "a lot of money on clothes"), verb("send", "sends", "a lot of messages", "sending a message"),
  verb("miss", "misses", "the bus a lot"), verb("remember", "remembers", "people's names"), verb("sleep", "sleeps", "a lot", "sleeping"),
];
// Cosas (= it) y cosas en plural (= they), con su verbo.
const THINGS = [
  [sub("The shop", "it"), verb("open", "opens", "at nine")], [sub("The train", "it"), verb("leave", "leaves", "at half past seven")],
  [sub("This bus", "it"), verb("go", "goes", "to the city centre")], [sub("The film", "it"), verb("start", "starts", "at eight")],
  [sub("Your phone", "it"), verb("take", "takes", "good photos")], [sub("The dog", "it"), verb("bark", "barks", "at night")],
  [sub("My cat", "it"), verb("sleep", "sleeps", "on my bed")], [sub("It", "it"), verb("rain", "rains", "a lot here")],
  [sub("The lesson", "it"), verb("finish", "finishes", "at two")], [sub("The museum", "it"), verb("close", "closes", "on Mondays")],
  [sub("This shop", "it"), verb("sell", "sells", "fresh bread")], [sub("Your car", "it"), verb("use", "uses", "a lot of petrol")],
  [sub("The shops", "they"), verb("open", "opens", "at ten")], [sub("The buses", "they"), verb("run", "runs", "at night")],
  [sub("Cats", "they"), verb("sleep", "sleeps", "a lot")], [sub("These shoes", "they"), verb("cost", "costs", "a lot")],
];
const COMPS = ["tired", "hungry", "at home", "late", "busy today", "from Italy", "ready", "happy", "at work", "angry",
  "cold", "OK", "asleep", "in the kitchen", "on holiday", "sick today", "afraid of dogs", "good at maths",
  "interested in art", "married"];
const CANS = ["swim", "drive", "speak Chinese", "cook", "play the piano", "ride a horse", "dance", "ski"];
const DO_RESTS = ["the shopping", "any sport", "yoga", "the cooking", "the washing-up", "a lot of homework", "karate", "the cleaning"];
const WH = [
  ["Where", "live", "lives", ""], ["Where", "work", "works", ""], ["What time", "get up", "gets up", ""],
  ["What time", "finish", "finishes", " work"], ["How", "go", "goes", " to work"], ["What", "eat", "eats", " for breakfast"],
  ["Why", "get up", "gets up", " so early"], ["How often", "go", "goes", " to the gym"], ["What kind of music", "like", "likes", ""],
  ["Which bus", "take", "takes", " to work"], ["When", "do", "does", " the shopping"], ["What", "want", "wants", " for dinner"],
  ["How much", "earn", "earns", ""], ["Who", "live", "lives", " with"], ["What sports", "play", "plays", ""],
  ["Which languages", "speak", "speaks", ""], ["How many hours", "sleep", "sleeps", ""], ["What", "do", "does", " at weekends"],
  ["What", "do", "does", " after work"], ["Where", "buy", "buys", " clothes"],
];
const WH_THINGS = [
  ["What time", sub("the train", "it"), "leave"], ["What time", sub("the shop", "it"), "open"], ["What", sub("this word", "it"), "mean"],
  ["Where", sub("this bus", "it"), "go"], ["When", sub("the museum", "it"), "close"], ["How much", sub("this jacket", "it"), "cost"],
  ["What time", sub("the shops", "they"), "close"], ["How much", sub("these shoes", "they"), "cost"],
];

// ---------- ayudas de frase ----------
const low = (x) => (x.s === "I" || x.name ? x.s : x.s[0].toLowerCase() + x.s.slice(1));
const sen = (...parts) => parts.filter(Boolean).join(" ");
const DO = (x) => (x.third ? "does" : "do");
const NEG = (x) => (x.third ? "doesn't" : "don't");
const NEGF = (x) => (x.third ? "does not" : "do not");
const BE = (x) => (x.s === "I" ? "am" : x.third ? "is" : "are");
const BENEG = (x) => (x.s === "I" ? ["'m not", "am not"] : x.third ? ["isn't", "is not"] : ["aren't", "are not"]);
const ing = (base) => {
  const [w, ...rest] = base.split(" ");
  const map = { get: "getting", run: "running", swim: "swimming", sit: "sitting", stop: "stopping", lie: "lying", die: "dying" };
  const f = map[w] || (w.endsWith("e") && w !== "be" && !w.endsWith("ee") ? w.slice(0, -1) + "ing" : w + "ing");
  return [f, ...rest].join(" ");
};
// Quién es el sujeto, para las explicaciones.
const whoEs = (x) =>
  x.tricky === "every" || x.tricky === "each" || x.tricky === "some" ? `${x.s} va como he/she (singular)`
  : x.tricky === "people" ? `${x.s} es plural (= they), aunque no lleve -s`
  : x.tricky === "police" ? "The police es plural (= they)"
  : x.tricky === "and" ? `${x.s} son dos personas (= ${x.pron})`
  : x.s.toLowerCase() === x.pron.toLowerCase() ? `El sujeto es ${x.pron}` : `${x.s} = ${x.pron}`;
const whoEn = (x) =>
  x.tricky === "every" || x.tricky === "each" || x.tricky === "some" ? `${x.s} works like he/she (singular)`
  : x.tricky === "people" ? `${x.s} is plural (= they), even without -s`
  : x.tricky === "police" ? "The police is plural (= they)"
  : x.tricky === "and" ? `${x.s} are two people (= ${x.pron})`
  : x.s.toLowerCase() === x.pron.toLowerCase() ? `The subject is ${x.pron}` : `${x.s} = ${x.pron}`;
const auxEs = (x) => (x.third ? "does / doesn't" : "do / don't");
const sEs = (v) => (v.s.endsWith("ies") ? `-ies (${v.s})` : v.s.split(" ")[0].endsWith("es") && !v.base.endsWith("e") ? `-es (${v.s})` : v.base === "have" ? `has` : `-s (${v.s})`);

// ¿El sujeto con este verbo? Algunos no pegan.
const fits = (x, v) => !(x.s === "I" && v.rest.includes("people's")) && !(x.tricky === "police" && !["work", "need", "want", "use", "drive", "know", "understand", "take", "speak"].includes(v.base));
const person = (pool) => {
  for (;;) {
    const x = pick(pool), v = pick(VERBS);
    if (fits(x, v)) return [x, v];
  }
};
const thing = () => pick(THINGS);

// ---------- tipos de ejercicio ----------
const out = [];
const ex = (type, sentence, options, answers, es, en) => ({ type, sentence, ...(options ? { options } : {}), answers, explanation: es, explanationEn: en });
const words = (s) => s.toLowerCase().replace(/[.,?!]/g, "").split(/\s+/);
const once = (s, w) => words(s).filter((x) => x === w.toLowerCase()).length === 1;

const G = {
  // Afirmativa: ¿-s o no?
  pos: (pool) => {
    const [x, v] = pool === "things" ? thing() : person(pool);
    const right = x.third ? v.s : v.base, wrong = x.third ? v.base : v.s;
    return ex("CHOICE", sen(x.s, "___", v.rest) + ".", [right, wrong, ing(v.base)], [right],
      x.third ? `Frase afirmativa: no lleva does. ${whoEs(x)}, así que el verbo lleva ${sEs(v)}.`
        : `Frase afirmativa: no lleva do. ${whoEs(x)}, así que el verbo va sin -s: ${v.base}.`,
      x.third ? `Positive sentence: no does. ${whoEn(x)}, so the verb takes ${sEs(v)}.`
        : `Positive sentence: no do. ${whoEn(x)}, so the verb has no -s: ${v.base}.`);
  },
  neg: (pool) => {
    const [x, v] = pool === "things" ? thing() : person(pool);
    const other = x.s === "I" ? "am not" : x.third ? "isn't" : "aren't";
    return ex("CHOICE", sen(x.s, "___", v.base, v.rest) + ".", [NEG(x), x.third ? "don't" : "doesn't", other], [NEG(x)],
      `${whoEs(x)}: ${NEG(x)} + verbo sin -s (${v.base}). ${cap(other)} no va con un verbo normal.`,
      `${whoEn(x)}: ${NEG(x)} + verb without -s (${v.base}). ${cap(other)} doesn't go with a normal verb.`);
  },
  q: (pool) => {
    const [x, v] = pool === "things" ? thing() : person(pool);
    const be = cap(BE(x));
    return ex("CHOICE", sen("___", low(x), v.base, v.rest) + "?", [cap(DO(x)), x.third ? "Do" : "Does", be], [cap(DO(x))],
      `${whoEs(x)}: ${cap(DO(x))} + sujeto + verbo. ${be} no vale porque ${v.base.split(" ")[0]} es un verbo normal.`,
      `${whoEn(x)}: ${cap(DO(x))} + subject + verb. ${be} doesn't work because ${v.base.split(" ")[0]} is a normal verb.`);
  },
  afterDoes: (pool) => {
    const [x, v] = pool === "things" ? thing() : person(pool);
    if (!x.third) return null;
    const neg = rnd() < 0.5;
    const s = neg ? sen(x.s, "doesn't", "___", v.rest) + "." : sen("Does", low(x), "___", v.rest) + "?";
    return ex("CHOICE", s, [v.base, v.s, ing(v.base)], [v.base],
      `Después de ${neg ? "doesn't" : "does"} el verbo va sin -s: la -s ya está en does. ${v.base}, no ${v.s}.`,
      `After ${neg ? "doesn't" : "does"} the verb has no -s: the -s is already in does. ${v.base}, not ${v.s}.`);
  },
  doDoes: (pool) => {
    const [x, v] = pool === "things" ? thing() : person(pool);
    return ex("TYPE", sen("___", low(x), v.base, v.rest) + "? (do / does)", null, [cap(DO(x))],
      `${whoEs(x)}: ${cap(DO(x))}.`, `${whoEn(x)}: ${cap(DO(x))}.`);
  },
  typeNeg: (pool) => {
    const [x, v] = pool === "things" ? thing() : person(pool);
    return ex("TYPE", sen(x.s, `___ (not / ${v.base})`, v.rest) + ".", null, [`${NEG(x)} ${v.base}`, `${NEGF(x)} ${v.base}`],
      `${whoEs(x)}: ${NEG(x)} + ${v.base} (sin -s).`, `${whoEn(x)}: ${NEG(x)} + ${v.base} (no -s).`);
  },
  typePos: (pool) => {
    const [x, v] = pool === "things" ? thing() : person(pool);
    const right = x.third ? v.s : v.base;
    return ex("TYPE", sen(x.s, `___ (${v.base})`, v.rest) + ".", null, [right],
      x.third ? `Afirmativa: sin does. ${whoEs(x)}, así que ${v.base} lleva ${sEs(v)}.` : `Afirmativa: sin do. ${whoEs(x)}: ${v.base}, sin -s.`,
      x.third ? `Positive: no does. ${whoEn(x)}, so ${v.base} takes ${sEs(v)}.` : `Positive: no do. ${whoEn(x)}: ${v.base}, no -s.`);
  },
  typeQ: (pool) => {
    const [x, v] = pool === "things" ? thing() : person(pool);
    return ex("TYPE", sen("___", low(x), `___ (${v.base})`, v.rest) + "?", null, [`${cap(DO(x))} / ${v.base}`],
      `Pregunta: ${whoEs(x)}, así que ${cap(DO(x))} + ${v.base}${x.third ? " (sin -s: la -s ya está en does)" : ""}.`,
      `Question: ${whoEn(x)}, so ${cap(DO(x))} + ${v.base}${x.third ? " (no -s: the -s is already in does)" : ""}.`);
  },
  errDont: (pool) => {
    const [x, v] = person(pool);
    if (!x.third) return null;
    const s = sen(x.s, "don't", v.base, v.rest) + ".";
    return ex("ERROR", s, null, ["don't"], `${whoEs(x)}: va doesn't. ${x.s} doesn't ${v.base}...`, `${whoEn(x)}: use doesn't. ${x.s} doesn't ${v.base}...`);
  },
  errDoesnt: (pool) => {
    const [x, v] = person(pool);
    if (x.third) return null;
    const s = sen(x.s, "doesn't", v.base, v.rest) + ".";
    return ex("ERROR", s, null, ["doesn't"], `${whoEs(x)}: va don't. ${x.s} don't ${v.base}...`, `${whoEn(x)}: use don't. ${x.s} don't ${v.base}...`);
  },
  errTwoS: (pool) => {
    const [x, v] = pool === "things" ? thing() : person(pool);
    if (!x.third) return null;
    const w = v.s.split(" ")[0];
    const q = rnd() < 0.5;
    const s = q ? sen("Does", low(x), v.s, v.rest) + "?" : sen(x.s, "doesn't", v.s, v.rest) + ".";
    if (!once(s, w)) return null;
    return ex("ERROR", s, null, [w], `Nunca dos -s: después de ${q ? "does" : "doesn't"} va ${v.base}, no ${v.s}.`,
      `Never two -s: after ${q ? "does" : "doesn't"} use ${v.base}, not ${v.s}.`);
  },
  errNoS: (pool) => {
    const [x, v] = pool === "things" ? thing() : person(pool);
    const w = (x.third ? v.base : v.s).split(" ")[0];
    const s = sen(x.s, x.third ? v.base : v.s, v.rest) + ".";
    if (!once(s, w)) return null;
    return ex("ERROR", s, null, [w],
      x.third ? `${whoEs(x)}: en afirmativa el verbo lleva -s. ${x.s} ${v.s}...` : `${whoEs(x)}: el verbo va sin -s. ${x.s} ${v.base}...`,
      x.third ? `${whoEn(x)}: in a positive sentence the verb takes -s. ${x.s} ${v.s}...` : `${whoEn(x)}: the verb has no -s. ${x.s} ${v.base}...`);
  },
  errDoWrong: (pool) => {
    const [x, v] = pool === "things" ? thing() : person(pool);
    const wrong = x.third ? "Do" : "Does";
    const s = sen(wrong, low(x), v.base, v.rest) + "?";
    return ex("ERROR", s, null, [wrong], `${whoEs(x)}: ${cap(DO(x))} ${low(x)} ${v.base}...?`, `${whoEn(x)}: ${cap(DO(x))} ${low(x)} ${v.base}...?`);
  },
  errBeVerb: (pool) => {
    const [x, v] = person(pool);
    if (x.s === "I") return null;
    const be = cap(BE(x));
    const s = sen(be, low(x), v.base, v.rest) + "?";
    return ex("ERROR", s, null, [be], `${v.base.split(" ")[0]} es un verbo normal: la pregunta va con ${DO(x)}. ${cap(DO(x))} ${low(x)} ${v.base}...?`,
      `${v.base.split(" ")[0]} is a normal verb: the question uses ${DO(x)}. ${cap(DO(x))} ${low(x)} ${v.base}...?`);
  },
  errDoComp: (pool) => {
    const [x] = person(pool);
    const c = pick(COMPS);
    const q = rnd() < 0.5 && x.s !== "I";
    const s = q ? sen(cap(DO(x)), low(x), c) + "?" : sen(x.s, NEG(x), c) + ".";
    const right = q ? `${cap(BE(x))} ${low(x)} ${c}?` : `${x.s} ${BENEG(x)[0].startsWith("'") ? "" : ""}${x.s === "I" ? "I'm not" : BENEG(x)[0]} ${c}.`.replace("I I'm", "I'm");
    return ex("ERROR", s, null, [q ? cap(DO(x)) : NEG(x)],
      `${cap(c)} no es un verbo: va con be (am / is / are), sin do. ${right}`,
      `${cap(c)} isn't a verb: it goes with be (am / is / are), no do. ${right}`);
  },
  errDoCan: (pool) => {
    const [x] = person(pool);
    if (x.s === "I") return null;
    const c = pick(CANS);
    const q = rnd() < 0.5;
    const w = q ? cap(DO(x)) : NEG(x);
    const s = q ? sen(w, low(x), "can", c) + "?" : sen(x.s, w, "can", c) + ".";
    return ex("ERROR", s, null, [w], `Can no usa do: ${q ? `Can ${low(x)} ${c}?` : `${x.s} can't ${c}.`}`,
      `Can doesn't use do: ${q ? `Can ${low(x)} ${c}?` : `${x.s} can't ${c}.`}`);
  },
  beVsDo: (pool) => {
    const [x, v] = person(pool);
    const useBe = rnd() < 0.5;
    const c = pick(COMPS);
    const be = cap(BE(x)), d = cap(DO(x));
    const s = useBe ? sen("___", low(x), c) + "?" : sen("___", low(x), v.base, v.rest) + "?";
    const opts = useBe ? [be, d, x.third ? "Do" : "Does"] : [d, be, x.third ? "Do" : "Does"];
    return ex("CHOICE", s, opts, [opts[0]],
      useBe ? `${cap(c)} no es un verbo: la pregunta va con be. ${be} ${low(x)} ${c}?` : `${v.base.split(" ")[0]} es un verbo normal: ${whoEs(x)}, así que ${d}.`,
      useBe ? `${cap(c)} isn't a verb: the question uses be. ${be} ${low(x)} ${c}?` : `${v.base.split(" ")[0]} is a normal verb: ${whoEn(x)}, so ${d}.`);
  },
  beVsDoNeg: (pool) => {
    const [x, v] = person(pool);
    const useBe = rnd() < 0.5;
    const c = pick(COMPS);
    const be = x.s === "I" ? "am not" : BENEG(x)[0];
    const s = useBe ? sen(x.s, "___", c) + "." : sen(x.s, "___", v.base, v.rest) + ".";
    const opts = useBe ? [be, NEG(x), x.third ? "don't" : "doesn't"] : [NEG(x), be, x.third ? "don't" : "doesn't"];
    return ex("CHOICE", s, opts, [opts[0]],
      useBe ? `${cap(c)} no es un verbo: negativa con be. ${x.s} ${be} ${c}.` : `${v.base.split(" ")[0]} es un verbo normal: ${whoEs(x)}, así que ${NEG(x)}.`,
      useBe ? `${cap(c)} isn't a verb: negative with be. ${x.s} ${be} ${c}.` : `${v.base.split(" ")[0]} is a normal verb: ${whoEn(x)}, so ${NEG(x)}.`);
  },
  short: (pool, typed) => {
    const [x, v] = pool === "things" ? thing() : person(pool);
    const yes = rnd() < 0.5;
    const ans = x.s === "You" ? "I" : x.s === "I" ? "you" : x.pron;
    const ansThird = ["he", "she", "it"].includes(ans);
    const right = yes ? (ansThird ? "does" : "do") : ansThird ? "doesn't" : "don't";
    const s = sen("—", cap(DO(x)), low(x), v.base, v.rest) + `? — ${yes ? "Yes" : "No"}, ${ans} ___.`;
    const es = `Respuesta corta: se repite ${DO(x)}${yes ? "" : " en negativa"}, sin el verbo. ${yes ? "Yes" : "No"}, ${ans} ${right}.`;
    const en = `Short answer: repeat ${DO(x)}${yes ? "" : " in the negative"}, without the verb. ${yes ? "Yes" : "No"}, ${ans} ${right}.`;
    if (typed) return ex("TYPE", s, null, yes ? [right] : [right, right === "don't" ? "do not" : "does not"], es, en);
    const other = ans === "I" ? (yes ? "am" : "am not") : ansThird ? (yes ? "is" : "isn't") : yes ? "are" : "aren't";
    return ex("CHOICE", s, [right, yes ? (ansThird ? "do" : "does") : ansThird ? "don't" : "doesn't", other], [right], es, en);
  },
  shortBe: (pool) => {
    const [x] = person(pool);
    const c = pick(COMPS);
    const ans = x.s === "You" ? "I" : x.s === "I" ? "you" : x.pron;
    const yes = ans === "I" || rnd() < 0.5;
    const be = ans === "I" ? "am" : ["he", "she", "it"].includes(ans) ? "is" : "are";
    const right = yes ? be : be === "is" ? "isn't" : "aren't";
    const s = `— ${cap(BE(x))} ${low(x)} ${c}? — ${yes ? "Yes" : "No"}, ${ans} ___.`;
    return ex("TYPE", s, null, yes ? [right] : [right, `${be} not`],
      `La pregunta va con be, así que la respuesta corta también: ${yes ? "Yes" : "No"}, ${ans} ${right}. Aquí no va do.`,
      `The question uses be, so the short answer does too: ${yes ? "Yes" : "No"}, ${ans} ${right}. No do here.`);
  },
  wh: (pool, typed) => {
    let x, w, base, rest;
    if (rnd() < 0.25) {
      const t = pick(WH_THINGS);
      [w, x, base, rest] = [t[0], t[1], t[2], ""];
    } else {
      const t = pick(WH);
      for (;;) { x = pick(pool); if (x.s !== "I" || !t[3].includes("his")) break; }
      [w, base, rest] = [t[0], t[1], t[3]];
    }
    const subj = x.name || x.s === "I" ? x.s : x.s[0].toLowerCase() + x.s.slice(1);
    const s = typed ? `${w} ___ ${subj} ___ (${base})${rest}?` : `${w} ___ ${subj} ${base}${rest}?`;
    const es = `Pregunta con ${w}: ${w} + ${DO(x)} + sujeto + verbo sin -s. ${whoEs(x)}.${base === "do" ? " El segundo do es el verbo hacer." : ""}`;
    const en = `A ${w} question: ${w} + ${DO(x)} + subject + verb without -s. ${whoEn(x)}.${base === "do" ? " The second do is the verb itself." : ""}`;
    if (typed) return ex("TYPE", s, null, [`${DO(x)} / ${base}`], es, en);
    return ex("CHOICE", s, [DO(x), x.third ? "do" : "does", BE(x)], [DO(x)], es, en);
  },
  hasHave: (pool) => {
    const [x] = person(pool);
    const r = pick(["a car", "two sisters", "a garden", "long hair", "a lot of homework", "a new phone", "a cold", "breakfast at seven", "a big family", "a lot of friends"]);
    const k = Math.floor(rnd() * 3);
    if (k === 0) {
      const right = x.third ? "has" : "have";
      return ex("CHOICE", sen(x.s, "___", r) + ".", [right, x.third ? "have" : "has", "is have"], [right],
        x.third ? `Afirmativa con ${x.pron}: have → has.` : `${whoEs(x)}: have (has solo con he/she/it).`,
        x.third ? `Positive with ${x.pron}: have → has.` : `${whoEn(x)}: have (has is only for he/she/it).`);
    }
    if (!x.third) return null;
    const q = k === 1;
    const s = q ? sen("Does", low(x), "___", r) + "?" : sen(x.s, "doesn't", "___", r) + ".";
    return ex("CHOICE", s, ["have", "has", "having"], ["have"],
      `Después de ${q ? "does" : "doesn't"}, has vuelve a have.`, `After ${q ? "does" : "doesn't"}, has goes back to have.`);
  },
  pick: (pool) => {
    const [x, v] = pool === "things" ? thing() : person(pool);
    const k = Math.floor(rnd() * 4);
    let o, es, en;
    if (k === 0) {
      o = [sen(x.s, NEG(x), v.base, v.rest) + ".", sen(x.s, x.third ? "don't" : "doesn't", v.base, v.rest) + ".", sen(x.s, NEG(x), v.s, v.rest) + "."];
      es = `${whoEs(x)}: ${NEG(x)} + ${v.base}. Nunca ${NEG(x)} + ${v.s}.`; en = `${whoEn(x)}: ${NEG(x)} + ${v.base}. Never ${NEG(x)} + ${v.s}.`;
    } else if (k === 1) {
      o = [sen(cap(DO(x)), low(x), v.base, v.rest) + "?", sen(x.third ? "Do" : "Does", low(x), v.base, v.rest) + "?", sen(cap(DO(x)), low(x), v.s, v.rest) + "?"];
      es = `${whoEs(x)}: ${cap(DO(x))} + ${v.base} (sin -s).`; en = `${whoEn(x)}: ${cap(DO(x))} + ${v.base} (no -s).`;
    } else if (k === 2) {
      if (x.s === "I") return null;
      o = [sen(x.s, x.third ? v.s : v.base, v.rest) + ".", sen(x.s, x.third ? v.base : v.s, v.rest) + ".", sen(x.s, BE(x), v.base, v.rest) + "."];
      es = `Afirmativa: sin do y sin be. ${whoEs(x)}: ${x.third ? v.s : v.base}.`; en = `Positive: no do and no be. ${whoEn(x)}: ${x.third ? v.s : v.base}.`;
    } else {
      if (x.s === "I") return null;
      const c = pick(COMPS);
      o = [`${cap(BE(x))} ${low(x)} ${c}?`, `${cap(DO(x))} ${low(x)} ${c}?`, `${cap(DO(x))} ${low(x)} ${BE(x)} ${c}?`];
      es = `${cap(c)} no es un verbo: pregunta con be, sin do.`; en = `${cap(c)} isn't a verb: a question with be, no do.`;
    }
    return ex("PICK", "Which sentence is correct?", o, [o[0]], es, en);
  },
  order: (pool) => {
    const [x, v] = pool === "things" ? thing() : person(pool);
    if (v.rest.split(" ").length > 3) return null;
    const neg = rnd() < 0.4;
    const a = neg ? sen(x.s, NEG(x), v.base, v.rest) + "." : sen(cap(DO(x)), low(x), v.base, v.rest) + "?";
    return ex("ORDER", "Put the words in order.", a.split(" "), [a],
      neg ? `Negativa: sujeto + ${NEG(x)} + verbo.` : `Pregunta: ${cap(DO(x))} + sujeto + verbo.`,
      neg ? `Negative: subject + ${NEG(x)} + verb.` : `Question: ${cap(DO(x))} + subject + verb.`);
  },
  orderWh: (pool) => {
    const t = pick(WH);
    const x = pick(pool);
    if (x.s === "I") return null;
    const a = `${t[0]} ${DO(x)} ${low(x)} ${t[1]}${t[3]}?`;
    return ex("ORDER", "Put the words in order.", a.split(" "), [a],
      `Pregunta con ${t[0]}: ${t[0]} + ${DO(x)} + sujeto + verbo.`, `A ${t[0]} question: ${t[0]} + ${DO(x)} + subject + verb.`);
  },
  rewriteNeg: (pool) => {
    const [x, v] = pool === "things" ? thing() : person(pool);
    const pos = sen(x.s, x.third ? v.s : v.base, v.rest) + ".";
    return ex("REWRITE", `${pos} (Make it negative.)`, null, [sen(x.s, NEG(x), v.base, v.rest) + ".", sen(x.s, NEGF(x), v.base, v.rest) + "."],
      `${whoEs(x)}: ${NEG(x)} + ${v.base}${x.third ? ` (${v.s} pierde la -s)` : ""}.`, `${whoEn(x)}: ${NEG(x)} + ${v.base}${x.third ? ` (${v.s} loses the -s)` : ""}.`);
  },
  rewriteQ: (pool) => {
    const [x, v] = pool === "things" ? thing() : person(pool);
    const pos = sen(x.s, x.third ? v.s : v.base, v.rest) + ".";
    const ans = x.s === "I" || x.s === "We" ? null : sen(cap(DO(x)), low(x), v.base, v.rest) + "?";
    if (!ans) return null;
    return ex("REWRITE", `${pos} (Make it a question.)`, null, [ans],
      `${whoEs(x)}: ${cap(DO(x))} + sujeto + ${v.base}${x.third ? ` (la -s de ${v.s} pasa a does)` : ""}.`,
      `${whoEn(x)}: ${cap(DO(x))} + subject + ${v.base}${x.third ? ` (the -s of ${v.s} moves to does)` : ""}.`);
  },
  rewriteBe: (pool) => {
    const [x] = person(pool);
    if (x.s === "I") return null;
    const c = pick(COMPS);
    const q = rnd() < 0.5;
    const pos = `${x.s} ${BE(x)} ${c}.`;
    const answers = q ? [`${cap(BE(x))} ${low(x)} ${c}?`] : BENEG(x).map((n) => `${x.s} ${n} ${c}.`);
    if (!q && x.third && ["He", "She", "It"].includes(x.s)) answers.push(`${x.s}'s not ${c}.`);
    if (!q && ["We", "You", "They"].includes(x.s)) answers.push(`${x.s}'re not ${c}.`);
    return ex("REWRITE", `${pos} (Make it ${q ? "a question" : "negative"}.)`, null, answers,
      `Con be no hay do: ${q ? "se da la vuelta" : "se añade not"}. ${answers[0]}`, `With be there's no do: ${q ? "swap them round" : "add not"}. ${answers[0]}`);
  },
  rewriteCan: (pool) => {
    const [x] = person(pool);
    if (x.s === "I") return null;
    const c = pick(CANS);
    const q = rnd() < 0.5;
    const answers = q ? [`Can ${low(x)} ${c}?`] : [`${x.s} can't ${c}.`, `${x.s} cannot ${c}.`, `${x.s} can not ${c}.`];
    return ex("REWRITE", `${x.s} can ${c}. (Make it ${q ? "a question" : "negative"}.)`, null, answers,
      `Can no usa do: ${answers[0]}`, `Can doesn't use do: ${answers[0]}`);
  },
  three: (pool) => {
    const [x, v] = person(pool);
    if (x.s === "I") return null;
    const k = Math.floor(rnd() * 3);
    const be = cap(BE(x)), d = cap(DO(x));
    const opts = [be, d, x.third ? "Do" : "Does"];
    let s, right, es, en;
    if (k === 0) { const c = pick(COMPS); s = `___ ${low(x)} ${c}?`; right = be; es = `${cap(c)} no es un verbo: ${be}.`; en = `${cap(c)} isn't a verb: ${be}.`; }
    else if (k === 1) {
      if (!v.ing) return null;
      s = `___ ${low(x)} ${v.ing} right now?`; right = be; es = `${v.ing.split(" ")[0]} (-ing) va con be: ${be} ${low(x)} ${v.ing}? Nunca do con -ing.`; en = `${v.ing.split(" ")[0]} (-ing) goes with be: ${be} ${low(x)} ${v.ing}? Never do with -ing.`;
    } else { s = sen("___", low(x), v.base, v.rest) + "?"; right = d; es = `${v.base.split(" ")[0]} es un verbo normal y ${whoEs(x).replace(/^El sujeto es/, "el sujeto es")}: ${d}.`; en = `${v.base.split(" ")[0]} is a normal verb and ${whoEn(x).replace(/^The subject/, "the subject")}: ${d}.`; }
    return ex("CHOICE", s, [right, ...opts.filter((o) => o !== right)], [right], es, en);
  },
  threeNeg: (pool) => {
    const [x, v] = person(pool);
    const k = Math.floor(rnd() * 3);
    const be = x.s === "I" ? "am not" : BENEG(x)[0];
    const opts = [be, NEG(x), x.third ? "don't" : "doesn't"];
    let s, right, es, en;
    if (k === 0) { const c = pick(COMPS); s = `${x.s} ___ ${c}.`; right = be; es = `${cap(c)} no es un verbo: ${be}.`; en = `${cap(c)} isn't a verb: ${be}.`; }
    else if (k === 1) {
      if (!v.ing) return null;
      s = `${x.s} ___ ${v.ing} at the moment.`; right = be; es = `Con -ing va be: ${x.s} ${be} ${v.ing}. Nunca don't/doesn't + -ing.`; en = `-ing goes with be: ${x.s} ${be} ${v.ing}. Never don't/doesn't + -ing.`;
    } else { s = sen(x.s, "___", v.base, v.rest) + "."; right = NEG(x); es = `${v.base.split(" ")[0]} es un verbo normal. ${whoEs(x)}: ${NEG(x)}.`; en = `${v.base.split(" ")[0]} is a normal verb. ${whoEn(x)}: ${NEG(x)}.`; }
    return ex("CHOICE", s, [right, ...opts.filter((o) => o !== right)], [right], es, en);
  },
  doMain: (pool) => {
    const [x] = person(pool);
    const r = pick(DO_RESTS);
    const k = Math.floor(rnd() * 3);
    if (k === 0) {
      if (x.s === "I") return null;
      return ex("TYPE", `___ ${low(x)} ___ (do) ${r}?`, null, [`${cap(DO(x))} / do`],
        `${cap(DO(x))} es el auxiliar de la pregunta y do el verbo hacer (sin -s).`, `${cap(DO(x))} is the helper verb of the question and do is the verb itself (no -s).`);
    }
    if (k === 1) return ex("TYPE", `${x.s} ___ (not / do) ${r}.`, null, [`${NEG(x)} do`, `${NEGF(x)} do`],
      `Negativa: ${NEG(x)} + do (el verbo hacer).`, `Negative: ${NEG(x)} + do (the verb itself).`);
    return ex("TYPE", `${x.s} ___ (do) ${r} every week.`, null, [x.third ? "does" : "do"],
      x.third ? `Afirmativa con ${x.pron}: do + -es = does (aquí does es el verbo hacer).` : `Afirmativa: ${whoEs(x)}, do sin -s.`,
      x.third ? `Positive with ${x.pron}: do + -es = does (here does is the verb itself).` : `Positive: ${whoEn(x)}, do without -s.`);
  },
  twoClause: (pool) => {
    const [x, v] = person(pool);
    if (x.s === "I") return null;
    const c = pick(["at home", "at work", "here", "in the office", "in bed", "awake"]);
    const p = ["he", "she", "they", "we", "you"].includes(x.pron) ? x.pron : x.third ? "he" : "they";
    if (x.tricky) return null;
    const [bc, bf] = BENEG(x);
    const answers = [];
    for (const b of [bc, bf]) for (const n of [NEG(x), NEGF(x)]) answers.push(`${b} / ${n} ${v.base}`);
    return ex("TYPE", sen(`${x.s} ___ (not / be) ${c} and ${p} ___ (not / ${v.base})`, v.rest) + ".", null, answers,
      `${cap(c)} va con be (${bc}); ${v.base.split(" ")[0]} es un verbo normal (${NEG(x)} ${v.base}).`,
      `${cap(c)} goes with be (${bc}); ${v.base.split(" ")[0]} is a normal verb (${NEG(x)} ${v.base}).`);
  },
  match: (pool, poolP) => {
    const a = pick(pool), b = pick(poolP);
    let c; do { c = pick(pool); } while (c === a);
    const va = pick(VERBS), vb = pick(VERBS);
    if (va === vb || va.base === vb.base || a.s === "I" || b.s === "I") return null;
    const comp = pick(COMPS);
    const beFirst = rnd() < 0.5;
    const third = beFirst ? `Is ${low(c)}` : `${c.s} is`;
    const thirdEnd = beFirst ? `${comp}?` : `${pick(["tired", "late", "busy", "at home", "ill"])} today.`;
    return ex("MATCH", "Match the beginnings with their endings.", [a.s, b.s, third],
      [[[va.s, va.rest].filter(Boolean).join(" ") + ".", [vb.base, vb.rest].filter(Boolean).join(" ") + ".", thirdEnd].join(" | ")],
      `${a.s} = ${a.pron}: ${va.s} con -s. ${b.s} = ${b.pron}: ${vb.base} sin -s. Is va con algo que no es un verbo.`,
      `${a.s} = ${a.pron}: ${va.s} with -s. ${b.s} = ${b.pron}: ${vb.base} without -s. Is goes with something that isn't a verb.`);
  },
};

// ---------- recetas por nivel ----------
const E3P = [...EASY3, ...EASYP], ALL = [...S3, ...SP], HARDP = [...S3, ...SP, ...T3, ...T3, ...TP, ...TP];
const RECIPES = {
  EASY: [["pos", E3P, 20], ["neg", E3P, 22], ["q", E3P, 22], ["afterDoes", EASY3, 15], ["doDoes", E3P, 15],
    ["typeNeg", E3P, 18], ["typePos", E3P, 14], ["errDont", EASY3, 8], ["errDoesnt", EASYP, 8], ["errTwoS", EASY3, 8],
    ["pick", E3P, 10], ["order", E3P, 10]],
  MEDIUM: [["q", ALL, 8], ["q", "things", 8], ["neg", "things", 6], ["beVsDo", ALL, 16], ["beVsDoNeg", ALL, 10],
    ["short", ALL, 10], ["shortT", ALL, 10], ["shortBe", ALL, 6], ["wh", ALL, 12], ["whT", ALL, 12], ["typeQ", ALL, 12],
    ["hasHave", ALL, 10], ["errDoWrong", ALL, 6], ["errBeVerb", ALL, 6], ["errNoS", ALL, 6], ["errTwoS", "things", 4],
    ["pick", ALL, 8], ["rewriteNeg", ALL, 6], ["rewriteQ", ALL, 6], ["orderWh", ALL, 8]],
  HARD: [["pos", HARDP, 10], ["neg", HARDP, 10], ["three", HARDP, 18], ["threeNeg", HARDP, 14], ["doMain", ALL, 14],
    ["twoClause", ALL, 12], ["errDoComp", ALL, 8], ["errDoCan", ALL, 8], ["errBeVerb", HARDP, 6], ["errNoS", HARDP, 8],
    ["errDoesnt", [...TP, ...SP], 4], ["pick", HARDP, 12], ["rewriteBe", ALL, 8], ["rewriteCan", ALL, 6],
    ["rewriteQ", HARDP, 6], ["rewriteNeg", HARDP, 6], ["orderWh", HARDP, 8], ["match", [S3, SP], 12]],
};
const run = (name, pool) =>
  name === "shortT" ? G.short(pool, true) : name === "whT" ? G.wh(pool, true) : name === "match" ? G.match(pool[0], pool[1]) : G[name](pool);

// ---------- montar ----------
const raw = fs.readFileSync(file, "utf8");
const topics = JSON.parse(raw);
const topic = topics.find((t) => t.slug === "do-does");
const hand = topic.exercises.slice(0, 90); // los escritos a mano
const keys = new Set(hand.map((e) => e.type + e.sentence + (e.options || []).join()));
const all = [...hand];
for (const level of ["EASY", "MEDIUM", "HARD"]) {
  const recipe = RECIPES[level];
  const total = recipe.reduce((n, r) => n + r[2], 0);
  if (total + 30 !== PER_LEVEL) throw new Error(`${level}: ${total + 30}`);
  for (const [name, pool, count] of recipe) {
    let made = 0, tries = 0;
    while (made < count) {
      if (++tries > 5000) throw new Error(`no more ${name} for ${level}`);
      const e = run(name, pool);
      if (!e) continue;
      const key = e.type + e.sentence + (e.options || []).join();
      if (keys.has(key)) continue;
      keys.add(key);
      all.push({ type: e.type, level, sentence: e.sentence, ...(e.options ? { options: e.options } : {}), answers: e.answers, explanation: e.explanation, explanationEn: e.explanationEn });
      made++;
    }
  }
}
const count = {};
all.forEach((e) => (count[e.level] = (count[e.level] || 0) + 1));
console.log(count, all.length);

// Se reescribe solo el bloque de ejercicios de este tema, con el mismo formato.
const start = raw.indexOf('"exercises": [', raw.indexOf('"slug": "do-does"'));
const end = raw.indexOf('\n    ]\n  },\n', start);
const body = JSON.stringify(all, null, 2)
  .replace(/"(options|answers)": \[\n\s+([\s\S]*?)\n\s+\]/g, (m, k, b) => `"${k}": [${b.split(/,\n\s+/).join(", ")}]`)
  .split("\n").map((l, i) => (i === 0 ? l : "    " + l)).join("\n");
fs.writeFileSync(file, raw.slice(0, start) + '"exercises": ' + body + raw.slice(end + 6));
if (process.argv[3]) fs.writeFileSync(process.argv[3], all.slice(90).map((e) => `${e.level} ${e.type} | ${e.sentence} | ${(e.options || []).join(" / ")} => ${e.answers.join(" ; ")} || ${e.explanation}`).join("\n"));
