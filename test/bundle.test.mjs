// What the consumer of this package relies on: it is a skill package under this
// name, and it ships exactly one skill bundle, under the name that the consumer's
// step tells the model to read.

import test from "node:test";
import assert from "node:assert/strict";
import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

// A directory or a link under the name is no skill document.
const isRegularFile = (path) => lstatSync(path, { throwIfNoEntry: false })?.isFile() === true;

test("the package is a skill package under its name, and it publishes its skills folder", () => {
  assert.equal(pkg.name, "@cinatra-ai/blog-post-html-skill");
  assert.equal(pkg.cinatra.kind, "skill");
  assert.deepEqual(pkg.files, ["skills"]);
});

test("the package ships exactly one skill bundle, blog-post-html", () => {
  const bundles = readdirSync(join(root, "skills"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && isRegularFile(join(root, "skills", entry.name, "SKILL.md")))
    .map((entry) => entry.name);
  assert.deepEqual(bundles, ["blog-post-html"]);
});

test("the bundle's document declares that name and carries the rules", () => {
  const file = join(root, "skills", "blog-post-html", "SKILL.md");
  assert.ok(isRegularFile(file), "SKILL.md is a regular file");
  const parts = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(readFileSync(file, "utf8"));
  assert.ok(parts, "the document opens with its frontmatter");
  const names = [...parts[1].matchAll(/^name:[ \t]*(.*?)[ \t]*$/gm)].map((match) => match[1]);
  assert.deepEqual(names, ["blog-post-html"]);
  assert.notEqual(parts[2].trim(), "", "the rules under the frontmatter are not empty");
});
