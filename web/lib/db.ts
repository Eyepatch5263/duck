import { DatabaseSync } from "node:sqlite";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import { createHash, randomUUID } from "node:crypto";
import { blocked, type Lang, type Run, type Repo } from "./data";

import { d1Query, useD1 } from "./d1";

export type Submission = {
  id: string;
  problem: string;
  version: string;
  lang: Lang;
  source: string;
  files?: string | null;
  verdict: string;
  passed: number;
  total: number;
  failed: number;
  details: string;
  created: string;
};

export function store(file: string, url?: string, remoteD1 = false) {
  const local = url || remoteD1 ? null : new DatabaseSync(file);
  const pg = url ? drizzle(postgres(url, { max: 4, prepare: false })) : null;
  async function q<T>(query: string, ...params: string[]): Promise<T[]> {
    if (remoteD1) {
      const { columns, rows } = await d1Query(query, params);
      return rows.map((row) =>
        Object.fromEntries(columns.map((name, index) => [name, row[index]])),
      ) as T[];
    }
    if (local)
      return local
        .prepare(query)
        .all(...params)
        .map((row) => ({ ...row })) as T[];
    const chunks = query.split("?");
    const stmt = sql.raw(chunks[0]);
    params.forEach((p, i) =>
      stmt.append(sql`${p}`).append(sql.raw(chunks[i + 1])),
    );
    return Array.from(await pg!.execute(stmt), (row) => ({ ...row })) as T[];
  }
  const ready = (async () => {
    if (remoteD1) return; // D1 schema is provisioned by migrations.
    await q(
      "CREATE TABLE IF NOT EXISTS links (owner text primary key,repo text unique not null,installation text,github text,fullname text,branch text,lang text,problem text,version text)",
    );
    await q(
      "CREATE TABLE IF NOT EXISTS runs (id text primary key,owner text,repo text,branch text,problem text,version text,lang text,sha text,delivery text unique,status text,created text,details text,unique(owner,repo,problem,version,lang,sha))",
    );
    await q(
      "CREATE TABLE IF NOT EXISTS drafts (owner text not null,problem text not null,version text not null,lang text not null,source text not null,updated text not null,primary key(owner,problem,version,lang))",
    );
    await q(
      "CREATE TABLE IF NOT EXISTS submissions (id text primary key,owner text not null,problem text not null,version text not null,lang text not null,source text not null,files text,verdict text not null,passed integer not null,total integer not null,failed integer not null,details text not null,created text not null)",
    );
    try {
      await q("ALTER TABLE submissions ADD COLUMN files text");
    } catch {
      // Column already exists.
    }
    await q("CREATE INDEX IF NOT EXISTS recent ON runs(owner,created)");
  })();
  return {
    async list(owner: string) {
      await ready;
      return q<Run>(
        "select id,repo,branch,problem,version,lang,sha,status,created,details from runs where owner=? order by created desc",
        owner,
      );
    },
    async link(owner: string, r: Repo) {
      await ready;
      await q(
        "insert into links values(?,?,?,?,?,?,?,'wallet','1') on conflict(owner) do update set repo=excluded.repo,installation=excluded.installation,github=excluded.github,fullname=excluded.fullname,branch=excluded.branch,lang=excluded.lang",
        owner,
        r.repo,
        r.installation,
        r.github,
        r.fullname,
        r.branch,
        r.lang,
      );
    },
    async unlink(owner: string) {
      await ready;
      await q("delete from links where owner=?", owner);
    },
    async mine(owner: string) {
      await ready;
      return (await q<Repo>("select * from links where owner=?", owner))[0];
    },
    async draft(owner: string, problem: string, version: string, lang: string) {
      await ready;
      return (
        await q<{ source: string; updated: string }>(
          "select source,updated from drafts where owner=? and problem=? and version=? and lang=?",
          owner,
          problem,
          version,
          lang,
        )
      )[0];
    },
    async saveDraft(
      owner: string,
      problem: string,
      version: string,
      lang: string,
      source: string,
    ) {
      await ready;
      const updated = new Date().toISOString();
      await q(
        "insert into drafts(owner,problem,version,lang,source,updated) values(?,?,?,?,?,?) on conflict(owner,problem,version,lang) do update set source=excluded.source,updated=excluded.updated",
        owner,
        problem,
        version,
        lang,
        source,
        updated,
      );
      return updated;
    },
    async listSubmissions(owner: string) {
      await ready;
      if (remoteD1) {
        await q(
          "CREATE TABLE IF NOT EXISTS submissions (id text primary key,owner text not null,problem text not null,version text not null,lang text not null,source text not null,files text,verdict text not null,passed integer not null,total integer not null,failed integer not null,details text not null,created text not null)",
        );
        try {
          await q("ALTER TABLE submissions ADD COLUMN files text");
        } catch {
          // Column already exists.
        }
      }
      return q<Submission>(
        "select id,problem,version,lang,source,files,verdict,passed,total,failed,details,created from submissions where owner=? order by created desc",
        owner,
      );
    },
    async recordRun(
      owner: string,
      lang: string,
      status: string,
      details: string,
      problem = "wallet",
    ) {
      await ready;
      const id = randomUUID();
      const created = new Date().toISOString();
      const sha = createHash("sha256")
        .update(`${id}:${created}`)
        .digest("hex")
        .slice(0, 12);
      await q(
        "insert into runs(id,owner,repo,branch,problem,version,lang,sha,delivery,status,created,details) values(?,?,'sample','sandbox',?,'1',?,?,?,?,?,?)",
        id,
        owner,
        problem,
        lang,
        sha,
        id,
        status,
        created,
        details,
      );
      return id;
    },
    async recordSubmission(
      owner: string,
      lang: string,
      source: string,
      filesJson: string,
      verdict: string,
      passed: number,
      total: number,
      failed: number,
      details: string,
      problem = "wallet",
    ) {
      await ready;
      if (remoteD1) {
        await q(
          "CREATE TABLE IF NOT EXISTS submissions (id text primary key,owner text not null,problem text not null,version text not null,lang text not null,source text not null,files text,verdict text not null,passed integer not null,total integer not null,failed integer not null,details text not null,created text not null)",
        );
        try {
          await q("ALTER TABLE submissions ADD COLUMN files text");
        } catch {
          // Column already exists.
        }
      }
      const id = randomUUID();
      const created = new Date().toISOString();
      const sha = createHash("sha256")
        .update(`${id}:${source}`)
        .digest("hex")
        .slice(0, 12);
      await q(
        "insert into submissions(id,owner,problem,version,lang,source,files,verdict,passed,total,failed,details,created) values(?,?,?,'1',?,?,?,?,?,?,?,?,?)",
        id,
        owner,
        problem,
        lang,
        source,
        filesJson,
        verdict,
        String(passed),
        String(total),
        String(failed),
        details,
        created,
      );
      await q(
        "insert into runs(id,owner,repo,branch,problem,version,lang,sha,delivery,status,created,details) values(?,?,'editor','sandbox',?,'1',?,?,?,?,?,?)",
        id,
        owner,
        problem,
        lang,
        sha,
        id,
        verdict,
        created,
        details,
      );
      return id;
    },
    async match(
      repo: string,
      installation: string,
      branch: string,
      github: string,
    ) {
      await ready;
      return (
        await q<Repo & { owner: string }>(
          "select * from links where repo=? and installation=? and branch=? and github=?",
          repo,
          installation,
          branch,
          github,
        )
      )[0];
    },
    async push(r: Repo & { owner: string }, sha: string, delivery: string) {
      await ready;
      return (
        await q(
          "insert into runs select ?,owner,repo,branch,problem,version,lang,?,?,?,?,'{}' from links where owner=? and repo=? and installation=? and github=? and branch=? and lang=? on conflict do nothing returning id",
          randomUUID(),
          sha,
          delivery,
          blocked,
          new Date().toISOString(),
          r.owner,
          r.repo,
          r.installation,
          r.github,
          r.branch,
          r.lang,
        )
      ).length;
    },
    async replay(owner: string, lang: string, details: string, status: string) {
      if (!local && !(remoteD1 && demo)) throw Error("Demo only");
      await ready;
      const id = randomUUID();
      await q(
        "insert into runs values(?,?,'demo','main','wallet','1',?,?,NULL,?,?,?)",
        id,
        owner,
        lang,
        id,
        status,
        new Date().toISOString(),
        details,
      );
      return id;
    },
  };
}
export type Store = ReturnType<typeof store>;
export const demo = (process.env.BUILDROUND_MODE ?? "demo") === "demo";
let singleton: Store;
export function db() {
  if (
    !demo &&
    ((!useD1 && !process.env.DATABASE_URL) ||
      process.env.BUILDROUND_MODE !== "live")
  )
    throw Error("Live configuration required");
  return (singleton ??= store(
    "buildround-demo.sqlite",
    demo || useD1 ? undefined : process.env.DATABASE_URL,
    useD1,
  ));
}
