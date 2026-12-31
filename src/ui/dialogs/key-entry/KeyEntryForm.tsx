"use client";

import { ColourPicker } from "./ColourPicker";
import { KeyEntryView } from "./KeyEntryView";
import { SpecialPicker } from "./SpecialPicker";
import { useKeyEntryForm, type KeyEntryFormProps } from "./useKeyEntryForm";

/**
 * Add or edit a key entry (SPEC §8), docked in the side panel so the chart and reference windows stay in view.
 * Every colour — a single floss, each floss of a blend, the floss and bead of a combo — is one line with its
 * strands; the one searchable list below fills the highlighted line. The rules live in core/pattern/keyEntryDraft.
 */
export function KeyEntryForm(props: KeyEntryFormProps) {
  const vm = useKeyEntryForm(props);
  const line = vm.lines[vm.at]!;
  return (
    <KeyEntryView {...vm}
      picker={<ColourPicker key={`${vm.d.t}:${vm.d.mode}:${vm.at}`} kind={line.kind} selected={line.id ?? ""} onPick={vm.pick} autoFocus />}
      specialPicker={
        <SpecialPicker value={vm.d.t === "special" ? vm.d.special : ""} hex={vm.colour?.hex ?? "#8C8378"} onBack={vm.closePicker} onPick={vm.pickSpecial}
          refusal={(id) => vm.whyNot("special", id)} sizeFixed={vm.sizeFixed} />
      } />
  );
}
