"use client";

import { useMemo, useSyncExternalStore } from "react";

const storageKey = "spotfix:unit-head:viewed-complaints";
const updateEventName = "spotfix:viewed-complaints-updated";

function getSnapshot() {
  try {
    return window.localStorage.getItem(storageKey) ?? "";
  } catch (error) {
    console.error("Could not read viewed complaint markers.", error);
    return "";
  }
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(updateEventName, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(updateEventName, onStoreChange);
  };
}

export function useViewedComplaintIds() {
  const serializedIds = useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => "",
  );
  return useMemo(
    () => new Set(serializedIds.split(",").filter(Boolean)),
    [serializedIds],
  );
}

export function markComplaintViewed(id: string) {
  try {
    const storedIds = window.localStorage.getItem(storageKey) ?? "";
    const viewedIds = new Set(storedIds.split(",").filter(Boolean));
    viewedIds.add(id);
    window.localStorage.setItem(storageKey, [...viewedIds].join(","));
    window.dispatchEvent(new Event(updateEventName));
  } catch (error) {
    console.error("Could not save viewed complaint marker.", error);
  }
}
