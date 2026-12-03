/*
  Generates art for the site with the Gemini image API.

  This is asset tooling, not app code. Nothing here ships to mlinx.studio and
  nothing in the app imports it: it writes image files you then look at, keep
  or delete, exactly like `npm run shots` writes captures.

  THE ONE HARD RULE: it refuses to write into public/shots/.

  That directory is the site's evidence. CLAUDE.md: "Screenshots in
  public/shots/ must be real captures of real sites or systems." A generated
  picture of a dashboard sitting in there is a fabricated screenshot of a
  product, which is the honesty rule's exact failure case, and it would be
  indistinguishable from a real capture a week later. So the refusal is in the
  code rather than in a comment asking nicely. Art belongs in public/ocean/
  or another art directory.

  WHY IT ASKS THE API FOR THE MODEL NAME. Google's image model names move
  fast and their own docs disagree across pages, so a hardcoded id is a script
  that silently stops working. `--list` asks the live API which models can
  return an image and prints them; a generate run with no --model picks the
  first one the API offers. Pass --model to pin one.

  Needs GEMINI_API_KEY. Without it this exits 1 saying so, the same posture
  as the app's own model routes, which 503 rather than pretend.
  Get one at https://aistudio.google.com/apikey

  Usage:
    node scripts/art.mjs --list
    node scripts/art.mjs "a red octopus on black, studio lighting" \
      --out public/ocean/octopus-raw.png
    node scripts/art.mjs "..." --out public/ocean/x.png --model gemini-3-pro-image
*/
import { writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname, relative } from "node:path";

const API = "https://generativelanguage.googleapis.com/v1beta";
const KEY = process.env.GEMINI_API_KEY;

/* public/shots is evidence. See the header. */
const FORBIDDEN = "public/shots";

function die(message) {
  console.error(`\n  ${message}\n`);
  process.exit(1);
}

function requireKey() {
  if (!KEY) {
    die(
      "GEMINI_API_KEY is not set.\n" +
        "  Get a key at https://aistudio.google.com/apikey, then:\n" +
        "    export GEMINI_API_KEY=...",
    );
  }
}

async function call(path, init) {
  const res = await fetch(`${API}/${path}`, {
    ...init,
    headers: { "x-goog-api-key": KEY, "content-type": "application/json", ...init?.headers },
  });
  const text = await res.text();
  if (!res.ok) {
    /* Google puts the useful sentence in error.message; show it rather than a status. */
    let detail = text.slice(0, 600);
    try {
      detail = JSON.parse(text).error?.message ?? detail;
    } catch {}
    die(`Gemini answered ${res.status}:\n  ${detail}`);
  }
  return JSON.parse(text);
}

/* Models that can return an image. The field names have changed before, so
   this reads the capability rather than matching on the model's name. */
async function imageModels() {
  const out = [];
  let pageToken;
  do {
    const q = new URLSearchParams({ pageSize: "200", ...(pageToken ? { pageToken } : {}) });
    const page = await call(`models?${q}`, { method: "GET" });
    for (const m of page.models ?? []) {
      const modalities = [
        ...(m.supportedOutputModalities ?? []),
        ...(m.outputModalities ?? []),
      ].map((s) => String(s).toUpperCase());
      const generates = m.supportedGenerationMethods?.includes("generateContent");
      /* The name test is a fallback for the era when the list API did not
         report modalities at all, not the primary signal. */
      if (generates && (modalities.includes("IMAGE") || /image/i.test(m.name))) {
        out.push(m.name.replace(/^models\//, ""));
      }
    }
    pageToken = page.nextPageToken;
  } while (pageToken);
  return out;
}

function checkOut(out) {
  if (!out) die("Pass --out <path>, e.g. --out public/ocean/thing.png");
  const abs = resolve(out);
  const rel = relative(process.cwd(), abs);
  if (rel.startsWith("..")) die(`--out must be inside the repo, got ${out}`);
  if (rel === FORBIDDEN || rel.startsWith(`${FORBIDDEN}/`)) {
    die(
      `Refusing to write into ${FORBIDDEN}/.\n\n` +
        "  That directory holds real captures of real sites and systems, and a\n" +
        "  generated image in it is a fabricated screenshot of a product.\n" +
        "  Put art in public/ocean/ or another art directory instead.",
    );
  }
  if (existsSync(abs)) die(`${rel} already exists. Delete it or pick another --out.`);
  return abs;
}

async function generate(prompt, out, model) {
  const abs = checkOut(out);

  if (!model) {
    const found = await imageModels();
    if (!found.length) die("This key has no image-capable model. Try --list to see what it does have.");
    model = found[0];
    console.log(`  model: ${model}  (first the API offered; --model to pin one)`);
  }

  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
  };
  const data = await call(`models/${model}:generateContent`, {
    method: "POST",
    body: JSON.stringify(body),
  });

  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const image = parts.find((p) => p.inlineData?.data || p.inline_data?.data);
  if (!image) {
    /* A refusal comes back as text where the image should be. Print it: the
       reason is the whole answer, and "no image" alone would hide it. */
    const said = parts.map((p) => p.text).filter(Boolean).join(" ").trim();
    const why = data.candidates?.[0]?.finishReason;
    die(`No image came back${why ? ` (finishReason: ${why})` : ""}.${said ? `\n  It said: ${said}` : ""}`);
  }

  const inline = image.inlineData ?? image.inline_data;
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, Buffer.from(inline.data, "base64"));
  const kb = Math.round(Buffer.from(inline.data, "base64").length / 1024);
  console.log(`  wrote ${relative(process.cwd(), abs)}  (${inline.mimeType ?? "image"}, ${kb}KB)`);
  console.log("  now look at it.");
}

/* ---- args ----
   Flags take a value, so walk the list rather than filtering: picking the
   "first non-flag" would read the value of --out as the prompt. */
const VALUED = new Set(["--out", "--model"]);
const flags = {};
const words = [];
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (VALUED.has(a)) {
    flags[a.slice(2)] = process.argv[++i];
  } else if (a.startsWith("--")) {
    flags[a.slice(2)] = true;
  } else {
    words.push(a);
  }
}

requireKey();

if (flags.list) {
  const found = await imageModels();
  console.log(found.length ? `\n  ${found.join("\n  ")}\n` : "\n  (none)\n");
} else {
  if (!words.length) die('Usage: node scripts/art.mjs "your prompt" --out public/ocean/thing.png');
  await generate(words.join(" "), flags.out, flags.model);
}
