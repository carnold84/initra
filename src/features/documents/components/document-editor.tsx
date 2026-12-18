import {
  BlockNoteSchema,
  defaultBlockSpecs,
  type PartialBlock,
} from "@blocknote/core";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/shadcn";
import "@blocknote/shadcn/style.css";
import { type Ref, useImperativeHandle } from "react";
import type { DocumentContent } from "@/api/contracts";
import { useTheme } from "@/hooks/use-theme";
import "./document-editor.css";

// Left out: files and media, which would fill the browser's storage, and
// tables. Removing a block from this list later breaks documents that use it.
const {
  audio: _audio,
  file: _file,
  image: _image,
  table: _table,
  video: _video,
  ...blockSpecs
} = defaultBlockSpecs;

const schema = BlockNoteSchema.create({ blockSpecs });

type EditorBlock = PartialBlock<
  typeof schema.blockSchema,
  typeof schema.inlineContentSchema,
  typeof schema.styleSchema
>;

export type DocumentEditorHandle = {
  /** Puts the cursor at the start of the content. */
  focus: () => void;
};

export type DocumentEditorProps = {
  /** The content to start with. Later changes to this prop are ignored. */
  initialContent: DocumentContent;
  /** The accessible name of the text area. */
  label: string;
  onChange: (content: DocumentContent) => void;
  ref?: Ref<DocumentEditorHandle>;
};

/**
 * The block editor. This is the only file that knows which editor library is
 * used. Load it lazily, as the library is large.
 */
export function DocumentEditor({
  initialContent,
  label,
  onChange,
  ref,
}: DocumentEditorProps) {
  const { resolvedTheme } = useTheme();
  const editor = useCreateBlockNote({
    domAttributes: { editor: { "aria-label": label } },
    // The editor rejects an empty list, and starts blank without one.
    initialContent:
      initialContent.length > 0 ? (initialContent as EditorBlock[]) : undefined,
    schema,
  });

  useImperativeHandle(
    ref,
    () => ({
      focus: () => {
        const [firstBlock] = editor.document;

        if (firstBlock) {
          editor.setTextCursorPosition(firstBlock, "start");
        }

        editor.focus();
      },
    }),
    [editor],
  );

  return (
    <BlockNoteView
      className="document-editor"
      editor={editor}
      onChange={() => onChange(editor.document)}
      theme={resolvedTheme}
    />
  );
}
