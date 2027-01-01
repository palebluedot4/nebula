import assert from "node:assert/strict";
import { chmodSync } from "node:fs";
import { join } from "node:path";
import { test } from "vitest";
import { type Scratch, sample } from "./support.ts";

const check = (s: Scratch) => s.start("make", ["harness-check"]);

const breaks: Record<string, [change: (s: Scratch) => void, says: RegExp]> = {
  "a format hook that passes everything": [
    (s) => s.write(".claude/hooks/format.ts", ""),
    /format hook exits 0/,
  ],
  "a commit hook that passes everything": [
    (s) => s.write(".githooks/commit-msg", "#!/bin/sh\n"),
    /accepts a message without a type/,
  ],
  "a commit hook that cannot run": [
    (s) => chmodSync(join(s.dir, ".githooks/commit-msg"), 0o644),
    /refuses a correct message/,
  ],
  "a conflict that an update left": [
    (s) =>
      s.write(
        "a.txt",
        "<<<<<<< before updating\na\n=======\nb\n>>>>>>> after updating\n",
      ),
    /not resolved: a\.txt:1/,
  ],
  "a path in AGENTS.md that is gone": [
    (s) => s.write("AGENTS.md", "Read `docs/gone.md`.\n"),
    /AGENTS\.md names docs\/gone\.md/,
  ],
  "a link in docs/harness.md that is gone": [
    (s) => s.write("docs/harness.md", "[a](../gone.md#part)\n"),
    /docs\/harness\.md names gone\.md/,
  ],
};
for (const [name, [change, says]] of Object.entries(breaks))
  test.concurrent(`finds ${name}`, async (t) => {
    const s = sample(t, "node");
    change(s);
    const { status, stderr } = await check(s);
    assert.notEqual(status, 0);
    assert.match(stderr, says);
  });

test.concurrent("leaves alone what is not a path here", async (t) => {
  const s = sample(t, "node");
  s.write(
    "AGENTS.md",
    "`owner/repository`, `bin/later`, `make check`, <https://e.test/a>, " +
      "[a](https://e.test/b), [b](#part), [c](docs/harness.md), " +
      "`[d](gone.md)`, [`e`](docs/harness.md)\n",
  );
  const { status, stderr } = await check(s);
  assert.equal(status, 0, stderr);
});
