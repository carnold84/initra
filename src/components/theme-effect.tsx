import { useEffect } from "react";
import { useTheme } from "@/hooks/use-theme";
import { applyTheme } from "@/lib/theme";

/** Keeps the document's theme class in sync. Render once at the app root. */
export function ThemeEffect() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    applyTheme(resolvedTheme);
  }, [resolvedTheme]);

  return null;
}
