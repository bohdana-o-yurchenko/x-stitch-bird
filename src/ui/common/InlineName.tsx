"use client";

import { useState } from "react";
import { NAME } from "@/core/text/limits";
import { TextField } from "../kit";

/** A field that appears where a new name is typed (a brand): Enter or leaving it with text keeps the name, Escape (not
 * passed on) or nothing typed gives it up. */
export function InlineName({ label, onDone, onCancel, className }: { label: string; onDone: (name: string) => void; onCancel: () => void; className?: string }) {
  const [name, setName] = useState("");
  const finish = () => (name.trim() ? onDone(name) : onCancel());
  return (
    <TextField className={className} size="sm" maxLength={NAME} autoFocus placeholder={label} aria-label={label} value={name} onChange={setName}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          finish();
        } else if (e.key === "Escape") {
          e.stopPropagation();
          onCancel();
        }
      }}
      onBlur={finish} />
  );
}
