import { createHash } from "node:crypto";
import { readFile, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function filesUnder(relativeDirectory) {
  const result = [];
  for (const entry of await readdir(path.join(projectRoot, relativeDirectory), { withFileTypes: true })) {
    const relativePath = path.posix.join(relativeDirectory, entry.name);
    if (entry.isDirectory()) result.push(...await filesUnder(relativePath));
    if (entry.isFile()) result.push(relativePath);
  }
  return result;
}

const paths = [
  ...await filesUnder("public/assets"),
  ...await filesUnder("source-assets"),
].sort();

const files = [];
for (const relativePath of paths) {
  const absolutePath = path.join(projectRoot, relativePath);
  const bytes = await readFile(absolutePath);
  files.push({
    path: relativePath,
    bytes: (await stat(absolutePath)).size,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  });
}

const inventory = {
  schemaVersion: 1,
  algorithm: "sha256",
  files,
};

await writeFile(
  path.join(projectRoot, "docs", "asset-inventory.json"),
  `${JSON.stringify(inventory, null, 2)}\n`,
);
console.log(JSON.stringify({ files: files.length }));
