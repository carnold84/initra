import { Link } from "@tanstack/react-router";
import { DOCUMENT_TYPES } from "@/api/contracts";
import { buttonVariants } from "@/components/ui/button-variants";
import { Field } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DOCUMENT_TYPE_INFO,
  documentTitle,
  useDocuments,
} from "@/features/documents";

const NO_DOCUMENT = "none";

export type DocumentFieldProps = {
  disabled?: boolean;
  onChange: (documentId: string | null) => void;
  projectId: string;
  /** The id of the chosen document, or `null` for none. */
  value: string | null;
};

/** Chooses the document, of any type, that a task is assigned to. */
export function DocumentField({
  disabled,
  onChange,
  projectId,
  value,
}: DocumentFieldProps) {
  const { data: documents, isError } = useDocuments(projectId);
  const selected = documents?.find(({ id }) => id === value);
  const groups = DOCUMENT_TYPES.map((type) => ({
    documents: documents?.filter((document) => document.type === type) ?? [],
    type,
  })).filter((group) => group.documents.length > 0);
  const items = [
    { label: "None", value: NO_DOCUMENT },
    ...(documents ?? []).map((document) => ({
      label: documentTitle(document),
      value: document.id,
    })),
  ];

  return (
    <Field>
      <Label id="task-document-label">Assigned to</Label>
      {documents ? (
        <div className="flex items-center gap-2">
          <Select
            disabled={disabled}
            items={items}
            onValueChange={(next) => {
              if (next) {
                onChange(next === NO_DOCUMENT ? null : next);
              }
            }}
            value={selected?.id ?? NO_DOCUMENT}
          >
            <SelectTrigger
              aria-labelledby="task-document-label"
              className="w-full min-w-0 shrink"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={NO_DOCUMENT}>None</SelectItem>
              </SelectGroup>
              {groups.map((group) => (
                <SelectGroup key={group.type}>
                  <SelectLabel>
                    {DOCUMENT_TYPE_INFO[group.type].pluralLabel}
                  </SelectLabel>
                  {group.documents.map((document) => (
                    <SelectItem key={document.id} value={document.id}>
                      <span className="max-w-64 truncate">
                        {documentTitle(document)}
                      </span>
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
          {selected && (
            <Link
              aria-label={`Open ${documentTitle(selected)}`}
              className={buttonVariants({ variant: "outline" })}
              params={{ documentId: selected.id, projectId }}
              to={DOCUMENT_TYPE_INFO[selected.type].to}
            >
              Open
            </Link>
          )}
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">
          {isError ? "Couldn't load what it can be assigned to" : "Loading…"}
        </p>
      )}
    </Field>
  );
}
