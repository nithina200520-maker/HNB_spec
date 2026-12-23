import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const CONTAINER_BOXES = new Set(["moov", "trak", "mdia", "minf", "stbl"]);
const INTERLEAVE_THRESHOLD_BYTES = 2 * 1024 * 1024;

function readBoxHeader(buf, offset, limit) {
  let size = buf.readUInt32BE(offset);
  const type = buf.toString("ascii", offset + 4, offset + 8);
  let headerSize = 8;

  if (size === 1) {
    if (offset + 16 > limit) {
      throw new Error(`Truncated 64-bit box "${type}" at offset ${offset}`);
    }
    size = Number(buf.readBigUInt64BE(offset + 8));
    headerSize = 16;
  } else if (size === 0) {
    size = limit - offset;
  }

  if (size < headerSize || offset + size > limit) {
    throw new Error(`Invalid MP4 box "${type}" at offset ${offset}`);
  }
  return { type, start: offset, size, headerSize };
}

function readTopLevelBoxes(fd, fileSize) {
  const boxes = [];
  const hdrBuf = Buffer.alloc(16);
  let pos = 0;

  while (pos + 8 <= fileSize) {
    fs.readSync(fd, hdrBuf, 0, 16, pos);
    const box = readBoxHeader(hdrBuf, 0, fileSize - pos);
    box.start = pos;
    boxes.push(box);
    pos += box.size;
  }
  return boxes;
}

function patchOffsetBoxes(moovBuf, start, end, delta) {
  let pos = start;
  while (pos + 8 <= end) {
    const { type, size, headerSize } = readBoxHeader(moovBuf, pos, end);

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

function parseTrackChunks(moovBuf, trakStart, trakEnd, trackIdx, mdatPayloadStart, mdatEnd) {
  let timescale = 0;
  const stts = [];
  const stsc = [];
  let sampleSize = 0;
  let sampleCount = 0;
  let stszStart = 0;
  let offsetBoxType = null;
  let offsetTableStart = 0;
  let origOffsets = null;

  function walk(start, end) {
    let pos = start;
    while (pos + 8 <= end) {
      const { type, size, headerSize } = readBoxHeader(moovBuf, pos, end);
      const body = pos + headerSize;

      if (CONTAINER_BOXES.has(type)) {
        walk(body, pos + size);
      } else if (type === "mdhd") {
        const version = moovBuf[body];
        timescale = moovBuf.readUInt32BE(body + (version === 1 ? 20 : 12));
      } else if (type === "stts") {
        const count = moovBuf.readUInt32BE(body + 4);
        for (let i = 0; i < count; i++) {
          stts.push([
            moovBuf.readUInt32BE(body + 8 + i * 8),
            moovBuf.readUInt32BE(body + 12 + i * 8),
          ]);
        }
      } else if (type === "stsc") {
        const count = moovBuf.readUInt32BE(body + 4);
        for (let i = 0; i < count; i++) {
          stsc.push([
            moovBuf.readUInt32BE(body + 8 + i * 12),
            moovBuf.readUInt32BE(body + 12 + i * 12),
          ]);
        }
      } else if (type === "stsz") {
        sampleSize = moovBuf.readUInt32BE(body + 4);
        sampleCount = moovBuf.readUInt32BE(body + 8);
        stszStart = body + 12;
      } else if (type === "stco" || type === "co64") {
        const count = moovBuf.readUInt32BE(body + 4);
        offsetBoxType = type;
        offsetTableStart = body + 8;
        origOffsets = new Array(count);
        for (let i = 0; i < count; i++) {
          origOffsets[i] =
            type === "stco"
              ? moovBuf.readUInt32BE(offsetTableStart + i * 4)
              : Number(moovBuf.readBigUInt64BE(offsetTableStart + i * 8));
        }
      }

      pos += size;
    }
  }

  walk(trakStart, trakEnd);

  if (!timescale || !stts.length || !stsc.length || !origOffsets) {
    return null;
  }

  const chunks = [];
  let sampleIdx = 0;
  let stscIdx = 0;
  let sttsIdx = 0;
  let sttsLeft = stts[0][0];
  let dts = 0;

  for (let chunkIdx = 0; chunkIdx < origOffsets.length; chunkIdx++) {
    const chunkNum = chunkIdx + 1;
    while (stscIdx + 1 < stsc.length && chunkNum >= stsc[stscIdx + 1][0]) {
      stscIdx++;
    }
    const samplesInChunk = stsc[stscIdx][1];
    if (sampleIdx + samplesInChunk > sampleCount) return null;

    const startTimeSec = dts / timescale;
    let len = 0;
    for (let j = 0; j < samplesInChunk; j++) {
      len += sampleSize || moovBuf.readUInt32BE(stszStart + sampleIdx * 4);
      sampleIdx++;
      while (sttsLeft === 0 && sttsIdx + 1 < stts.length) {
        sttsIdx++;
        sttsLeft = stts[sttsIdx][0];
      }
      if (sttsLeft > 0) {
        dts += stts[sttsIdx][1];
        sttsLeft--;
      }
    }

    const origOffset = origOffsets[chunkIdx];
    if (origOffset < mdatPayloadStart || origOffset + len > mdatEnd) {
      return null;
    }

    chunks.push({ trackIdx, chunkIdx, origOffset, len, timeSec: startTimeSec });
  }

  if (sampleIdx !== sampleCount) return null;

  return { offsetBoxType, offsetTableStart, chunks };
}

function buildInterleavePlan(moovBuf, moovHeaderSize, mdat) {
  const mdatPayloadStart = mdat.start + mdat.headerSize;
  const mdatEnd = mdat.start + mdat.size;
  const mdatPayloadLen = mdatEnd - mdatPayloadStart;

  const tracks = [];
  const allChunks = [];
  let pos = moovHeaderSize;

  while (pos + 8 <= moovBuf.length) {
    const { type, size, headerSize } = readBoxHeader(moovBuf, pos, moovBuf.length);
    if (type === "trak") {
      const parsed = parseTrackChunks(
        moovBuf,
        pos + headerSize,
        pos + size,
        tracks.length,
        mdatPayloadStart,
        mdatEnd
      );
      if (!parsed) return null;
      tracks.push({ offsetBoxType: parsed.offsetBoxType, offsetTableStart: parsed.offsetTableStart });
      allChunks.push(...parsed.chunks);
    }
    pos += size;
  }

  if (tracks.length < 2 || !allChunks.length) return null;

  // Verify chunks cover the entire mdat payload without overlap before reordering.
  const byOrig = [...allChunks].sort((a, b) => a.origOffset - b.origOffset);
  let totalBytes = 0;
  for (let i = 0; i < byOrig.length; i++) {
    totalBytes += byOrig[i].len;
    if (i > 0 && byOrig[i - 1].origOffset + byOrig[i - 1].len > byOrig[i].origOffset) {
      return null;
    }
  }
  if (totalBytes !== mdatPayloadLen) return null;

  const interleaved = [...allChunks].sort(
    (a, b) => a.timeSec - b.timeSec || a.trackIdx - b.trackIdx || a.chunkIdx - b.chunkIdx
  );

  // Only interleave if track starts or timestamp-ordered chunks are separated by > 2 MB.
  let maxJump = 0;
  for (let i = 1; i < interleaved.length; i++) {
    maxJump = Math.max(maxJump, Math.abs(interleaved[i].origOffset - interleaved[i - 1].origOffset));
  }
  if (maxJump <= INTERLEAVE_THRESHOLD_BYTES) return null;

  return { tracks, interleaved };
}

function copyFdRange(srcFd, dstFd, start, length, chunkBuf = Buffer.allocUnsafe(4 * 1024 * 1024)) {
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
 * interleaving chunks by timestamp when tracks are separated, and adjusting `stco`/`co64`.
 */
export function faststartMp4(inputPath, outputPath) {
  const inFd = fs.openSync(inputPath, "r");
  try {
    const fileSize = fs.fstatSync(inFd).size;
    const boxes = readTopLevelBoxes(inFd, fileSize);
    const ftyp = boxes.find((b) => b.type === "ftyp");
    const moov = boxes.find((b) => b.type === "moov");
    const mdats = boxes.filter((b) => b.type === "mdat");

    if (!ftyp || !moov || mdats.length !== 1) {
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.copyFileSync(inputPath, outputPath);
      return { changed: false, interleaved: false };
    }

    const mdat = mdats[0];
    const moovBuf = Buffer.allocUnsafe(moov.size);
    fs.readSync(inFd, moovBuf, 0, moov.size, moov.start);

    const plan = buildInterleavePlan(moovBuf, moov.headerSize, mdat);
    const moovAfterMdat = moov.start > mdat.start;

    if (!moovAfterMdat && !plan) {
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.copyFileSync(inputPath, outputPath);
      return { changed: false, interleaved: false };
    }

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

    let interleaved = false;
    if (plan) {
      let writeCursor = newMdatOffset + mdat.headerSize;
      const canPatch32 = plan.tracks.every((t) => {
        if (t.offsetBoxType !== "stco") return true;
        return writeCursor + mdat.size <= 0xffffffff;
      });
      if (canPatch32) {
        for (const chunk of plan.interleaved) {
          const track = plan.tracks[chunk.trackIdx];
          if (track.offsetBoxType === "stco") {
            moovBuf.writeUInt32BE(writeCursor, track.offsetTableStart + chunk.chunkIdx * 4);
          } else {
            moovBuf.writeBigUInt64BE(BigInt(writeCursor), track.offsetTableStart + chunk.chunkIdx * 8);
          }
          writeCursor += chunk.len;
        }
        interleaved = true;
      }
    }

    if (!interleaved) {
      patchOffsetBoxes(moovBuf, moov.headerSize, moovBuf.length, delta);
    }

    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    const outFd = fs.openSync(outputPath, "w");
    try {
      const copyBuf = Buffer.allocUnsafe(4 * 1024 * 1024);
      copyFdRange(inFd, outFd, ftyp.start, ftyp.size, copyBuf);
      fs.writeSync(outFd, moovBuf);
      for (const box of remainingBoxes) {
        if (box === mdat && interleaved) {
          const mdatHdr = Buffer.allocUnsafe(mdat.headerSize);
          fs.readSync(inFd, mdatHdr, 0, mdat.headerSize, mdat.start);
          fs.writeSync(outFd, mdatHdr);
          for (const chunk of plan.interleaved) {
            copyFdRange(inFd, outFd, chunk.origOffset, chunk.len, copyBuf);
          }
        } else {
          copyFdRange(inFd, outFd, box.start, box.size, copyBuf);
        }
      }
    } finally {
      fs.closeSync(outFd);
    }

    return { changed: true, delta, interleaved };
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
  console.log(
    `${path.basename(src)}: faststart=${result.changed} interleaved=${result.interleaved} delta=${result.delta ?? 0}`
  );
}
