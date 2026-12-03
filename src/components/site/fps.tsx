"use client";

import { useEffect, useState } from "react";

/**
 * A hidden read-out for testing on a real phone: open alqode.com/?fps=1.
 * Scroll the page once, then press Copy and paste the result. Nobody else
 * ever downloads the panel.
 */
export function Fps() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(location.search).get("fps")) setOn(true);
  }, []);
  return on ? <Lazy /> : null;
}

function Lazy() {
  const [Panel, setPanel] = useState<React.ComponentType | null>(null);
  useEffect(() => {
    void import("./fps-panel").then((m) => setPanel(() => m.FpsPanel));
  }, []);
  return Panel ? <Panel /> : null;
}
