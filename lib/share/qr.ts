/**
 * Minimal QR encoder (byte mode, ECC M) for share-card URLs.
 * Vendored algorithm adapted from public-domain QR references — no new npm dep.
 */

const ECC_CODEWORDS_PER_BLOCK: Record<number, number> = {
  1: 10,
  2: 16,
  3: 26,
  4: 18,
  5: 24,
  6: 18,
  7: 20,
  8: 24,
  9: 30,
  10: 18,
};

const NUM_ERROR_BLOCKS: Record<number, number> = {
  1: 1,
  2: 1,
  3: 1,
  4: 2,
  5: 2,
  6: 4,
  7: 4,
  8: 4,
  9: 4,
  10: 6,
};

const TOTAL_DATA: Record<number, number> = {
  1: 16,
  2: 28,
  3: 44,
  4: 64,
  5: 86,
  6: 108,
  7: 124,
  8: 154,
  9: 182,
  10: 216,
};

function gfMul(x: number, y: number) {
  if (x === 0 || y === 0) return 0;
  return EXP[(LOG[x]! + LOG[y]!) % 255]!;
}

const EXP = new Array<number>(512);
const LOG = new Array<number>(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]!;
})();

function rsGenerator(ecLen: number) {
  let g = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(g.length + 1).fill(0);
    for (let j = 0; j < g.length; j++) {
      next[j] ^= g[j]!;
      next[j + 1] ^= gfMul(g[j]!, EXP[i]!);
    }
    g = next;
  }
  return g;
}

function rsEncode(data: number[], ecLen: number) {
  const gen = rsGenerator(ecLen);
  const res = new Array(ecLen).fill(0);
  for (const b of data) {
    const factor = b ^ res[0]!;
    res.shift();
    res.push(0);
    for (let i = 0; i < ecLen; i++) {
      res[i] ^= gfMul(gen[i + 1] ?? 0, factor);
    }
  }
  return res;
}

function bitBuffer() {
  const bits: number[] = [];
  return {
    put(val: number, len: number) {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    },
    toBytes() {
      const out: number[] = [];
      for (let i = 0; i < bits.length; i += 8) {
        let b = 0;
        for (let j = 0; j < 8; j++) b = (b << 1) | (bits[i + j] ?? 0);
        out.push(b);
      }
      return out;
    },
    length: () => bits.length,
  };
}

function chooseVersion(byteLen: number) {
  for (let v = 1; v <= 10; v++) {
    const capacity = TOTAL_DATA[v]!;
    const charCountBits = v <= 9 ? 8 : 16;
    const needed = 4 + charCountBits + byteLen * 8 + 4;
    if (Math.ceil(needed / 8) <= capacity) return v;
  }
  return 10;
}

function buildDataCodewords(text: string, version: number) {
  const bytes = Array.from(new TextEncoder().encode(text));
  const buf = bitBuffer();
  buf.put(0b0100, 4);
  buf.put(bytes.length, version <= 9 ? 8 : 16);
  for (const b of bytes) buf.put(b, 8);
  const capacity = TOTAL_DATA[version]! * 8;
  const remain = capacity - buf.length();
  buf.put(0, Math.min(4, remain));
  while (buf.length() % 8 !== 0) buf.put(0, 1);
  const pad = [0xec, 0x11];
  let pi = 0;
  const data = buf.toBytes();
  while (data.length < TOTAL_DATA[version]!) {
    data.push(pad[pi % 2]!);
    pi++;
  }
  return data.slice(0, TOTAL_DATA[version]!);
}

function interleave(data: number[], version: number) {
  const ecLen = ECC_CODEWORDS_PER_BLOCK[version]!;
  const blocks = NUM_ERROR_BLOCKS[version]!;
  const shortDataLen = Math.floor(data.length / blocks);
  const longBlocks = data.length % blocks;
  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  let offset = 0;
  for (let i = 0; i < blocks; i++) {
    const size = shortDataLen + (i >= blocks - longBlocks ? 1 : 0);
    const block = data.slice(offset, offset + size);
    offset += size;
    dataBlocks.push(block);
    ecBlocks.push(rsEncode(block, ecLen));
  }
  const out: number[] = [];
  const maxData = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxData; i++) {
    for (const b of dataBlocks) if (i < b.length) out.push(b[i]!);
  }
  for (let i = 0; i < ecLen; i++) {
    for (const b of ecBlocks) out.push(b[i]!);
  }
  return out;
}

function moduleCount(version: number) {
  return 21 + (version - 1) * 4;
}

function placeFinders(mod: (boolean | null)[][], size: number) {
  const draw = (ox: number, oy: number) => {
    for (let y = -1; y <= 7; y++) {
      for (let x = -1; x <= 7; x++) {
        const xx = ox + x;
        const yy = oy + y;
        if (xx < 0 || yy < 0 || xx >= size || yy >= size) continue;
        // separator (white)
        if (x === -1 || y === -1 || x === 7 || y === 7) {
          mod[yy]![xx] = false;
          continue;
        }
        const on =
          x === 0 ||
          y === 0 ||
          x === 6 ||
          y === 6 ||
          (x >= 2 && x <= 4 && y >= 2 && y <= 4);
        mod[yy]![xx] = on;
      }
    }
  };
  draw(0, 0);
  draw(size - 7, 0);
  draw(0, size - 7);
}

function placeTiming(mod: (boolean | null)[][], size: number) {
  for (let i = 8; i < size - 8; i++) {
    const v = i % 2 === 0;
    if (mod[6]![i] == null) mod[6]![i] = v;
    if (mod[i]![6] == null) mod[i]![6] = v;
  }
}

function placeDark(mod: (boolean | null)[][], version: number) {
  mod[4 * version + 9]![8] = true;
}

function reserveFormat(mod: (boolean | null)[][], size: number) {
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      if (mod[8]![i] == null) mod[8]![i] = false;
      if (mod[i]![8] == null) mod[i]![8] = false;
    }
  }
  for (let i = 0; i < 8; i++) {
    if (mod[8]![size - 1 - i] == null) mod[8]![size - 1 - i] = false;
    if (mod[size - 1 - i]![8] == null) mod[size - 1 - i]![8] = false;
  }
}

function maskFn(mask: number, x: number, y: number) {
  switch (mask) {
    case 0:
      return (x + y) % 2 === 0;
    case 1:
      return y % 2 === 0;
    case 2:
      return x % 3 === 0;
    case 3:
      return (x + y) % 3 === 0;
    case 4:
      return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
    case 5:
      return ((x * y) % 2) + ((x * y) % 3) === 0;
    case 6:
      return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
    default:
      return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
  }
}

function formatBits(mask: number) {
  // ECC level M = 00
  const data = (0b00 << 3) | mask;
  let d = data << 10;
  const poly = 0x537;
  for (let i = 14; i >= 10; i--) {
    if ((d >>> i) & 1) d ^= poly << (i - 10);
  }
  return ((data << 10) | d) ^ 0x5412;
}

function applyFormat(mod: (boolean | null)[][], size: number, mask: number) {
  const bits = formatBits(mask);
  const positions: [number, number][] = [];
  for (let i = 0; i <= 5; i++) positions.push([8, i]);
  positions.push([8, 7], [8, 8], [7, 8]);
  for (let i = 5; i >= 0; i--) positions.push([i, 8]);
  for (let i = 0; i < 15; i++) {
    const bit = ((bits >>> (14 - i)) & 1) === 1;
    const [x, y] = positions[i]!;
    mod[y]![x] = bit;
  }
  for (let i = 0; i < 8; i++) {
    mod[8]![size - 1 - i] = ((bits >>> (14 - i)) & 1) === 1;
  }
  for (let i = 0; i < 7; i++) {
    mod[size - 7 + i]![8] = ((bits >>> (6 - i)) & 1) === 1;
  }
}

function placeData(mod: (boolean | null)[][], size: number, data: number[], mask: number) {
  let bitIdx = 0;
  const totalBits = data.length * 8;
  let direction = -1;
  for (let x = size - 1; x > 0; x -= 2) {
    if (x === 6) x--;
    for (let i = 0; i < size; i++) {
      const y = direction < 0 ? size - 1 - i : i;
      for (let dx = 0; dx < 2; dx++) {
        const xx = x - dx;
        if (mod[y]![xx] != null) continue;
        let bit = false;
        if (bitIdx < totalBits) {
          bit = ((data[bitIdx >> 3]! >>> (7 - (bitIdx & 7))) & 1) === 1;
          bitIdx++;
        }
        if (maskFn(mask, xx, y)) bit = !bit;
        mod[y]![xx] = bit;
      }
    }
    direction = -direction;
  }
}

function penalty(mod: boolean[][], size: number) {
  let score = 0;
  for (let y = 0; y < size; y++) {
    let run = 1;
    for (let x = 1; x < size; x++) {
      if (mod[y]![x] === mod[y]![x - 1]) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score++;
      } else run = 1;
    }
  }
  for (let x = 0; x < size; x++) {
    let run = 1;
    for (let y = 1; y < size; y++) {
      if (mod[y]![x] === mod[y - 1]![x]) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score++;
      } else run = 1;
    }
  }
  let dark = 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (mod[y]![x]) dark++;
  const pct = (dark * 100) / (size * size);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

/** Returns module matrix (true = dark). */
export function encodeQrMatrix(text: string): boolean[][] {
  const version = chooseVersion(new TextEncoder().encode(text).length);
  const size = moduleCount(version);
  const mod: (boolean | null)[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => null),
  );
  placeFinders(mod, size);
  placeTiming(mod, size);
  placeDark(mod, version);
  reserveFormat(mod, size);

  const data = interleave(buildDataCodewords(text, version), version);

  let best: boolean[][] | null = null;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const trial = mod.map((row) => row.slice());
    placeData(trial, size, data, mask);
    applyFormat(trial, size, mask);
    const solid = trial.map((row) => row.map((c) => Boolean(c)));
    const score = penalty(solid, size);
    if (score < bestScore) {
      bestScore = score;
      best = solid;
    }
  }
  return best!;
}

export function drawQrOnCanvas(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  sizePx: number,
  opts?: { pad?: number; dark?: string; light?: string },
) {
  const matrix = encodeQrMatrix(text);
  const n = matrix.length;
  const pad = opts?.pad ?? 2;
  const dark = opts?.dark ?? "#111111";
  const light = opts?.light ?? "#FFFFFF";
  const total = n + pad * 2;
  const cell = sizePx / total;
  ctx.fillStyle = light;
  ctx.fillRect(x, y, sizePx, sizePx);
  ctx.fillStyle = dark;
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      if (!matrix[row]![col]) continue;
      ctx.fillRect(
        x + (col + pad) * cell,
        y + (row + pad) * cell,
        Math.ceil(cell),
        Math.ceil(cell),
      );
    }
  }
}

/** QR 인코딩 URL. 짧은 경로 우선. */
export function shareQrUrl(origin: string, exhibitionId: string) {
  const base = origin.replace(/\/$/, "");
  return `${base}/e/${encodeURIComponent(exhibitionId)}?from=share`;
}
