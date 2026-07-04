/** Clears Radix modal pointer-events lock if a dialog unmount interrupted cleanup. */
export function restoreBodyPointerEventsIfStuck(): void {
  if (typeof document === "undefined") {
    return;
  }

  if (document.body.style.pointerEvents === "none") {
    document.body.style.pointerEvents = "";
  }
}
