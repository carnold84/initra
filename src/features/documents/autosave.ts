/** Whether everything is saved, a save is due or running, or saving failed. */
export type SaveStatus = "error" | "saved" | "saving";

export type Autosaver<T extends object> = {
  /** Records changes and saves them once no more arrive for `delayMs`. */
  change: (changes: Partial<T>) => void;
  /**
   * Saves outstanding changes now. Resolves to `true` once everything is
   * saved, or `false` if saving failed, in which case the changes are kept.
   */
  flush: () => Promise<boolean>;
  getStatus: () => SaveStatus;
  hasUnsavedChanges: () => boolean;
  /** Calls `listener` when the status changes; returns an unsubscribe. */
  subscribe: (listener: () => void) => () => void;
};

type AutosaverOptions<T extends object> = {
  delayMs: number;
  save: (changes: Partial<T>) => Promise<unknown>;
};

/**
 * Saves changes shortly after they stop arriving. Saves never overlap, so an
 * older one cannot finish last and undo a newer one. After a failure, the
 * next change or `flush` tries again with everything that is still unsaved.
 */
export const createAutosaver = <T extends object>({
  delayMs,
  save,
}: AutosaverOptions<T>): Autosaver<T> => {
  const listeners = new Set<() => void>();
  let pending: Partial<T> | null = null;
  let running: Promise<boolean> | null = null;
  let status: SaveStatus = "saved";
  let timer: ReturnType<typeof setTimeout> | undefined;

  const setStatus = (next: SaveStatus) => {
    if (next === status) {
      return;
    }

    status = next;
    for (const listener of listeners) {
      listener();
    }
  };

  /** Saves until nothing is pending, including changes made meanwhile. */
  const saveAll = async (): Promise<boolean> => {
    setStatus("saving");

    while (pending) {
      const changes: Partial<T> = pending;
      pending = null;

      try {
        await save(changes);
      } catch {
        pending = { ...changes, ...(pending as Partial<T> | null) };
        running = null;
        setStatus("error");
        return false;
      }
    }

    running = null;
    setStatus("saved");
    return true;
  };

  const flush = (): Promise<boolean> => {
    clearTimeout(timer);

    if (running) {
      return running;
    }

    if (!pending) {
      return Promise.resolve(true);
    }

    running = saveAll();
    return running;
  };

  return {
    change: (changes) => {
      pending = { ...pending, ...changes } as Partial<T>;
      setStatus("saving");
      clearTimeout(timer);
      timer = setTimeout(() => void flush(), delayMs);
    },
    flush,
    getStatus: () => status,
    hasUnsavedChanges: () => pending !== null || running !== null,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
};
