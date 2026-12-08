
/*
 * What one account may keep (SPEC §15.35): per plan, in core/access (`PLAN_LIMITS`); `limitsOf(user)` in ./access.
 */

/** The largest one picture or file may be, on any plan (an upload's signed form allows no more). */
export const MAX_PICTURE = 100 * 1024 * 1024;
