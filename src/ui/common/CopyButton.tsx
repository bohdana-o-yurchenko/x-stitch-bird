"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { copyText } from "@/platform/files";
import { Icon } from "./Icon";
import { cx } from "./widgets";
import s from "./colourCell.module.css";

/** Copies a colour's code, beside its row's button; ✓ for a moment. */
export function CopyButton({ text }: { text: string }) {
  const t = useTranslations("projectsPage");
  const [copied, setCopied] = useState(0);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(0), 1200);
    return () => clearTimeout(timer);
  }, [copied]);
  const label = t(copied ? "codeCopied" : "copyCode", { code: text });
  return (
    <button type="button" className={cx(s.copy, !!copied && s.copied)} title={label} aria-label={label} onClick={() => void copyText(text).then((ok) => ok && setCopied(Date.now()))} data-testid="copy-code">
      <Icon name={copied ? "check" : "copy"} size={14} />
    </button>
  );
}
