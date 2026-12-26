import { AppBrand } from "../common/AppBrand";
import appBar from "../common/appBar.module.css";
import { Waiting } from "../kit";
import s from "./layout.module.css";

/**
 * The editor while its code arrives (B65): its own frame at its sizes — the bar, the stage, the side panel, the status
 * bar, empty for a second — so the editor comes in where they are.
 */
export function EditorFrame() {
  return (
    <div className={s.app} aria-busy="true" data-testid="editor-shell">
      <header className={`${s.header} ${appBar.bar}`}>
        <AppBrand under={760} link={false} />
      </header>
      <div className={s.stage}>
        <Waiting className={s.shellChart} />
      </div>
      <aside className={`${s.side} ${s.shellSide}`} />
      <div className={`${s.status} ${s.shellStatus}`} />
    </div>
  );
}
