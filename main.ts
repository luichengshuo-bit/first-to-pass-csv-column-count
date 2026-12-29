/**
 * Scanner contract:
 * - The input is read as raw bytes; lines are separated ONLY by LF (0x0A).
 * - Each line starts with inQuote=false and count=1.
 * - A quote toggles inQuote unless it is a doubled quote inside a quoted field,
 *   in which case both bytes are consumed and inQuote remains true.
 * - A comma counts only when !inQuote.
 * - CR, VT, FF, U+0085, U+2028, U+2029 are ordinary bytes and never split lines.
 * - Empty lines count as 1. A trailing LF does not create an extra empty line.
 * - A final line without LF is still processed. No trimming or regex is used.
 * - Output is each line's count in ASCII decimal followed by LF; 0-byte input
 *   produces 0-byte output.
 */

const fs = require("node:fs");
const path = require("node:path");

const inputDir = "/input";
const outputDir = "/output";

function countColumnsPerLine(buf) {
  const len = buf.length;
  const counts = [];
  let i = 0;

  while (i < len) {
    let count = 1;
    let inQuote = false;

    while (i < len) {
      const b = buf[i];

      if (b === 0x0a) {
        i++;
        break;
      }

      if (b === 0x22) {
        if (inQuote && i + 1 < len && buf[i + 1] === 0x22) {
          i += 2;
        } else {
          inQuote = !inQuote;
          i++;
        }
      } else if (b === 0x2c && !inQuote) {
        count++;
        i++;
      } else {
        i++;
      }
    }

    counts.push(count);
  }

  return counts;
}

function encodeCounts(counts) {
  if (counts.length === 0) {
    return Buffer.alloc(0);
  }

  let capacity = Math.max(64, counts.length * 4);
  let out = Buffer.allocUnsafe(capacity);
  let pos = 0;
  const scratch = Buffer.allocUnsafe(24);

  const ensure = (needed) => {
    const required = pos + needed;
    if (required <= capacity) {
      return;
    }

    let nextCapacity = capacity;
    while (nextCapacity < required) {
      nextCapacity *= 2;
    }

    const next = Buffer.allocUnsafe(nextCapacity);
    out.copy(next, 0, 0, pos);
    out = next;
    capacity = nextCapacity;
  };

  for (let idx = 0; idx < counts.length; idx++) {
    let n = counts[idx];
    let k = scratch.length;

    if (n === 0) {
      scratch[--k] = 0x30;
    } else {
      while (n > 0) {
        scratch[--k] = 0x30 + (n % 10);
        n = Math.floor(n / 10);
      }
    }

    const digits = scratch.length - k;
    ensure(digits + 1);

    for (let j = k; j < scratch.length; j++) {
      out[pos++] = scratch[j];
    }
    out[pos++] = 0x0a;
  }

  return out.subarray(0, pos);
}

const inputFile = fs
  .readdirSync(inputDir)
  .find((name) => name.endsWith(".in"));

if (inputFile === undefined) {
  throw new Error("No .in file found in /input");
}

const id = inputFile.slice(0, -3);
const inputPath = path.join(inputDir, inputFile);
const outputPath = path.join(outputDir, `${id}.out`);

const input = fs.readFileSync(inputPath);
const counts = countColumnsPerLine(input);
const output = encodeCounts(counts);

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(outputPath, output);
