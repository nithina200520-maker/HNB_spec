import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const CONTAINER_BOXES = new Set(["moov", "trak", "mdia", "minf", "stbl"]);

function readTopLevelBoxes(fd, fileSize) {
  const boxes = [];
  const hdrBuf = Buffer.alloc(16);
  let pos = 0;

  while (pos + 8 <= fileSize) {
    fs.readSync(fd, hdrBuf, 0, 16, pos);
    let size = hdrBuf.readUInt32BE(0);
    const type = hdrBuf.toString("ascii", 4, 8);
    let headerSize = 8;

    if (size === 1) {
      size = Number(hdrBuf.readBigUInt64BE(8));
      headerSize = 16;
    } else if (size === 0) {
      size = fileSize - pos;
    }

    if (size < headerSize || pos + size > fileSize) {
      throw new Error(`Invalid MP4 box "${type}" at offset ${pos}`);
    }

    boxes.push({ type, start: pos, size, headerSize });
    pos += size;
  }
  return boxes;
}

function patchOffsetBoxes(moovBuf, start, end, delta) {
  let pos = start;
  while (pos + 8 <= end) {
    let size = moovBuf.readUInt32BE(pos);
    const type = moovBuf.toString("ascii", pos + 4, pos + 8);
    let headerSize = 8;

    if (size === 1) {
      size = Number(moovBuf.readBigUInt64BE(pos + 8));
      headerSize = 16;
    } else if (size === 0) {
      size = end - pos;
    }

    if (size < headerSize || pos + size > end) break;

    if (CONTAINER_BOXES.has(type)) {
      patchOffsetBoxes(moovBuf, pos + headerSize, pos + size, delta);
    } else if (type === "stco") {
      const count = moovBuf.readUInt32BE(pos + headerSize + 4);
      const tableStart = pos + headerSize + 8;
      for (let i = 0; i < count; i++) {
        const offPos = tableStart + i * 4;
        const nextVal = moovBuf.readUInt32BE(offPos) + delta;
        if (nextVal < 0 || nextVal > 0xffffffff) {
          throw new Error(`stco offset out of 32-bit range: ${nextVal}`);
        }
        moovBuf.writeUInt32BE(nextVal, offPos);
      }
    } else if (type === "co64") {
      const count = moovBuf.readUInt32BE(pos + headerSize + 4);
      const tableStart = pos + headerSize + 8;
      const bigDelta = BigInt(delta);
      for (let i = 0; i < count; i++) {
        const offPos = tableStart + i * 8;
        const nextVal = moovBuf.readBigUInt64BE(offPos) + bigDelta;
        if (nextVal < 0n) {
          throw new Error(`co64 offset negative: ${nextVal}`);
        }
        moovBuf.writeBigUInt64BE(nextVal, offPos);
      }
    }

    pos += size;
  }
}

function copyFdRange(srcFd, dstFd, start, length) {
  const chunkBuf = Buffer.allocUnsafe(4 * 1024 * 1024);
  let remaining = length;
  let offset = start;
  while (remaining > 0) {
    const toRead = Math.min(chunkBuf.length, remaining);
    const bytesRead = fs.readSync(srcFd, chunkBuf, 0, toRead, offset);
    if (bytesRead <= 0) break;
    fs.writeSync(dstFd, chunkBuf, 0, bytesRead);
    offset += bytesRead;
    remaining -= bytesRead;
  }
}

/**
 * Rewrites an MP4 file so its `moov` atom sits right after `ftyp` (`faststart`),
 * adjusting `stco`/`co64` chunk offsets when `moov` follows `mdat`.
 */
export function faststartMp4(inputPath, outputPath) {
  const inFd = fs.openSync(inputPath, "r");
  try {
    const fileSize = fs.fstatSync(inFd).size;
    const boxes = readTopLevelBoxes(inFd, fileSize);
    const ftyp = boxes.find((b) => b.type === "ftyp");
    const moov = boxes.find((b) => b.type === "moov");
    const mdats = boxes.filter((b) => b.type === "mdat");

    if (!ftyp || !moov || mdats.length !== 1 || moov.start < mdats[0].start) {
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.copyFileSync(inputPath, outputPath);
      return { changed: false };
    }

    const mdat = mdats[0];
    const remainingBoxes = boxes.filter(
      (b) => b.type !== "ftyp" && b.type !== "moov" && b.type !== "free"
    );
    const newMdatOffset =
      ftyp.size +
      moov.size +
      remainingBoxes
        .slice(0, remainingBoxes.indexOf(mdat))
        .reduce((acc, b) => acc + b.size, 0);
    const delta = newMdatOffset - mdat.start;

    const moovBuf = Buffer.allocUnsafe(moov.size);
    fs.readSync(inFd, moovBuf, 0, moov.size, moov.start);
    patchOffsetBoxes(moovBuf, moov.headerSize, moovBuf.length, delta);

    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    const outFd = fs.openSync(outputPath, "w");
    try {
      copyFdRange(inFd, outFd, ftyp.start, ftyp.size);
      fs.writeSync(outFd, moovBuf);
      for (const box of remainingBoxes) {
        copyFdRange(inFd, outFd, box.start, box.size);
      }
    } finally {
      fs.closeSync(outFd);
    }

    return { changed: true, delta };
  } finally {
    fs.closeSync(inFd);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [src, dst] = process.argv.slice(2);
  if (!src || !dst) {
    console.error("Usage: node faststart-mp4.mjs <input.mp4> <output.mp4>");
    process.exit(1);
  }
  const tmpOut = dst === src ? `${dst}.faststart.tmp` : dst;
  const result = faststartMp4(path.resolve(src), path.resolve(tmpOut));
  if (tmpOut !== dst) {
    fs.renameSync(path.resolve(tmpOut), path.resolve(dst));
  }
  console.log(`${path.basename(src)}: faststart=${result.changed} delta=${result.delta ?? 0}`);
}
