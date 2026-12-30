// Reverse the lines of a file, byte for byte.
//
// Run with no arguments (Node 22+): reads the only file in /input
// (<id>.in) and writes /output/<id>.out with the same <id>.
//
// Line rules, at the byte level:
//   - Only LF (0x0A) ends a line. CR and every other byte stay in the
//     line exactly as they were, so CRLF files keep their CRs and
//     arbitrary UTF-8 (NUL, U+FEFF, combining marks, astral characters)
//     passes through untouched. Nothing is ever decoded to a string.
//   - A trailing LF ends the last line; no extra empty line follows it.
//   - A final line without LF is still a line and gains an LF.
//   - An empty file produces an empty output file; a lone LF stays LF.
//
// The transform is O(n): one pass records line boundaries with the
// native Buffer.indexOf scan, then lines are copied in reverse order
// into a single preallocated output buffer written in one call.

const fs = require("node:fs");
const path = require("node:path");

const LF = 0x0a;

// Directories are fixed by the grader; the environment overrides exist
// only so the program can be exercised locally against fixture folders.
const inputDir = process.env.REVERSE_LINES_INPUT_DIR || "/input";
const outputDir = process.env.REVERSE_LINES_OUTPUT_DIR || "/output";

function reverseLines(data) {
  const len = data.length;
  if (len === 0) return data;

  // starts[i]..ends[i] is line i without its LF. A line is recorded at
  // each LF; a trailing segment after the last LF is a line only when
  // it is non-empty as a segment (i.e. the file does not end with LF).
  const starts = [];
  const ends = [];
  let pos = 0;
  for (;;) {
    const nl = data.indexOf(LF, pos);
    if (nl === -1) break;
    starts.push(pos);
    ends.push(nl);
    pos = nl + 1;
  }
  if (pos < len) {
    starts.push(pos);
    ends.push(len);
  }

  // Output size: same as input when it ends with LF, one byte more
  // (the final line's new LF) otherwise.
  const out = Buffer.allocUnsafe(data[len - 1] === LF ? len : len + 1);
  let writePos = 0;
  for (let i = starts.length - 1; i >= 0; i--) {
    const start = starts[i];
    const end = ends[i];
    if (end > start) {
      data.copy(out, writePos, start, end);
      writePos += end - start;
    }
    out[writePos++] = LF;
  }
  return out;
}

function main() {
  const entries = fs
    .readdirSync(inputDir)
    .filter((name) => fs.statSync(path.join(inputDir, name)).isFile());
  if (entries.length !== 1) {
    throw new Error(`expected exactly one file in ${inputDir}, got ${entries.length}`);
  }
  const inputName = entries[0];
  const id = inputName.endsWith(".in") ? inputName.slice(0, -3) : inputName;
  const data = fs.readFileSync(path.join(inputDir, inputName));
  const result = reverseLines(data);
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(path.join(outputDir, `${id}.out`), result);
}

main();
