"use client";

import { useTranslations } from "next-intl";
import { marksLeft } from "@/core/readerCheck/next";
import { CHECK_KINDS, MAX_APP_NAME } from "@/core/readerCheck/types";
import { Modal, cx } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import { HelpLink } from "../common/HelpLink";
import { frame } from "../common/pageFrame";
import { CheckChart } from "./CheckChart";
import { CheckList } from "./CheckList";
import { CheckResults } from "./CheckResults";
import type { ReaderCheckVM } from "./useReaderCheck";
import s from "./check.module.css";
import { AsyncView, Button, controlClass, Tabs } from "../kit";

export function CheckView({
  lang, signedIn, isPending, openSignIn, kind, showKind, run, ofKind, saved, openRun, startNew, store, problem, retry,
  suite, items, selected, setSelected, mark, sum, done, setApp, clear, remove, download, downloading, resultsOpen, setResultsOpen, confirm, setConfirm,
}: ReaderCheckVM) {
  const t = useTranslations("readerCheck");
  const tc = useTranslations("common");
  return (
    <div className={cx(frame.page, s.page)}>
      <main className={s.main} data-testid="reader-check">
        <section className={s.intro}>
          <div>
            <p className={frame.kicker}>{t("kicker")}</p>
            <h1>{t("title")}<HelpLink to="export#reader-check" /></h1>
            <p className={s.lead}>{t("lead")}</p>
          </div>
          <ol className={s.steps}>
            <li><b>1</b><span>{t.rich("step1", { b: (c) => <strong>{c}</strong> })}</span></li>
            <li><b>2</b><span>{t.rich("step2", { b: (c) => <strong>{c}</strong> })}</span></li>
            <li><b>3</b><span>{t.rich("step3", { b: (c) => <strong>{c}</strong> })}</span></li>
          </ol>
        </section>

        <Tabs look="card" label={t("files")} value={kind} onChange={showKind}
          options={CHECK_KINDS.map((k) => ({ value: k, testId: `check-tab-${k}`, label: <><span className={s.tabName}>{t(`kinds.${k}.name`)}</span><span className={s.tabHint}>{t(`kinds.${k}.hint`)}</span></> }))} />

        {/* the account's trouble: over the page, under its bar (nothing pushed down); this browser's checks go on under it */}
        <div className={s.banner}>
          <AsyncView data={problem ? null : true} failed={!!problem} fallback={false} errorTitle={t(problem === "full" ? "accountFull" : "accountDown")}
            onRetry={problem === "down" ? retry : undefined} retryLabel={tc("tryAgain")} errorTestId="check-problem" skeleton={null}>
            {() => null}
          </AsyncView>
        </div>

        <section className={s.bar}>
          {store?.many && ofKind.length > 0 && (
            <div className={s.runs} role="list" aria-label={t("checks")}>
              {ofKind.map((r) => (
                <button key={r.id} type="button" role="listitem" className={cx(s.run, r.id === run.id && s.runOn)} onClick={() => openRun(r.id)}>
                  {r.app || t("unnamed")}<small>{items.length - marksLeft(items, r.marks)}/{items.length}</small>
                </button>
              ))}
              {!saved && <span className={cx(s.run, s.runOn)}>{run.app || t("newOne")}</span>}
              {saved && <button type="button" className={cx(s.run, s.runNew)} onClick={startNew} data-testid="check-new">+ {t("newCheck")}</button>}
            </div>
          )}
          <div className={s.barRow}>
            <label className={s.app}>
              <span>{t("app")}</span>
              <input className={controlClass()} value={run.app} maxLength={MAX_APP_NAME} placeholder={t(`kinds.${kind}.appPlaceholder`)} autoComplete="off" onChange={(e) => setApp(e.target.value)} data-testid="check-app" />
            </label>
            <Button variant="primary" className={s.download} busy={downloading} onClick={download} testId="check-download">
              {!downloading && "⤓ "}{downloading ? t("downloading") : t(`kinds.${kind}.download`)}
            </Button>
            <div className={s.progress} title={t("progress", { done, total: sum.total })}>
              <div className={s.meter}>
                <i className={s.meterOk} style={{ width: `${(sum.ok / sum.total) * 100}%` }} />
                <i className={s.meterBad} style={{ width: `${(sum.issues / sum.total) * 100}%` }} />
              </div>
              <span>{t("progress", { done, total: sum.total })}</span>
            </div>
            <span className={frame.spacer} />
            <Button disabled={!done} onClick={() => setResultsOpen(true)} testId="check-results">{t("results")}</Button>
            <Button variant="ghost" disabled={!done} onClick={() => setConfirm("clear")} testId="check-clear">{t("clear")}</Button>
            {store?.many && saved && <Button variant="dangerText" onClick={() => void remove()}>{t("delete")}</Button>}
          </div>
          {!signedIn && kind === "oxs" && !isPending && <p className={s.hint}>{t.rich("oneOnly", { a: (c) => <button type="button" className={s.linkBtn} onClick={openSignIn}>{c}</button> })}</p>}
        </section>

        <section className={s.work}>
          <CheckChart suite={suite} marks={run.marks} selected={selected} onSelect={setSelected} lang={lang} />
          <CheckList suite={suite} marks={run.marks} selected={selected} onSelect={setSelected} onMark={mark} lang={lang} />
        </section>
      </main>
      <HomeFooter />

      {resultsOpen && <CheckResults suite={suite} run={run} lang={lang} onClose={() => setResultsOpen(false)} />}
      {confirm === "clear" && (
        <Modal title={t("clearTitle")} onClose={() => setConfirm(null)} buttons={[{ label: t("cancel") }, { label: t("clearConfirm"), danger: true, onClick: clear }]}>
          <p>{t("clearText", { app: run.app || t("unnamed") })}</p>
        </Modal>
      )}
    </div>
  );
}
