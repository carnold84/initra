import { type ReactNode, useContext } from "react";
import { createPortal } from "react-dom";
import { HeaderActionsContext } from "./header-actions-context";

export type HeaderActionsPortalProps = {
  children: ReactNode;
};

/**
 * Shows a page's controls at the right of the header, not where it is written,
 * for as long as the page is open. Use it for controls that act on the whole
 * page; keep the others next to what they act on.
 */
export function HeaderActionsPortal({ children }: HeaderActionsPortalProps) {
  const container = useContext(HeaderActionsContext);

  if (container === undefined) {
    throw new Error(
      "HeaderActionsPortal must be used within a HeaderActionsContext provider",
    );
  }

  return container && createPortal(children, container);
}
