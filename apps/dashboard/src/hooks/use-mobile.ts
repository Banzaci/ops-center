"use client";

import { useSyncExternalStore } from "react";

const MOBILE_BREAKPOINT = 768;
const MEDIA_QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`;

// Subscribe to viewport changes.
function subscribe(callback: () => void) {
  const media = window.matchMedia(MEDIA_QUERY);

  media.addEventListener("change", callback);

  return () => media.removeEventListener("change", callback);
}

// Read the current viewport state.
function getSnapshot() {
  return window.matchMedia(MEDIA_QUERY).matches;
}

// Provide a consistent server-side snapshot.
function getServerSnapshot() {
  return false;
}

// Synchronize React with the browser viewport.
export function useIsMobile() {
  return useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
}