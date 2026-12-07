import validateDocUpdate, {
  assertValidDoc,
  getCouchDesignDoc,
} from "./validation/validateDocUpdate.ts";
import type { TextDoc, AppDocument } from "./types.ts";
import ClientDB, {
  type ClientDbOptions,
  type DocumentInput,
} from "./client/ClientDB.ts";

export { ClientDB, validateDocUpdate, getCouchDesignDoc, assertValidDoc };

export type { DocumentInput, TextDoc, AppDocument, ClientDbOptions };
