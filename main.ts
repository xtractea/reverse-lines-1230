// Byte-exact line reversal, second structure.
//
// Invocation contract (Node 22+, no arguments): take the single file
// sitting in /input, named <id>.in, and produce /output/<id>.out
// holding that file's lines in the opposite order.
//
// What counts as a line here is deliberately primitive:
//   * The byte 0x0A (LF) is the one and only line terminator.
//   * Everything else -- CR, NUL, a BOM, combining marks, astral
//     characters, arbitrary UTF-8 -- is payload and is copied
//     through untouched. The input is never decoded into a string,
//     so no normalisation can creep in.
//   * A file ending in LF has no phantom empty line after it.
//   * A last line missing its LF still counts, and the output
//     supplies the LF it lacked.
//   * Zero bytes in means a zero-byte answer file; a lone LF is one
//     empty line and stays a lone LF.
//
// Method: a single scan with Buffer.indexOf collects every line as a
// (begin, end) pair in one flat array, the pairs are then walked
// backwards and each span is copied into one preallocated buffer,
// followed by its LF. One read, one write, O(n) throughout.

const { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } =
  require("node:fs");
const { join: joinPath } = require("node:path");

const NEWLINE_BYTE = 10;

// The grader fixes both directories; the environment overrides exist
// purely so the same program can run against local fixture folders.
const SOURCE_DIR = process.env.REVERSE_LINES_INPUT_DIR || "/input";
const TARGET_DIR = process.env.REVERSE_LINES_OUTPUT_DIR || "/output";

// Collect line spans as a flat [begin0, end0, begin1, end1, ...]
// array, where each end excludes the LF that closed the line. The
// segment after the final LF joins the list only when it holds at
// least one byte, which is exactly the "no trailing LF" case.
function collectSpans(bytes) {
  const spans = [];
  let cursor = 0;
  let hit = bytes.indexOf(NEWLINE_BYTE, cursor);
  while (hit !== -1) {
    spans.push(cursor, hit);
    cursor = hit + 1;
    hit = bytes.indexOf(NEWLINE_BYTE, cursor);
  }
  if (cursor < bytes.length) {
    spans.push(cursor, bytes.length);
  }
  return spans;
}

// Walk the span table from its last pair to its first, copying each
// span and stamping an LF after it. The destination is sized up
// front: identical to the input when it already ends in LF, one
// byte longer when the final line needs its LF supplied.
function assembleReversed(bytes, spans) {
  const needsFinalLf = bytes[bytes.length - 1] !== NEWLINE_BYTE;
  const assembled = Buffer.allocUnsafe(bytes.length + (needsFinalLf ? 1 : 0));
  let writeAt = 0;
  for (let pair = spans.length - 2; pair >= 0; pair -= 2) {
    const begin = spans[pair];
    const end = spans[pair + 1];
    if (end > begin) {
      bytes.copy(assembled, writeAt, begin, end);
      writeAt += end - begin;
    }
    assembled[writeAt] = NEWLINE_BYTE;
    writeAt += 1;
  }
  return assembled;
}

function reversedBytes(bytes) {
  if (bytes.length === 0) {
    return bytes;
  }
  return assembleReversed(bytes, collectSpans(bytes));
}

// The input folder must hold exactly one regular file; anything else
// is a setup error worth failing loudly on rather than guessing.
function soleInputName(dir) {
  const regularFiles = readdirSync(dir).filter((name) =>
    statSync(joinPath(dir, name)).isFile(),
  );
  if (regularFiles.length !== 1) {
    throw new Error(
      `expected exactly one file in ${dir}, got ${regularFiles.length}`,
    );
  }
  return regularFiles[0];
}

function answerNameFor(inputName) {
  const stem = inputName.endsWith(".in") ? inputName.slice(0, -3) : inputName;
  return `${stem}.out`;
}

function run() {
  const inputName = soleInputName(SOURCE_DIR);
  const original = readFileSync(joinPath(SOURCE_DIR, inputName));
  const answer = reversedBytes(original);
  mkdirSync(TARGET_DIR, { recursive: true });
  writeFileSync(joinPath(TARGET_DIR, answerNameFor(inputName)), answer);
}

run();
