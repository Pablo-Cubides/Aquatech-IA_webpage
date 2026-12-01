"use client";

import { useEffect, useState } from "react";

interface ThemeToggleProps {
  onThemeChange?: (theme: "light" | "dark") => void;
}

// El tema vive en el contenedor `.aula-score-root` (no en <html>): asi no se filtra a la
// cabecera/pie del portal ni a otras paginas. Por defecto manda el portal (el contenedor
// llega en oscuro desde el layout de IA); solo cambia si el visitante lo eligio con el boton.
const ROOT_SELECTOR = ".aula-score-root";

function getRoot(): HTMLElement | null {
  return document.querySelector<HTMLElement>(ROOT_SELECTOR);
}

export function ThemeToggle({ onThemeChange }: ThemeToggleProps) {
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const root = getRoot();
    if (!root) return;
    const stored = localStorage.getItem(`aula-score-theme-${root.dataset.portal ?? "ia"}`);
    const initial: "light" | "dark" =
      stored === "light" || stored === "dark"
        ? stored
        : root.getAttribute("data-theme") === "light"
          ? "light"
          : "dark";
    root.setAttribute("data-theme", initial);
    setTheme(initial);
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    const root = getRoot();
    if (!root) return;
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    root.setAttribute("data-theme", newTheme);
    localStorage.setItem(`aula-score-theme-${root.dataset.portal ?? "ia"}`, newTheme);
    onThemeChange?.(newTheme);
  };

  if (!mounted) return null;

  return (
    <button
      onClick={toggleTheme}
      className="fixed top-20 right-6 p-3 rounded-full bg-surface hover:bg-surface-hover transition-colors z-40"
      aria-label={`Cambiar a tema ${theme === "dark" ? "claro" : "oscuro"}`}
      title={`Tema ${theme === "dark" ? "claro" : "oscuro"}`}
    >
      {theme === "dark" ? "☀️" : "🌙"}
    </button>
  );
}
