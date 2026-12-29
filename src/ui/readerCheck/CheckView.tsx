"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { marksLeft } from "@/core/readerCheck/next";
import { CHECK_KINDS, MAX_APP_NAME } from "@/core/readerCheck/types";
import { Modal, cx } from "../common/widgets";
import { HelpLink } from "../common/HelpLink";
import { frame } from "../common/pageFrame";
import { PanelPart, SidePanel } from "../common/SidePanel";
import { CheckChart } from "./CheckChart";
import { CheckList } from "./CheckList";
import { CheckResults } from "./CheckResults";
import type { ReaderCheckVM } from "./useReaderCheck";
import s from "./check.module.css";
import { Button, Icon, IconButton, Meter, Notice, Popover, Roll, TextField, Tree, type TreeNode } from "../kit";

export function CheckView({
  lang, signedIn, isPending, openSignIn, kind, showKind, run, ofKind, saved, openRun, startNew, store, problem, retry,
  suite, items, selected, setSelected, mark, sum, done, setApp, clear, remove, download, downloading, resultsOpen, setResultsOpen, confirm, setConfirm,
}: ReaderCheckVM) {
  const t = useTranslations("readerCheck");
  const tc = useTranslations("common");

  const files: TreeNode[] = CHECK_KINDS.map((k) => ({ key: k, label: t(`kinds.${k}.name`), current: k === kind, onSelect: () => showKind(k), testId: `check-tab-${k}` }));
  const row = (id: string, name: string, count: number, onSelect: () => void): TreeNode => ({
    key: id,
    label: name,
    count: `${count}/${items.length}`,
    current: id === run.id,
    onSelect,
    more: {
      label: t("more", { name }),
      of: name,
      testId: "check-more",
      items: [
        { label: t("clear"), icon: "eraser", testId: "check-clear", disabled: !done, onClick: () => setConfirm("clear") },
        ...(store?.many && saved ? ["-" as const, { label: t("delete"), icon: "trash" as const, danger: true, onClick: () => void remove() }] : []),
      ],
    },
  });
  // the checks of this file, and the new one not saved yet beside them
  const runs = ofKind.length ? [
    ...ofKind.map((r) => row(r.id, r.app || t("unnamed"), items.length - marksLeft(items, r.marks), () => openRun(r.id))),
    ...(saved ? [] : [row(run.id, run.app || t("newOne"), done, () => {})]),
  ] : [];

  return (
    <div className={cx(frame.page, s.page)}>
      <main className={s.main} data-testid="reader-check">
        <SidePanel side="left" size="slim" stack label={t("files")} className={s.side}>
          <PanelPart>
            <p className={s.head}><Icon name="file" />{t("files")}</p>
            <Tree label={t("files")} nodes={files}>
              <p className={s.hint}>{t(`kinds.${kind}.hint`)}</p>
            </Tree>
          </PanelPart>
          {(runs.length > 0 || (!signedIn && kind === "oxs" && !isPending)) && (
            <PanelPart>
              {runs.length > 0 && (
                <>
                  <p className={s.head}><Icon name="checks" />{t("checks")}</p>
                  <Tree label={t("checks")} nodes={runs} />
                </>
              )}
              {store?.many && saved && <div className={s.another}><Button size="sm" wide onClick={startNew} testId="check-new">{t("newCheck")}</Button></div>}
              {!signedIn && kind === "oxs" && !isPending && <p className={s.hint}>{t.rich("oneOnly", { a: (c) => <button type="button" className={s.linkBtn} onClick={openSignIn}>{c}</button> })}</p>}
            </PanelPart>
          )}
        </SidePanel>

        <section className={s.center}>
          <div className={s.titleRow}>
            <h1>{t("title")}</h1>
            {done ? <Steps /> : <HelpLink to="export#reader-check" />}
            <span className={frame.spacer} />
            <Button disabled={!done} onClick={() => setResultsOpen(true)} testId="check-results">{t("results")}</Button>
          </div>
          {!done && <StepsText />}

          {/* the account's trouble: over the page, under its bar (nothing pushed down); this browser's checks go on under it */}
          {problem && (
            <div className={s.banner}>
              <Notice alert testId="check-problem" action={problem === "down" && <Button icon="retry" onClick={retry}>{tc("tryAgain")}</Button>}>{t(problem === "full" ? "accountFull" : "accountDown")}</Notice>
            </div>
          )}

          <div className={s.appRow}>
            <TextField className={s.app} aria-label={t("app")} value={run.app} maxLength={MAX_APP_NAME} placeholder={t(`kinds.${kind}.appPlaceholder`)} autoComplete="off" onChange={setApp} testId="check-app" />
            <Button variant={done ? "soft" : "primary"} icon="download" busy={downloading} onClick={download} testId="check-download">{t(`kinds.${kind}.download`)}</Button>
          </div>

          <CheckChart suite={suite} marks={run.marks} selected={selected} onSelect={setSelected} lang={lang} />
        </section>

        <SidePanel side="right" size="wide" stack label={t("checked")} className={cx(s.side, s.results)}>
          <PanelPart className={s.progressPart}>
            <p className={s.head} data-testid="check-progress"><Icon name="checks" />{t("checked")}<span className={frame.spacer} /><b><Roll text={t("ofTotal", { done, total: sum.total })} /></b></p>
            <Meter label={t("checked")} size="big" value={sum.ok} wrong={sum.issues} max={sum.total} />
          </PanelPart>
          <CheckList suite={suite} marks={run.marks} selected={selected} onSelect={setSelected} onMark={mark} lang={lang} />
        </SidePanel>
      </main>

      {resultsOpen && <CheckResults suite={suite} run={run} lang={lang} onClose={() => setResultsOpen(false)} />}
      {confirm === "clear" && (
        <Modal narrow tone="bad" icon="eraser" title={t("clearTitle")} onClose={() => setConfirm(null)} buttons={[{ label: t("cancel") }, { label: t("clearConfirm"), danger: true, onClick: clear }]}>
          <p>{t("clearText", { app: run.app || t("unnamed") })}</p>
        </Modal>
      )}
    </div>
  );
}

/** What it is and the three steps: open until something is marked, then behind "?". */
function StepsText() {
  const t = useTranslations("readerCheck");
  return (
    <div className={s.intro}>
      <p>{t("lead")}</p>
      <ol className={s.steps}>
        {(["step1", "step2", "step3"] as const).map((key, i) => (
          <li key={key}><b>{i + 1}</b><span>{t.rich(key, { b: (c) => <strong>{c}</strong> })}</span></li>
        ))}
      </ol>
    </div>
  );
}

function Steps() {
  const t = useTranslations("readerCheck");
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton ref={button} size="sm" icon="help" label={t("howTo")} aria-expanded={open} onClick={() => setOpen(!open)} testId="check-steps" />
      <Popover anchor={button} open={open} onClose={() => setOpen(false)} label={t("howTo")} className={s.pop}>
        <StepsText />
        <HelpLink to="export#reader-check" />
      </Popover>
    </>
  );
}
