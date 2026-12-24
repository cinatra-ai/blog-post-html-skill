// What the consumer of this package relies on: it is a skill package under this
// name, and it ships exactly one skill bundle, under the name that the consumer's
// step tells the model to read.

import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

test("the package is a skill package under its name, and it publishes its skills folder", () => {
  assert.equal(pkg.name, "@cinatra-ai/blog-post-html-skill");
  assert.equal(pkg.cinatra.kind, "skill");
  assert.deepEqual(pkg.files, ["skills"]);
});

test("the package ships exactly one skill bundle, blog-post-html", () => {
  const bundles = readdirSync(join(root, "skills"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(root, "skills", entry.name, "SKILL.md")))
    .map((entry) => entry.name);
  assert.deepEqual(bundles, ["blog-post-html"]);
});
