---
checked: 2027-01-01
look_by: 2027-07-01
decides:
  - template/.claude/rules/sql-style.md
  - template/sqlc.yaml
  - template/internal/postgres
watches: sqlc, postgresql
---

# SQL: whose style, which tools, and what is left for rules

Surveyed 2027-01-01. A dated record: re-check versions before acting on it.

**Question.** Some generated projects use SQL, mainly PostgreSQL. Which sources decide how it is written, in what
order, what does a tool enforce, and which few rules must an agent read?

**Answer.** The PostgreSQL manual decides, then the PostgreSQL wiki's "Don't Do This", then the sqlc docs, and for
migrations on live tables Squawk's rule pages. No public style guide is an authority. PostgreSQL is a yes/no
question on top of a language, not a fifth language. Start with what pulsar already runs, sqlc and tests against a
real server, plus three `sqlc vet` rules and one catalog query. **No formatter and no new linter yet**: `sqlc fmt`
1.32.0 breaks queries, and Squawk has nothing to protect until a deployed database holds data.

**Method.** Pages were opened that day. **Ran** means executed that day on macOS on small samples and on copies of
pulsar's five SQL files (560 lines), against PostgreSQL 18.7. **Judgment** marks this survey's own reasoning.
**UNVERIFIED** means not confirmed.

## 1. The authorities, highest first

1. **[PostgreSQL manual][pg], version 18.** Decides facts, and style where it speaks. 15 to 19 are
   [supported][ver]; 19.0 came out on 2026-11-19. On layout it says one thing: "A convention often used is to write
   key words in upper case and names in lower case" ([4.1.1][lex]). Its [error message style guide][err] covers
   message texts.
2. **[Don't Do This][ddt]**, PostgreSQL wiki, edited 2026-11-11. The project's own list of mistakes, each with "When
   should you?". A wiki, so below the manual.
3. **[sqlc docs][sqlc]**, 1.32.0, 2026-12-23. Decide annotations and what reaches the generated code. Only in
   projects that use sqlc.
4. **[Squawk's rules][sq-rules]**, 2.77.0, 2026-12-24. Decide how a table in use is changed, where the manual gives
   the lock but not the procedure.
5. **What PostgreSQL itself does**, in the manual's examples and its own `.sql` files, then the surrounding file.
   This settles what nobody rules on.

**Read, and not followed:**

- **[sqlstyle.guide][holy]** (Holywell), last changed 2024-02-27. The best known, for portable SQL: "Try to only use
  standard SQL functions instead of vendor-specific functions". It recommends `BETWEEN` "where possible" and
  avoiding vendor types, both against the wiki.
- **[GitLab][gl]**, changed 2026-12-10. Active, but for Rails and for installations "run by hundreds of thousands of
  organizations". Useful as evidence on migrations.
- **[Mozilla][moz]** (2026-10-22) and **[dbt][dbt]** (2026-12-10). For analytics queries on warehouses. dbt wants
  all keywords "lowercase" and `group by 1`; Mozilla wants keywords in upper case and rejects Holywell's "rivers".
- **[Kickstarter][kick]**. A gist for Redshift and "Postgres 8.0.2", so stale by its own scope. When its text last
  changed was not established.
- **The SQL standard** (ISO/IEC 9075). Paid, and PostgreSQL departs from it knowingly: unquoted names fold to lower
  case, "incompatible with the SQL standard" ([4.1.1][lex]). The manual's compatibility notes are enough.

## 2. Conflicts, and the side to take

Each line: the positions; **the side**; what enforces it.

- **Keyword case.** Manual, Holywell, Mozilla: upper. dbt, and Squawk's formatter: lower. **Upper.** Nothing.
- **Identifier case.** Wiki: "Stick to using a-z, 0-9 and underscore". No one disagrees. Nothing.
- **Plural tables.** Holywell prefers collective names. The manual is silent. **The surrounding file**; pulsar uses
  plurals, and sqlc turned `orders` into `type Order` (ran). Nothing.
- **Commas.** dbt, Mozilla: trailing. No source read wants leading. **Trailing.** Nothing.
- **River alignment.** Holywell: yes. Mozilla: "counter to" it. **No river.** Nothing.
- **`JOIN` or `INNER JOIN`; `AS`.** dbt, Mozilla, Kickstarter: spell out. Holywell: either join, always `AS`.
  **The surrounding file.** Nothing; both forms mean the same.
- **`text` or `varchar(n)`.** Holywell's example uses `VARCHAR(100)`. Manual: "no performance difference"
  ([8.3][char]). Wiki: not "by default". **`text`**, with a `CHECK` if a limit is real. Schema check.
- **`timestamptz`.** Wiki: never `timestamp` for a point in time, even for UTC. **`timestamptz`.** Schema check.
- **Identity or `serial`.** Wiki: identity. `ALWAYS` "provides some more protection" than `BY DEFAULT`
  ([5.3][ident]). **`bigint GENERATED ALWAYS AS IDENTITY`.** Schema check.
- **UUID version.** Since 18 the server has `uuidv7()`, "temporally sortable" ([release notes][r18]); the manual
  picks no version. **Judgment:** identity by default; `uuidv7()` when ids must be unique across systems. Nothing.
- **`NOT NULL`.** Manual: "the majority of columns should be marked not null" ([5.5][con]). **On, unless null has a
  meaning.** Partly by sqlc: a nullable column becomes `pgtype.Text`, which is awkward enough to notice.
- **Constraint and index names.** GitLab has prefixes (`fk_`, `index_`), but calls it common to "let PostgreSQL use the
  defaults (when applicable)" ([naming][gl-name]). **The defaults** (ran): `orders_pkey`, `orders_user_id_fkey`,
  `orders_n_check`, `orders_user_id_idx`. Names over 63 bytes are cut. Nothing.
- **`BETWEEN` on timestamps.** Holywell: prefer. Wiki: don't. **`>=` and `<`.** Nothing.

## 3. Comments

- **`--` or `/* */`.** The manual calls `--` "a standard SQL comment" and shows `/* */` for several lines
  ([4.1.5][cmt]). Holywell prefers `/* */`. In 169 of PostgreSQL's own SQL files (catalog, tutorial, contrib), 167
  open with a `/* */` header, and inside there are 632 `--` comments against 321 lines that start a block (counted).
  Both are idiomatic; sqlc, goose and Squawk annotations are written with `--`.
- **Small conventions.** No official source decides. In those files a space follows `--` in 610 of 632. Of 560
  one-line comments, 344 start in lower case and 70 end with a period. Of 72 longer ones, 46 start in upper case and
  37 end with a period. 20 of 1,178 lines pass 80 columns. So: fragments for one line, sentences for several, and
  no rule beyond the surrounding file.
- **`COMMENT ON`.** Stored in the database, not in the SQL standard, and readable by "any user connected", so
  "don't put security-critical information in comments" ([COMMENT][comment]). `pg_dump` keeps it (ran).
  - **Style:** none of the 5,385 comments PostgreSQL ships ends with a period; 3,933 start in lower case (ran, in
    `pg_description`). The manual's examples mostly start in upper case, and one ends with a period.
  - **When it is worth it (judgment):** when people read the schema without the repository, in psql or a reporting
    tool. Otherwise `--` beside the column is enough, and changing it needs no migration.
  - **One effect in Go:** sqlc copies `COMMENT ON` into the generated struct, but not `--` comments in the schema
    (ran).
- **Migration headers.** goose needs `-- +goose Up`; nothing requires more. Say why, not what (judgment).
- **sqlc.** `-- name: Get :one` starts a query. Any comment around it, above or below, `--` or `/* */`, becomes the
  Go method's doc comment; one inside the statement stays in the SQL (ran). **A header at the top of the file
  therefore lands in the first query's doc**, blank line or not.
- **Suppressions.**
  - `-- squawk-ignore ban-drop-column`, on the line above. Text after the name is accepted, and an unknown rule name
    is reported as `unused-ignore` (ran).
  - `-- @sqlc-vet-disable <rule>`. **Every further word is read as a rule name and fails** (ran), so the reason
    goes on its own line above.
  - Neither tool demands a reason. A script could; not worth it for a handful (judgment).
- **`RAISE` messages.** The [style guide][err] is written for the server's own messages. Primary: "Do not capitalize
  the first letter. Do not end a message with a period." Detail and hint: "complete sentences, and end each with a
  period". The manual's own [PL/pgSQL examples][raise] break it (`'Nonexistent ID --> %'`). Follow the guide.
- **Enforced by a tool:** spelling only, by pulsar's `make spell`, which includes `*.sql`.

## 4. Tools

**In use at pulsar: [sqlc][sqlc] 1.32.0**, pinned by `go.sum`, MIT, active. Since 1.32 its parser is Go, reads
PostgreSQL 18 syntax and needs no cgo. PostgreSQL 19's `ON CONFLICT DO SELECT` is still a syntax error (ran).

- **`sqlc compile` and `diff`** catch unknown tables and columns and stale code, offline, in under 0.1 s.
- **They miss types and functions** (ran): `kid = lower(3)`, `nofunc(kid)` and `text = text[]` all compile. Only a
  server finds those, in a test or by the built-in `sqlc/db-prepare` rule (0.13 s for pulsar's queries, ran).
- **Without a `gen` block, `compile` and `fmt` silently do nothing and exit 0** (ran).
- **`sqlc vet`** runs rules written in CEL over each query's text, offline (0.03 s). Section 8 has three.

**Formatter: none now.**

- **`sqlc fmt`**: beta. The right one in principle: no new tool, upper case, keeps the author's line breaks, changed
  only 28 diff lines in pulsar, idempotent. **But 1.32.0 rewrites `a = ANY(@ids::text[])` to `a = @ids::text[]`** (ran), which
  the server rejects while `sqlc compile` passes it. [Reported][i4781] and [fixed][i4782] on 2026-12-24, not yet
  released. It also turns `a NOT IN (SELECT …)` into `NOT a IN (…)`, which hides it from the
  `vet` rule. `--diff` exits 0 even with differences, so a gate must test for empty output.
- **`sqlc fmt` on migrations: no, and the coming fix does not change that.** Its help says it formats "the SQL query
  files", so migrations are out unless a configuration names them as queries. Ran so on pulsar's migration: it put three
  `CREATE TABLE` statements on one line each and moved the comments of their columns below the table, away from the
  columns they explain, and a second run changed the file again. On samples it also rewrote a function's `$$` quotes to
  `'` and `= ANY(ARRAY['a']::text[])` to `= ARRAY['a']::text[]`. Migrations are written by hand (sqlc only reads them
  and generates Go, never SQL), so SQL-1 and the surrounding file cover their layout.
- **[Squawk][squawk] `format`**: fast, handles 18 and 19, but always lower case and not configurable. Changed 688
  diff lines in pulsar.
- **[Postgres Language Server][pgls]** 0.28.2, 2026-10-14: configurable, but rejects PostgreSQL 18 syntax and
  **rewrote `merge_action()` to `"mergesupport#25"`** (ran).
- **Also rejected:** [pgFormatter][pgf] 5.11, 2026-09-04 (Perl; 332 diff lines in pulsar's queries).
  [sqlfmt][sqlfmt] 0.32.0, 2026-08-10 (lower case by design). [prettier-plugin-sql][pps] 0.20.0, 2026-03-20 ("still
  under development"; 465 lines). prettier-plugin-sql-cst 0.27.0 (rejects `@name` parameters and `NOT ENFORCED`).

**Linter for migrations: Squawk 2.77.0, later.** Apache-2.0, three releases in December 2026, one binary of 17 to
25 MB with a digest per asset, no network, 7 ms for 18 small files (ran). It knows 18 and 19 syntax, and with
`assume_in_transaction` it leaves alone a table created in the same file. With
the configuration in section 8 it reported one line on pulsar: a lock timeout for a new table's index.

- **Worth adding now? No.** Its value is locks and broken readers on a table in use. Before the first deployment
  every finding is noise, and a strong model rarely picks the types it would flag.
- **Trigger:** the first migration after a deployment whose data must survive. The configuration in section 8 is
  ready and tested.
- **Not chosen:** [SQLFluff][sf] 4.6.1, 2026-12-17, could not parse nine places in pulsar's queries with default
  settings (ran) and is mostly about layout. [pgrubic][pgr] 4.2.0, 2026-11-21, fails on `DO SELECT` and rewrote 331
  lines. The language server repeats Squawk's rules with the parser problem above.

**Schema check: one SQL file, no tool.** A query over the catalog, run by a test after the migrations, returns one
row for each foreign key without an index and each `timestamp`, `varchar(n)`, `char(n)`, `money`, `json` or `serial`
column. It sees the result of all migrations, which no linter of single files does. Ran: 8 ms, no rows for pulsar,
every planted fault found.

## 5. Migration safety

**Needed once a deployed database holds data:**

- **A lock timeout.** Ran: an `ALTER TABLE` waiting behind a 3-second read also blocked a new `SELECT`. The manual
  advises against setting `lock_timeout` in `postgresql.conf` ([client settings][conf]), so set it in the migration.
- **`CREATE INDEX CONCURRENTLY`** on a table that is written to. It "cannot" run in a transaction block, and a
  failure leaves "an 'invalid' index" to drop ([CREATE INDEX][ci]). goose needs `-- +goose NO TRANSACTION`.
- **`NOT VALID`, then `VALIDATE CONSTRAINT` in a later migration.** The first skips the scan, the second "acquires
  only a SHARE UPDATE EXCLUSIVE lock" ([ALTER TABLE][at]). Since 18 it works for `NOT NULL` too.
- **Expand and contract.** Add, deploy, then drop. Needed whenever an old and a new release run at once.
- **No volatile default on a new column.** Ran: `DEFAULT gen_random_uuid()` rewrote the table, `DEFAULT false` did not.

**Over-engineering for a small project (judgment):** lock retry helpers (GitLab retries up to 50 times), a Down
section for each migration that no test runs, `IF NOT EXISTS` everywhere (the manual gives "no guarantee that the
existing index is anything like" the intended one), a statement timeout in each file, batched backfills under about a
million rows, and any of this before the first deployment.

## 6. Its place in the template

**An add-on question**, `postgres: Does it store data in PostgreSQL?`, default no, for Go, TypeScript and Python. SQL
has no build, package manager or version of its own; the host language decides how it is tested and shipped.

**Go, now:** `sqlc.yaml`; a first migration; `schema_check.sql` and the test that runs it; `compose.yaml` with the
image pinned by digest; Make targets `sqlc`, `sqlc-check`, `db` and `db-stop`; a database service in CI;
`.claude/rules/sql-style.md`; sqlc as a release binary, pinned by digest.

**TypeScript and Python, when the first project needs it:** the same without sqlc, whose own plugins for both are
[beta][lang]. `sqlc vet` then does not apply; tests and the schema check do.

**Does the check need a running database?**

- **Static part: no.** `sqlc diff` and `vet` are offline and take well under a second. They belong in `make check`.
- **Tests: yes, and it must be real PostgreSQL**, because sqlc misses type errors. Not slow: 0.5 s to create a
  cluster, 0.1 s to start with `fsync` off, 17 ms for pulsar's schema (ran). After the image is pulled, it is offline.
- **Inside Claude Code's macOS sandbox a server cannot start** (`shmget` is denied) and a connection to a Unix socket
  was refused (ran). TCP to localhost was not tried: **UNVERIFIED**. So `make check` should run the database tests
  when the URL is set and otherwise print that it skipped them; in CI the same check must fail without it.
- **For TypeScript, [PGlite][pglite]** 0.6.4 is PostgreSQL 19 as WebAssembly inside Node. It ran in the sandbox:
  0.6 s to start, 9 ms for pulsar's schema. It is one major ahead of pulsar's 18, so CI still needs the real server.

## 7. Idiomatic solutions

The rules below keep only what a strong model gets wrong (judgment; no agent run measured it). Checked on 18.7:
`NOT IN` over a subquery with a null found 0 rows, `NOT EXISTS` 1. A `SELECT` beside a data-modifying `WITH` still saw
the old row, since "RETURNING data is the only way to communicate changes" ([WITH][with]). `now()` stood still through
a transaction, as [documented][now]. `ON CONFLICT DO NOTHING RETURNING` gave no row for a conflict. For bulk loads the
manual prefers one `COPY` to "a series of INSERT commands" ([14.4][pop]).

Left out, because a strong model does them unasked (judgment): `EXISTS` over `count(*) > 0`, `DISTINCT ON`, `FILTER`,
`LATERAL`, `jsonb` over `json`, parameters instead of string building.

## 8. Ready to paste

**`AGENTS.md`:**

```markdown
- **SQL style:** `make check` decides what a tool can decide. The rest is in `.claude/rules/sql-style.md`: the
  authorities in order, and the rules no tool checks. Where both are silent, match the surrounding file.
- `sqlc compile` does not check types or functions. A query is checked only once a test has run it.
```

**`.claude/rules/sql-style.md`:**

```markdown
---
paths: ["**/*.sql"]
---

# SQL

A rule listed under Departures in `AGENTS.md` does not apply here. Lint covers `NOT IN`, `LIMIT` without `ORDER BY`,
writes without `WHERE`, column types and unindexed foreign keys.

## Authorities

Where they disagree, the higher one wins.

1. The PostgreSQL 18 manual.
2. "Don't Do This" on the PostgreSQL wiki.
3. The sqlc docs, for annotations and generated code.
4. Squawk's rule pages, for changing a table in use.
5. The examples in the PostgreSQL manual, then the surrounding file.

Not authorities: sqlstyle.guide, and the guides of GitLab, dbt, Mozilla and Kickstarter.

## Queries

- **SQL-1** Lay out like the PostgreSQL manual, then the surrounding file: keywords in upper case, names in lower
  case, no aligned "river". No formatter does it.
- **SQL-2** Write many rows in one statement (`INSERT … SELECT unnest(@ids::bigint[])`, or `:copyfrom`), not in a
  loop: each turn is a round trip.
- **SQL-3** To use what a `WITH … UPDATE` changed, read its `RETURNING`: the other parts of the statement still see
  the old rows.
- **SQL-4** `now()` is when the transaction began. To measure or expire inside a long one, use `clock_timestamp()`.
- **SQL-5** Insert-if-absent is `ON CONFLICT`, never a `SELECT` first: two requests can both find nothing.
  `DO NOTHING RETURNING` returns no row on a conflict, so handle that case.
- **SQL-6** With `LIMIT`, end `ORDER BY` with a unique column, or pages repeat and skip rows.

## Migrations

- **SQL-7** Constraints and indexes have the names PostgreSQL would give them, written out or not:
  `orders_user_id_fkey`, `orders_user_id_idx`. No `fk_` or `idx_` prefix: errors and tools show the default form.
- **SQL-8** Never edit a migration that a deployed database has run: it will not run again there.
- **SQL-9** On a table in use, start with `SET LOCAL lock_timeout = '2s'`: a waiting `ALTER` blocks every query
  behind it. Add constraints `NOT VALID` and validate in the next migration. Build indexes `CONCURRENTLY`, in a file
  of their own with `-- +goose NO TRANSACTION` and plain `SET`.
- **SQL-10** Drop or rename a column only in a release after the last one that reads it: both run during a deploy.

## Comments and messages

- **SQL-11** A comment next to `-- name:` becomes the Go doc comment, and so does a header at the top of the file: put
  notes about the whole file elsewhere. The reason for `@sqlc-vet-disable` goes on its own line above, since every
  word after it is read as a rule name.
- **SQL-12** `RAISE`: the message starts in lower case and has no period; `DETAIL` and `HINT` are full sentences.
  `COMMENT ON` has no period, and only for a schema that people read without the repository.
```

**`sqlc.yaml`** (ran: no findings on pulsar, every planted fault found; comments are not matched):

```yaml
version: "2"
sql:
  - engine: postgresql
    schema: internal/postgres/migrations
    queries: internal/orders/queries.sql
    gen:
      go:
        package: queries
        out: internal/orders/internal/queries
        sql_package: pgx/v5
    rules: [no-not-in-subquery, limit-needs-order, write-needs-where]
rules:
  - name: no-not-in-subquery
    message: "NOT IN (SELECT ...) finds nothing once the subquery yields a null; use NOT EXISTS"
    rule: query.sql.matches("(?i)\\bnot\\s+in\\s*\\(\\s*select\\b")
  - name: limit-needs-order
    message: "LIMIT without ORDER BY returns arbitrary rows"
    rule: query.cmd == "many" && query.sql.matches("(?i)\\blimit\\b") && !query.sql.matches("(?i)\\border\\s+by\\b")
  - name: write-needs-where
    message: "UPDATE or DELETE without WHERE changes every row"
    rule: query.sql.matches("(?im)^\\s*(update|delete\\s+from)\\b") && !query.sql.matches("(?i)\\bwhere\\b")
```

They match text, so an `ORDER BY` or `WHERE` anywhere in the query satisfies them. `sqlc-check` becomes `sqlc diff`
and `sqlc vet`.

**`schema_check.sql`** (the test fails on any row and prints it; ran):

```sql
-- Every row is a fault: the object, then what is wrong with it.
SELECT c.conrelid::regclass || '.' || c.conname AS object,
    'foreign key without an index on its columns' AS fault
FROM pg_constraint AS c
WHERE c.contype = 'f'
    AND c.connamespace = 'public'::regnamespace
    AND NOT EXISTS (
        SELECT FROM pg_index AS i
        WHERE i.indrelid = c.conrelid
            AND i.indpred IS NULL
            AND (i.indkey::smallint[])[0:cardinality(c.conkey) - 1] @> c.conkey
    )
UNION ALL
SELECT a.attrelid::regclass || '.' || a.attname,
    'type ' || format_type(a.atttypid, a.atttypmod) || coalesce(', default ' || pg_get_expr(d.adbin, d.adrelid), '')
FROM pg_attribute AS a
JOIN pg_class AS r ON r.oid = a.attrelid
LEFT JOIN pg_attrdef AS d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
WHERE r.relnamespace = 'public'::regnamespace
    AND r.relkind IN ('r', 'p')
    AND r.relname <> 'goose_db_version'
    AND a.attnum > 0
    AND NOT a.attisdropped
    AND (
        a.atttypid IN ('timestamp'::regtype, 'timetz'::regtype, 'money'::regtype, 'json'::regtype, 'bpchar'::regtype)
        OR (a.atttypid = 'varchar'::regtype AND a.atttypmod > 0)
        OR pg_get_expr(d.adbin, d.adrelid) LIKE 'nextval(%'
    )
ORDER BY object;
```

**`.squawk.toml`**, for the day of the trigger (ran):

```toml
pg_version = "18.0"
assume_in_transaction = true # goose wraps each file
# Reruns are goose's job; integer is a choice; one timeout is enough.
excluded_rules = ["prefer-robust-stmts", "prefer-bigint-over-int", "require-statement-timeout"]
```

A `NO TRANSACTION` file also needs `-- squawk-ignore ban-concurrent-index-creation-in-transaction`: Squawk does not
read goose's annotation. Digests of 2.77.0: `squawk-darwin-arm64`
`056e34f00423f8865a8f6620a926b21c99d90428e4dd39842fdb059b3a7e5af4` (the binary npm installed had the same one),
`squawk-linux-x64` `375bf3d208936ea3832a940fbf487f9651d66504b110a8b68cb9619af37d8d77` (from the release page).

**Broken snippets, each caught by a named rule (all ran):**

- `WHERE kid NOT IN (SELECT jti FROM access_tokens)`: `no-not-in-subquery`
- `SELECT kid FROM signing_keys LIMIT 10`: `limit-needs-order`
- `DELETE FROM signing_keys`: `write-needs-where`
- `SELECT nope FROM signing_keys`: `sqlc compile`
- `WHERE kid = @kids::text[]`: `sqlc/db-prepare`. **Passes `sqlc compile`**
- `at timestamp`; `name varchar(50)`; `id serial`; `REFERENCES b` without an index: schema check
- Later, Squawk. `CREATE INDEX a_n_idx ON a (n)`: `require-concurrent-index-creation`, `require-lock-timeout`
- `ADD CONSTRAINT … CHECK (n > 0)`: `constraint-missing-not-valid`. `DROP COLUMN n`: `ban-drop-column`
- `ADD COLUMN u uuid NOT NULL DEFAULT gen_random_uuid()`: `adding-field-with-default`

**Expected misses,** not kept as tests: when a tool catches one, delete the prose. `LIMIT` with a non-unique `ORDER BY`
(SQL-6) passes `sqlc vet`; a capitalized `RAISE` message with a period (SQL-12) passes Squawk (both ran).

## 9. What would change this

- **A sqlc release after 1.32.0** that keeps `ANY(…)`: try `sqlc fmt` on that line, `NOT IN` and `merge_action()`,
  then adopt it for query files only, widen `no-not-in-subquery` to `NOT a IN`, and limit SQL-1 to migrations. [A second safeguard][i4815] was still open on 2026-12-29.
- **The first deployment with data to keep:** Squawk.
- **A second project with SQL outside Go:** choose its query tool then.
- **sqlc reading PostgreSQL 19 syntax:** moving from 18, and `ON CONFLICT DO SELECT` in SQL-5.
- **People reading the schema outside the repository:** `COMMENT ON` for each table.

**UNVERIFIED:** nothing ran on Linux or in CI. goose itself was not run; its annotations and its own table were
checked from its docs and source. No agent session tested the rules. SQLFluff was tried only with default settings,
and why it failed on pulsar's queries was not traced. Atlas, sqruff and plpgsql_check were not tried.

[pg]: https://www.postgresql.org/docs/18/index.html
[ver]: https://www.postgresql.org/support/versioning/
[lex]: https://www.postgresql.org/docs/18/sql-syntax-lexical.html#SQL-SYNTAX-IDENTIFIERS
[cmt]: https://www.postgresql.org/docs/18/sql-syntax-lexical.html#SQL-SYNTAX-COMMENTS
[err]: https://www.postgresql.org/docs/18/error-style-guide.html
[raise]: https://www.postgresql.org/docs/18/plpgsql-errors-and-messages.html
[ddt]: https://wiki.postgresql.org/wiki/Don%27t_Do_This
[char]: https://www.postgresql.org/docs/18/datatype-character.html
[ident]: https://www.postgresql.org/docs/18/ddl-identity-columns.html
[r18]: https://www.postgresql.org/docs/18/release-18.html
[con]: https://www.postgresql.org/docs/18/ddl-constraints.html
[comment]: https://www.postgresql.org/docs/18/sql-comment.html
[conf]: https://www.postgresql.org/docs/18/runtime-config-client.html
[ci]: https://www.postgresql.org/docs/18/sql-createindex.html
[at]: https://www.postgresql.org/docs/18/sql-altertable.html
[with]: https://www.postgresql.org/docs/18/queries-with.html
[pop]: https://www.postgresql.org/docs/18/populate.html
[now]: https://www.postgresql.org/docs/18/functions-datetime.html
[sqlc]: https://github.com/sqlc-dev/sqlc/tree/v1.32.0/docs
[lang]: https://github.com/sqlc-dev/sqlc/blob/v1.32.0/docs/reference/language-support.md
[i4781]: https://github.com/sqlc-dev/sqlc/issues/4781
[i4782]: https://github.com/sqlc-dev/sqlc/pull/4782
[i4815]: https://github.com/sqlc-dev/sqlc/pull/4815
[squawk]: https://github.com/sbdchd/squawk/tree/v2.77.0
[sq-rules]: https://squawkhq.com/docs/rules
[pgls]: https://github.com/supabase-community/postgres-language-server/tree/0.28.2
[pgf]: https://github.com/darold/pgFormatter/tree/v5.11
[sqlfmt]: https://github.com/tconbeer/sqlfmt/tree/v0.32.0
[pps]: https://github.com/un-ts/prettier/tree/master/packages/sql
[sf]: https://github.com/sqlfluff/sqlfluff/tree/4.6.1
[pgr]: https://github.com/bolajiwahab/pgrubic
[pglite]: https://github.com/electric-sql/pglite
[holy]: https://github.com/treffynnon/sqlstyle.guide/blob/gh-pages/_includes/sqlstyle.guide.md
[gl]: https://docs.gitlab.com/development/migration_style_guide/
[gl-name]: https://docs.gitlab.com/development/database/constraint_naming_convention/
[moz]: https://github.com/mozilla/data-docs/blob/main/src/concepts/sql_style.md
[dbt]: https://github.com/dbt-labs/docs.getdbt.com/blob/current/website/docs/best-practices/how-we-style/2-how-we-style-our-sql.md
[kick]: https://gist.github.com/fredbenenson/7bb92718e19138c20591
