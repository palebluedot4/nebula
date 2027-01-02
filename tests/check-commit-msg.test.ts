import assert from "node:assert/strict";
import { symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "vitest";
import { problems } from "../template/scripts/harness/check-commit-msg.ts";
import { node, rendered, root, Scratch } from "./support.ts";

const long = "x".repeat(73);

const accepted: Record<string, string> = {
  "a header alone": "fix: correct a link\n",
  "a breaking change": "feat!: drop the old page\n",
  "an acronym first": "docs: HTML is prerendered\n",
  "72 characters": `fix: ${"x".repeat(67)}\n`,
  "72 characters, not bytes, of Chinese": `fix: ${"字".repeat(67)}\n`,
  "a wrapped body": "fix: a link\n\nIt was wrong.\n\nSo it is right now.\n",
  "a long URL alone": `fix: a link\n\nhttps://e.test/${long}\n`,
  "a long trailer": `fix: a link\n\nRefs: ${long}\n`,
  "a long indented line": `fix: a link\n\n    ${long}\n`,
  "a comment first": "# note\n\nfix: a link\n",
  "carriage returns": "fix: a link\r\n\r\nA body.\r\n",
  "a diff below the scissors": `fix: a link\n# ---- >8 ----\n${long}\n`,
  "git's fixup": "fixup! fix: a link\n",
  "git's merge": "Merge branch 'x'\n",
  "git's revert": 'Revert "fix: a link"\n',
  "git's revert of a revert": 'Reapply "fix: a link"\n',
};
for (const [name, message] of Object.entries(accepted))
  test(`accepts ${name}`, () => assert.deepEqual(problems(message), []));

const refused: Record<string, [message: string, reason: RegExp]> = {
  "an empty message": ["# only a comment\n", /empty/],
  "no type": ["correct a link\n", /<type>/],
  "an unknown type": ["wip: a link\n", /"wip" is not/],
  "a scope": ["fix(page): a link\n", /Scopes/],
  "a co-author": [
    "fix: a link\n\nCo-Authored-By: A <a@example.com>\n",
    /credits an AI/,
  ],
  "a line that credits an AI": [
    "fix: a link\n\n🤖 Generated with [Claude Code](https://claude.com)\n",
    /credits an AI/,
  ],
  "a co-author of git's own message": [
    "Merge branch 'x'\n\nCo-authored-by: A <a@example.com>\n",
    /credits an AI/,
  ],
  "no description": ["fix: \n", /<type>/],
  "two spaces": ["fix:  a link\n", /Two spaces/],
  "a capitalized word": ["fix: Correct it\n", /capitalized/],
  "a capitalized article": ["feat: A new link\n", /capitalized/],
  "a trailing period": ["fix: a link.\n", /period/],
  "73 characters": [`fix: ${"x".repeat(68)}\n`, /73 characters/],
  "no blank line": ["fix: a link\nbody\n", /blank line/],
  "a long body line": [`fix: a link\n\n${long} y\n`, /body line/],
};
for (const [name, [message, reason]] of Object.entries(refused))
  test(`refuses ${name}`, () => {
    const found = problems(message);
    assert.equal(found.length, 1, found.join("\n"));
    assert.match(found.join("\n"), reason);
  });

test("accepts only the scopes of the project, where it has some", () => {
  assert.deepEqual(problems("fix(api): a link\n", ["api", "web"]), []);
  assert.deepEqual(problems("fix: a link\n", ["api", "web"]), []);
  assert.match(
    problems("fix(page): a link\n", ["api", "web"]).join("\n"),
    /"page" is not a scope used here: api, web/,
  );
});

test("reports every problem at once", () =>
  assert.equal(problems("wip(x): Bad.\nbody\n").length, 5));

test("the commit-msg hook stops a real commit", (t) => {
  const s = new Scratch(t);
  symlinkSync(join(rendered("node"), "scripts"), join(s.dir, "scripts"));
  s.git("config", "core.hooksPath", join(rendered("node"), ".githooks"));
  const commit = (message: string) =>
    s.run("git", ["commit", "--allow-empty", "-m", message]);

  const early = commit("fix: a link");
  assert.notEqual(early.status, 0, "without the tools");
  assert.match(early.stderr, /make setup/);

  symlinkSync(join(root, "node_modules"), join(s.dir, "node_modules"));
  const bad = commit("Bad message");
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /was refused/);
  assert.equal(commit("fix(api): a link").status, 0);
  assert.equal(s.git("log", "--format=%s"), "fix(api): a link");
});

// What CI runs, on the commits of a push or a pull request.
test("--range checks each commit after the base, but not a bot's", (t) => {
  const s = new Scratch(t);
  const commit = (message: string, ...options: string[]) => {
    s.git("commit", "--allow-empty", "-m", message, ...options);
    return s.git("rev-parse", "HEAD");
  };
  const script = join(rendered("node"), "scripts/harness/check-commit-msg.ts");
  const check = (base: string, head: string, opener = "", main = "") =>
    s.run(node, [script, "--range", base, head, opener, main]);

  const old = commit("Before the rules");
  const bot = commit(
    "Bump a from 1 to 2",
    "--author=dependabot[bot] <bot@example.com>",
  );
  assert.equal(check(old, bot).status, 0, "a push with a bot's commit");
  assert.equal(check(old, bot, "dependabot[bot]").status, 0, "a bot's request");
  const claimed = check(old, bot, "octocat");
  assert.equal(claimed.status, 1, "a person's request, in a bot's name");
  assert.match(claimed.stderr, new RegExp(`^${bot} was refused`));
  assert.match(claimed.stderr, /only in a pull request that the bot opened/);

  assert.equal(check(old, bot, "octocat", bot).status, 0, "on main already");
  assert.equal(check(old, bot, "octocat", old).status, 1, "not on main yet");

  const wrong = commit("Wrong");
  assert.equal(check(old, wrong, "", wrong).status, 1, "a push to main");
  const right = commit("fix: a link");
  const got = check(old, right);
  assert.equal(got.status, 1);
  assert.match(got.stderr, new RegExp(`^${wrong} was refused`));
  assert.doesNotMatch(got.stderr, new RegExp(`${old}|${bot}|${right}`));

  // The base of a pull request can be a branch that was deleted since.
  const gone = check("origin/gone", right, "octocat", old);
  assert.equal(gone.status, 1, "a request whose base is gone");
  assert.match(gone.stderr, new RegExp(`^${wrong} was refused`, "m"));
  assert.doesNotMatch(gone.stderr, new RegExp(`${old}|${right}`));
  assert.equal(check("origin/gone", right, "octocat", wrong).status, 0);

  const fixup = commit("fixup! fix: a link");
  assert.match(check(right, fixup).stderr, /autosquash/);

  // GitHub gives zeros as the base of a new branch.
  assert.equal(check("0".repeat(40), right).status, 0, "a new branch");
  assert.equal(check("0".repeat(40), wrong).status, 1, "a new branch");
});
