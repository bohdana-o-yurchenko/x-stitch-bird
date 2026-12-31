"use client";

import { useTranslations } from "next-intl";
import { Modal } from "../common/widgets";
import { Choices } from "../kit";
import type { KeepPatternVM } from "./useKeepPattern";

export function KeepPatternView({ name, busy, signIn, replace, download, onClose }: KeepPatternVM) {
  const t = useTranslations("keepPattern");
  return (
    <Modal icon="download" title={t("title")} help="start#keep-pattern" onClose={onClose} buttons={[{ label: t("cancel") }]}>
      <div data-testid="keep-pattern">
        <p>{t("body", { name })}</p>
        {/* what lets the design go is last, red, under a line */}
        <Choices label={t("title")} items={[
          { key: "download", icon: "download", title: t("download"), hint: t("downloadHint"), busy: busy === "download", onClick: download },
          { key: "signIn", icon: "cloud", title: t("signIn"), hint: t("signInHint"), busy: busy === "signIn", onClick: signIn },
          { key: "replace", icon: "trash", title: t("replace"), hint: t("replaceHint", { name }), danger: true, busy: busy === "replace", onClick: replace },
        ]} />
      </div>
    </Modal>
  );
}
