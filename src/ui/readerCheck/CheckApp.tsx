"use client";

import { CheckView } from "./CheckView";
import { useReaderCheck } from "./useReaderCheck";

/**
 * "Does my app read it?" (SPEC §15.51): a test file per kind (the .oxs, the PDF for Pattern Keeper, the PDF chart to
 * print), its chart as this app shows it, and the list of what's on it, numbered. Picking a number on the chart picks
 * it in the list and back; each is marked fine or with issues; once all are marked, the results in a few lines.
 * Signed out one check per kind is kept in this browser; signed in, as many as wanted, in the account.
 */
export default function CheckApp() {
  const vm = useReaderCheck();
  // not before the checks kept are read: a mark made earlier would be lost, or put in place of them
  if (!vm.runs) return null;
  return <CheckView {...vm} />;
}
