import { Ellipsis } from "lucide-react";
import {
  type KeyboardEvent,
  lazy,
  type ReactNode,
  Suspense,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ProjectDocument } from "@/api/contracts";
import { HeaderActionsPortal } from "@/components/layouts/header-actions-portal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { documentTitle } from "../types";
import { useDocumentAutosave } from "../use-document-autosave";
import type { DocumentEditorHandle } from "./document-editor";
import { DocumentMenu } from "./document-menu";
import { LeaveUnsavedDialog } from "./leave-unsaved-dialog";
import { SaveIndicator } from "./save-indicator";

const DocumentEditor = lazy(async () => {
  const module = await import("./document-editor");
  return { default: module.DocumentEditor };
});

export type DocumentPageProps = {
  /** Shown between the title and the content. */
  children?: ReactNode;
  document: ProjectDocument;
};

/**
 * The page to read and edit a document, saved as the user types. Key it by
 * the document's id: it reads the title and content only when it mounts, so
 * refetching never replaces what is being typed.
 */
export function DocumentPage({ children, document }: DocumentPageProps) {
  const [title, setTitle] = useState(document.title);
  const [initialContent] = useState(document.content);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const editorRef = useRef<DocumentEditorHandle>(null);
  const { blocker, change, retry, status } = useDocumentAutosave(document);
  const [isBlank] = useState(
    document.title === "" && document.content.length === 0,
  );

  useEffect(() => {
    if (isBlank) {
      titleRef.current?.focus();
    }
  }, [isBlank]);

  const handleTitleChange = (value: string) => {
    // The field wraps long titles, but a title is a single line of text.
    const nextTitle = value.replace(/\s*\n\s*/g, " ");
    setTitle(nextTitle);
    change({ title: nextTitle });
  };

  const handleTitleKeyDown = (event: KeyboardEvent) => {
    // While composing, such as in Japanese, Enter accepts the composed text.
    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      editorRef.current?.focus();
    }
  };

  return (
    <div className="flex grow flex-col p-4">
      <HeaderActionsPortal>
        <SaveIndicator onRetry={() => void retry()} status={status} />
        <DocumentMenu
          document={document}
          renderTrigger={
            <Button size="icon" variant="ghost">
              <Ellipsis />
              <span className="sr-only">Open menu</span>
            </Button>
          }
        />
      </HeaderActionsPortal>
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pt-4 pb-16">
        <h1 className="sr-only">{documentTitle({ title })}</h1>
        {/* The side padding lines the title up with the editor's text. */}
        <textarea
          aria-label="Title"
          className="placeholder:text-muted-foreground/50 field-sizing-content min-h-10 w-full resize-none bg-transparent px-13.5 text-3xl font-bold outline-none"
          onChange={(event) => handleTitleChange(event.target.value)}
          onKeyDown={handleTitleKeyDown}
          placeholder="Untitled"
          ref={titleRef}
          rows={1}
          value={title}
        />
        {children}
        <Suspense
          fallback={
            <div className="flex flex-col gap-3 px-13.5">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-2/3" />
            </div>
          }
        >
          <DocumentEditor
            initialContent={initialContent}
            label="Content"
            onChange={(content) => change({ content })}
            ref={editorRef}
          />
        </Suspense>
      </div>
      <LeaveUnsavedDialog
        isOpen={blocker.status === "blocked"}
        onLeave={() => blocker.proceed?.()}
        onStay={() => blocker.reset?.()}
      />
    </div>
  );
}
