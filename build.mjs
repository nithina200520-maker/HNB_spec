import fs from "node:fs";
import path from "node:path";

const distDir = path.resolve("dist");
fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

const entries = [
  "index.html",
  "style.css",
  "script.js",
  "Dilruba_Dilnasheen.mp3",
  "bro-sis.mp4",
  "nithu.mp4",
  "images",
];

for (const item of entries) {
  const src = path.resolve(item);
  if (fs.existsSync(src)) {
    fs.cpSync(src, path.join(distDir, item), { recursive: true });
  }
}

console.log("Built static assets into dist/");
