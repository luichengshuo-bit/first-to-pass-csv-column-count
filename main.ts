const fs = require("node:fs");
const path = require("node:path");

const inputDir = "/input";
const outputDir = "/output";

const inputFile = fs
  .readdirSync(inputDir)
  .find((name) => name.endsWith(".in"));

const id = inputFile.slice(0, -3);
const inputPath = path.join(inputDir, inputFile);
const outputPath = path.join(outputDir, `${id}.out`);

const buf = fs.readFileSync(inputPath);
const len = buf.length;
const lines = [];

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

  lines.push(count.toString());
}

const output =
  lines.length === 0
    ? Buffer.alloc(0)
    : Buffer.from(`${lines.join("\n")}\n`, "utf8");

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(outputPath, output);
