import { useBlocker } from "@tanstack/react-router";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { ProjectDocument, UpdateDocumentInput } from "@/api/contracts";
import { useSaveDocument } from "./api";
import { createAutosaver } from "./autosave";

export const AUTOSAVE_DELAY_MS = 500;

/**
 * Saves changes to a document as they are made, and makes sure none are lost
 * on the way out: they are saved at once when the tab is hidden or the user
 * navigates, and closing the tab before that finishes prompts first.
 *
 * If saving fails while navigating, `blocker` has status `"blocked"` until
 * the user chooses to leave (`proceed`) or stay (`reset`).
 *
 * Use it in a component keyed by the document's id, since it keeps saving to
 * the document it was first given.
 */
export const useDocumentAutosave = ({
  id,
  projectId,
}: Pick<ProjectDocument, "id" | "projectId">) => {
  const save = useSaveDocument(projectId, id);
  const [autosaver] = useState(() =>
    createAutosaver<UpdateDocumentInput>({ delayMs: AUTOSAVE_DELAY_MS, save }),
  );
  const status = useSyncExternalStore(autosaver.subscribe, autosaver.getStatus);
  const blocker = useBlocker({
    enableBeforeUnload: () => {
      const hasUnsavedChanges = autosaver.hasUnsavedChanges();
      void autosaver.flush();
      return hasUnsavedChanges;
    },
    shouldBlockFn: async ({ current, next }) => {
      const isSaved = await autosaver.flush();
      // Opening a task over the page changes only the search, so the unsaved
      // changes stay on screen and there is nothing to warn about.
      return !isSaved && next.pathname !== current.pathname;
    },
    withResolver: true,
  });

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        void autosaver.flush();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      void autosaver.flush();
    };
  }, [autosaver]);

  return {
    blocker,
    change: autosaver.change,
    retry: autosaver.flush,
    status,
  };
};
