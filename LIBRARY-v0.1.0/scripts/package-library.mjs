import fs from "node:fs";
import path from "node:path";
import { deflateRawSync } from "node:zlib";

const root = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const output = path.resolve(root, process.argv[2] || `release/LIBRARY-v${manifest.version}.zip`);
const excludedDirectories = new Set([
  ".git",
  ".next",
  ".swc",
  ".turbo",
  "coverage",
  "node_modules",
  "playwright-report",
  "release",
  "template",
  "test-results",
]);
const excludedExtensions = new Set([".db", ".key", ".log", ".pem", ".p12", ".pfx", ".sqlite", ".sqlite3", ".zip", ".tar", ".tgz", ".gz"]);
const outputRelative = path.relative(root, output);
const outputParts = outputRelative.split(path.sep);
const restrictedOutputDirectories = new Set(excludedDirectories);
restrictedOutputDirectories.delete("release");

if (path.extname(output).toLowerCase() !== ".zip") {
  throw new Error("Package output must use the .zip extension.");
}
if (!outputRelative.startsWith("..") && outputParts.some((part) => restrictedOutputDirectories.has(part.toLowerCase()))) {
  throw new Error("Package output cannot be written inside an excluded directory.");
}

const shouldExclude = (relative, absolute) => {
  const name = path.basename(relative);
  return path.resolve(absolute) === output
    || relative.split(path.sep).some((part) => excludedDirectories.has(part.toLowerCase()))
    || (name.toLowerCase().startsWith(".env") && name.toLowerCase() !== ".env.example")
    || excludedExtensions.has(path.extname(name).toLowerCase())
    || /^tmp-/i.test(name)
    || /^temp-/i.test(name)
    || name.endsWith("~");
};

const files = [];
const collect = (directory, relative = "") => {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const next = relative ? path.join(relative, entry.name) : entry.name;
    const absolute = path.join(directory, entry.name);
    if (shouldExclude(next, absolute)) continue;
    if (entry.isDirectory()) collect(absolute, next);
    else if (entry.isFile()) files.push({ name: next.split(path.sep).join("/"), data: fs.readFileSync(absolute) });
  }
};

const crc32 = (buffer) => {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
};

const dosTimestamp = (date) => {
  const year = Math.max(1980, Math.min(2107, date.getFullYear()));
  return {
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
    date: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
  };
};

const writeArchive = () => {
  const chunks = [];
  const centralRecords = [];
  const stamp = dosTimestamp(new Date());
  let offset = 0;

  for (const file of files.sort((left, right) => left.name.localeCompare(right.name))) {
    const name = Buffer.from(file.name, "utf8");
    if (name.length > 0xffff || file.data.length > 0xffffffff) {
      throw new Error(`File exceeds ZIP32 limits: ${file.name}`);
    }
    const compressed = deflateRawSync(file.data, { level: 9 });
    const method = compressed.length < file.data.length ? 8 : 0;
    const body = method === 8 ? compressed : file.data;
    const checksum = crc32(file.data);
    const local = Buffer.alloc(30 + name.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(stamp.time, 10);
    local.writeUInt16LE(stamp.date, 12);
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(file.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    name.copy(local, 30);
    chunks.push(local, body);

    const record = Buffer.alloc(46 + name.length);
    record.writeUInt32LE(0x02014b50, 0);
    record.writeUInt16LE(20, 4);
    record.writeUInt16LE(20, 6);
    record.writeUInt16LE(0x0800, 8);
    record.writeUInt16LE(method, 10);
    record.writeUInt16LE(stamp.time, 12);
    record.writeUInt16LE(stamp.date, 14);
    record.writeUInt32LE(checksum, 16);
    record.writeUInt32LE(body.length, 20);
    record.writeUInt32LE(file.data.length, 24);
    record.writeUInt16LE(name.length, 28);
    record.writeUInt32LE(offset, 42);
    name.copy(record, 46);
    centralRecords.push(record);
    offset += local.length + body.length;
    if (offset > 0xffffffff) throw new Error("Package exceeds ZIP32 archive size limits.");
  }

  const centralData = Buffer.concat(centralRecords);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralData.length, 12);
  end.writeUInt32LE(offset, 16);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, Buffer.concat([...chunks, centralData, end]));
};

collect(root);
if (files.length > 0xffff) throw new Error("Package exceeds ZIP32 entry-count limits.");
writeArchive();
console.log(`Created ${path.relative(root, output)} (${files.length} files; TEMPLATE, dependencies, build output and secrets excluded).`);
