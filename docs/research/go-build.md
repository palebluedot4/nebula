---
checked: 2027-01-01
look_by: 2027-07-01
decides:
  - template/.claude/rules/go-build.md
  - template/Makefile.jinja
watches: go
---

# Building a Go program

Surveyed 2027-01-01. A dated record: re-check versions before acting on it.

**Question.** With Go 1.27, which build flags and settings does a small project need on day one, which are now defaults or
outdated, and which wait for a reason?

**Answer.** One line: `CGO_ENABLED=0 go build -trimpath -o dist/ ./...`. It is reproducible, static, and Go stamps the
version from the Git tag by itself. No `-s -w`, which release builds commonly add (section 2), no `GOFLAGS`, no
`toolchain` line. Only an image build needs `-X`, because it has no Git history. How Go code is written is in
[go-style.md](go-style.md); the image is in [docker.md](docker.md).

**Method.** Go's documentation, source and release notes 1.21 to the 1.28 draft were read. **Ran** means executed that day
with Go 1.27.5 on darwin/arm64 and Git 2.56.0, each case with its own empty caches. **Judgment** marks this survey's own
reasoning, **UNVERIFIED** what was not confirmed.

## 1. Day one

- **`CGO_ENABLED=0`.** A static program that runs in an image without a C library. A cross build has it by default, a native
  build does not, so state it. Not possible with a package that needs C.
- **`-trimpath`.** "For Go programs that don't need `cgo`, a reproducible build is as simple as compiling with
  `CGO_ENABLED=0 go build -trimpath`" ([Go blog](https://go.dev/blog/rebuild)). **Ran**: the same checksum from two folders with
  both, different ones without; without it the program contains the path of the build folder.
- **`-o dist/ ./...`.** Works for one command and for many. With a React site it is `dist/bin/`, and the site goes to
  `dist/web/`, because Vite empties its output directory first. **Ran**: a bare `go build ./...` in a module with a single command
  writes the program into the current folder. A module without a command fails with "no main packages to build": a library
  does not run `make build`; `go vet ./...` shows whether it compiles.
- **The version comes from Git.** Since [1.24](https://go.dev/doc/go1.24) the build sets the main module's version from the
  tag or commit. **Ran**: a tag gives `v0.1.0`, a later commit a pseudo-version, an edited or untracked file adds `+dirty`.
  `go run` and a build without `.git` give `(devel)`. `-buildvcs` is `auto`: leave it alone.
- **One Go version, in the `go` line** of `go.mod`. It is the required minimum; `setup-go` reads it, and Go downloads it
  when the local one is older. A `toolchain` line only suggests a newer one, and since
  [1.25](https://go.dev/doc/go1.25) Go no longer adds it. A program names the current patch release; a library names the
  oldest version it supports, since its users must have it.

```make
.PHONY: build
build: ## Build the commands into dist/
	CGO_ENABLED=0 go build -trimpath -o dist/ ./...
```

`dist/`, because `bin/` holds the pinned tools. Not part of `make check`, unless the project also has a React site, whose build is: the tests and the linter compile the code already.

```go
// version is set by the image build, which has no Git history.
var version string

func buildVersion() string {
	if version != "" {
		return version
	}
	if info, ok := debug.ReadBuildInfo(); ok {
		return info.Main.Version
	}
	return "unknown"
}
```

Only for a program that shows its version. **Ran** in all three cases. The matching stage of the Dockerfile:

```dockerfile
FROM golang:1.27.5-trixie@sha256:9e90ede802d84ae4c908cea5ebd9751386bd5c925d94e51c45b38844341e4e50 AS build
WORKDIR /src
ARG VERSION
RUN --mount=type=bind,target=. \
    --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 go build -trimpath -ldflags="-X main.version=${VERSION}" -o /out/app ./cmd/app
```

Called with `docker build --build-arg VERSION="$(git describe --tags --always --dirty)" .`. Without the argument, the program
says `(devel)`. The image sets `GOTOOLCHAIN=local`, so an image older than the `go` line fails at once (**ran**, outside
Docker). A newer image builds without a word.

## 2. When there is a reason

- **`-ldflags="-s"`: size matters**, as for a program that users download or an image that is pulled often. Release
  builds commonly have `-s -w`: it is [GoReleaser's default](https://goreleaser.com/customization/builds/go/), and
  [GitHub CLI](https://github.com/cli/cli/blob/trunk/.goreleaser.yml),
  [Terraform](https://github.com/hashicorp/terraform/blob/main/.github/scripts/get_product_version.sh) and
  [Kubernetes](https://github.com/kubernetes/kubernetes/blob/master/hack/lib/golang.sh), unless it builds for debugging,
  set it too. `-s` [already implies `-w`](https://pkg.go.dev/cmd/link). **Ran**, linux/amd64: 8.58 MB with `-trimpath`,
  5.84 MB with `-s` too, a third less; stack traces keep function, file and line. Another small HTTP program,
  linux/arm64, went from 4.4 to 2.2 MB after gzip, which is nearer to what a pull transfers. The price: no debugger, and
  `govulncheck` on the program can no longer see which functions are in it, so it reports every vulnerability of every
  module.
- **PGO: a service with real load.** A CPU profile from production, saved as `default.pgo` beside `main.go`, is used without
  a flag. Go's own figure is "around 2-14%". A profile from a laptop benchmark is not one.
- **`GOAMD64=v3`: known, recent servers.** The default `v1` runs everywhere.
- **`tool` lines and `go tool`: a generator that must match the code.** They "participate in minimal version selection", so a
  tool can raise the program's own dependencies. A tool with many of them gets its own `go.mod`. golangci-lint advises
  against this way of installing it; the template already pins its binary.
- **`go build -json`: a program reads the output.** **`GOCACHEPROG`:** a team shares a cache.
- **`go install module@version`:** for users of a published command. It gets the right version by itself.
- **A release workflow:** a clean checkout with `fetch-depth: 0`. **Ran**: a shallow clone does not see an older tag.

## 3. Outdated, or already the default

- `-a`, `-installsuffix cgo`, `-tags netgo`, `-extldflags "-static"`: `CGO_ENABLED=0` does it.
- `GOFLAGS` in a Makefile or in CI: it changes every Go command in silence. Write the flag where it is used.
- `GOEXPERIMENT`: for testing Go itself; "Use beyond that purpose is unsupported".
- `automaxprocs`: since 1.25 Go reads the container's CPU limit itself.
- `go vet` before `go test`: `go test` runs a part of it, and golangci-lint runs all of it. `go fix` is for the day of a Go
  upgrade; see go-style.md.
- **Caches in CI:** `setup-go` caches by default. In CI's image build, cache mounts start empty; accept that until it is slow.
- **One set of flags everywhere.** **Ran**: after a plain build (3 s), the first one with `-trimpath` took 4 s again, since the
  two share no cached packages.

## 4. Rules for an agent

For what no tool reports. `paths`: `**/go.mod`, `**/main.go`, `**/Dockerfile`.

- **GB-1** Read the version from `debug.ReadBuildInfo`. Use `-X` only in an image build, and run the result once to see it: a
  misspelled variable name is ignored without an error (**ran**).
- **GB-2** Build with `make build`. Never run a bare `go build ./...`; to see whether code compiles, use `go vet ./...`.
- **GB-3** Raise the Go version in the `go` line and in the Dockerfile together. Add no `toolchain` line.
- **GB-4** Do not send `.git` into an image build to get a version. **Ran**: files hidden by `.dockerignore` count as deleted,
  so the version ends in `+dirty`.
- **GB-5** Add no other build flag without a reason in the commit message. `-s -w` is common in programs that users
  download. On one server it saves little, and `govulncheck` on the program can no longer tell which vulnerable
  functions are in it.

## 5. Where this differs from pulsar's earlier survey

- **No `-s -w`**, there kept. A third of a small file is no gain for one server, and it blinds `govulncheck`.
- **Go's own version stamp first**, there `-X` with `git describe` everywhere. `-X` stays for the image alone.
- **One step in the Dockerfile**, there a separate download; see docker.md.
- **Same**: `CGO_ENABLED=0`, `-trimpath`, no PGO.

## 6. The case against, and what is open

- **Best counter-argument:** two sources for the version are one too many; `-X` everywhere would be one mechanism. But then
  `go install` shows nothing, and a wrong name fails in silence in every build rather than in one.
- **A trap in Go's stamp.** **Ran**: build a commit, then tag it, then build again: the old pseudo-version stays, because it is
  in the module cache. A new cache gives the tag. A release from a fresh CI machine is not affected. No Go issue was found.
- **What would change this:** a dependency that needs C; a program that ships to users by download (size, `-s`); Go 1.28,
  due in February 2027, whose draft notes promise builds about 20% faster and `GOAMD64=local`.
- **UNVERIFIED:** the Dockerfile stage, which was never built; whether the stale version is known to the Go team; that the
  rules change what an agent writes.
