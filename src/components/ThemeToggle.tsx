"use client";

import { useEffect, useState } from "react";
import { Icon } from "./Icon";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const current = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    setTheme(current);
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("beaconlet-theme", next);
    setTheme(next);
  }

  return (
    <button className="btn" type="button" onClick={toggle}>
      <Icon name={theme === "dark" ? "sun" : "moon"} />
      {theme === "dark" ? "Day mode" : "Night mode"}
    </button>
  );
}
