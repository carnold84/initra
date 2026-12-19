import type { TaskPriority } from "@/api/contracts";
import { Badge } from "@/components/ui/badge";
import { PRIORITY_LABELS } from "../labels";

export type PriorityBadgeProps = {
  priority: TaskPriority;
};

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  return (
    <Badge variant={priority === "high" ? "destructive" : "secondary"}>
      {PRIORITY_LABELS[priority]}
    </Badge>
  );
}
