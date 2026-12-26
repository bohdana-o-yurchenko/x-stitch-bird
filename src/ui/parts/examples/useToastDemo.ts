import { useState } from "react";
import { showError, showToast } from "../../common/PageToast";

/** What the Toast's example does: one that can be taken back, one that fails. */
export function useToastDemo() {
  const [n, setN] = useState(4);
  return {
    n,
    add: () => {
      setN(n + 1);
      showToast(`DMC 310: тепер ${n + 1} мотків`, async () => setN(n));
    },
    fail: () => showError("Не вдалося зберегти", async () => {}, "Спробувати ще раз"),
  };
}
