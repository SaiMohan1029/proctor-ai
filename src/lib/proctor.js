export function startTabSwitchMonitor(onViolation) {
  function onVisChange() {
    if (document.hidden) onViolation("TAB_SWITCH");
  }
  document.addEventListener("visibilitychange", onVisChange);

  return () => document.removeEventListener("visibilitychange", onVisChange);
}

