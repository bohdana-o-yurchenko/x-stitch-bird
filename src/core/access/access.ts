/*
 * Who may use what (SPEC §15.68). Every feature that isn't for everyone is one line in FEATURES: who it's for, and
 * what someone who has lost it (a lapsed plan, a grant ended, a feature moved behind the paywall) may still do —
 * keep reading their own data, never lose it. The server decides with `featureLevel`; the browser only hides.
 */

/** An account's plan. Absent or ended: free. */
export const PLANS = ["free", "pro"] as const;
export type Plan = (typeof PLANS)[number];
export const isPlan = (v: unknown): v is Plan => typeof v === "string" && (PLANS as readonly string[]).includes(v);

/**
 * Who a feature is for: `everyone` (signed out too), `signedIn`, `pro` (the plan), `grant` (only those given it by
 * hand), `admin`. A grant and the admin role pass every level.
 */
export type Audience = "everyone" | "signedIn" | "pro" | "grant" | "admin";

export interface Feature {
  for: Audience;
  /** Without access, one's own data can still be read (and removed) — never lost. */
  keepsData: boolean;
}

export const FEATURES = {
  /** My stash: floss, beads and fabric one has (SPEC §15.70). */
  stash: { for: "grant", keepsData: true },
  /** Projects: a pattern being stitched, its materials and status (SPEC §15.71). */
  projects: { for: "grant", keepsData: true },
  /** Roles (SPEC §15.79): what the app is for this person — designing patterns, stitching them, or both (the switch). */
  design: { for: "grant", keepsData: false },
  stitch: { for: "grant", keepsData: false },
} as const satisfies Record<string, Feature>;

export type FeatureId = keyof typeof FEATURES;
export const FEATURE_IDS = Object.keys(FEATURES) as FeatureId[];
export const isFeatureId = (v: unknown): v is FeatureId => typeof v === "string" && v in FEATURES;
/** The features that are roles (SPEC §15.79), listed apart on the admin page. */
export const ROLE_IDS = ["design", "stitch"] as const satisfies readonly FeatureId[];
export const isRole = (f: FeatureId) => (ROLE_IDS as readonly FeatureId[]).includes(f);

/** Everything the rules look at about one person. */
export interface Who {
  signedIn: boolean;
  admin: boolean;
  plan: Plan;
  /** Features given to this person by hand (and not ended). */
  grants: readonly FeatureId[];
}

export const NOBODY: Who = { signedIn: false, admin: false, plan: "free", grants: [] };

/** `use`: everything; `read`: one's own data only (read and remove); `none`: not at all. */
export type Level = "use" | "read" | "none";

function allowed(audience: Audience, f: FeatureId, who: Who): boolean {
  if (audience === "everyone") return true;
  if (!who.signedIn) return false;
  if (who.admin || who.grants.includes(f)) return true;
  if (audience === "signedIn") return true;
  if (audience === "pro") return who.plan === "pro";
  return false;
}

export function featureLevel(f: FeatureId, who: Who): Level {
  const feature: Feature = FEATURES[f];
  if (allowed(feature.for, f, who)) return "use";
  return who.signedIn && feature.keepsData ? "read" : "none";
}

/** Every feature's level, as the browser gets it. */
export const featureLevels = (who: Who): Record<FeatureId, Level> =>
  Object.fromEntries(FEATURE_IDS.map((f) => [f, featureLevel(f, who)])) as Record<FeatureId, Level>;

/*
 * What one account may keep (SPEC §15.35), per plan — sized to the Neon free plan (1 GB Postgres, 5 GB object
 * storage per project). Over a limit nothing is lost: the work stays in the browser, and the app says what to remove.
 */
export interface Limits {
  /** Patterns in the account. Saving one more (a new pattern) is refused; changing those it has never is. */
  patterns: number;
  /** Photos attached to the account's patterns, bytes: photos, their marks, images behind the chart (each once). */
  photos: number;
  /** The account's versions, bytes, all patterns together; past it the oldest of the least recently changed go. */
  versions: number;
}

const MB = 1024 * 1024;
export const PLAN_LIMITS: Readonly<Record<Plan, Limits>> = {
  free: { patterns: 20, photos: 100 * MB, versions: 25 * MB },
  pro: { patterns: 20, photos: 100 * MB, versions: 25 * MB },
};
