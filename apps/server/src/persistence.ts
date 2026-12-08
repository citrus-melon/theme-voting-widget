import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import {
  canonicalThemeProposal,
  proposalKey,
  validateThemeProposal,
  type ThemeProposal,
  type VoterIdentity,
  type VoterResponse,
} from "@theme-voting/shared";

export class ResponseStore {
  private readonly db: DatabaseSync;

  constructor(
    filename =
      process.env.SQLITE_PATH ??
      resolve(fileURLToPath(new URL(".", import.meta.url)), "../../../data/votes.sqlite"),
  ) {
    mkdirSync(dirname(filename), { recursive: true });
    this.db = new DatabaseSync(filename);
    this.db.exec("PRAGMA foreign_keys = ON");
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS voters (
        identity_kind TEXT NOT NULL,
        identity_identifier TEXT NOT NULL,
        completed INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (identity_kind, identity_identifier),
        CHECK (identity_kind IN ('name', 'telegram'))
      );

      CREATE TABLE IF NOT EXISTS proposals (
        identity_kind TEXT NOT NULL,
        identity_identifier TEXT NOT NULL,
        proposal_key TEXT NOT NULL,
        proposal_json TEXT NOT NULL,
        PRIMARY KEY (identity_kind, identity_identifier, proposal_key),
        FOREIGN KEY (identity_kind, identity_identifier)
          REFERENCES voters(identity_kind, identity_identifier)
          ON DELETE CASCADE
      );
    `);
  }

  get(identity: VoterIdentity): VoterResponse | null {
    const row = this.db.prepare(`
      SELECT completed, updated_at
      FROM voters
      WHERE identity_kind = ? AND identity_identifier = ?
    `).get(identity.kind, identity.identifier) as
      | { completed: number; updated_at: string }
      | undefined;

    if (!row) {
      return null;
    }

    const proposalRows = this.db.prepare(`
      SELECT proposal_json
      FROM proposals
      WHERE identity_kind = ? AND identity_identifier = ?
      ORDER BY proposal_key
    `).all(identity.kind, identity.identifier) as Array<{ proposal_json: string }>;

    return {
      identity,
      proposals: proposalRows.map((proposalRow) =>
        canonicalThemeProposal(JSON.parse(proposalRow.proposal_json) as string[]),
      ),
      completed: row.completed === 1,
      updatedAt: row.updated_at,
    };
  }

  save(
    identity: VoterIdentity,
    proposals: readonly ThemeProposal[],
    completed = false,
  ): VoterResponse {
    const updatedAt = new Date().toISOString();
    const canonicalProposals = proposals.map(validateThemeProposal);
    const unique = new Map<string, ThemeProposal>();
    for (const proposal of canonicalProposals) {
      unique.set(proposalKey(proposal), proposal);
    }

    this.db.exec("BEGIN");
    try {
      this.db.prepare(`
        INSERT INTO voters (identity_kind, identity_identifier, completed, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(identity_kind, identity_identifier) DO UPDATE SET
          completed = excluded.completed,
          updated_at = excluded.updated_at
      `).run(identity.kind, identity.identifier, completed ? 1 : 0, updatedAt);

      this.db.prepare(`
        DELETE FROM proposals
        WHERE identity_kind = ? AND identity_identifier = ?
      `).run(identity.kind, identity.identifier);

      const insert = this.db.prepare(`
        INSERT INTO proposals (
          identity_kind, identity_identifier, proposal_key, proposal_json
        ) VALUES (?, ?, ?, ?)
      `);
      for (const proposal of unique.values()) {
        insert.run(
          identity.kind,
          identity.identifier,
          proposalKey(proposal),
          JSON.stringify(proposal),
        );
      }
      this.db.exec("COMMIT");
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }

    return this.get(identity) ?? {
      identity,
      proposals: [...unique.values()],
      completed,
      updatedAt,
    };
  }

  list(): VoterResponse[] {
    const rows = this.db.prepare(`
      SELECT identity_kind, identity_identifier, completed, updated_at
      FROM voters
      ORDER BY identity_kind, identity_identifier
    `).all() as Array<{
      identity_kind: "name" | "telegram";
      identity_identifier: string;
      completed: number;
      updated_at: string;
    }>;

    return rows.map((row) =>
      this.get({
        kind: row.identity_kind,
        identifier: row.identity_identifier,
      })!,
    );
  }

  close(): void {
    this.db.close();
  }
}
