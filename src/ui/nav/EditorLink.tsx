import { useTranslations } from "next-intl";
import { EDITOR, Link } from "@/i18n/navigation";
import { cx } from "../common/widgets";
import { buttonClass } from "../kit";

/** "Open the editor": one button, one text, wherever the editor is offered. `primary`: the page's main button. */
export function EditorLink({ primary = false, className }: { primary?: boolean; className?: string }) {
  const t = useTranslations("home");
  return <Link href={EDITOR} className={cx(buttonClass({ variant: primary ? "primary" : "ghost" }), className)} data-testid="open-editor">{t("toEditor")}</Link>;
}
