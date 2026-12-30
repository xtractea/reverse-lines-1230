# reverse-lines-1230

Reverses the lines of a file byte for byte: only LF ends a line, every
other byte (CR, NUL, BOM, combining marks, astral characters) is kept
exactly as it was, and each output line ends with LF.

## Run

```sh
node main.ts
```

Node 22+, standard library only, no arguments. The program reads the
only file in `/input` (`<id>.in`) and writes `/output/<id>.out`. An
empty input produces an empty output; a final line without a trailing
LF still counts as a line and gains one. The transform works on raw
bytes (never decoding to a string) in O(n) time with a single
preallocated output buffer, so million-line files reverse in well
under a second.
