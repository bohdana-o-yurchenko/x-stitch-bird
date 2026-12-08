import { AppBrand } from "../common/AppBrand";
import appBar from "../common/appBar.module.css";
import { RowsSkeleton, Skeleton } from "../kit";
import s from "./layout.module.css";

/**
 * The editor while its code arrives (B65): its own frame at its sizes — the bar with the toolbar's place, the stage
 * with the chart's, the side panel with its sections', the status bar — so the editor comes in where they are.
 */
export function EditorShellSkeleton() {
  return (
    <div className={s.app} aria-busy="true" data-testid="editor-shell">
      <header className={`${s.header} ${appBar.bar}`}>
        <AppBrand compact link={false} />
        <div className={s.shellTools}>
          {Array.from({ length: 14 }, (_, i) => <Skeleton key={i} width={30} height={30} radius={8} />)}
        </div>
      </header>
      <div className={s.stage}>
        <Skeleton className={s.shellChart} radius={4} />
      </div>
      <aside className={`${s.side} ${s.shellSide}`}>
        <Skeleton shape="line" width="45%" />
        <Skeleton height={48} radius={10} />
        <Skeleton shape="line" width="30%" />
        <RowsSkeleton rows={6} thumb={28} height={46} />
      </aside>
      <div className={`${s.status} ${s.shellStatus}`} />
    </div>
  );
}
