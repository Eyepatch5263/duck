CREATE TABLE IF NOT EXISTS drafts (
  owner text NOT NULL,
  problem text NOT NULL,
  version text NOT NULL,
  lang text NOT NULL,
  source text NOT NULL,
  updated text NOT NULL,
  PRIMARY KEY (owner, problem, version, lang)
);
