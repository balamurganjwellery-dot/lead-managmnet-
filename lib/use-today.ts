"use client";

import { useSyncExternalStore } from "react";
import { getTodayISO } from "@/lib/utils";

const emptySubscribe = () => () => {};

export function useTodayISO(): string {
  return useSyncExternalStore(
    emptySubscribe,
    () => getTodayISO(),
    () => ""
  );
}
