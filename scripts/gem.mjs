/*
  Asks Gemini a question about files in this repo, and prints the answer.

  WHY THIS EXISTS: to spend Gemini's tokens instead of Claude's on the work
  that is mostly reading. Claude Code pays for every file it opens, so a
  question like "which of these 30 components still import OceanHero" costs
  thirty files of context to answer directly, and one short paragraph to
  answer through here.

  WHERE IT SAVES, AND WHERE IT DOES NOT. The saving is in the *reading*, not
  the asking: Gemini ingests the files, Claude only reads the reply. So this
  pays when the input is large and the answer is small — sweeps, inventories,
  "where is X used", "do any of these do Y", summarising a long log. It saves
  almost nothing when the answer itself has to be long, because that reply
  lands in Claude's context either way. Asking it to write a file would be
  the worst case: all of the output, none of the saving, and nobody reviewed
  it.

  SO IT ONLY EVER PRINTS. It takes no --out and writes nothing into the repo.
  Gemini proposes; the diff is still Claude's to make and the user's to read.
  An assistant that can quietly commit is an assistant whose work nobody read,
  and cheaper tokens are not a reason to drop review.

  Needs GEMINI_API_KEY. Get one at https://aistudio.google.com/apikey and add
  it to the environment's settings as an environment variable of that name.

  Usage:
    node scripts/gem.mjs --list
    node scripts/gem.mjs "which of these still import OceanHero?" components/**\/*.tsx
    node scripts/gem.mjs "summarise the failures" build.log --model gemini-3.1-flash
    cat big.log | node scripts/gem.mjs "what broke?"
*/
import { readFileSync } from "node:fs";

const API = "https://generativelanguage.googleapis.com/v1beta";
const KEY = process.env.GEMINI_API_KEY;

/* Gemini's own limits are far higher, but a runaway glob is the realistic
   failure here, not a long file. Refusing loudly beats a surprise bill. */
const MAX_CHARS = 900_000;

function die(message) {
  console.error(`\n  ${message}\n`);
  process.exit(1);
}

if (!KEY) {
  die(
    "GEMINI_API_KEY is not set.\n" +
      "  Get a key at https://aistudio.google.com/apikey, then add it in the\n" +
      "  environment's settings as an environment variable named GEMINI_API_KEY.",
  );
}

async function call(path, init) {
  const res = await fetch(`${API}/${path}`, {
    ...init,
    headers: { "x-goog-api-key": KEY, "content-type": "application/json", ...init?.headers },
  });
  const text = await res.text();
  if (!res.ok) {
    let detail = text.slice(0, 600);
    try {
      detail = JSON.parse(text).error?.message ?? detail;
    } catch {}
    die(`Gemini answered ${res.status}:\n  ${detail}`);
  }
  return JSON.parse(text);
}

/* Text models, asked rather than hardcoded: Google's model ids move and
   their docs disagree across pages, so a pinned default is a script that
   stops working quietly. Image-only models are filtered out. */
async function textModels() {
  const out = [];
  let pageToken;
  do {
    const q = new URLSearchParams({ pageSize: "200", ...(pageToken ? { pageToken } : {}) });
    const page = await call(`models?${q}`, { method: "GET" });
    for (const m of page.models ?? []) {
      const id = m.name.replace(/^models\//, "");
      if (!m.supportedGenerationMethods?.includes("generateContent")) continue;
      if (/image|embedding|aqa|tts|veo|imagen/i.test(id)) continue;
      out.push(id);
    }
    pageToken = page.nextPageToken;
  } while (pageToken);
  /* Prefer a flash-class model: this is the cheap-bulk-reading tool, so the
     cheapest capable default is the right one. */
  out.sort((a, b) => Number(/flash/i.test(b)) - Number(/flash/i.test(a)));
  return out;
}

/* Stdin is read as a stream, and a failure here is fatal rather than empty.

   This went wrong twice, the same way both times, and the second one is the
   reason it is a stream now. First `statSync(0)` threw ERR_INVALID_ARG_TYPE
   on a file descriptor (that is fstatSync) and a catch turned it into "", so
   stdin was dropped on every run. Then `readFileSync(0)` threw EAGAIN on a
   non-blocking pipe — a redirect worked, `cat x | gem` did not — and the
   same catch dropped it again.

   Both times the script answered the question cheerfully, about an input it
   never received. A silent empty read is the worst failure this script has:
   it looks exactly like a real answer. So nothing is swallowed now. */
async function readStdin() {
  if (process.stdin.isTTY) return "";
  const chunks = [];
  try {
    for await (const chunk of process.stdin) chunks.push(chunk);
  } catch (err) {
    die(`Could not read stdin: ${err.code ?? err.message}`);
  }
  return Buffer.concat(chunks).toString("utf8");
}

/* ---- args ---- */
const VALUED = new Set(["--model"]);
const flags = {};
const words = [];
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (VALUED.has(a)) flags[a.slice(2)] = process.argv[++i];
  else if (a.startsWith("--")) flags[a.slice(2)] = true;
  else words.push(a);
}

if (flags.list) {
  const found = await textModels();
  console.log(found.length ? `\n  ${found.join("\n  ")}\n` : "\n  (none)\n");
  process.exit(0);
}

const question = words.shift();
if (!question) die('Usage: node scripts/gem.mjs "your question" [files...]');

/* Files are labelled so the answer can cite one. A path that cannot be read
   is named rather than skipped: a silent skip means an answer about a
   smaller set than was asked about, which reads exactly like a real answer. */
const parts = [];
let chars = 0;
for (const path of words) {
  let body;
  try {
    body = readFileSync(path, "utf8");
  } catch (err) {
    die(`Cannot read ${path}: ${err.code ?? err.message}`);
  }
  chars += body.length;
  parts.push(`===== ${path} =====\n${body}`);
}
const piped = await readStdin();
if (piped.trim()) {
  chars += piped.length;
  parts.push(`===== stdin =====\n${piped}`);
}

/* Counts stdin as an input: "0 file(s)" over a piped log is a true number
   that reads as a bug. */
const inputs = words.length + (piped.trim() ? 1 : 0);
if (chars > MAX_CHARS) {
  die(
    `That is ${Math.round(chars / 1000)}k characters across ${inputs} input(s), over the ${MAX_CHARS / 1000}k cap.\n` +
      "  Narrow the glob, or raise MAX_CHARS in this script if you mean it.",
  );
}

const model = flags.model ?? (await textModels())[0];
if (!model) die("This key has no text model. Try --list.");

const prompt =
  parts.length
    ? `${question}\n\nAnswer only from the files below. If they do not say, say so rather than guessing.\n\n${parts.join("\n\n")}`
    : question;

const data = await call(`models/${model}:generateContent`, {
  method: "POST",
  body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
});

const answer = (data.candidates?.[0]?.content?.parts ?? [])
  .map((p) => p.text)
  .filter(Boolean)
  .join("")
  .trim();

if (!answer) {
  const why = data.candidates?.[0]?.finishReason;
  die(`No answer came back${why ? ` (finishReason: ${why})` : ""}.`);
}

const used = data.usageMetadata;
console.error(
  `  [${model}; ${inputs} input(s), ${Math.round(chars / 1000)}k chars` +
    `${used ? `; ${used.promptTokenCount} in / ${used.candidatesTokenCount} out` : ""}]`,
);
console.log(answer);
