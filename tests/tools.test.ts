import assert from "node:assert/strict";
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { type TestContext, test } from "vitest";
import { node, rendered, Scratch } from "./support.ts";
import {
  binaries,
  problems,
  sha256,
} from "../template/scripts/harness/tools.ts";

const pinned = [{ name: "tool", url: "https://e.test/tool", sha256: "0" }];

// A directory whose tools are as pinned.
function installed(t: TestContext): Scratch {
  const s = new Scratch(t);
  const files = ["package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml"];
  for (const file of files) s.write(file, file);
  s.write("node_modules/.pins", sha256(files.join("\0")));
  s.write("bin/.pins", sha256(JSON.stringify(pinned)));
  s.write("bin/tool", "");
  return s;
}

test("tools that are as pinned pass", (t) =>
  assert.deepEqual(problems(installed(t).dir, pinned), []));

test("a missing binary is named", (t) => {
  const s = installed(t);
  rmSync(join(s.dir, "bin/tool"));
  assert.deepEqual(problems(s.dir, pinned), ["bin/tool is not installed."]);
});

test("a changed pin is noticed", (t) => {
  const s = installed(t);
  const [tool] = pinned;
  const bumped = [{ name: "tool", url: `${tool?.url}-2`, sha256: "1" }];
  assert.match(problems(s.dir, bumped).join("\n"), /bin\/\.pins does not/);
});

test("a changed lockfile is noticed", (t) => {
  const s = installed(t);
  s.write("pnpm-lock.yaml", "changed");
  // From the root: an installation reads from the path what to download.
  assert.deepEqual(problems(s.dir, pinned), [
    "node_modules/.pins does not match the pinned versions.",
  ]);
});

test("a changed Python lockfile is noticed", (t) => {
  const s = installed(t);
  s.write("uv.lock", "one");
  s.write(".venv/.pins", sha256("one"));
  assert.deepEqual(problems(s.dir, pinned), []);
  s.write("uv.lock", "two");
  assert.match(problems(s.dir, pinned).join("\n"), /\.venv\/\.pins/);
});

test("the command fails, and says who fixes it", (t) => {
  const s = installed(t);
  const got = s.run(node, [
    join(rendered("react"), "scripts/harness/tools.ts"),
    "check",
  ]);
  assert.equal(got.status, 1);
  assert.match(got.stderr, /shfmt is not installed[^]*make setup/);
});

// The old stamp would fit again after going back to the old pins.
test("an installation that fails halfway does not count", (t) => {
  const s = installed(t);
  const script = join(rendered("react"), "scripts/harness/tools.ts");
  // Every request fails: nothing listens at this port.
  const env = { HTTPS_PROXY: "http://127.0.0.1:1", NODE_USE_ENV_PROXY: "1" };
  assert.equal(s.run(node, [script, "install"], { env }).status, 1);
  assert.ok(!existsSync(join(s.dir, "bin/.pins")));
});

test("every tool is pinned for each platform, and CI's only with CI", () => {
  const config = {
    languages: [],
    commitScopes: [],
    ci: true,
    postgres: false,
  };
  const names = (ci: boolean, platform: string) =>
    binaries({ ...config, ci }, platform).map(({ name }) => name);
  for (const system of ["darwin", "linux"])
    for (const arch of ["arm64", "x64"]) {
      const platform = `${system}-${arch}`;
      assert.deepEqual(names(false, platform), ["shellcheck", "shfmt"]);
      assert.deepEqual(names(true, platform).slice(2), [
        "actionlint",
        "zizmor",
      ]);
      const database = { ...config, languages: ["go"], postgres: true };
      assert.deepEqual(
        binaries({ ...database, ci: false }, platform)
          .slice(2)
          .map(({ name }) => name),
        ["golangci-lint", "sqlc"],
      );
      const terraform = { ...config, languages: ["terraform"], ci: false };
      assert.equal(binaries(terraform, platform).at(-1)?.name, "terraform");
    }
  assert.throws(() => names(true, "win32-x64"), /no shellcheck is pinned/);
});
