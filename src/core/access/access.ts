/*
 * Who may use what (SPEC §15.68, §15.79): an account's plan, and its roles — what the app is for this person. The
 * server decides with `roleLevel`; the browser only hides.
 */

/** An account's plan. Absent or ended: free. */
export const PLANS = ["free", "pro"] as const;
export type Plan = (typeof PLANS)[number];
export const isPlan = (v: unknown): v is Plan => typeof v === "string" && (PLANS as readonly string[]).includes(v);

/** `use`: everything; `read`: looking, and removing one's own; `none`: not at all (what was kept stays, hidden). */
export type Level = "use" | "read" | "none";

export interface Role {
  /** What the role gives without Pro: everything, or only looking and removing. */
  free: Exclude<Level, "none">;
  /** Its main page: the logo, opening the app and signing in lead there — an id in core/nav. */
  home: string;
}

/** Roles (SPEC §15.79): designing patterns, stitching them, or both (the switch). Everyone is given both; an admin can take one away. */
export const ROLES = {
  design: { free: "use", home: "patterns" },
  /**
   * Stitching: projects, their progress, the stash (SPEC §15.70, §15.71, §15.74) — the server keeps them to it. All of
   * it without Pro too (BACKLOG B62: Pro gives more room, not more rights).
   */
  stitch: { free: "use", home: "projects" },
} as const satisfies Record<string, Role>;

export type RoleId = keyof typeof ROLES;
export const ROLE_IDS = Object.keys(ROLES) as RoleId[];
export const isRoleId = (v: unknown): v is RoleId => typeof v === "string" && Object.hasOwn(ROLES, v);

/** Everything the rules look at about one person. */
export interface Who {
  signedIn: boolean;
  admin: boolean;
  plan: Plan;
  /** Roles given to this person (and not ended). */
  grants: readonly RoleId[];
}

export const NOBODY: Who = { signedIn: false, admin: false, plan: "free", grants: [] };

/**
 * The roles one has: those given, admins too. Every account has designing given as a row (migration 012, and
 * server/access `whoIs` for those made since); stitching only by hand.
 */
export const rolesOf = (who: Who): readonly RoleId[] => (who.signedIn ? who.grants : []);

export function roleLevel(r: RoleId, who: Who): Level {
  if (!rolesOf(who).includes(r)) return "none";
  return who.plan === "pro" ? "use" : ROLES[r].free;
}

/** Every role's level, as the browser gets it. */
export const roleLevels = (who: Who): Record<RoleId, Level> =>
  Object.fromEntries(ROLE_IDS.map((r) => [r, roleLevel(r, who)])) as Record<RoleId, Level>;

/** A role's level in an answer that may be from before the role was added. */
export const levelIn = (roles: Readonly<Partial<Record<RoleId, Level>>>, r: RoleId): Level => roles[r] ?? "none";

/*
 * What one account may keep (SPEC §15.35), per plan — sized to the Neon free plan (1 GB Postgres, 5 GB object
 * storage per project). Over a limit nothing is lost: the work stays in the browser, and the app says what to remove.
 */
export interface Limits {
  /** Patterns in the account. Saving one more (a new pattern) is refused; changing those it has never is. */
  patterns: number;
  /**
   * The account's space, bytes (BACKLOG B62: one pool): its patterns' photos, marks and images behind the chart, and its
   * projects' photos and pattern files — each once.
   */
  photos: number;
  /** The account's versions, bytes, all patterns together; past it the oldest of the least recently changed go. */
  versions: number;
}

const MB = 1024 * 1024;
export const PLAN_LIMITS: Readonly<Record<Plan, Limits>> = {
  free: { patterns: 20, photos: 150 * MB, versions: 25 * MB },
  pro: { patterns: 500, photos: 2048 * MB, versions: 25 * MB },
};
