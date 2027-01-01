---
checked: 2027-01-01
look_by: 2027-07-01
decides:
  - template/package.json.jinja
  - template/.oxlintrc.base.json.jinja
  - template/vite.config.ts
  - template/vitest.config.ts
watches: pnpm, oxlint, typescript, vitest, vite
---

# JavaScript toolchain

Surveyed 2027-01-01. A dated record: re-check versions before acting on it.

**Question.** Which package manager, runtime, formatter, linters and test runner
should a small Vite + React + TypeScript project use, when agents write most of
it, its gate must run fast and offline inside Claude Code's Bash sandbox, and its
Markdown may mix Chinese and English?

**Answer.** pnpm 12 with Node 26, not Bun. Prettier, markdownlint-cli2, oxlint,
`tsc` 7.1 and Vitest. Run the tools directly, never through `pnpm run`. Bun is
fast and capable, but GitHub sends no vulnerability alerts for `bun.lock`.
Revisit oxfmt at its 1.0.

**Read.** Vendor docs, release notes and upstream issues, all opened on
2027-01-01. Versions are from the npm registry and nodejs.org that day. "Ran"
means a run that day on macOS arm64, in a scratch folder inside Claude Code's
Bash sandbox: Node 26.15.1, Vite 8.4.6, plugin-react 6.4.0, oxlint 1.100.0,
TypeScript 7.1.2, Prettier 3.10.3, markdownlint-cli2 0.25.0, Vitest 5.1.2. A run
not repeated that day carries its own date. Bun and Biome were read about, not
run. **UNVERIFIED** marks what no primary source or run confirmed.

## 1. Package manager: Bun or pnpm

Bun 1.5.0 (2026-12-18) and pnpm 12.31.0 (2026-12-25) are both stable releases.
pnpm 12.0.0 (2026-08-26) was itself a Rust rewrite; its authors say ["it is
stable"](https://pnpm.io/blog/whats-different-in-pnpm-12).

| Point                    | Bun 1.5                                      | pnpm 12                                     |
| ------------------------ | -------------------------------------------- | ------------------------------------------- |
| Dependabot versions      | [Supported][gh-eco], from 1.1.39             | [Supported][gh-eco], v7 to v12              |
| Dependabot security      | [**Not supported**][gh-eco]                  | [Supported][gh-eco], with open bugs         |
| Dependency graph, alerts | [**Not listed**][gh-graph]                   | [Listed][gh-graph]                          |
| Minimum release age      | [Off by default][bunfig]                     | [1 day by default][pnpm-res]                |
| Lifecycle scripts        | Blocked, but for a [built-in list][bun-life] | [Blocked][pnpm-sec] unless in `allowBuilds` |
| Isolated installs        | [Opt-in][bun-iso] for a single package       | [Default][pnpm-nm]                          |
| Overrides                | Yes, [nested and version-scoped][bun-over]   | Yes, in `pnpm-workspace.yaml`               |
| Lockfile                 | `bun.lock`, JSONC text                       | `pnpm-lock.yaml`, YAML text                 |
| Pins its own version     | No: `packageManager` [ignored][bun-47875]    | Yes, through `packageManager`               |
| Provides Node            | No                                           | Yes, through `devEngines.runtime`           |

**What decides it.** Alerts come from the dependency graph, and `bun.lock` is
not in it. A Bun-only repo would get no alert for a vulnerable transitive
package. Bun can also write a `yarn.lock`, which brings alerts back, but the
security update job then [fails](https://github.com/dependabot/dependabot-core/issues/16813) (open). A [pull request][dep-17441] to fix
vulnerable packages in Bun lockfiles is open (2026-12-26). Also open: Dependabot
[ignores `bunfig.toml`](https://github.com/dependabot/dependabot-core/issues/15547), so Bun's release age does not hold for transitive
packages, and it uses [one built-in Bun](https://github.com/dependabot/dependabot-core/issues/15897) for every repo (1.4.2 today), which can
damage a lockfile written by another version.

**pnpm is not clean either.** Open Dependabot bugs: jobs fail when the pinned
pnpm 12 differs from [its own](https://github.com/dependabot/dependabot-core/issues/17187), 12.22.0 today; a transitive security update [reports success](https://github.com/dependabot/dependabot-core/issues/17369) and opens no pull
request (seen on pnpm 11); transitive fixes [fail with](https://github.com/dependabot/dependabot-core/issues/16915) or [ignore](https://github.com/dependabot/dependabot-core/issues/17110) `minimumReleaseAge`; and they
fail for a package [locked on several majors](https://github.com/dependabot/dependabot-core/issues/16434). So expect the alerts to arrive
and some automatic fixes not to. The manual fix is an override. With Bun, the
alert itself is missing.

If Bun is chosen anyway: set `linker = "isolated"`, `minimumReleaseAge` and
`trustedDependencies: []`, pin Bun in CI, and run `bun audit` on a schedule.

## 2. Bun as the runtime

| Tool                             | On Bun                                                                                       |
| -------------------------------- | -------------------------------------------------------------------------------------------- |
| Vite                             | [Documented by Bun][bun-vite]; uses Node unless `--bun` is passed                            |
| Playwright                       | Since 1.65, `bunx --bun playwright test`, [with limits][pw]: no watch mode, tsconfig ignored |
| Wrangler                         | Its docs [require Node][wrangler]                                                            |
| markdownlint-cli2, oxlint, `tsc` | No statement on Bun found, UNVERIFIED; the first two declare Node                            |

**Bun for packages, Node for tools** works by default, because Bun respects a
tool's `node` shebang. The cost is two runtimes to pin instead of one, neither
managed by the other, and the missing alerts of section 1. The gain is install
speed, which a small repo rarely notices.

**Ownership.** Anthropic [acquired Bun](https://bun.com/blog/bun-joins-anthropic) on 2025-12-02; it stays MIT. Bun was
then [rewritten from Zig to Rust](https://bun.com/blog/bun-in-rust), largely by Claude, and the rewrite first
shipped in 1.4.0 (2026-08-20). Disclosure: Anthropic also makes the model that
wrote this note.

**1.5 widened the scope.** `bun check` arrived in [1.4.3](https://bun.com/blog/bun-v1.4.3) (2026-10-10), `bun fmt` in
[1.4.4](https://bun.com/blog/bun-v1.4.4) (2026-10-22) and `bun lint` in [1.5.0](https://bun.com/blog/bun-v1.5) (2026-12-18). 1.5.0 has breaking
changes in a minor release, and neither `bun fmt` nor `bun lint` has a [language
server](https://github.com/oven-sh/bun/issues/51506). They are too new to be a gate (section 4).

## 3. Inside the agent sandbox

- **`pnpm run`** checks the install first and may try to repair it. With a
  read-only store and no network it once [failed](https://github.com/pnpm/pnpm/issues/15173); since 2026-09 it warns and
  runs the script anyway. Its store lock also [failed under Seatbelt](https://github.com/pnpm/pnpm/issues/16390), and now
  follows `XDG_RUNTIME_DIR`.
- **A version mismatch hangs.** In Claude Code's Bash sandbox every pnpm command
  [hangs](https://github.com/anthropics/claude-code/issues/98938) when the pinned pnpm is not the installed one (open).
- **`bun test`** [crashes](https://github.com/oven-sh/bun/issues/43824) where Seatbelt denies one sysctl (open). Anthropic's
  published sandbox profile allows it; that Claude Code ships the same profile
  is UNVERIFIED.
- **`bun run` and `bun install`** with `node_modules` read-only: no official
  statement found, UNVERIFIED. Any install must write there.

**What works with either:** the gate calls `node_modules/.bin/<tool>` or
`node --run <script>`, and installing stays a separate step outside the sandbox.
Vite needs one more flag. Its default config loader writes to
`node_modules/.vite-temp` and failed with EPERM where that is read-only (ran
2026-12-31); `--configLoader native` passed (ran). Send every cache to `.cache/`.

## 4. Formatter

| Point            | Prettier 3.10.3            | oxfmt 0.85.0                        | Biome 2.6.12                          |
| ---------------- | -------------------------- | ----------------------------------- | ------------------------------------- |
| Status           | Stable                     | Pre-1.0; [1.0 is planned][oxfmt-q4] | Stable                                |
| YAML             | Yes                        | Yes                                 | [Since 2.6][biome26] (2026-10-15)     |
| Markdown         | Yes                        | [Native since 0.72.0][oxfmt-log]    | [Since 2.6][biome26]                  |
| HTML             | Yes                        | Yes                                 | [Experimental][biome-lang], opt-in    |
| Same as Prettier | Is the reference           | About 96% of conformance files      | Markdown about 92%                    |
| Sorting          | Imports, Tailwind: plugins | Imports, Tailwind: built in         | Imports built in; Tailwind in nursery |
| Editors          | VS Code and others         | [Four, through LSP][oxfmt-ed]       | VS Code, Zed, JetBrains               |

All three format TSX, JSON and CSS.

**Prettier now.** It is the only stable tool here that covers every file type
needed. Its Chinese handling is settled: since [3.0](https://github.com/prettier/prettier/blob/main/website/blog/2023-07-05-3.0.0.md) "spaces are no longer
inserted between Latin characters and Chinese or Japanese characters", and
[3.10](https://github.com/prettier/prettier/blob/main/website/blog/2026-11-11-3.10.0.md) keeps line breaks around Chinese characters in every `proseWrap` mode.
Ran on a mixed Traditional Chinese file: no spaces added, line breaks and U+3000
kept, wide table columns aligned, second run unchanged. It formats 200 small
Markdown files in 0.25 s.

**oxfmt later.** It is the likely successor, but its native Markdown dates from
2026-10-05, it releases weekly with many breaking changes, and it records [more
than 300 differences](https://oxc.rs/docs/guide/usage/formatter/beyond-prettier.html) from Prettier across all languages, [29 of them for
Markdown](https://github.com/oxc-project/oxc/blob/main/crates/oxc_formatter_markdown/DIVERGENCES.md). Its 1.0 was a goal for the last quarter of 2026 and is not out. Some fix cases where Prettier changes meaning.
Output is close enough that switching at 1.0 should be a small diff. On one
10-line file of mixed Chinese and English it gave the same bytes as Prettier
(ran), too little to call it proven.

**Not `bun fmt`.** It claims to match Prettier on 9,648 of 9,731 tests, but open
bugs change Markdown content: a [broken code span](https://github.com/oven-sh/bun/issues/48603), an [extra line in an empty
fence](https://github.com/oven-sh/bun/issues/48602), a [destroyed table](https://github.com/oven-sh/bun/issues/51855).

### Markdown linter

**markdownlint-cli2 0.25.0 is still right.** It shares its engine with the
editor extension, is actively released, and its table rule [measures Chinese
characters at double width](https://github.com/DavidAnson/markdownlint/blob/main/doc/md060.md), as Prettier does. Turn off the rules Prettier owns,
line length included.

The newer challenger is [rumdl](https://github.com/rvben/rumdl) 0.5.0 (Rust, MIT, 96 rules, reads markdownlint
config). It is 0.x and releases every few days. Its draw is an opt-in rule for
spacing between Chinese and Latin text. Biome has 6 Markdown rules and
`bun lint` 21, too few to replace it.

## 5. Linter

**oxlint** (1.100.0; 1.99.0 is the newest at least 7 days old).

- **React:** hook rules, and 22 [React Compiler rules](https://github.com/oxc-project/website/blob/main/src/blog/2026-08-18-react-compiler-support.md) since 2026-08-18, the
  recommended ones on under `correctness`.
- **Accessibility:** jsx-a11y rules built in.
- **Type-aware:** [stable](https://github.com/oxc-project/website/blob/main/src/blog/2026-07-22-type-aware-linting-stable.md) since 2026-07-22 through `oxlint-tsgolint`, whose
  version 7.1.2000 tracks TypeScript 7.1.2, or [through `tsrs`](https://oxc.rs/docs/guide/usage/linter/type-aware.html) when that is
  installed. It covers 60 of 62 typescript-eslint
  rules, but is [outside oxlint's semver promise](https://oxc.rs/docs/guide/usage/linter/versioning.html). The template has it on from
  the start, mainly for floating promises.

**Not ESLint 10.17.0.** typescript-eslint says ["Our packages still need
TypeScript 6 or older to be installed as typescript"](https://typescript-eslint.io/users/dependency-versions/), so TypeScript 7 means
installing two compilers. `eslint-plugin-jsx-a11y` was last released in 2024 and
stops at ESLint 9.

**Not Biome.** Its React Compiler and floating-promise rules are still in
nursery, and its docs name [TypeScript 5.9][biome-lang] as the supported
version.

**Type checker: `tsc` 7.1.2.** tsrs, the Rust port, had its first stable release
on 2026-12-18 and 7.1.1 on 2026-12-31. An open bug lets [`--fast` miss a type
error](https://github.com/oxc-project/tsrs/issues/1481).

## 6. Test runner

**Vitest 5.1.2 for product code.** It uses Vite's own pipeline, so TSX and
`?raw` Markdown imports work as in the build. It fails when it finds no tests.
For the sandbox, set `cacheDir` and [`fsModuleCachePath`](https://github.com/vitest-dev/vitest/blob/main/docs/config/fsmodulecachepath.md) under `.cache/` and
pass `--configLoader native`. Set `allowOnly: false`, since a stray `.only`
[passes outside CI](https://github.com/vitest-dev/vitest/blob/main/docs/config/allowonly.md) by default. In the sandbox it exits 0 on the sample, and 1 on a wrong
expected text, a stray `.only` or no test files (ran).

**Not `node --test`.** It needs no package, and was the first choice for hook and script tests, but the template
pins Vitest anyway, and one runner is enough. It cannot test
components: Node's docs say ["`.tsx` files are unsupported"](https://github.com/nodejs/node/blob/main/doc/api/typescript.md), and it failed that
way (ran 2026-12-31).

**Not `bun test`.** It needs Bun as the runtime and does not use Vite's pipeline
or read `vitest.config`.

## 7. Vite+

[Released as 1.0](https://voidzero.dev/posts/announcing-vite-plus-1-0) on 2026-09-28, MIT. VoidZero [joined Cloudflare](https://voidzero.dev/posts/voidzero-cloudflare) on 2026-06-04
and says its projects stay MIT. Version 1.12.0 bundles Vite 8.4.5, Vitest 5.1.2,
Oxlint 1.99.0, Oxfmt 0.84.0 and tsrs 7.1.0; `vp check` formats, lints and
type-checks.

It does not make the choices moot. It still needs a package manager and Node,
and has no Markdown linter. It would also bring in pre-1.0 oxfmt and new tsrs
together, and it installs Vite under an alias, which Dependabot [skips](https://github.com/dependabot/dependabot-core/issues/17460). The
stack below uses the same Vite, Vitest and oxlint, so `vp migrate` stays a cheap
move later.

## 8. The smallest setup that proves it

One `.tsx` (a button with state that imports the `.md` with `?raw`), one `.md`
(mixed Chinese and English, with a table), `index.html`, an entry file, and one
test that renders the component with `renderToStaticMarkup`. That test needs no
DOM package; add happy-dom and Testing Library when a test must click something.

**Packages, exact versions on 2027-01-01:**

- `react` and `react-dom` 19.3.1; `@types/react` 19.3.4, `@types/react-dom`
  19.3.0
- `vite` 8.4.6, `@vitejs/plugin-react` 6.4.0, `vitest` 5.1.2
- `typescript` 7.1.2, `@types/node` 26.6.12
- `oxlint` 1.100.0, `prettier` 3.10.3, `markdownlint-cli2` 0.25.0

Beside them: pnpm 12.31.0 and Node 26.15.1. On 2027-01-01 a 7-day release age
admits all of these except oxlint 1.100.0 (published 2026-12-28, so from
2027-01-04); until then it gives 1.99.0.

**Each step must pass on the sample and fail on a broken copy:**

| Step                               | Good | Broken copy                                              | Result |
| ---------------------------------- | ---- | -------------------------------------------------------- | ------ |
| `prettier --check .`               | 0    | Bad formatting                                           | 1      |
| `markdownlint-cli2`                | 0    | Skipped heading level                                    | 1      |
| `oxlint --deny-warnings`           | 0    | Missing `alt`; state set during render; conditional hook | 1      |
| `tsc`                              | 0    | Wrong prop type                                          | 2      |
| `vite build --configLoader native` | 0    | Import of a missing `.md`                                | 1      |
| `vitest run --configLoader native` | 0    | Wrong expected text                                      | 1      |

All rows were run, with the hook rules below named. The first five tools took
0.7 seconds together.

**Traps that pass when they should fail** (ran):

- A hook inside a condition is **not reported** with only `correctness: error`.
  Set `react/rules-of-hooks` and `react/exhaustive-deps` to `error` by name.
- oxlint warnings exit 0 without `--deny-warnings`.
- `vite build` ignores type errors, and `tsc` ignores a missing `*.md?raw` file.
  The gate needs both.
- `node --test` exits 0 when its glob matches no file.

**After the sample goes.** These stay: `package.json`, the lockfile,
`pnpm-workspace.yaml`, every tool config, the gate targets and the `.cache/`
paths. The `.tsx`, `.md`, entry, `index.html` and test go.

Deleting the sample with nothing in its place turns the gate red: with no input,
`tsc` exits 2, Prettier 2, oxlint 1 and `vite build` 1 (ran). Replace it with
the first real page in the same change, or make each target skip when git tracks
no matching file. Keep the broken copies as fixtures of a harness test, so the
gate's ability to fail stays proven.

## 9. Conclusion

| Job          | Choice                                                            |
| ------------ | ----------------------------------------------------------------- |
| Packages     | pnpm 12, pinned in `packageManager`, 7-day `minimumReleaseAge`    |
| Runtime      | Node 26.15.1 (LTS), pinned in `devEngines.runtime`                |
| Build, types | Vite 8.4 with plugin-react, React 19.3; `tsc` 7.1.2               |
| Lint         | oxlint, hook rules named, with `oxlint-tsgolint`                  |
| Format       | Prettier 3.10.3, default `proseWrap: preserve`; markdownlint-cli2 |
| Tests        | Vitest 5.1.2, for the harness scripts too                         |

**Easy to undo:** the formatter, either linter, and adopting Vite+. The package
manager too while dependencies are few; Bun can migrate a `pnpm-lock.yaml`.

**Hard to undo:** the test runner once many tests use its mocks, any code
calling Bun-only APIs, and formatter widths once there is much content (one
large diff).

**Rejected:**

- Bun as package manager: no GitHub alerts or security updates for `bun.lock`.
- Bun as runtime: Wrangler requires Node, and most other tools here say nothing about Bun.
- `bun check`, `bun fmt`, `bun lint`: first released between 2026-10-10 and
  2026-12-18, with open bugs that change Markdown; no language server for the
  last two.
- oxfmt: pre-1.0, native Markdown only since 2026-10-05.
- Biome: Markdown is new, HTML experimental, key React rules in nursery.
- ESLint: needs a second, older TypeScript.
- rumdl: 0.x, and markdownlint-cli2 lacks nothing needed today.
- tsrs: first stable release on 2026-12-18, with a known missed error.
- Vite+: bundles two parts rejected above.

## What would change this

- **To Bun:** GitHub adds `bun.lock` to the dependency graph and to security
  updates ([#17441][dep-17441] is the one to watch), and Bun honors
  `packageManager` ([#47875][bun-47875]).
- **To oxfmt:** its 1.0, plus a clean run over a larger set of Chinese Markdown.
- **To Vite+:** the same oxfmt 1.0, and a settled tsrs.
- **To rumdl:** wanting spacing between Chinese and Latin text enforced.
- **Away from pnpm:** Dependabot repeatedly failing on the pnpm lockfile.

[bun-47875]: https://github.com/oven-sh/bun/issues/47875
[bun-iso]: https://github.com/oven-sh/bun/blob/main/docs/pm/isolated-installs.mdx
[bun-life]: https://github.com/oven-sh/bun/blob/main/docs/pm/lifecycle.mdx
[bun-over]: https://github.com/oven-sh/bun/blob/main/docs/pm/overrides.mdx
[bun-vite]: https://github.com/oven-sh/bun/blob/main/docs/guides/ecosystem/vite.mdx
[bunfig]: https://github.com/oven-sh/bun/blob/main/docs/runtime/bunfig.mdx
[biome-lang]: https://biomejs.dev/internals/language-support/
[biome26]: https://github.com/biomejs/website/blob/main/src/content/docs/blog/biome-v2-6.mdx
[dep-17441]: https://github.com/dependabot/dependabot-core/pull/17441
[gh-eco]: https://docs.github.com/en/code-security/reference/supply-chain-security/supported-ecosystems-and-repositories
[gh-graph]: https://docs.github.com/en/code-security/reference/supply-chain-security/dependency-graph-supported-package-ecosystems
[oxfmt-ed]: https://github.com/oxc-project/website/blob/main/src/docs/guide/usage/formatter/editors.md
[oxfmt-log]: https://github.com/oxc-project/oxc/blob/main/apps/oxfmt/CHANGELOG.md
[oxfmt-q4]: https://github.com/oxc-project/oxc/issues/28275
[pnpm-nm]: https://github.com/pnpm/pnpm.io/blob/main/docs/settings/node-modules.md
[pnpm-res]: https://github.com/pnpm/pnpm.io/blob/main/docs/settings/dependency-resolution.md
[pnpm-sec]: https://github.com/pnpm/pnpm.io/blob/main/docs/supply-chain-security.md
[pw]: https://github.com/microsoft/playwright/blob/main/docs/src/release-notes-js.md
[wrangler]: https://github.com/cloudflare/cloudflare-docs/blob/production/src/content/docs/workers/wrangler/install-and-update.mdx
