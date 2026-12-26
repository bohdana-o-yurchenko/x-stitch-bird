import type { Status } from "@/core/projects/projects";
import { Icon, type IconName, type IconSize } from "../kit";
import s from "./status.module.css";

/** Every status has its own sign: an idea, materials being bought, set aside, next to start, in work, waiting, done. */
export const STATUS_ICON: Record<Status, IconName> = { wish: "heart", kitting: "basket", gathered: "packed", planned: "flag", active: "needle", paused: "pause", done: "done" };

/** A project's status, as a sign; its word always stands beside it. */
export function StatusSign({ status, size }: { status: Status; /** sm: in a row. */ size?: IconSize }) {
  return <span className={s.sign} data-status={status}><Icon name={STATUS_ICON[status]} size={size} /></span>;
}
