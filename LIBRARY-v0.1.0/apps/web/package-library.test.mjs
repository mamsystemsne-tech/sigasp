import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, rmdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inflateRawSync } from "node:zlib";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function listZipEntries(archive) {
  const endOffset = archive.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  assert.notEqual(endOffset, -1, "ZIP end record must exist");
  const entryCount = archive.readUInt16LE(endOffset + 10);
  let offset = archive.readUInt32LE(endOffset + 16);
  const names = [];

  for (let index = 0; index < entryCount; index += 1) {
    assert.equal(archive.readUInt32LE(offset), 0x02014b50, "central directory record must be valid");
    const nameLength = archive.readUInt16LE(offset + 28);
    const extraLength = archive.readUInt16LE(offset + 30);
    const commentLength = archive.readUInt16LE(offset + 32);
    names.push(archive.subarray(offset + 46, offset + 46 + nameLength).toString("utf8"));
    offset += 46 + nameLength + extraLength + commentLength;
  }

  return names;
}

function readZipEntry(archive, targetName) {
  const endOffset = archive.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const entryCount = archive.readUInt16LE(endOffset + 10);
  let offset = archive.readUInt32LE(endOffset + 16);

  for (let index = 0; index < entryCount; index += 1) {
    const nameLength = archive.readUInt16LE(offset + 28);
    const extraLength = archive.readUInt16LE(offset + 30);
    const commentLength = archive.readUInt16LE(offset + 32);
    const name = archive.subarray(offset + 46, offset + 46 + nameLength).toString("utf8");
    if (name === targetName) {
      const method = archive.readUInt16LE(offset + 10);
      const compressedSize = archive.readUInt32LE(offset + 20);
      const uncompressedSize = archive.readUInt32LE(offset + 24);
      const localOffset = archive.readUInt32LE(offset + 42);
      const localNameLength = archive.readUInt16LE(localOffset + 26);
      const localExtraLength = archive.readUInt16LE(localOffset + 28);
      const dataOffset = localOffset + 30 + localNameLength + localExtraLength;
      const compressed = archive.subarray(dataOffset, dataOffset + compressedSize);
      const contents = method === 8 ? inflateRawSync(compressed) : compressed;
      assert.equal(contents.length, uncompressedSize);
      return contents;
    }
    offset += 46 + nameLength + extraLength + commentLength;
  }

  assert.fail(`ZIP entry is missing: ${targetName}`);
}

test("final package script archives LIBRARY source without TEMPLATE, dependencies, or secrets", () => {
  const temporaryDirectory = mkdtempSync(path.join(os.tmpdir(), "library-package-test-"));
  const releaseDirectory = path.join(root, "release");
  const createdReleaseDirectory = !existsSync(releaseDirectory);
  const output = path.join(releaseDirectory, `${path.basename(temporaryDirectory)}.zip`);
  try {
    execFileSync(process.execPath, ["scripts/package-library.mjs", output], { cwd: root, stdio: "pipe" });
    const entries = listZipEntries(readFileSync(output));

    assert.ok(entries.includes("package.json"));
    assert.ok(entries.includes(".env.example"));
    assert.ok(entries.includes("apps/web/package.json"));
    assert.ok(entries.includes("apps/web/components/uikit/ButtonsPage.jsx"));
    assert.ok(entries.every((name) => !name.startsWith("TEMPLATE/")));
    assert.ok(entries.every((name) => !name.includes("/node_modules/")));
    assert.ok(entries.every((name) => !name.startsWith(".git/")));
    assert.ok(entries.every((name) => path.posix.basename(name).toLowerCase() === ".env.example"
      || !path.posix.basename(name).toLowerCase().startsWith(".env")));
    assert.ok(entries.every((name) => !/\.(db|log|pem|p12|pfx|sqlite3?)$/i.test(name)));
    assert.equal(JSON.parse(readZipEntry(readFileSync(output), "package.json")).name, "library");

    const manifest = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
    assert.match(manifest.scripts["package:final"], /scripts\/package-library\.mjs/);
  } finally {
    if (existsSync(output)) rmSync(output, { force: true });
    if (createdReleaseDirectory && existsSync(releaseDirectory) && readdirSync(releaseDirectory).length === 0) {
      rmdirSync(releaseDirectory);
    }
    rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});
