"use client";

import { useSyncExternalStore } from "react";
import type { FormFactor } from "@/core/nav/formFactor";
import { formFactor, watchFormFactor } from "@/platform/formFactor";

/** The device class, read at once in the browser (the app's pages are drawn there only): no flip, no flash. */
export const useFormFactor = (): FormFactor => useSyncExternalStore(watchFormFactor, formFactor, () => "laptop");
