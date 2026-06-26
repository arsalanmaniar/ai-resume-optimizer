"use client";

import { useTheme } from "next-themes";
import { Toaster } from "sonner";

/** sonner Toaster wired to the active theme so toasts match light/dark. */
export default function ThemedToaster() {
  const { theme } = useTheme();
  return (
    <Toaster
      theme={(theme as "light" | "dark" | "system") ?? "system"}
      richColors
      closeButton
    />
  );
}
