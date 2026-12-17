import { useEffect } from "react";
import { applyTheme, useTheme } from "@/hooks/use-theme";

/** Keeps the document's theme class in sync. Render once at the app root. */
export function ThemeEffect() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    applyTheme(resolvedTheme);
  }, [resolvedTheme]);

  return null;
}
