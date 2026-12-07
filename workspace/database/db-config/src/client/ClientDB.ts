import type {} from "pouchdb-core";
import LocalDb, {
  type BaseDocument,
  type DbClientOptions,
  type SyncCallbacks,
} from "@vue-offline-first/local-db";
import { type AppDocument } from "../types.ts";
import { assertValidDoc } from "../validation/validateDocUpdate.ts";

type ClientDbDoc = AppDocument & BaseDocument;

export type DocumentInput<T extends AppDocument = AppDocument> =
  T extends AppDocument ? Omit<T, "updatedAt"> : never;

export interface ClientDbOptions extends DbClientOptions {
  onActivity?: () => void;
}

export default class ClientDB {
  private db: LocalDb<ClientDbDoc>;
  private onActivity?: () => void;

  constructor(dbName: string, options: ClientDbOptions = {}) {
    this.onActivity = options.onActivity;
    this.db = new LocalDb<ClientDbDoc>(dbName, options);
  }

  private notifyActivity() {
    this.onActivity?.();
  }

  setToken(token: string | undefined) {
    this.db.setToken(token);
  }

  startSync(callbacks: SyncCallbacks<ClientDbDoc> = {}) {
    return this.db.startSync(callbacks);
  }

  stopSync() {
    this.db.stopSync();
  }

  close() {
    this.db.close();
  }

  watchChanges(
    onDocChange: (
      change: PouchDB.Core.ChangesResponseChange<ClientDbDoc>,
    ) => void,
  ) {
    return this.db.watchChanges(onDocChange);
  }

  async saveDocument<T extends AppDocument>(input: DocumentInput<T>) {
    this.notifyActivity();
    const id = input._id ?? `${input.type}:${crypto.randomUUID()}`;
    const existing = (await this.db.getById(id)) as T | null;

    const doc = {
      ...existing,
      ...input,
      _id: id,
      updatedAt: new Date().toISOString(),
    } as unknown as T & BaseDocument;

    assertValidDoc(doc, existing);
    return this.db.put(doc);
  }

  async getById<T extends AppDocument = AppDocument>(
    id: string,
  ): Promise<T | null> {
    this.notifyActivity();
    return this.db.getById(id) as Promise<T | null>;
  }

  async getAllByType<T extends AppDocument>(type: T["type"]): Promise<T[]> {
    this.notifyActivity();
    return this.db.getAllByType(type) as Promise<T[]>;
  }

  async remove(id: string) {
    this.notifyActivity();
    const existing = await this.db.getById(id);
    if (!existing) {
      throw Object.assign(new Error("missing"), { status: 404 });
    }
    assertValidDoc(
      { _id: existing._id, _rev: existing._rev, _deleted: true },
      existing,
    );
    return this.db.remove(existing);
  }

  async destroyLocal() {
    return this.db.destroyLocal();
  }
}
