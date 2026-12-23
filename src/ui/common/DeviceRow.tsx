import type { ReactNode } from "react";
import { Icon } from "./Icon";
import d from "./device.module.css";

/** A phone or a tablet by what it calls itself ("iPhone · Safari"), else a computer. */
export const deviceIcon = (label: string) => (/^(iPhone|iPad|Android)\b/.test(label) ? "phone" : "device");

/** One device: its icon in a round, its name, a line under it (what it calls itself, when it synced), and what sits at its end. */
export function DeviceRow({ name, label, end, heading }: { name: string; label?: ReactNode; end?: ReactNode; heading?: boolean }) {
  const Name = heading ? "h3" : "span";
  return (
    <div className={d.row}>
      <span className={d.icon} aria-hidden><Icon name={deviceIcon(heading && typeof label === "string" ? label : name)} size={16} /></span>
      <span className={d.text}>
        <Name className={d.name}>{name}</Name>
        {label && <span className={d.label}>{label}</span>}
      </span>
      {end && <span className={d.end}>{end}</span>}
    </div>
  );
}
