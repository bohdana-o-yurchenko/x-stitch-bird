/*
 * The inbox (mobile plan 2.8): files shared to the installed app from Android's share sheet land in a small database
 * of their own — transient, on this device, never synced — and the Received screen takes them from there. The service
 * worker fills it (it doesn't know whose database to open), a future native shell from an intent.
 */

/** The inbox database and its one store. */
export const INBOX_DB = "xbird-inbox";
export const INBOX_STORE = "files";
/** An entry older than this (ms) is deleted: taken ones go at once. */
export const INBOX_MAX_AGE = 24 * 3600 * 1000;

export interface ShareEntry {
  id: string;
  /** When it arrived (ms). */
  at: number;
  files: { name: string; type: string; blob: Blob }[];
}

export const isExpired = (e: Pick<ShareEntry, "at">, now: number) => now - e.at > INBOX_MAX_AGE;

/**
 * What the share target takes. Android matches by MIME type, which for these formats is unreliable (.oxs and .xsd
 * arrive as octet-stream or xml, sometimes with none): so the extensions, and the broad types — the app tells each file
 * by its bytes anyway.
 */
export const SHARE_ACCEPT = [
  ".oxs", ".xsd", ".xbird", ".json", ".pdf", ".opgz", ".pk_progress",
  "image/*", "application/octet-stream", "application/xml", "text/xml", "application/json", "application/pdf",
];

/** The share target's address (one worker answers it, whatever the language); the language says where to land. */
export const shareAction = (locale: string) => `/share?l=${locale}`;

/** The Received screen, with the entry to take (none: nothing arrived). */
export const receiveAddress = (locale: string, id?: string) => `/${locale}/receive${id ? `?id=${encodeURIComponent(id)}` : ""}`;
