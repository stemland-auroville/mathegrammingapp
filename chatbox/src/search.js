/* Finds the sections of the help book that answer a question. No network, no AI. */
(function (root) {
  "use strict";

  // Phrases and words that mean the same thing, for both the book and the question.
  const PHRASES = [
    [/\b(highest|greatest) common (factor|divisor)s?\b/g, " hcf "],
    [/\b(lowest|least|smallest) common multiples?\b/g, " lcm "],
    [/\barithmetic (progression|sequence|series)s?\b/g, " ap "],
    [/\b(take|takes|taking|took|taken) away\b/g, " subtract "],
    [/\bbase (ten|10)( blocks?)?\b/g, " dienes "],
    [/\bright[- ]?(angled )?triangles?\b/g, " pythagoras triangle "],
    [/\brule of (3|three)\b/g, " ruleof3 "],
    [/\bgreen flag\b/g, " flag "],
    [/\bfull screen\b/g, " fullscreen "],
  ];
  const SAME = {
    multiply: "multiplying multiplied multiplies multiplication product products times",
    divide: "dividing divided divides division divisions",
    divisible: "divisibility divisor divisors",
    add: "adding added adds addition plus sum sums",
    subtract: "subtracting subtracted subtracts subtraction minus",
    percent: "percents percentage percentages",
    hcf: "gcd gcf", graph: "graphs plot plots plotting plotted chart charts graphing",
    root: "roots sqrt surd surds", sprite: "sprites character characters",
    background: "backgrounds backdrop backdrops", clear: "clears clearing erase erasing wipe wipes wiped",
    delete: "deleted deletes deleting remove removed removing removes", phone: "phones mobile tablet tablets android iphone ipad",
    colour: "colours color colors coloured colored", picture: "pictures image images",
    pythagoras: "pythagorean pythagorus hypotenuse baudhayana", integer: "integers negative negatives",
    share: "sharing shared shares send sending", saving: "save saved saves",
    simplify: "simplifying simplified simplest simplifies reduce", equivalent: "equal",
    power: "powers exponent exponents", stop: "stops stopping stopped", gone: "lost missing vanished",
    size: "sizes bigger small smaller large larger big", change: "changing changed changes edit editing", ask: "asks asking question",
    variable: "variables", matrix: "matrices", place: "places", copy: "copies duplicate duplicating", quick: "fast faster speed",
  };
  const CANON = new Map();
  for (const [k, v] of Object.entries(SAME)) for (const w of v.split(" ")) CANON.set(w, k);

  // Words in a question that hint at other words in the book.
  const HINTS = {
    half: "fraction", quarter: "fraction", third: "fraction", numerator: "fraction", denominator: "fraction",
    start: "first script", begin: "first script", beginner: "first script", game: "sensing", quiz: "ask answer",
    share: "friend", square: "area", compass: "ruler", tens: "dienes", temperature: "integer",
    ratio: "ruleof3", proportion: "ruleof3", cover: "arrow", turtle: "arrow sprite",
    download: "file", bead: "multiple",
  };
  const STOP = new Set(("a an the i you we it its is are am be was were do does did how what which who where when why can could " +
    "would should will shall may might to of in on at for from with by and or but not no so if then than that this these those " +
    "there here me my us your our please tell explain help want need know about get got have has had some any into as let lets make " +
    "makes making made use using used way ways show shows showing find thing things something just also really give mean means " +
    "work works working app mathegramming program block blocks between using they them he she im ive cant dont doesnt isnt one two three too very new theorem number numbers").split(" "));

  function stem(w) {
    if (CANON.has(w)) return CANON.get(w);
    let s = w;
    if (s.length > 4 && s.endsWith("ies")) s = s.slice(0, -3) + "y";
    else if (s.length > 4 && /(ches|shes|sses|xes)$/.test(s)) s = s.slice(0, -2);
    else if (s.length > 3 && s.endsWith("s") && !/(ss|us|is)$/.test(s)) s = s.slice(0, -1);
    if (s.length > 5 && s.endsWith("ing")) s = s.slice(0, -3).replace(/([^ls])\1$/, "$1");
    else if (s.length > 4 && s.endsWith("ed")) s = s.slice(0, -2).replace(/([^ls])\1$/, "$1");
    if (s.length > 4 && s.endsWith("e")) s = s.slice(0, -1);
    return CANON.get(s) || s;
  }

  function normal(s) {
    s = s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, "")
      .replace(/%/g, " percent ").replace(/√/g, " root ").replace(/÷/g, " divide ");
    for (const [re, to] of PHRASES) s = s.replace(re, to);
    return s;
  }
  const words = (s) => (normal(s).match(/[a-z][a-z0-9]*/g) || []);
  const terms = (s) => words(s).filter((w) => !STOP.has(w)).map(stem);

  // What the sums inside a question are about: "1/3 x 1/4" is about multiplying fractions.
  function fromSums(q) {
    const s = q.toLowerCase().replace(/[−–]/g, "-"), out = [];
    if (/\d\s*\/\s*\d/.test(s)) out.push("fraction");
    if (/\d\s*[x×*]\s*\(?-?\d/.test(s)) out.push("multiply");
    if (/\d\s*\+\s*\(?-?\d/.test(s)) out.push("add");
    if (/\d\s+-\s+\d|\d-\d/.test(s)) out.push("subtract");
    if (/\d\s+\/\s+\d/.test(s)) out.push("divide");
    if (/(^|[\s(x×*+])-\d/.test(s.replace(/\d\s+-\s*\d/g, ""))) out.push("integer");
    if (/\d\.\d/.test(s)) out.push("decimal");
    return out;
  }

  function near(a, b, max) { // edit distance, counting swapped letters as one
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let p2 = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const c = [i];
      for (let j = 1; j <= b.length; j++) {
        const x = a[i - 1] === b[j - 1] ? 0 : 1;
        c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + x);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
      }
      p2 = p; p = c;
    }
    return p[b.length];
  }

  const FIELDS = [["title", 3.2, 0.3], ["parent", 1.2, 0.3], ["chapter", 1.2, 0.3], ["text", 1, 0.6]];

  function create(data) {
    const N = data.units.length, df = new Map(), vocab = new Map();
    const docs = data.units.map((u) => FIELDS.map(([f]) => {
      // The opening of a chapter has the chapter's name as its title: count it once.
      const tf = new Map(), t = f === "chapter" && u.title === u.chapter ? [] : terms(u[f] || "");
      for (const w of t) tf.set(w, (tf.get(w) || 0) + 1);
      for (const w of words(u[f] || "")) if (!STOP.has(w)) vocab.set(w, (vocab.get(w) || 0) + 1);
      return { tf, len: t.length };
    }));
    for (const w of Object.keys(HINTS)) if (!vocab.has(w)) vocab.set(w, 1);
    for (const w of CANON.keys()) if (!vocab.has(w)) vocab.set(w, 1);
    const avg = FIELDS.map((_, i) => docs.reduce((s, d) => s + d[i].len, 0) / N || 1);
    for (const d of docs) for (const w of new Set(d.flatMap((f) => [...f.tf.keys()]))) df.set(w, (df.get(w) || 0) + 1);
    const idf = (w) => Math.log(1 + (N - (df.get(w) || 0) + 0.5) / ((df.get(w) || 0) + 0.5));

    function correct(w) {
      if (vocab.has(w) || df.has(stem(w)) || w.length < 4) return w;
      const max = w.length >= 7 ? 2 : 1;
      let best = null, bd = max + 1;
      for (const [v, n] of vocab) {
        if (v[0] !== w[0] || v.length < 4) continue;
        const d = near(w, v, max);
        if (d < bd || (d === bd && d <= max && n > vocab.get(best))) { best = v; bd = d; }
      }
      return best || w;
    }

    function parse(question) {
      const q = new Map(), guessed = q.guessed = new Set(), put = (w, x) => q.set(w, Math.max(q.get(w) || 0, x));
      for (let w of words(question)) {
        if (STOP.has(w)) continue;
        const typed = w;
        w = correct(w);
        if (w !== typed) guessed.add(stem(w));
        if (STOP.has(w)) continue;
        if (w.length === 1) continue;
        put(stem(w), 1);
        const hint = HINTS[w] || HINTS[w.replace(/s$/, "")];
        if (hint) for (const h of hint.split(" ")) put(stem(h), 0.45);
      }
      for (const w of fromSums(question)) put(w, 1);
      return q;
    }

    /* Returns { hits: [{unit, index, score}], sure } with the best section first. */
    function search(question, lastPage, herePage) {
      const q = parse(question);
      if (!q.size) { // only everyday words, as in "what blocks are there?" or "what is this app?"
        const id = /\bhelp\b.*\bblock\b/i.test(question) ? "first-script.html#get-help-on-a-block" : /\bblocks?\b/i.test(question) ? "blocks.html#find-a-block" : /\b(app|mathegramming)\b/i.test(question) ? "index.html#welcome" : "";
        const index = data.alias[id];
        return index === undefined ? { hits: [], sure: false, terms: q } : { hits: [{ unit: data.units[index], index, score: 1, cover: 1 }], sure: true, terms: q };
      }
      const total = [...q].reduce((s, [w, x]) => s + (x === 1 ? idf(w) : 0), 0) || 1;
      const follow = lastPage && (/^\s*(and|what about|how about|also|then)\b/i.test(question));
      const hits = docs.map((d, index) => {
        let score = 0, seen = 0;
        for (const [w, x] of q) {
          let tf = 0;
          FIELDS.forEach(([, weight, b], i) => {
            const n = d[i].tf.get(w);
            if (n) tf += weight * n / (1 - b + b * d[i].len / avg[i]);
          });
          if (!tf) continue;
          score += x * idf(w) * tf * 2.2 / (tf + 1.2);
          if (x === 1) seen += idf(w) * (q.guessed.has(w) ? 0.7 : 1); // a corrected spelling is less certain
        }
        const cover = seen / total, unit = data.units[index];
        score *= 0.4 + 0.6 * cover;
        // A section whose whole name is in the question is more likely the one that is meant.
        const name = [...d[0].tf.keys()];
        const named = name.filter((w) => q.get(w) === 1);
        if (named.length) score *= 1 + 0.9 * (named.length / name.length) * named.reduce((s, w) => s + idf(w), 0) / total;
        if (follow && unit.page === lastPage) score *= 1.6;
        if (unit.page === herePage) score *= 1.3; // the page the reader has open
        if (unit.title === "Messages") score *= 0.8;
        return { unit, index, score, cover, whole: name.length > 0 && named.length === name.length };
      }).filter((h) => h.score > 0).sort((a, b) => b.score - a.score);
      const sure = hits.length > 0 && (hits[0].cover >= 0.5 || (hits[0].whole && hits[0].cover >= 0.35));
      return { hits, sure, terms: q };
    }

    /* How well a piece of text (a table row) matches the question, from 0 to 1. */
    function match(q, text) {
      const have = new Set(terms(text));
      let got = 0, all = 0;
      for (const [w, x] of q) if (x === 1) { all += idf(w); if (have.has(w)) got += idf(w); }
      return all ? got / all : 0;
    }
    return { search, match };
  }

  root.HelpSearch = { create };
  if (typeof module !== "undefined") module.exports = root.HelpSearch;
})(typeof globalThis !== "undefined" ? globalThis : this);
