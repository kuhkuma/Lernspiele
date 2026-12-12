/**
 * Einfaches Ziehen mit Pointer-Events (Maus, Finger, Stift). Jedes Ziehen hat eine Alternative per Antippen.
 * Ziele markieren sich mit data-drop="<id>".
 */
import { useEffect, useRef, useState, type ReactNode } from "react";

export interface DragState {
  id: string;
  x: number;
  y: number;
  over: string | null;
}

export function useDrag(onDrop: (id: string, target: string | null, at: { x: number; y: number }) => void) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const start = useRef<{ id: string; x: number; y: number; active: boolean } | null>(null);
  /** Zeitpunkt des letzten echten Ziehens: der direkt folgende Klick wird ignoriert */
  const lastDragEnd = useRef(0);
  const dropRef = useRef(onDrop);
  dropRef.current = onDrop;

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const s = start.current;
      if (!s) return;
      if (!s.active && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 8) return;
      s.active = true;
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-drop]");
      setDrag({ id: s.id, x: e.clientX, y: e.clientY, over: el?.getAttribute("data-drop") ?? null });
    };
    const up = (e: PointerEvent) => {
      const s = start.current;
      start.current = null;
      if (!s?.active) {
        setDrag(null);
        return;
      }
      lastDragEnd.current = Date.now();
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-drop]");
      setDrag(null);
      dropRef.current(s.id, el?.getAttribute("data-drop") ?? null, { x: e.clientX, y: e.clientY });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  return {
    drag,
    /** Auf das ziehbare Element legen */
    handlers: (id: string) => ({
      onPointerDown: (e: React.PointerEvent) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        start.current = { id, x: e.clientX, y: e.clientY, active: false };
      },
    }),
    /** true, wenn gerade gezogen wurde (dann keinen Klick auswerten) */
    wasDragging: () => Boolean(start.current?.active) || Date.now() - lastDragEnd.current < 250,
  };
}

export function DragGhost({ drag, children }: { drag: DragState | null; children: ReactNode }) {
  if (!drag) return null;
  return (
    <div className="drag-ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true">
      {children}
    </div>
  );
}
