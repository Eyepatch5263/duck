import { DatabaseSync } from "node:sqlite";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import { createHash, randomUUID } from "node:crypto";
import type { Lang, Run } from "./data";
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
    if (local) {
      return local
        .prepare(query)
        .all(...params)
        .map((row) => ({ ...row })) as T[];
    }
    const chunks = query.split("?");
    const stmt = sql.raw(chunks[0]);
    params.forEach((p, i) =>
      stmt.append(sql`${p}`).append(sql.raw(chunks[i + 1])),
    );
    return Array.from(await pg!.execute(stmt), (row) => ({ ...row })) as T[];
  }

  const ready = (async () => {
    if (remoteD1) return;
    await q(
      "CREATE TABLE IF NOT EXISTS runs (id text primary key,owner text not null,repo text,branch text,problem text not null,version text not null,lang text not null,sha text,delivery text,status text not null,created text not null,details text not null)",
    );
    await q(
      "CREATE TABLE IF NOT EXISTS drafts (owner text not null,problem text not null,version text not null,lang text not null,source text not null,updated text not null,primary key(owner,problem,version,lang))",
    );
    await q(
      "CREATE TABLE IF NOT EXISTS submissions (id text primary key,owner text not null,problem text not null,version text not null,lang text not null,source text not null,files text,verdict text not null,passed integer not null,total integer not null,failed integer not null,details text not null,created text not null)",
    );
    await q("CREATE INDEX IF NOT EXISTS recent_runs ON runs(owner,created)");
    await q("CREATE INDEX IF NOT EXISTS recent_submissions ON submissions(owner,created)");
  })();

  return {
    async list(owner: string) {
      await ready;
      return q<Run>(
        "select id,repo,branch,problem,version,lang,sha,status,created,details from runs where owner=? order by created desc",
        owner,
      );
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
      problem = "parking-lot",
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
      problem = "parking-lot",
    ) {
      await ready;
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
  };
}

export type Store = ReturnType<typeof store>;
let singleton: Store;
export function db() {
  return (singleton ??= store(
    "duck.sqlite",
    useD1 ? undefined : process.env.DATABASE_URL,
    useD1,
  ));
}
