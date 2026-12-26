import type { ItemKindId } from "../items/items";

/*
 * A record as the sync routes carry it (B68 §6.1, §7.9): a closed item — kind, id, its shape's version, its revision —
 * and its document; a tombstone has none. The change token says who wrote it last (§7.8).
 */
export interface SyncRecord {
  kind: ItemKindId;
  id: string;
  v: number;
  rev: number;
  seq: number;
  /** The document; null for a tombstone. */
  data: { id: string } | null;
  deleted: boolean;
  parent?: string | null;
  changedBy?: string | null;
  changeId?: string | null;
  appVersion?: string | null;
  /** When it was last changed, by the server's clock (ms); none from a server before 26 Dec 2026 (redesign L9). */
  updatedAt?: number;
  /** The last changes applied to it, by id: a device drops its waiting ones that are in already (§13.1 A6). */
  recent?: string[];
}

/** A pattern as the pull carries it: its header only (the document comes on its own, §15.10). */
export interface SyncPattern {
  id: string;
  rev: number;
  seq: number;
  deleted: boolean;
  header: Record<string, unknown> | null;
  /** The account's list entry of it (as GET /api/patterns gives them); none for a tombstone. */
  summary?: Record<string, unknown> & { id: string };
}

/** One page of the pull: what changed since the cursor, in seq order (records and patterns together). */
export interface PullPage {
  records: SyncRecord[];
  patterns: SyncPattern[];
  /** The cursor after this page (the last seq in it; the cursor sent, when it's empty). */
  next: number;
  /** More after this page. */
  more: boolean;
  /** The cursor is below the purge horizon (§7.6): read everything again from 0. */
  reset?: true;
  /** A full read (since 0): how many rows it brings in all — its progress on the device. */
  total?: number;
  /** The account's devices by client id, as they name themselves (§7.8): "Also renamed on iPhone · Safari". */
  devices?: Record<string, string>;
  /** When each of them last pulled, and what it had not sent then (the sync panel's Other devices). */
  seen?: Record<string, DeviceSeen>;
}

export interface DeviceSeen {
  at: number;
  pending: number;
}

/** A pull page holds at most this many rows. */
export const PULL_PAGE = 1000;
