---
checked: 2027-01-01
look_by: 2027-07-01
decides:
  - template/docs/harness.md.jinja
  - template/internal/postgres/postgrestest/compose.yaml.jinja
watches: docker, buildkit
---

# Docker

Surveyed 2027-01-01. A dated record: re-check versions and digests before acting on it.

**Question.** Who decides how a Dockerfile and a Compose file are written, which tools format and check them, what is a
good minimal file for Go, Python and TypeScript today, and what of this belongs in the template?

**Answer.** Follow Docker's own pages, and each language's container page for its steps. No formatter and no extra
linter: BuildKit's built-in checks are enough, and they run in CI, where the image is built. Version one of the template
ships no Dockerfile; this page is the source to copy from when a project first ships an image.

**Method.** Pages were read as source files on GitHub. **Ran** means executed that day (Docker CLI 29.9.3, Compose 5.7.1,
uv 0.14.0). The sandbox cannot reach the Docker daemon, so **no image on this page was built**. **Judgment** marks this
survey's own reasoning, **UNVERIFIED** what was not confirmed.

## 1. The authorities, in order

1. The [Dockerfile reference](https://docs.docker.com/reference/dockerfile/) and the
   [Compose file reference](https://docs.docker.com/reference/compose-file/): they define the languages.
2. Docker's [best practices](https://docs.docker.com/build/building/best-practices/), and its
   [build checks](https://docs.docker.com/build/checks/): much of the same advice as code, about twenty rules.
3. The language's page: [Go](https://hub.docker.com/_/golang), [uv](https://docs.astral.sh/uv/guides/integration/docker/),
   [pnpm](https://pnpm.io/docker), [Node.js](https://github.com/nodejs/docker-node/blob/main/docs/BestPractices.md),
   [PostgreSQL](https://hub.docker.com/_/postgres).
4. [hadolint](https://github.com/hadolint/hadolint)'s rules: a second opinion, not an authority.

Where they disagree:

- **Alpine or Debian.** Docker recommends Alpine; the Go image page calls its Alpine variant "highly experimental, and
  _not_ officially supported by the Go project". Side: Debian to build, then no distribution (Go) or the matching `slim`.
- **`--platform` in `FROM`.** hadolint DL3029 forbids it; Docker's
  [multi-platform guide](https://docs.docker.com/build/building/multi-platform/) is built on it. Side: Docker.

## 2. Formatter: none

- [dockerfmt](https://github.com/reteps/dockerfmt) is the only serious one: 1.0.0 on 2026-11-14, BuildKit's parser, shfmt
  for `RUN`, a check mode, and a test that each instruction still means the same. Against it: in practice one maintainer;
  bugs that changed a build's meaning (a dropped second heredoc, a rewritten JSON `CMD`) fixed as late as 2026-11-07; no
  release checksums yet (#89). **Not run here**: this is from its docs, tests and release notes.
- The rest: dprint-plugin-dockerfile is 0.x and needs dprint; dockfmt stopped in 2018; hadolint does not format; Prettier
  has no Dockerfile support, and prettier-plugin-sh wraps dockerfmt.
- **Judgment:** fifteen lines give a formatter nothing to do. Trigger: several Dockerfiles, and format noise in reviews.

## 3. Linter: the built-in checks, in CI only

- Every build prints them as warnings; `docker build --check .` only checks, and exits non-zero on a finding. It needs the
  daemon and the registry. **Ran** in the sandbox: "permission denied while trying to connect to the docker API". So it
  cannot be in an offline `make check`. A CI job runs `docker build --check .`, then `docker build .`, the real test.
- No `# check=error=true`: with it "it is recommended to pin the Dockerfile syntax to a specific version. Otherwise, your
  build may start to fail when new checks are added". The separate step is the same gate.
- hadolint (2.20.0, 2026-12-31) adds ShellCheck inside `RUN`, a root-user rule and `pipefail`. Its last three releases each
  announce new warnings on existing files. Trigger: a `RUN` with real shell logic. **Not run here.**
- `docker compose config --quiet` needs no daemon. **Ran**: a misspelled key fails with exit 1.

## 4. Current syntax: worth having in a small project?

**From the first file:**

- `# syntax=docker/dockerfile:1`. A frontend is built in, "but it's recommended to use an external image to make sure that
  all users use the same version on the builder and to pick up bug fixes automatically"
  ([frontend](https://docs.docker.com/build/buildkit/frontend/)). Latest: 1.29.0, 2026-11-11. Price: one floating tag, from
  the builder's own publisher.
- `RUN --mount=type=cache` for package and compiler caches. It is not in the image, and GitHub's cache does not keep it by
  default. `RUN --mount=type=bind` for source that one step reads: "more efficient than `COPY`".

**When the case arises:**

- `RUN --mount=type=secret,id=…,env=…,required=true`: a private registry token. `required` is false by default.
- `ADD --checksum=sha256:…`, or `ADD` of a Git URL with a commit: a download, in place of `curl`.
- Heredoc: a `RUN` of three or more commands. Start it with `set -e`, or only the last command's failure counts.
- `COPY --link`: recommended by Docker, but it saves almost nothing with one `COPY` in the final stage.
- `COPY --parents` (stable since 1.20): the `package.json` files of a workspace.
- `FROM --platform=$BUILDPLATFORM` with `GOOS=$TARGETOS GOARCH=$TARGETARCH`: an Apple laptop builds for an amd64 server.
- OCI labels, `SOURCE_DATE_EPOCH`, `--sbom`, `--provenance=mode=max`: the image is published for others.

**No:** `docker buildx bake` ("For simple builds, the difference … is minimal"), `RUN --security`, `RUN --device`, `labs`.

## 5. Files to copy

**Go.** `VERSION`, and why there is no `-s -w`, is explained in [go-build.md](go-build.md). The `nonroot` tag sets user 65532.

```dockerfile
# syntax=docker/dockerfile:1
FROM golang:1.27.5-trixie@sha256:9e90ede802d84ae4c908cea5ebd9751386bd5c925d94e51c45b38844341e4e50 AS build
WORKDIR /src
ARG VERSION
RUN --mount=type=bind,target=. \
    --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 go build -trimpath -ldflags="-X main.version=${VERSION}" -o /out/app ./cmd/app

FROM gcr.io/distroless/static-debian13:nonroot@sha256:8ce6dd87e9823c5b48dcfb2c8604714ccb351ce59607327bcc4957448da279b5
COPY --from=build /out/app /app
ENTRYPOINT ["/app"]
```

**Python.** The environment keeps its path, because its scripts name that path in their first line. **Ran**, outside
Docker: the second `uv sync` fails without the `README.md` that `pyproject.toml` names.

```dockerfile
# syntax=docker/dockerfile:1
FROM ghcr.io/astral-sh/uv:0.14.0@sha256:63f073253f2826c7776cfd6072c08003422c4ada0ed87c7edc734ad2358f2c7f AS uv
FROM python:3.15.3-slim-trixie@sha256:0f67aa500f18586fe4e9bb124c4431661e28e5254fddab76027fc8b8fc751b8a AS base

FROM base AS build
COPY --from=uv /uv /bin/uv
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_NO_DEV=1 UV_PYTHON_DOWNLOADS=0
WORKDIR /app
RUN --mount=type=cache,target=/root/.cache/uv \
    --mount=type=bind,source=uv.lock,target=uv.lock \
    uv sync --frozen --no-install-project --no-editable
COPY . .
RUN --mount=type=cache,target=/root/.cache/uv uv sync --locked --no-editable

FROM base
COPY --from=build /app/.venv /app/.venv
USER 65532:65532
ENTRYPOINT ["/app/.venv/bin/app"]
```

**TypeScript.** Node.js 26 runs `.ts` itself, so nothing is built. Start it with `docker run --init`: "Node.js was not
designed to run as PID 1". The pnpm steps follow its docs and are **UNVERIFIED**.

```dockerfile
# syntax=docker/dockerfile:1
FROM ghcr.io/pnpm/pnpm:12.30.1@sha256:3124aecab7198bf53e203bad0cb9bb21e07840bffaad6482737bc7ec28c4a448 AS pnpm
FROM node:26.15.1-trixie-slim@sha256:a74d637856659a6f5bb7e8e815a0c9c0be1901711ae0d0279c1e8a53e8d0c27e AS base
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

FROM base AS deps
COPY --from=pnpm /opt/pnpm /opt/pnpm
RUN /opt/pnpm/pnpm install --prod --frozen-lockfile --no-runtime

FROM base
COPY --from=deps /app/node_modules ./node_modules
COPY src ./src
USER 1000:1000
CMD ["node", "src/main.ts"]
```

**Static site.** No Dockerfile; the host serves the built files.

**`.dockerignore`.** An allow-list: a forgotten line fails the build, while a forgotten line in a deny-list sends a secret
in silence. The last matching line wins, and `.gitignore` is not read. For Go: `*`, `!go.mod`, `!go.sum`, `!cmd/`,
`!internal/`, `**/.env*`, one per line. Python: `!pyproject.toml`, `!uv.lock`, `!README.md`, `!src/`. TypeScript:
`!package.json`, `!pnpm-lock.yaml`, `!pnpm-workspace.yaml`, `!src/`.

**`compose.yaml`**, PostgreSQL for local work; start with `docker compose up --wait`. **Ran**: `config` accepts it. No
`version:` key; it is obsolete and gives a warning.

```yaml
services:
  postgres:
    image: postgres:18.7-trixie@sha256:6ffe8a1f493d046f17c6ba72238347d9b9c63bf90d1dd385ecee394942eaf8bc
    environment:
      POSTGRES_PASSWORD: postgres # local only
    ports: ["127.0.0.1:5432:5432"]
    volumes: ["postgres:/var/lib/postgresql"]
    healthcheck:
      test:
        ["CMD", "pg_isready", "--host", "127.0.0.1", "--username", "postgres"]
      interval: 2s
      retries: 15
volumes:
  postgres:
```

## 6. In the template

A Dockerfile passes two of the four tests: the requirement can be named, and nothing else meets it. It fails two: few
projects need it on day one, and without a daemon the template's tests cannot notice a broken one.
**Recommendation: a trigger in version one, no question.** After a second project needs it, add the question `docker`, "Is it
shipped as a container image?", default no. Generated once, then the project's own: `Dockerfile`, `.dockerignore`,
`compose.yaml`. Kept in step: the rule file, the CI job, and Dependabot's `docker` and `docker-compose` entries with
`default-days: 7`. `compose.yaml` comes earlier, with the PostgreSQL question, and follows DK-1 and DK-6 to DK-8. The rules themselves come with the
question `docker`, so no project has them yet.

Rules that no tool here checks. `paths`: `**/Dockerfile`, `**/*.Dockerfile`, `**/.dockerignore`, `**/compose*.yaml`.

- **DK-1** Pin every image by tag and digest. Outside Docker Hub, check by hand that it is seven days old: Dependabot finds
  no date there and skips the wait ([#17438](https://github.com/dependabot/dependabot-core/issues/17438), open).
- **DK-2** Give an image that only supplies files its own `FROM … AS name`, never `COPY --from=registry/image` as uv's
  guide does. Dependabot's
  [parser](https://github.com/dependabot/dependabot-core/blob/main/docker/lib/dependabot/shared/shared_file_parser.rb)
  reads `FROM` lines only.
- **DK-3** `.dockerignore` is an allow-list. When the build needs a new path, add that path.
- **DK-4** The final stage runs as a non-root user, written as numbers.
- **DK-5** Nothing the final image needs may live in, or link into, a cache mount.
- **DK-6** Publish local ports on `127.0.0.1`. A bare `5432:5432` listens on every interface.
- **DK-7** From PostgreSQL 18, mount the volume at `/var/lib/postgresql`, not at its `data` folder.
- **DK-8** `pg_isready` connects over TCP. On first start a temporary server already answers on the Unix socket.
- **DK-9** No `HEALTHCHECK` in the image; the platform or `compose.yaml` defines it. Distroless has no shell to run one.

## 7. Where this differs from pulsar's earlier survey

The `# syntax=` line is in, since Docker recommends it on two pages. Go builds in one step with a bind mount, without a
separate `go mod download`: with the module cache on a mount, that layer is empty. No `-s -w`; see
[go-build.md](go-build.md). The rest agrees: distroless, digests, allow-list, no formatter, no `HEALTHCHECK`.

## 8. The case against, and what is open

- **Best counter-argument:** an agent asked for a Dockerfile writes one from memory long before anybody opens this page. A
  question with default no would put DK-1 to DK-5 in front of it.
- **What would change this:** a second project that ships an image; a daemon that the template's tests can reach; a year of
  dockerfmt without bugs that change meaning.
- **UNVERIFIED:** every image build, and the CI job; calling `/opt/pnpm/pnpm` directly; that the rules change what an agent
  writes. The PostgreSQL digest was six days old: look it up again.
