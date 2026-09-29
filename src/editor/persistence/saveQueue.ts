/** Serial, latest-value persistence. Older writes never mark a newer revision as saved. */
export function createSaveQueue<T>(
  save: (value: T) => Promise<void>,
  status: (value: "unsaved" | "saving" | "saved" | "error") => void,
) {
  let pending: { value: T; revision: number } | undefined;
  let revision = 0;
  let running: Promise<void> | undefined;
  let disposed = false;
  const report = (value: Parameters<typeof status>[0]) => { if (!disposed) status(value); };
  const flush = (): Promise<void> => {
    if (running) return running;
    running = (async () => {
      while (pending) {
        const current = pending;
        pending = undefined;
        report("saving");
        try {
          await save(current.value);
          if (current.revision === revision) report("saved");
        } catch {
          if (!pending) {
            pending = current;
            report("error");
            break;
          }
        }
      }
    })().finally(() => { running = undefined; });
    return running;
  };
  return {
    enqueue(value: T) { pending = { value, revision: ++revision }; report("unsaved"); },
    flush,
    dispose() { disposed = true; },
  };
}
