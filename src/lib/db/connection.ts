import "server-only";

import fs from "fs";
import path from "path";
import { DatabaseSync } from "node:sqlite";
import { seedDatabase } from "./seed";

const DB_PATH = path.join(process.cwd(), "data", "app.db");

let db: DatabaseSync | null = null;

function tableExists(database: DatabaseSync, tableName: string): boolean {
  const row = database
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?"
    )
    .get(tableName) as { name: string } | undefined;
  return Boolean(row);
}

function getTableColumns(
  database: DatabaseSync,
  tableName: string
): string[] {
  return (
    database.prepare(`PRAGMA table_info(${tableName})`).all() as { name: string }[]
  ).map((column) => column.name);
}

function needsUuidSchemaMigration(database: DatabaseSync): boolean {
  if (!tableExists(database, "triage_decisions")) {
    return false;
  }

  return !getTableColumns(database, "triage_decisions").includes("id");
}

function createEntityTables(database: DatabaseSync) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS enquiries (
      id TEXT PRIMARY KEY,
      submitted_at TEXT NOT NULL,
      description TEXT NOT NULL,
      industry TEXT NOT NULL,
      company_size TEXT NOT NULL,
      urgency TEXT NOT NULL,
      expected_service_line TEXT,
      expected_complexity TEXT,
      source TEXT NOT NULL CHECK (source IN ('seed', 'live')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS triage_decisions (
      id TEXT PRIMARY KEY,
      enquiry_id TEXT NOT NULL UNIQUE,
      decision_json TEXT NOT NULL,
      service_line TEXT NOT NULL,
      complexity TEXT NOT NULL,
      confidence REAL NOT NULL,
      queue TEXT NOT NULL,
      enrichment_source TEXT NOT NULL DEFAULT 'rules' CHECK (enrichment_source IN ('llm', 'rules')),
      created_at TEXT NOT NULL,
      FOREIGN KEY (enquiry_id) REFERENCES enquiries(id)
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      enquiry_id TEXT NOT NULL UNIQUE,
      service_line TEXT NOT NULL,
      complexity TEXT NOT NULL,
      approved INTEGER NOT NULL,
      approved_at TEXT NOT NULL,
      FOREIGN KEY (enquiry_id) REFERENCES enquiries(id)
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
}

function migrate(database: DatabaseSync) {
  if (needsUuidSchemaMigration(database)) {
    database.exec(`
      DROP TABLE IF EXISTS reviews;
      DROP TABLE IF EXISTS triage_decisions;
      DROP TABLE IF EXISTS enquiries;
    `);
  }

  createEntityTables(database);
}

export function getDb(): DatabaseSync {
  if (!db) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    db = new DatabaseSync(DB_PATH);
    db.exec("PRAGMA journal_mode = WAL");
    migrate(db);
    seedDatabase(db);
  }
  return db;
}
