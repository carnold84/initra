import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SaveStatus } from "../autosave";

export type SaveIndicatorProps = {
  onRetry: () => void;
  status: SaveStatus;
};

/** Tells the user whether their changes are saved. */
export function SaveIndicator({ onRetry, status }: SaveIndicatorProps) {
  if (status === "error") {
    return (
      <div className="flex items-center gap-2 text-sm">
        <p className="text-destructive flex items-center gap-1" role="alert">
          <CircleAlert className="size-4" />
          Couldn't save
        </p>
        <Button onClick={onRetry} size="sm" variant="outline">
          Retry
        </Button>
      </div>
    );
  }

  return (
    <p className="text-muted-foreground text-sm">
      {status === "saving" ? "Saving…" : "Saved"}
    </p>
  );
}
