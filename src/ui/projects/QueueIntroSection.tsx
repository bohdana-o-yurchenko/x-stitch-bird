"use client";

import { QueueIntroView } from "./QueueIntroView";
import { useQueueIntro } from "./useQueueIntro";

/** How the queue works, once. */
export function QueueIntroSection() {
  const q = useQueueIntro();
  return q.shown ? <QueueIntroView onClose={q.close} /> : null;
}
