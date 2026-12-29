import { ButtonPlay } from "./Button";
import { DialogPlay } from "./Dialog";
import { KeyFormPlay } from "./KeyForm";
import { ListRowPlay } from "./ListRow";
import type { Play } from "./play";
import { StepperPlay } from "./Stepper";

/** The playground of each part on /dev/parts, by its name. */
export const PLAYS: Record<string, Play> = {
  Button: ButtonPlay,
  Dialog: DialogPlay,
  KeyForm: KeyFormPlay,
  ListRow: ListRowPlay,
  Stepper: StepperPlay,
};
