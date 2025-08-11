import React, { useRef, useState, useEffect } from "react";
import Window from "./window";
import { WindowData, SnapPreview, ParentSnapshot, SnapData } from "../types";

let idCounter = 1;
const randColor = (): string => {
  const h = Math.floor(Math.random() * 360);
  return `hsl(${h} 75% 70%)`;
};
const randPos = (w = 320, h = 200): { x: number; y: number } => {
  const x = Math.max(
    20,
    Math.floor(Math.random() * (window.innerWidth - w - 40))
  );
  const y = Math.max(
    20,
    Math.floor(Math.random() * (window.innerHeight - h - 140))
  );
  return { x, y };
};

export default function WindowManager() {
  const [windows, setWindows] = useState<WindowData[]>([]);
  const [snapPreview, setSnapPreview] = useState<SnapPreview | null>(null);
  const managerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // initial couple of windows
    handleCreate();
    handleCreate();
  }, []);

  function handleCreate() {
    const id = String(idCounter++);
    const size = { width: 360, height: 220 };
    const pos = randPos(size.width, size.height);
    const win: WindowData = {
      id,
      color: randColor(),
      mode: "floating",
      x: pos.x,
      y: pos.y,
      width: size.width,
      height: size.height,
      snapped: null,
      z: Date.now(),
      title: `Node: ${id}`,
    };
    setWindows((s) => [...s, win]);
  }

  function closeWindow(id: string) {
    setWindows((prev) => {
      const removed = prev.find((p) => p.id === id);
      if (removed && removed.snapped && removed.snapped.parentSnapshot) {
        const parentSnapshot = removed.snapped.parentSnapshot;
        const remaining = prev
          .filter((p) => p.id !== id)
          .map((p) => {
            if (
              p.snapped &&
              p.snapped.parentSnapshot &&
              p.snapped.parentSnapshot.ownerKey === parentSnapshot.ownerKey
            ) {
              // sibling: expand to full of that parentSnapshot
              return {
                ...p,
                snapped: {
                  ...p.snapped,
                  side: "full",
                  parentSnapshot,
                },
              };
            }
            return p;
          });
        return remaining;
      }
      return prev.filter((p) => p.id !== id);
    });
  }

  function commitSnap(windowId: string, snap: SnapData | null) {
    setWindows((prev) =>
      prev.map((w) =>
        w.id === windowId
          ? { ...w, mode: snap ? "snapped" : "floating", snapped: snap }
          : w
      )
    );
    setSnapPreview(null);
  }

  function bringToFront(id: string) {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, z: Date.now() } : w))
    );
  }

  function updateWindowPos(id: string, pos: { x: number; y: number }) {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, x: pos.x, y: pos.y } : w))
    );
  }

  // Utility: check if ownerKey already has children snapped into it (i.e. is "divided")
  function ownerIsDivided(ownerKey: string): boolean {
    return windows.some(
      (w) =>
        w.snapped &&
        w.snapped.parentSnapshot &&
        w.snapped.parentSnapshot.ownerKey === ownerKey
    );
  }

  // Main drag detection — now enforces axis restriction when owner is divided
  function handleDragMove(
    clientX: number,
    clientY: number,
    draggingId: string
  ) {
    const gap = 30;
    const rootRect = {
      x: 0,
      y: 0,
      width: window.innerWidth,
      height: window.innerHeight,
    };

    // SCREEN always allows any side (unless SCREEN itself becomes "divided" — but we treat SCREEN as allowed initially)
    if (clientY <= gap) {
      setSnapPreview({ area: rootRect, side: "top", ownerKey: "SCREEN" });
      return;
    }
    if (clientY >= window.innerHeight - gap) {
      setSnapPreview({ area: rootRect, side: "bottom", ownerKey: "SCREEN" });
      return;
    }
    if (clientX <= gap) {
      setSnapPreview({ area: rootRect, side: "left", ownerKey: "SCREEN" });
      return;
    }
    if (clientX >= window.innerWidth - gap) {
      setSnapPreview({ area: rootRect, side: "right", ownerKey: "SCREEN" });
      return;
    }

    // check each existing window rect
    const manager = managerRef.current;
    if (!manager) return;
    const nodes = Array.from(
      manager.querySelectorAll("[data-window-id]")
    ) as HTMLElement[];
    for (const el of nodes) {
      const rect = el.getBoundingClientRect();
      const id = el.getAttribute("data-window-id") || "";
      if (!id || id === draggingId) continue;

      // Determine axis restriction for this owner (if divided, only allow sides on longer axis)
      const restricted = ownerIsDivided(id);
      const allowLeftRight = !restricted || rect.width >= rect.height; // allow LR if not restricted or width >= height
      const allowTopBottom = !restricted || rect.height > rect.width; // allow TB if not restricted or height > width

      // top
      if (
        Math.abs(clientY - rect.top) <= gap &&
        clientX >= rect.left &&
        clientX <= rect.right &&
        allowTopBottom
      ) {
        setSnapPreview({
          area: {
            x: rect.left,
            y: rect.top,
            width: rect.width,
            height: rect.height,
          },
          side: "top",
          ownerKey: id,
        });
        return;
      }
      // bottom
      if (
        Math.abs(clientY - rect.bottom) <= gap &&
        clientX >= rect.left &&
        clientX <= rect.right &&
        allowTopBottom
      ) {
        setSnapPreview({
          area: {
            x: rect.left,
            y: rect.top,
            width: rect.width,
            height: rect.height,
          },
          side: "bottom",
          ownerKey: id,
        });
        return;
      }
      // left
      if (
        Math.abs(clientX - rect.left) <= gap &&
        clientY >= rect.top &&
        clientY <= rect.bottom &&
        allowLeftRight
      ) {
        setSnapPreview({
          area: {
            x: rect.left,
            y: rect.top,
            width: rect.width,
            height: rect.height,
          },
          side: "left",
          ownerKey: id,
        });
        return;
      }
      // right
      if (
        Math.abs(clientX - rect.right) <= gap &&
        clientY >= rect.top &&
        clientY <= rect.bottom &&
        allowLeftRight
      ) {
        setSnapPreview({
          area: {
            x: rect.left,
            y: rect.top,
            width: rect.width,
            height: rect.height,
          },
          side: "right",
          ownerKey: id,
        });
        return;
      }
    }

    setSnapPreview(null);
  }

  // When user releases the mouse, accept the preview. This function now ensures
  // that if the owner already had a child, both children share the same ParentSnapshot.
  function acceptPreview(draggingId: string) {
    if (!snapPreview) {
      // unsnap -> floating
      setWindows((prev) =>
        prev.map((w) =>
          w.id === draggingId ? { ...w, mode: "floating", snapped: null } : w
        )
      );
      setSnapPreview(null);
      return;
    }

    const parentSnapshot: ParentSnapshot = {
      ownerKey: snapPreview.ownerKey,
      area: { ...snapPreview.area },
      createdAt: Date.now(),
    };

    const snap: SnapData = {
      targetId: snapPreview.ownerKey === "SCREEN" ? null : snapPreview.ownerKey,
      side: snapPreview.side,
      parentSnapshot,
    };

    setWindows((prev) => {
      // 1) assign the snapshot to the dragged window
      const next = prev.map((w) =>
        w.id === draggingId ? { ...w, mode: "snapped", snapped: snap } : w
      );

      // 2) find existing windows that belong to this ownerKey and ensure they share the same parentSnapshot
      //    We consider windows that either already have a parentSnapshot with same ownerKey,
      //    OR those with snapped.targetId === ownerKey but no parentSnapshot (older state).
      const ownerKey = snapPreview.ownerKey;
      const updated = next.map((w) => {
        if (w.id === draggingId) return w;
        if (
          w.snapped &&
          ((w.snapped.parentSnapshot &&
            w.snapped.parentSnapshot.ownerKey === ownerKey) ||
            (w.snapped.targetId === ownerKey && !w.snapped.parentSnapshot))
        ) {
          // assign (or reassign) the shared parentSnapshot
          return {
            ...w,
            snapped: {
              ...w.snapped,
              parentSnapshot,
            },
          };
        }
        return w;
      });

      return updated;
    });

    setSnapPreview(null);
  }

  // helper to compute style for a snapped window
  function styleForSnapped(w: WindowData) {
    if (!w.snapped) return null;
    const snap = w.snapped;
    const area = snap.parentSnapshot
      ? snap.parentSnapshot.area
      : { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight };
    if (snap.side === "full") {
      return {
        left: area.x,
        top: area.y,
        width: area.width,
        height: area.height,
      };
    }
    if (snap.side === "left") {
      return {
        left: area.x,
        top: area.y,
        width: Math.round(area.width / 2),
        height: area.height,
      };
    }
    if (snap.side === "right") {
      return {
        left: Math.round(area.x + area.width / 2),
        top: area.y,
        width: Math.round(area.width / 2),
        height: area.height,
      };
    }
    if (snap.side === "top") {
      return {
        left: area.x,
        top: area.y,
        width: area.width,
        height: Math.round(area.height / 2),
      };
    }
    if (snap.side === "bottom") {
      return {
        left: area.x,
        top: Math.round(area.y + area.height / 2),
        width: area.width,
        height: Math.round(area.height / 2),
      };
    }
    return null;
  }

  return (
    <div ref={managerRef} className="w-full h-full relative overflow-hidden">
      {/* windows */}
      {windows.map((w) => {
        const snappedStyle = w.snapped ? styleForSnapped(w) : null;
        return (
          <Window
            key={w.id}
            dataWindowId={w.id}
            id={w.id}
            title={w.title}
            color={w.color}
            x={w.x}
            y={w.y}
            width={snappedStyle ? snappedStyle.width : w.width}
            height={snappedStyle ? snappedStyle.height : w.height}
            left={snappedStyle ? snappedStyle.left : w.x}
            top={snappedStyle ? snappedStyle.top : w.y}
            z={w.z}
            onStartDrag={bringToFront}
            onDrag={(id, pos, mouse) => {
              updateWindowPos(id, pos);
              handleDragMove(mouse.clientX, mouse.clientY, id);
            }}
            onStopDrag={(id) => acceptPreview(id)}
            onClose={closeWindow}
            onBringToFront={bringToFront}
          />
        );
      })}

      {/* Snap preview overlay */}
      {snapPreview && (
        <div
          className="pointer-events-none absolute rounded-md bg-blue-500/20 border-2 border-blue-400/30"
          style={{
            left: snapPreview.area.x,
            top:
              snapPreview.side === "top"
                ? snapPreview.area.y
                : snapPreview.side === "bottom"
                ? snapPreview.area.y + snapPreview.area.height / 2
                : snapPreview.area.y,
            width:
              snapPreview.side === "left" || snapPreview.side === "right"
                ? Math.round(snapPreview.area.width / 2)
                : snapPreview.area.width,
            height:
              snapPreview.side === "top" || snapPreview.side === "bottom"
                ? Math.round(snapPreview.area.height / 2)
                : snapPreview.area.height,
            zIndex: 9999,
          }}
        />
      )}

      {/* plus button */}
      <button
        onClick={handleCreate}
        className="absolute right-6 bottom-6 z-50 w-14 h-14 rounded-full bg-blue-600 text-white text-2xl flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
        aria-label="Create window"
      >
        +
      </button>
    </div>
  );
}
