import { createHash } from "node:crypto";
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const required = [
  "public/assets/model/house.obj",
  "public/assets/textures/house-texture.png",
  "public/assets/images/hero.webp",
  "public/assets/images/detail-carving.webp",
  "public/assets/images/night.webp",
  "public/assets/images/winter-facade.webp",
  "public/assets/images/winter-detail.webp",
  "public/assets/gallery/facade-front.webp",
  "public/assets/gallery/facade-front-thumb.webp",
  "public/assets/gallery/facade-back.webp",
  "public/assets/gallery/facade-back-thumb.webp",
  "public/assets/gallery/facade-left.webp",
  "public/assets/gallery/facade-left-thumb.webp",
  "public/assets/gallery/facade-right.webp",
  "public/assets/gallery/facade-right-thumb.webp",
  "public/assets/gallery/site-top.webp",
  "public/assets/gallery/site-top-thumb.webp",
  "public/assets/pointcloud/house-cloud.ply",
  "public/assets/video/flight-orbit.mp4",
  "public/assets/video/flight-orbit-poster.webp",
  "public/assets/video/flight-overview.mp4",
  "public/assets/video/flight-overview-poster.webp",
  "public/assets/icons/favicon.svg",
  "public/assets/og.png",
  "source-assets/model/house-centered.blend",
  "source-assets/photos/facade-front-original.jpg",
  "source-assets/photos/facade-back-original.jpg",
  "source-assets/photos/facade-left-original.jpg",
  "source-assets/photos/facade-right-original.jpg",
  "source-assets/photos/site-top-original.jpg",
  "source-assets/pointcloud/README.md",
  "source-assets/video/README.md",
];

const maxGitHubFileBytes = 100 * 1024 * 1024;

function findBox(bytes, type, start = 0, end = bytes.length) {
  let offset = start;
  while (offset + 8 <= end) {
    let size = bytes.readUInt32BE(offset);
    const boxType = bytes.toString("ascii", offset + 4, offset + 8);
    let headerSize = 8;
    if (size === 1) {
      if (offset + 16 > end) return null;
      size = Number(bytes.readBigUInt64BE(offset + 8));
      headerSize = 16;
    }
    if (size === 0) size = end - offset;
    if (size < headerSize || offset + size > end) return null;
    if (boxType === type) return { start: offset, payload: offset + headerSize, end: offset + size };
    offset += size;
  }
  return null;
}

function mp4DurationSeconds(bytes) {
  const moov = findBox(bytes, "moov");
  if (!moov) throw new Error("MP4 не содержит moov atom");
  const mvhd = findBox(bytes, "mvhd", moov.payload, moov.end);
  if (!mvhd) throw new Error("MP4 не содержит mvhd atom");
  const version = bytes[mvhd.payload];
  if (version === 0) {
    const timescale = bytes.readUInt32BE(mvhd.payload + 12);
    const duration = bytes.readUInt32BE(mvhd.payload + 16);
    return duration / timescale;
  }
  if (version === 1) {
    const timescale = bytes.readUInt32BE(mvhd.payload + 20);
    const duration = Number(bytes.readBigUInt64BE(mvhd.payload + 24));
    return duration / timescale;
  }
  throw new Error(`Неподдерживаемая версия mvhd: ${version}`);
}

for (const relativePath of required) {
  const info = await stat(path.join(projectRoot, relativePath));
  if (!info.isFile() || info.size === 0) throw new Error(`Повреждён или отсутствует файл: ${relativePath}`);
  if (info.size > maxGitHubFileBytes) throw new Error(`Файл превышает лимит GitHub 100 MiB: ${relativePath}`);
}

const modelText = await readFile(path.join(projectRoot, "public/assets/model/house.obj"), "utf8");
let vertexCount = 0;
let sumX = 0;
let sumY = 0;
let sumZ = 0;

for (const line of modelText.split("\n")) {
  if (!line.startsWith("v ")) continue;
  const [x, y, z] = line.slice(2).trim().split(/\s+/).map(Number);
  if (![x, y, z].every(Number.isFinite)) throw new Error("В OBJ найдена некорректная вершина");
  vertexCount += 1;
  sumX += x;
  sumY += y;
  sumZ += z;
}

if (vertexCount === 0) throw new Error("OBJ не содержит вершин");
const centroid = [sumX / vertexCount, sumY / vertexCount, sumZ / vertexCount];
if (Math.max(...centroid.map(Math.abs)) > 0.0001) {
  throw new Error(`Геометрический центр OBJ смещён: ${centroid.join(", ")}`);
}

const pointCloudHeader = (await readFile(path.join(projectRoot, "public/assets/pointcloud/house-cloud.ply"))).subarray(0, 512).toString("ascii");
if (!pointCloudHeader.includes("format binary_little_endian 1.0")) {
  throw new Error("Веб-облако точек должно быть binary_little_endian PLY");
}
const pointCount = Number(pointCloudHeader.match(/element vertex (\d+)/)?.[1] ?? 0);
if (pointCount < 500_000 || pointCount > 750_000) {
  throw new Error(`Неожиданное число точек в веб-облаке: ${pointCount}`);
}

async function filesUnder(relativeDirectory) {
  const result = [];
  const absoluteDirectory = path.join(projectRoot, relativeDirectory);
  for (const entry of await readdir(absoluteDirectory, { withFileTypes: true })) {
    const relativePath = path.posix.join(relativeDirectory, entry.name);
    if (entry.isDirectory()) result.push(...await filesUnder(relativePath));
    if (entry.isFile()) result.push(relativePath);
  }
  return result;
}

const assetFiles = [
  ...await filesUnder("public/assets"),
  ...await filesUnder("source-assets"),
];
const videoFiles = assetFiles.filter((relativePath) => relativePath.startsWith("public/assets/video/") && relativePath.endsWith(".mp4"));
if (videoFiles.length !== 2) {
  throw new Error(`Ожидалось ровно два веб-видео, найдено: ${videoFiles.length}`);
}
const videoDurations = {};
for (const relativePath of videoFiles) {
  const duration = mp4DurationSeconds(await readFile(path.join(projectRoot, relativePath)));
  if (Math.abs(duration - 20) > 0.05) {
    throw new Error(`Видео должно длиться 20 секунд: ${relativePath} = ${duration.toFixed(3)}`);
  }
  videoDurations[relativePath] = Number(duration.toFixed(3));
}
const hashes = new Map();
const auditedFileRecords = [];

for (const relativePath of assetFiles) {
  const absolutePath = path.join(projectRoot, relativePath);
  const bytes = await readFile(absolutePath);
  const digest = createHash("sha256").update(bytes).digest("hex");
  auditedFileRecords.push({ path: relativePath, bytes: (await stat(absolutePath)).size, sha256: digest });
  const duplicates = hashes.get(digest) ?? [];
  duplicates.push(relativePath);
  hashes.set(digest, duplicates);
}

const duplicateGroups = [...hashes.values()].filter((items) => items.length > 1);
if (duplicateGroups.length) {
  throw new Error(`Найдены побайтные дубли:\n${duplicateGroups.map((items) => items.join(" = ")).join("\n")}`);
}

const inventory = JSON.parse(await readFile(path.join(projectRoot, "docs/asset-inventory.json"), "utf8"));
const expectedInventory = JSON.stringify([...inventory.files].sort((a, b) => a.path.localeCompare(b.path)));
const actualInventory = JSON.stringify(auditedFileRecords.sort((a, b) => a.path.localeCompare(b.path)));
if (expectedInventory !== actualInventory) {
  throw new Error("docs/asset-inventory.json устарел; выполните npm run manifest");
}

console.log(JSON.stringify({
  requiredFiles: required.length,
  auditedAssets: assetFiles.length,
  vertexCount,
  pointCount,
  videoCount: videoFiles.length,
  videoDurations,
  centroid: centroid.map((value) => Number(value.toExponential(3))),
  duplicateGroups: 0,
}, null, 2));
