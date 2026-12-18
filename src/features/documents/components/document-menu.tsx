import { Trash } from "lucide-react";
import { type ReactElement, useState } from "react";
import type { ProjectDocumentSummary } from "@/api/contracts";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DeleteDocumentDialog } from "./delete-document-dialog";

export type DocumentMenuProps = {
  document: ProjectDocumentSummary;
  /** The button that opens the menu. */
  renderTrigger: ReactElement;
};

/** The "…" menu with what can be done to a document as a whole. */
export function DocumentMenu({ document, renderTrigger }: DocumentMenuProps) {
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={renderTrigger} />
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onClick={() => setIsDeleteOpen(true)}
            variant="destructive"
          >
            <Trash />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteDocumentDialog
        document={document}
        isOpen={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
      />
    </>
  );
}
