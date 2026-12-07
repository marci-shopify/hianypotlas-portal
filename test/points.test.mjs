// A „Hiánypótlási pontok” mező felismerője (docs/hp-parse.js parsePoints): a ChatGPT-válasz minden szokásos formájára.
import assert from "node:assert/strict";
import { parsePoints } from "../docs/hp-parse.js";

const full = "Az E-NH-2026-11 sorszámú bizonylathoz tartozó bankszámlakivonatot teljes terjedelmében szíveskedjék benyújtani.";

// A kért forma, kódblokkal együtt bemásolva.
assert.deepEqual(parsePoints("```\n1. Bankszámlakivonat | " + full + "\n2. Cégkivonat | Cégkivonat\n```"), [
  { title: "Bankszámlakivonat", description: full },
  { title: "Cégkivonat", description: null },
]);
// Címkés, félkövér, több soros ChatGPT-válasz → ugyanaz, címkék nélkül.
assert.deepEqual(parsePoints("## Pontok\n1. **Cím:** Bankszámlakivonat\n   **Leírás:** " + full + "\n2. **Title:** Cégkivonat"), [
  { title: "Bankszámlakivonat", description: full },
  { title: "Cégkivonat", description: null },
]);
// A régi, kézi forma változatlan: soronként egy pont, jelölő nélkül is.
assert.deepEqual(parsePoints("- Cégkivonat\n- Aláírási címpéldány"), [
  { title: "Cégkivonat", description: null }, { title: "Aláírási címpéldány", description: null },
]);
// Hosszú pont cím nélkül: rövid cím + teljes szöveg.
const long = parsePoints("1. " + full + " " + full)[0];
assert.ok(long.title.endsWith("…") && long.description.length > 200);
console.log("points: ok");
