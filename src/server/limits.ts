import { PLAN_LIMITS, PLANS } from "@/core/access/access";

/*
 * What one account may keep (SPEC §15.35): per plan, in core/access (`PLAN_LIMITS`); `limitsOf(user)` in ./access.
 */

/** The largest one picture may be, on any plan (an upload's signed form allows no more). */
export const MAX_PICTURE = Math.max(...PLANS.map((p) => PLAN_LIMITS[p].photos));
