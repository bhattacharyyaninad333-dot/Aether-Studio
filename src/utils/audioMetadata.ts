export interface ExtractedAudioMetadata {
  title?: string;
  artist?: string;
  album?: string;
  trackNumber?: number;
  year?: number;
  sampleRateLabel?: string;
  bitDepthLabel?: string;
  coverArtUrl?: string;
}

const MAX_HEADER_READ_BYTES = 10 * 1024 * 1024; // 10 MB upper bound for safe browser parsing

function detectImageMime(bytes: Uint8Array, declaredMime?: string): string | null {
  if (bytes.length < 12) return null;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'image/png';
  }
  // GIF: 47 49 46 38
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return 'image/gif';
  }
  // WEBP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  if (declaredMime && declaredMime.startsWith('image/')) {
    return declaredMime;
  }
  return null;
}

function createBlobUrlFromImageBytes(
  bytes: Uint8Array,
  declaredMime?: string
): string | undefined {
  const mime = detectImageMime(bytes, declaredMime);
  if (!mime) return undefined;
  try {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy.buffer], { type: mime });
    return URL.createObjectURL(blob);
  } catch {
    return undefined;
  }
}

function decodeAscii(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

function decodeId3Text(bytes: Uint8Array): string {
  if (bytes.length === 0) return '';
  const enc = bytes[0];
  const payload = bytes.subarray(1);
  try {
    if (enc === 0) {
      return new TextDecoder('iso-8859-1').decode(payload).replace(/\0+$/, '').trim();
    }
    if (enc === 1) {
      // UTF-16 with BOM
      if (payload.length >= 2 && payload[0] === 0xfe && payload[1] === 0xff) {
        return new TextDecoder('utf-16be').decode(payload.subarray(2)).replace(/\0+$/, '').trim();
      }
      if (payload.length >= 2 && payload[0] === 0xff && payload[1] === 0xfe) {
        return new TextDecoder('utf-16le').decode(payload.subarray(2)).replace(/\0+$/, '').trim();
      }
      return new TextDecoder('utf-16le').decode(payload).replace(/\0+$/, '').trim();
    }
    if (enc === 2) {
      return new TextDecoder('utf-16be').decode(payload).replace(/\0+$/, '').trim();
    }
    return new TextDecoder('utf-8').decode(payload).replace(/\0+$/, '').trim();
  } catch {
    return decodeAscii(payload).replace(/\0+$/, '').trim();
  }
}

function removeUnsync(data: Uint8Array): Uint8Array {
  const out: number[] = [];
  for (let i = 0; i < data.length; i++) {
    out.push(data[i]);
    if (data[i] === 0xff && i + 1 < data.length && data[i + 1] === 0x00) {
      i++;
    }
  }
  return new Uint8Array(out);
}

function readSyncsafe32(b: Uint8Array, o: number): number {
  return (
    ((b[o] & 0x7f) << 21) |
    ((b[o + 1] & 0x7f) << 14) |
    ((b[o + 2] & 0x7f) << 7) |
    (b[o + 3] & 0x7f)
  );
}

function readUint32BE(b: Uint8Array, o: number): number {
  return (
    ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0
  );
}

function readUint32LE(b: Uint8Array, o: number): number {
  return (
    (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0
  );
}

function findNullTerminator(
  data: Uint8Array,
  start: number,
  isDoubleByte: boolean
): number {
  if (!isDoubleByte) {
    for (let i = start; i < data.length; i++) {
      if (data[i] === 0) return i;
    }
    return data.length;
  }
  for (let i = start; i + 1 < data.length; i += 2) {
    if (data[i] === 0 && data[i + 1] === 0) return i;
  }
  return data.length;
}

function parseId3v2(bytes: Uint8Array, offset = 0): ExtractedAudioMetadata {
  const meta: ExtractedAudioMetadata = {};
  if (offset + 10 > bytes.length) return meta;
  if (
    bytes[offset] !== 0x49 ||
    bytes[offset + 1] !== 0x44 ||
    bytes[offset + 2] !== 0x33
  ) {
    return meta;
  }

  const versionMajor = bytes[offset + 3];
  const flags = bytes[offset + 5];
  const tagSize = readSyncsafe32(bytes, offset + 6);
  const tagEnd = Math.min(bytes.length, offset + 10 + tagSize);

  let pos = offset + 10;
  const isTagUnsync = (flags & 0x80) !== 0 && versionMajor < 4;

  // Extended header (v2.3 / v2.4)
  if ((flags & 0x40) !== 0 && pos + 4 <= tagEnd) {
    const extSize =
      versionMajor === 4 ? readSyncsafe32(bytes, pos) : readUint32BE(bytes, pos);
    pos += versionMajor === 4 ? extSize : extSize + 4;
  }

  let bestCoverBytes: Uint8Array | null = null;
  let bestCoverMime: string | undefined;
  let bestCoverPriority = -1; // prefer pictureType === 3 (Front Cover)

  while (pos < tagEnd) {
    if (bytes[pos] === 0x00) break;

    let frameId = '';
    let frameSize = 0;
    let frameFlags = 0;
    let headerLen = 0;

    if (versionMajor === 2) {
      if (pos + 6 > tagEnd) break;
      frameId = decodeAscii(bytes.subarray(pos, pos + 3));
      frameSize = (bytes[pos + 3] << 16) | (bytes[pos + 4] << 8) | bytes[pos + 5];
      headerLen = 6;
    } else {
      if (pos + 10 > tagEnd) break;
      frameId = decodeAscii(bytes.subarray(pos, pos + 4));
      if (!/^[A-Z0-9]{4}$/.test(frameId)) break;
      frameSize =
        versionMajor === 4
          ? readSyncsafe32(bytes, pos + 4)
          : readUint32BE(bytes, pos + 4);
      frameFlags = (bytes[pos + 8] << 8) | bytes[pos + 9];
      headerLen = 10;
    }

    if (frameSize <= 0 || pos + headerLen + frameSize > tagEnd) break;

    let payload = bytes.subarray(pos + headerLen, pos + headerLen + frameSize);
    if (
      isTagUnsync ||
      (versionMajor === 4 && (frameFlags & 0x0002) !== 0)
    ) {
      payload = removeUnsync(payload);
    }

    if (frameId === 'TIT2' || frameId === 'TT2') {
      const val = decodeId3Text(payload);
      if (val) meta.title = val;
    } else if (frameId === 'TPE1' || frameId === 'TP1') {
      const val = decodeId3Text(payload);
      if (val) meta.artist = val;
    } else if (frameId === 'TALB' || frameId === 'TAL') {
      const val = decodeId3Text(payload);
      if (val) meta.album = val;
    } else if (frameId === 'TRCK' || frameId === 'TRK') {
      const val = parseInt(decodeId3Text(payload).split('/')[0], 10);
      if (Number.isFinite(val) && val > 0) meta.trackNumber = val;
    } else if (frameId === 'TYER' || frameId === 'TDRC' || frameId === 'TYE') {
      const val = parseInt(decodeId3Text(payload).slice(0, 4), 10);
      if (Number.isFinite(val) && val > 1900) meta.year = val;
    } else if (frameId === 'APIC' && payload.length > 4) {
      const enc = payload[0];
      const mimeEnd = findNullTerminator(payload, 1, false);
      const mimeStr = decodeAscii(payload.subarray(1, mimeEnd)).toLowerCase();
      const picTypeIdx = mimeEnd + 1;
      if (picTypeIdx < payload.length) {
        const picType = payload[picTypeIdx];
        const isDouble = enc === 1 || enc === 2;
        const descEnd = findNullTerminator(payload, picTypeIdx + 1, isDouble);
        const imgStart = descEnd + (isDouble ? 2 : 1);
        if (imgStart < payload.length) {
          const imgBytes = payload.subarray(imgStart);
          const priority = picType === 3 ? 10 : picType === 0 ? 5 : 1;
          if (priority > bestCoverPriority && imgBytes.length > 16) {
            bestCoverPriority = priority;
            bestCoverBytes = imgBytes;
            bestCoverMime = mimeStr.includes('/') ? mimeStr : undefined;
          }
        }
      }
    } else if (frameId === 'PIC' && payload.length > 6) {
      const enc = payload[0];
      const fmt = decodeAscii(payload.subarray(1, 4)).toUpperCase();
      const picType = payload[4];
      const isDouble = enc === 1 || enc === 2;
      const descEnd = findNullTerminator(payload, 5, isDouble);
      const imgStart = descEnd + (isDouble ? 2 : 1);
      if (imgStart < payload.length) {
        const imgBytes = payload.subarray(imgStart);
        const priority = picType === 3 ? 10 : 2;
        if (priority > bestCoverPriority && imgBytes.length > 16) {
          bestCoverPriority = priority;
          bestCoverBytes = imgBytes;
          bestCoverMime = fmt === 'PNG' ? 'image/png' : 'image/jpeg';
        }
      }
    }

    pos += headerLen + frameSize;
  }

  if (bestCoverBytes) {
    meta.coverArtUrl = createBlobUrlFromImageBytes(bestCoverBytes, bestCoverMime);
  }

  return meta;
}

function parseFlacPictureBlock(block: Uint8Array): {
  bytes: Uint8Array;
  mime?: string;
  picType: number;
} | null {
  if (block.length < 32) return null;
  let pos = 0;
  const picType = readUint32BE(block, pos);
  pos += 4;
  const mimeLen = readUint32BE(block, pos);
  pos += 4;
  if (pos + mimeLen + 20 > block.length) return null;
  const mime = decodeAscii(block.subarray(pos, pos + mimeLen)).toLowerCase();
  pos += mimeLen;
  const descLen = readUint32BE(block, pos);
  pos += 4 + descLen + 16; // skip desc + width/height/depth/colors
  if (pos + 4 > block.length) return null;
  const dataLen = readUint32BE(block, pos);
  pos += 4;
  if (pos + dataLen > block.length || dataLen < 16) return null;
  return {
    bytes: block.subarray(pos, pos + dataLen),
    mime: mime.includes('/') ? mime : undefined,
    picType,
  };
}

function parseVorbisCommentPairs(
  block: Uint8Array,
  startOffset: number
): { meta: ExtractedAudioMetadata; pictureBlock?: Uint8Array } {
  const meta: ExtractedAudioMetadata = {};
  let pos = startOffset;
  if (pos + 4 > block.length) return { meta };
  const vendorLen = readUint32LE(block, pos);
  pos += 4 + vendorLen;
  if (pos + 4 > block.length) return { meta };
  const count = readUint32LE(block, pos);
  pos += 4;

  let pictureBlock: Uint8Array | undefined;

  for (let i = 0; i < count && pos + 4 <= block.length; i++) {
    const len = readUint32LE(block, pos);
    pos += 4;
    if (pos + len > block.length) break;
    const raw = new TextDecoder('utf-8').decode(block.subarray(pos, pos + len));
    pos += len;
    const eq = raw.indexOf('=');
    if (eq < 0) continue;
    const key = raw.slice(0, eq).toUpperCase();
    const val = raw.slice(eq + 1).trim();
    if (!val) continue;

    if (key === 'TITLE') meta.title = val;
    else if (key === 'ARTIST') meta.artist = val;
    else if (key === 'ALBUM') meta.album = val;
    else if (key === 'TRACKNUMBER') {
      const n = parseInt(val.split('/')[0], 10);
      if (Number.isFinite(n) && n > 0) meta.trackNumber = n;
    } else if (key === 'DATE' || key === 'YEAR') {
      const y = parseInt(val.slice(0, 4), 10);
      if (Number.isFinite(y) && y > 1900) meta.year = y;
    } else if (key === 'METADATA_BLOCK_PICTURE' && !pictureBlock) {
      try {
        const bin = atob(val);
        const arr = new Uint8Array(bin.length);
        for (let k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k);
        pictureBlock = arr;
      } catch {
        // ignore invalid base64
      }
    }
  }

  return { meta, pictureBlock };
}

function parseFlac(bytes: Uint8Array): ExtractedAudioMetadata {
  const meta: ExtractedAudioMetadata = {};
  if (
    bytes.length < 8 ||
    decodeAscii(bytes.subarray(0, 4)) !== 'fLaC'
  ) {
    return meta;
  }

  let pos = 4;
  let bestPicPriority = -1;
  let bestPic: { bytes: Uint8Array; mime?: string } | null = null;

  while (pos + 4 <= bytes.length) {
    const headerByte = bytes[pos];
    const isLast = (headerByte & 0x80) !== 0;
    const blockType = headerByte & 0x7f;
    const blockLen =
      (bytes[pos + 1] << 16) | (bytes[pos + 2] << 8) | bytes[pos + 3];
    pos += 4;
    if (pos + blockLen > bytes.length) break;

    const block = bytes.subarray(pos, pos + blockLen);
    if (blockType === 0 && block.length >= 18) {
      // STREAMINFO: sample rate (20 bits starting at byte 10) + bps (5 bits)
      const sr =
        (block[10] << 12) | (block[11] << 4) | ((block[12] & 0xf0) >>> 4);
      const bps = (((block[12] & 0x01) << 4) | ((block[13] & 0xf0) >>> 4)) + 1;
      if (sr > 0) {
        meta.sampleRateLabel = `${Number((sr / 1000).toFixed(1))} kHz`;
      }
      if (bps > 0) {
        meta.bitDepthLabel = `${bps}-bit`;
      }
    } else if (blockType === 4) {
      const parsed = parseVorbisCommentPairs(block, 0);
      Object.assign(meta, parsed.meta);
      if (parsed.pictureBlock && !bestPic) {
        const pic = parseFlacPictureBlock(parsed.pictureBlock);
        if (pic) bestPic = { bytes: pic.bytes, mime: pic.mime };
      }
    } else if (blockType === 6) {
      const pic = parseFlacPictureBlock(block);
      if (pic) {
        const priority = pic.picType === 3 ? 10 : pic.picType === 0 ? 5 : 1;
        if (priority > bestPicPriority) {
          bestPicPriority = priority;
          bestPic = { bytes: pic.bytes, mime: pic.mime };
        }
      }
    }

    pos += blockLen;
    if (isLast) break;
  }

  if (bestPic) {
    meta.coverArtUrl = createBlobUrlFromImageBytes(bestPic.bytes, bestPic.mime);
  }
  return meta;
}

function parseMp4(bytes: Uint8Array): ExtractedAudioMetadata {
  const meta: ExtractedAudioMetadata = {};

  function walkBoxes(start: number, end: number, path: string[]) {
    let pos = start;
    while (pos + 8 <= end) {
      let size = readUint32BE(bytes, pos);
      const type = decodeAscii(bytes.subarray(pos + 4, pos + 8));
      let headerSize = 8;
      if (size === 1 && pos + 16 <= end) {
        const hi = readUint32BE(bytes, pos + 8);
        const lo = readUint32BE(bytes, pos + 12);
        size = hi * 0x100000000 + lo;
        headerSize = 16;
      } else if (size === 0) {
        size = end - pos;
      }
      if (size < headerSize || pos + size > end) break;

      const boxStart = pos + headerSize;
      const boxEnd = pos + size;

      if (type === 'moov' || type === 'udta' || type === 'ilst') {
        walkBoxes(boxStart, boxEnd, [...path, type]);
      } else if (type === 'meta' && boxStart + 4 <= boxEnd) {
        walkBoxes(boxStart + 4, boxEnd, [...path, type]);
      } else if (path[path.length - 1] === 'ilst') {
        // Look inside item box for 'data' atom
        let childPos = boxStart;
        while (childPos + 8 <= boxEnd) {
          const cSize = readUint32BE(bytes, childPos);
          const cType = decodeAscii(bytes.subarray(childPos + 4, childPos + 8));
          if (cSize < 8 || childPos + cSize > boxEnd) break;
          if (cType === 'data' && cSize > 16) {
            const payload = bytes.subarray(childPos + 16, childPos + cSize);
            if (type === 'covr' && !meta.coverArtUrl) {
              meta.coverArtUrl = createBlobUrlFromImageBytes(payload);
            } else if (type === '\xa9nam') {
              meta.title = new TextDecoder('utf-8').decode(payload).trim();
            } else if (type === '\xa9ART') {
              meta.artist = new TextDecoder('utf-8').decode(payload).trim();
            } else if (type === '\xa9alb') {
              meta.album = new TextDecoder('utf-8').decode(payload).trim();
            } else if (type === '\xa9day') {
              const y = parseInt(new TextDecoder('utf-8').decode(payload).slice(0, 4), 10);
              if (Number.isFinite(y) && y > 1900) meta.year = y;
            } else if (type === 'trkn' && payload.length >= 4) {
              const trk = (payload[2] << 8) | payload[3];
              if (trk > 0) meta.trackNumber = trk;
            }
          }
          childPos += cSize;
        }
      }

      pos += size;
    }
  }

  walkBoxes(0, bytes.length, []);
  return meta;
}

function parseOgg(bytes: Uint8Array): ExtractedAudioMetadata {
  // Concatenate first few Ogg page payloads to inspect Vorbis/Opus comment headers
  const chunks: Uint8Array[] = [];
  let pos = 0;
  let pages = 0;
  while (pos + 27 <= bytes.length && pages < 12) {
    if (decodeAscii(bytes.subarray(pos, pos + 4)) !== 'OggS') break;
    const segCount = bytes[pos + 26];
    if (pos + 27 + segCount > bytes.length) break;
    let bodyLen = 0;
    for (let i = 0; i < segCount; i++) {
      bodyLen += bytes[pos + 27 + i];
    }
    const bodyStart = pos + 27 + segCount;
    if (bodyStart + bodyLen > bytes.length) break;
    chunks.push(bytes.subarray(bodyStart, bodyStart + bodyLen));
    pos = bodyStart + bodyLen;
    pages++;
  }

  const totalLen = chunks.reduce((s, c) => s + c.length, 0);
  const merged = new Uint8Array(totalLen);
  let writePos = 0;
  for (const c of chunks) {
    merged.set(c, writePos);
    writePos += c.length;
  }

  // Locate OpusTags or \x03vorbis
  const text = decodeAscii(merged.subarray(0, Math.min(merged.length, 4096)));
  const opusIdx = text.indexOf('OpusTags');
  if (opusIdx >= 0) {
    const parsed = parseVorbisCommentPairs(merged, opusIdx + 8);
    if (parsed.pictureBlock) {
      const pic = parseFlacPictureBlock(parsed.pictureBlock);
      if (pic) {
        parsed.meta.coverArtUrl = createBlobUrlFromImageBytes(pic.bytes, pic.mime);
      }
    }
    return parsed.meta;
  }
  const vorbisIdx = text.indexOf('\x03vorbis');
  if (vorbisIdx >= 0) {
    const parsed = parseVorbisCommentPairs(merged, vorbisIdx + 7);
    if (parsed.pictureBlock) {
      const pic = parseFlacPictureBlock(parsed.pictureBlock);
      if (pic) {
        parsed.meta.coverArtUrl = createBlobUrlFromImageBytes(pic.bytes, pic.mime);
      }
    }
    return parsed.meta;
  }

  return {};
}

function parseWav(bytes: Uint8Array): ExtractedAudioMetadata {
  const meta: ExtractedAudioMetadata = {};
  if (
    bytes.length < 12 ||
    decodeAscii(bytes.subarray(0, 4)) !== 'RIFF' ||
    decodeAscii(bytes.subarray(8, 12)) !== 'WAVE'
  ) {
    return meta;
  }

  let pos = 12;
  while (pos + 8 <= bytes.length) {
    const id = decodeAscii(bytes.subarray(pos, pos + 4));
    const size = readUint32LE(bytes, pos + 4);
    const dataStart = pos + 8;
    if (dataStart + size > bytes.length) break;

    if (id === 'fmt ' && size >= 16) {
      const sr = readUint32LE(bytes, dataStart + 4);
      const bps = bytes[dataStart + 14] | (bytes[dataStart + 15] << 8);
      if (sr > 0) meta.sampleRateLabel = `${Number((sr / 1000).toFixed(1))} kHz`;
      if (bps > 0) meta.bitDepthLabel = `${bps}-bit`;
    } else if (id.toLowerCase() === 'id3 ') {
      const id3Meta = parseId3v2(bytes, dataStart);
      Object.assign(meta, id3Meta);
    }

    pos = dataStart + size + (size % 2);
  }
  return meta;
}

export async function extractAudioMetadata(
  file: File
): Promise<ExtractedAudioMetadata> {
  try {
    const sliceSize = Math.min(file.size, MAX_HEADER_READ_BYTES);
    const buffer = await file.slice(0, sliceSize).arrayBuffer();
    const bytes = new Uint8Array(buffer);
    if (bytes.length < 12) return {};

    const head4 = decodeAscii(bytes.subarray(0, 4));
    if (head4.startsWith('ID3')) {
      return parseId3v2(bytes, 0);
    }
    if (head4 === 'fLaC') {
      return parseFlac(bytes);
    }
    if (head4 === 'OggS') {
      return parseOgg(bytes);
    }
    if (head4 === 'RIFF') {
      return parseWav(bytes);
    }
    if (decodeAscii(bytes.subarray(4, 8)) === 'ftyp') {
      return parseMp4(bytes);
    }
    return {};
  } catch {
    return {};
  }
}

export function buildFolderArtworkMap(
  files: File[]
): Map<string, string> {
  const candidates = new Map<string, Array<{ name: string; file: File }>>();

  for (const file of files) {
    const isImage =
      file.type.startsWith('image/') ||
      /\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name);
    if (!isImage) continue;

    const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath;
    const dir =
      rel && rel.includes('/')
        ? `/${rel.split('/').slice(0, -1).join('/')}`
        : '/Local Imports';

    const list = candidates.get(dir) ?? [];
    list.push({ name: file.name.toLowerCase(), file });
    candidates.set(dir, list);
  }

  const PRIORITY_NAMES = ['cover', 'folder', 'front', 'album', 'artwork'];
  const result = new Map<string, string>();

  for (const [dir, list] of candidates.entries()) {
    list.sort((a, b) => {
      const aScore = PRIORITY_NAMES.findIndex((p) => a.name.startsWith(p));
      const bScore = PRIORITY_NAMES.findIndex((p) => b.name.startsWith(p));
      const normA = aScore === -1 ? 99 : aScore;
      const normB = bScore === -1 ? 99 : bScore;
      return normA - normB;
    });
    if (list[0]) {
      result.set(dir, URL.createObjectURL(list[0].file));
    }
  }

  return result;
}
