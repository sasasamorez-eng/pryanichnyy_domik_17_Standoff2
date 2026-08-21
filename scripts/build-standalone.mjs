import { build } from "esbuild";
import { gzipSync } from "node:zlib";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputDirectory = path.join(projectRoot, "standalone");
const outputPath = path.join(outputDirectory, "dom_mironovyh_3d.html");

const bundled = await build({
  entryPoints: [path.join(projectRoot, "src", "main.tsx")],
  bundle: true,
  minify: true,
  write: false,
  outdir: path.join(projectRoot, ".standalone-build"),
  format: "iife",
  platform: "browser",
  target: ["es2022"],
  define: {
    "process.env.NODE_ENV": '"production"',
    "import.meta.env.BASE_URL": '"/"',
  },
});

const scriptFile = bundled.outputFiles.find((file) => file.path.endsWith(".js"));
const styleFile = bundled.outputFiles.find((file) => file.path.endsWith(".css"));
if (!scriptFile || !styleFile) throw new Error("Не удалось собрать JavaScript или CSS");

async function asDataUrl(relativePath, mimeType) {
  const bytes = await readFile(path.join(projectRoot, "public", "assets", relativePath));
  return `data:${mimeType};base64,${bytes.toString("base64")}`;
}

const modelBytes = await readFile(path.join(projectRoot, "public", "assets", "model", "house.obj"));
const assets = {
  model: "",
  modelGzipBase64: gzipSync(modelBytes, { level: 9 }).toString("base64"),
  texture: await asDataUrl("textures/house-texture.png", "image/png"),
  hero: await asDataUrl("images/hero.webp", "image/webp"),
  detail: await asDataUrl("images/detail-carving.webp", "image/webp"),
  night: await asDataUrl("images/night.webp", "image/webp"),
  winterFacade: await asDataUrl("images/winter-facade.webp", "image/webp"),
  winterDetail: await asDataUrl("images/winter-detail.webp", "image/webp"),
  frontFacade: await asDataUrl("gallery/facade-front.webp", "image/webp"),
  frontFacadeThumb: await asDataUrl("gallery/facade-front-thumb.webp", "image/webp"),
  backFacade: await asDataUrl("gallery/facade-back.webp", "image/webp"),
  backFacadeThumb: await asDataUrl("gallery/facade-back-thumb.webp", "image/webp"),
  leftFacade: await asDataUrl("gallery/facade-left.webp", "image/webp"),
  leftFacadeThumb: await asDataUrl("gallery/facade-left-thumb.webp", "image/webp"),
  rightFacade: await asDataUrl("gallery/facade-right.webp", "image/webp"),
  rightFacadeThumb: await asDataUrl("gallery/facade-right-thumb.webp", "image/webp"),
  siteTop: await asDataUrl("gallery/site-top.webp", "image/webp"),
  siteTopThumb: await asDataUrl("gallery/site-top-thumb.webp", "image/webp"),
  pointCloud: await asDataUrl("pointcloud/house-cloud.ply", "application/octet-stream"),
  flightOrbit: await asDataUrl("video/flight-orbit.mp4", "video/mp4"),
  flightOrbitPoster: await asDataUrl("video/flight-orbit-poster.webp", "image/webp"),
  flightOverview: await asDataUrl("video/flight-overview.mp4", "video/mp4"),
  flightOverviewPoster: await asDataUrl("video/flight-overview-poster.webp", "image/webp"),
};

const safeAssets = JSON.stringify(assets)
  .replaceAll("<", "\\u003c")
  .replaceAll(">", "\\u003e")
  .replaceAll("&", "\\u0026");

const html = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#080a09">
  <meta name="description" content="Интерактивный архив Дома мещан Мироновых: 3D-модель, облако точек, фасады и два видеопролёта">
  <title>Дом мещан Мироновых — интерактивная 3D-модель</title>
  <style>${styleFile.text}</style>
</head>
<body>
  <div id="root"></div>
  <noscript>Для интерактивного просмотра необходимо включить JavaScript.</noscript>
  <script>window.__HOUSE_ASSETS__=${safeAssets};</script>
  <script>${scriptFile.text}</script>
</body>
</html>`;

await mkdir(outputDirectory, { recursive: true });
await writeFile(outputPath, html);
console.log(JSON.stringify({ output: outputPath, bytes: Buffer.byteLength(html), embedded: true }));
