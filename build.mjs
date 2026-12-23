import fs from "node:fs";
import path from "node:path";
import { faststartMp4 } from "./scripts/faststart-mp4.mjs";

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
  const dst = path.join(distDir, item);
  if (!fs.existsSync(src)) continue;
  if (item.endsWith(".mp4")) {
    faststartMp4(src, dst);
  } else {
    fs.cpSync(src, dst, { recursive: true });
  }
}

console.log("Built static assets into dist/");
