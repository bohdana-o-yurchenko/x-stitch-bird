"use client";

import { useTranslations } from "next-intl";
import { EntryListView, ReplaceKeyView } from "./ReplaceKeyView";
import { useEntryList, useReplaceKey, type EntryListProps } from "./useReplaceKey";

function EntryList(props: EntryListProps) {
  return <EntryListView {...props} {...useEntryList(props)} />;
}

/**
 * Replace key in selection (SPEC §15.6): two lists that look like the key — on the left the entries the selection
 * has (with how many of each), on the right what they can become (entries of the same kind of stitch). Arrows move
 * in a list, typing searches, Enter replaces.
 */
export function ReplaceKeyDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations("dialogs");
  const vm = useReplaceKey(onClose);
  return (
    <ReplaceKeyView {...vm} onClose={onClose}
      fromList={<EntryList heading={t("replaceFrom")} entries={vm.present} value={vm.from} onChange={vm.setFrom} counts={vm.counts} onConfirm={vm.confirm} autoFocus testId="replace-from" />}
      toList={<EntryList heading={t("replaceTo")} entries={vm.targets} value={vm.to} onChange={vm.setTo} counts={vm.inDesign} onConfirm={vm.confirm} testId="replace-to" empty={t("replaceNoTarget")} />} />
  );
}
