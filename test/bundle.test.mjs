// What the consumer of this package relies on: it is a skill package under this
// name, and it ships exactly one skill bundle, under the name that the consumer's
// step tells the model to read.

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

// A directory or a link under the name is no skill document.
const isRegularFile = (path) => lstatSync(path, { throwIfNoEntry: false })?.isFile() === true;

// The name as core's skill scan reads it (parseFrontmatter in packages/skills of
// cinatra-ai/cinatra): each line of the frontmatter is trimmed, the key is the
// text before the first colon, and the last `name` wins. This package has no YAML
// reader, so the value is a plain, single-quoted or double-quoted word and
// nothing else.
const declaredName = (frontmatter) => {
  const values = frontmatter
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.includes(":") && line.slice(0, line.indexOf(":")).trim() === "name")
    .map((line) => line.slice(line.indexOf(":") + 1).trim());
  const scalar = /^(?:"([^"]*)"|'([^']*)'|([^"'\s#][^\s#]*))$/.exec(values.at(-1) ?? "");
  return scalar?.[1] ?? scalar?.[2] ?? scalar?.[3];
};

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

test("the packed package contains the bundle's document", () => {
  // What a publish would ship is not what the checkout holds: an ignore file can
  // leave the document out.
  const output = execFileSync("npm", ["pack", "--dry-run", "--json", "--offline"], { cwd: root, encoding: "utf8" });
  const [packed] = JSON.parse(output);
  const paths = packed.files.map((file) => file.path);
  assert.ok(paths.includes("skills/blog-post-html/SKILL.md"), `packed: ${paths.join(", ")}`);
});

test("the bundle's document declares that name and carries at least one rule line", () => {
  const file = join(root, "skills", "blog-post-html", "SKILL.md");
  assert.ok(isRegularFile(file), "SKILL.md is a regular file");
  // The scan reads a frontmatter block only between two `---` lines with LF endings.
  const parts = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(readFileSync(file, "utf8"));
  assert.ok(parts, "the document opens with its frontmatter");
  assert.equal(declaredName(parts[1]), "blog-post-html");
  // A rule line is a list line or a table row. Lines of a code example do not count.
  const prose = parts[2].replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, "");
  assert.match(prose, /^[ \t]*(?:(?:[-*+]|\d+[.)])[ \t]+\S|\|)/m, "a rule line under the frontmatter");
});
