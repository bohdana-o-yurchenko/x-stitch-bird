import { useTranslations } from "next-intl";
import { EDITOR, Link } from "@/i18n/navigation";
import { cx, ui } from "../common/widgets";

/** "Open the editor": one button, one text, wherever the editor is offered. `primary`: the page's main button. */
export function EditorLink({ primary = false, className }: { primary?: boolean; className?: string }) {
  const t = useTranslations("home");
  return <Link href={EDITOR} className={cx(ui.btn, primary ? ui.primary : ui.ghost, className)} data-testid="open-editor">{t("toEditor")}</Link>;
}
