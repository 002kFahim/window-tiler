import React, { useEffect, useRef, useState } from "react";

interface WindowProps {
  id: string;
  title: string;
  color: string;
  x: number;
  y: number;
  width: number;
  height: number;
  left: number;
  top: number;
  z: number;
  dataWindowId: string;
  onStartDrag: (id: string) => void;
  onDrag: (
    id: string,
    pos: { x: number; y: number },
    mouse: MouseEvent
  ) => void;
  onStopDrag: (id: string) => void;
  onClose: (id: string) => void;
  onBringToFront: (id: string) => void;
}

export default function Window({
  id,
  title,
  color,
  width,
  height,
  left,
  top,
  z,
  dataWindowId,
  onStartDrag,
  onDrag,
  onStopDrag,
  onClose,
  onBringToFront,
}: WindowProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const dragOffset = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const el = ref.current;
    if (el) el.setAttribute("data-window-id", dataWindowId);
  }, [dataWindowId]);

  function handleMouseDown(e: React.MouseEvent) {
    if (e.button !== 0) return;
    e.stopPropagation();
    onBringToFront(id);
    onStartDrag(id);
    setDragging(true);
    const rect = ref.current!.getBoundingClientRect();
    dragOffset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  }

  function onMouseMove(e: MouseEvent) {
    if (!dragging) return;
    const nx = e.clientX - dragOffset.current.x;
    const ny = e.clientY - dragOffset.current.y;
    onDrag(id, { x: nx, y: ny }, e);
  }

  function onMouseUp(e: MouseEvent) {
    if (!dragging) return;
    setDragging(false);
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
    onStopDrag(id);
  }

  return (
    <div
      ref={ref}
      className="absolute rounded shadow-2xl overflow-hidden"
      style={{ left, top, width, height, zIndex: z }}
    >
      <div
        onMouseDown={handleMouseDown}
        className="cursor-move flex items-center justify-between px-3 h-9"
        style={{ background: "#333" }}
      >
        <div className="text-xs text-gray-200 select-none">{title}</div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onClose(id);
          }}
          className="w-6 h-6 flex items-center justify-center rounded-sm text-white text-sm"
          style={{ background: "#f43f5e" }}
        >
          ✕
        </button>
      </div>
      <div
        className="flex items-center justify-center h-full"
        style={{ background: color }}
      >
        <div className="text-sm text-gray-800 select-none">{title}</div>
      </div>
    </div>
  );
}
