import { useTranslations } from "next-intl";
import { cx } from "../common/widgets";
import s from "./colourPanel.module.css";
import { panelStyles } from "../common/materialsStyles";

/** The panel's column while there's nothing to show in it: its place stays, so the page keeps its shape. */
export function EmptyPanel({ round = false }: { round?: boolean }) {
  const t = useTranslations("threadsPage");
  return (
    <aside className={cx(panelStyles.panel, panelStyles.column, s.emptyPanel)} aria-label={t("panelEmpty")} data-testid="panel-empty">
      <span className={cx(s.emptySwatch, round && s.emptyRound)} aria-hidden />
      <b>{t("panelEmpty")}</b>
      <p>{t("panelEmptyHint")}</p>
    </aside>
  );
}
