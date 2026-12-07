import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import PouchDB from "pouchdb-core";
import memoryAdapter from "pouchdb-adapter-memory";
import ClientDB from "./ClientDB.ts";
import type { TextDoc } from "../types.ts";

PouchDB.plugin(memoryAdapter);

describe("ClientDB", () => {
  let db: ClientDB;
  let dbName: string;

  beforeEach(() => {
    dbName = `test_db_${crypto.randomUUID()}`;
    db = new ClientDB(dbName, { adapter: "memory" });
  });

  afterEach(async () => {
    await db.destroyLocal();
  });

  describe("Document CRUD Operations", () => {
    it("creates, updates, retrieves, and deletes a text_document", async () => {
      // 1. Create
      const created = await db.saveDocument({
        type: "text_document",
        title: "My Cover Letter",
        content: "Status: Applied",
      });
      assert.ok(created.ok);
      assert.ok(created.id.startsWith("text_document:"));

      // 2. Read
      const fetched = await db.getById<TextDoc>(created.id);
      assert.ok(fetched);
      assert.equal(fetched.title, "My Cover Letter");

      // 3. Update
      const updated = await db.saveDocument({
        _id: created.id,
        type: "text_document",
        title: "My Cover Letter",
        content: "Status: Interviewing",
      });
      assert.ok(updated.ok);
      assert.notEqual(updated.rev, created.rev);

      const allDocs = await db.getAllByType<TextDoc>("text_document");
      assert.equal(allDocs.length, 1);
      assert.equal(allDocs[0].content, "Status: Interviewing");

      // 4. Delete
      await db.remove(created.id);
      const afterDelete = await db.getById(created.id);
      assert.equal(afterDelete, null);
    });
  });

  describe("Session & Activity Lifecycle", () => {
    it("invokes onActivity when data operations are performed", async () => {
      let activityCount = 0;
      const trackedDbName = `test_activity_${crypto.randomUUID()}`;
      const trackedDb = new ClientDB(trackedDbName, {
        adapter: "memory",
        onActivity: () => {
          activityCount += 1;
        },
      });

      try {
        const created = await trackedDb.saveDocument({
          type: "text_document",
          title: "Backend Engineer",
          content: "Applied",
        });
        assert.equal(activityCount, 1);

        await trackedDb.getById(created.id);
        assert.equal(activityCount, 2);

        await trackedDb.getAllByType("text_document");
        assert.equal(activityCount, 3);

        await trackedDb.remove(created.id);
        assert.equal(activityCount, 4);
      } finally {
        await trackedDb.destroyLocal();
      }
    });

    it("dynamically updates the Authorization header via setToken()", async () => {
      const originalFetch = globalThis.fetch;
      let lastAuthHeader: string | undefined;

      globalThis.fetch = (async (
        _input: string | URL | Request,
        init?: RequestInit,
      ) => {
        const headers = init?.headers as Record<string, string> | undefined;
        lastAuthHeader = headers?.["Authorization"];

        return new Response(JSON.stringify({ error: "unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }) as typeof fetch;

      const syncDbName = `test_token_${crypto.randomUUID()}`;
      const syncDb = new ClientDB(syncDbName, {
        adapter: "memory",
        remoteBaseUrl: "http://localhost:5984",
        token: "initial-jwt-token",
      });

      try {
        await new Promise<void>((resolve) => {
          void syncDb.startSync({
            onError: () => {
              syncDb.stopSync();
              resolve();
            },
          });
        });

        assert.equal(lastAuthHeader, "Bearer initial-jwt-token");

        syncDb.setToken("renewed-jwt-token");

        await new Promise<void>((resolve) => {
          void syncDb.startSync({
            onError: () => {
              syncDb.stopSync();
              resolve();
            },
          });
        });

        assert.equal(lastAuthHeader, "Bearer renewed-jwt-token");
      } finally {
        globalThis.fetch = originalFetch;
        await syncDb.destroyLocal();
      }
    });
  });
});
