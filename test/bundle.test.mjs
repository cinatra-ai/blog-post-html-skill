// What the consumer of this package relies on: the package that packing reports
// is this package, it has exactly one skill bundle, and that bundle declares the
// name that the consumer's step tells the model to read. Read here: the packed
// file list, the package name, and the one document the list names (from the
// checkout). The text of the skill is not judged.

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const NAME = "blog-post-html";

// The name as core's skill scan reads it (parseFrontmatter in packages/skills of
// cinatra-ai/cinatra): each line of the front matter is trimmed, the key is the
// text before the first colon, and the last `name` wins. This package has no YAML
// reader, so the value is a plain, single-quoted or double-quoted word and
// nothing else.
const declaredName = (frontMatter) => {
  const values = frontMatter
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.includes(":") && line.slice(0, line.indexOf(":")).trim() === "name")
    .map((line) => line.slice(line.indexOf(":") + 1).trim());
  const scalar = /^(?:"([^"]*)"|'([^']*)'|([^"'\s#][^\s#]*))$/.exec(values.at(-1) ?? "");
  return scalar?.[1] ?? scalar?.[2] ?? scalar?.[3];
};

test("the packed package has exactly one skill bundle, and it declares its name", () => {
  // The bundles are counted in the list that packing reports, so a document that
  // packing itself creates is counted too.
  const output = execFileSync("npm", ["pack", "--dry-run", "--json", "--offline", "--foreground-scripts=false"], { cwd: root, encoding: "utf8" });
  const packed = JSON.parse(output);
  // With workspaces switched on, npm reports the workspaces instead of this
  // package: there must be exactly one entry, and it must be this package.
  const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.deepEqual(packed.map((entry) => entry.name), [manifest.name]);
  const documents = packed[0].files.map((file) => file.path).filter((path) => /^skills\/[^/]+\/SKILL\.md$/.test(path));
  assert.deepEqual(documents, [`skills/${NAME}/SKILL.md`]);
  // The scan reads a front matter block only when the document opens with a `---`
  // line, with LF endings, and a later line starts with `---`.
  const frontMatter = /^---\n([\s\S]*?)\n---\n?/.exec(readFileSync(join(root, documents[0]), "utf8"));
  assert.ok(frontMatter, "the document opens with its front matter");
  assert.equal(declaredName(frontMatter[1]), NAME);
});
