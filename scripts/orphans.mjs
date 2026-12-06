/*
  Lists the components no route can reach, by walking imports from the app
  router's entry files.

  WHY THIS EXISTS: because the count was written down in prose and went
  stale, in the direction that misleads. CLAUDE.md said "nine components
  now have no caller" and named them; measured on Dec 5 2026 it was
  fifty-three. The same paragraph said `PanelHeader` was "still serving the
  rest" of the site, and `PanelHeader`'s only importer was `OceanHero`,
  which is itself unreachable. A number a person maintains by hand is a
  number that describes the day it was typed.

  WHAT IT DOES. Entry points are the app router's own files (page, layout,
  route, template, error, loading, not-found, default, and the metadata
  routes), plus `middleware.ts` and everything under `lib/`. Anything those
  import, transitively, is alive. Every other file under `components/` is
  printed.

  WHAT IT CANNOT SEE, which is the part to read before deleting anything.
  It follows static `import` and `import()` specifiers only. A component
  reached by a computed path, by a string in a config, or only by a CSS
  selector would be reported as dead and is not. There are none of those
  in this repo today — checked by grepping for a template-literal
  `import(` and for `require(` and finding neither — but that is a fact
  about today rather than a guarantee.

  SO THE OUTPUT IS A LIST TO CHECK, NOT A LIST TO DELETE. CLAUDE.md's rule
  stands: removing one is its own change, with `seam-check-before-removal`
  applied to each. The seam that bites is not usually a missed caller. When
  `Ambient` and `HeroSprites` went, a grep for their names found nine files
  each and every hit was prose — a comment citing the component as the
  origin of a rule — while what genuinely depended on them was their CSS
  and those citations. Deleting a component means deleting its rules,
  including any nested inside a media query that a block-level sweep
  misses, and re-pointing the comments that credit it.

  Run: node scripts/orphans.mjs [--json]
*/

import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname, normalize, relative } from "node:path";

const ROOTS = ["app", "components", "lib"];

/* The app router decides what a URL renders, so these filenames are the
   only things that are alive because they exist rather than because
   something imported them. `lib/` is treated as an entry too: it is data
   and helpers the whole site reads, and a module there with no importer
   is a different question from a component with no caller. */
const ENTRY =
  /^app\/(?:.*\/)?(?:page|layout|route|template|error|global-error|loading|not-found|default|opengraph-image|twitter-image|icon|apple-icon|sitemap|robots|manifest)\.(?:tsx|ts)$/;

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx|ts)$/.test(p) && !/\.d\.ts$/.test(p)) out.push(p);
  }
  return out;
}

const files = ROOTS.flatMap((r) => walk(r));
const source = new Map(files.map((f) => [f, readFileSync(f, "utf8")]));

/** Every static specifier a file imports, including bare `import()`. */
function specifiers(text) {
  const out = new Set();
  const from = /import\s[^;]*?from\s*["']([^"']+)["']/g;
  const bare = /import\s*["']([^"']+)["']/g;
  const dyn = /import\s*\(\s*["']([^"']+)["']\s*\)/g;
  for (const re of [from, bare, dyn]) {
    let m;
    while ((m = re.exec(text))) out.add(m[1]);
  }
  return out;
}

/** Resolve a specifier to a file in this repo, or null for a package. */
function resolve(spec, fromFile) {
  let base;
  if (spec.startsWith("@/")) base = spec.slice(2);
  else if (spec.startsWith(".")) base = normalize(join(dirname(fromFile), spec));
  else return null;
  for (const ext of [".tsx", ".ts", "/index.tsx", "/index.ts"]) {
    if (existsSync(base + ext)) return base + ext;
  }
  return existsSync(base) && statSync(base).isFile() ? base : null;
}

const alive = new Set(
  files.filter((f) => ENTRY.test(f) || f === "middleware.ts" || f.startsWith("lib/")),
);
if (existsSync("middleware.ts")) alive.add("middleware.ts");

/* Fixed point rather than recursion: the graph has cycles (two components
   that import each other are both dead if nothing else reaches them, and
   a recursive walk without a seen-set would not terminate on them). */
for (let changed = true; changed; ) {
  changed = false;
  for (const f of [...alive]) {
    for (const spec of specifiers(source.get(f) ?? "")) {
      const t = resolve(spec, f);
      if (t && source.has(t) && !alive.has(t)) {
        alive.add(t);
        changed = true;
      }
    }
  }
}

const dead = files
  .filter((f) => f.startsWith("components/") && !alive.has(f))
  .sort();

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(dead, null, 2));
} else {
  console.log(
    `${dead.length} of ${files.filter((f) => f.startsWith("components/")).length} ` +
      `components are unreachable from any route:\n`,
  );
  for (const f of dead) console.log("  " + f);
  console.log(
    "\nThis is a list to check, not a list to delete. See the note at the " +
      "top of this file, and `seam-check-before-removal`.",
  );
}
