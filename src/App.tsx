import React, { useState, useRef, useCallback } from "react";

type SnapZone = "left" | "right" | "top" | "bottom" | null;

interface GridCell {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  windowId?: number;
  children?: GridCell[];
  splitDirection?: "horizontal" | "vertical";
  parent?: string;
}

interface WindowData {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  isSnapped: boolean;
  snapPosition: SnapZone;
  zIndex: number;
  gridCellId?: string;
}

interface DragState {
  windowId: number;
  offsetX: number;
  offsetY: number;
  isDragging: boolean;
}

interface SnapIndicatorData {
  x: number;
  y: number;
  width: number;
  height: number;
  cellId?: string;
  zone: SnapZone;
}

const getRandomColor = (): string => {
  const colors = [
    "bg-red-400",
    "bg-blue-400",
    "bg-green-400",
    "bg-yellow-400",
    "bg-purple-400",
    "bg-pink-400",
    "bg-indigo-400",
    "bg-teal-400",
    "bg-orange-400",
    "bg-cyan-400",
  ];
  return colors[Math.floor(Math.random() * colors.length)];
};

function App() {
  const [windows, setWindows] = useState<WindowData[]>([]);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [snapIndicator, setSnapIndicator] = useState<SnapIndicatorData | null>(
    null
  );
  const [gridCells, setGridCells] = useState<GridCell[]>([]);
  const nextIdRef = useRef<number>(1);
  const nextGridIdRef = useRef<number>(1);
  const containerRef = useRef<HTMLDivElement>(null);

  const createNewWindow = () => {
    const id = nextIdRef.current;

    const maxX = Math.max(window.innerWidth - 300, 50);
    const maxY = Math.max(window.innerHeight - 200, 50);
    const x = Math.random() * maxX;
    const y = Math.random() * maxY;

    const floatingWindows = windows.filter((w) => !w.isSnapped);
    const maxFloatingZ =
      floatingWindows.length > 0
        ? Math.max(...floatingWindows.map((w) => w.zIndex))
        : 1000;

    const newWindow: WindowData = {
      id,
      x,
      y,
      width: 300,
      height: 200,
      color: getRandomColor(),
      isSnapped: false,
      snapPosition: null,
      zIndex: maxFloatingZ + 1,
    };

    setWindows((prev) => [...prev, newWindow]);
    nextIdRef.current = id + 1;
  };

  const expandSiblingCell = (cellToRemove: GridCell) => {
    setGridCells((prevCells) => {
      const newCells = [...prevCells];

      const parent = newCells.find((c) =>
        c.children?.some((child) => child.id === cellToRemove.id)
      );

      if (parent?.children) {
        const sibling = parent.children.find(
          (child) => child.id !== cellToRemove.id
        );

        if (sibling) {
          sibling.x = parent.x;
          sibling.y = parent.y;
          sibling.width = parent.width;
          sibling.height = parent.height;
          sibling.parent = parent.parent;

          if (sibling.windowId) {
            setWindows((prevWindows) =>
              prevWindows.map((w) =>
                w.id === sibling.windowId
                  ? {
                      ...w,
                      x: sibling.x,
                      y: sibling.y,
                      width: sibling.width,
                      height: sibling.height,
                      gridCellId: sibling.id,
                    }
                  : w
              )
            );
          }

          const parentIndex = newCells.findIndex((c) => c.id === parent.id);
          if (parentIndex !== -1) {
            newCells[parentIndex] = sibling;
          }

          if (sibling.children) {
            sibling.children.forEach((child) => {
              child.parent = sibling.id;
            });
          }
        }
      }

      return newCells.filter((c) => c.id !== cellToRemove.id);
    });
  };

  const closeWindow = (windowId: number) => {
    const window = windows.find((w) => w.id === windowId);

    if (window?.isSnapped && window.gridCellId) {
      const cellToRemove = gridCells.find((c) => c.id === window.gridCellId);
      if (cellToRemove) {
        expandSiblingCell(cellToRemove);
      }
    }

    setWindows((prev) => prev.filter((w) => w.id !== windowId));
  };

  const findAvailableSnapZones = useCallback(
    (x: number, y: number, width: number, height: number) => {
      const threshold = 30;
      const containerWidth = window.innerWidth;
      const containerHeight = window.innerHeight;
      const zones: SnapIndicatorData[] = [];

      if (x <= threshold) {
        zones.push({
          x: 0,
          y: 0,
          width: containerWidth / 2,
          height: containerHeight,
          zone: "left",
        });
      }
      if (x + width >= containerWidth - threshold) {
        zones.push({
          x: containerWidth / 2,
          y: 0,
          width: containerWidth / 2,
          height: containerHeight,
          zone: "right",
        });
      }
      if (y <= threshold) {
        zones.push({
          x: 0,
          y: 0,
          width: containerWidth,
          height: containerHeight / 2,
          zone: "top",
        });
      }
      if (y + height >= containerHeight - threshold) {
        zones.push({
          x: 0,
          y: containerHeight / 2,
          width: containerWidth,
          height: containerHeight / 2,
          zone: "bottom",
        });
      }

      const leafCells = gridCells.filter(
        (cell) => !cell.children || cell.children.length === 0
      );

      leafCells.forEach((cell) => {
        const centerX = x + width / 2;
        const centerY = y + height / 2;

        if (
          centerX >= cell.x &&
          centerX <= cell.x + cell.width &&
          centerY >= cell.y &&
          centerY <= cell.y + cell.height
        ) {
          const relativeX = (centerX - cell.x) / cell.width;
          const relativeY = (centerY - cell.y) / cell.height;

          const distanceToLeft = relativeX;
          const distanceToRight = 1 - relativeX;
          const distanceToTop = relativeY;
          const distanceToBottom = 1 - relativeY;

          const minDistance = Math.min(
            distanceToLeft,
            distanceToRight,
            distanceToTop,
            distanceToBottom
          );

          if (minDistance <= 0.4) {
            if (minDistance === distanceToLeft) {
              zones.push({
                x: cell.x,
                y: cell.y,
                width: cell.width / 2,
                height: cell.height,
                cellId: cell.id,
                zone: "left",
              });
            } else if (minDistance === distanceToRight) {
              zones.push({
                x: cell.x + cell.width / 2,
                y: cell.y,
                width: cell.width / 2,
                height: cell.height,
                cellId: cell.id,
                zone: "right",
              });
            } else if (minDistance === distanceToTop) {
              zones.push({
                x: cell.x,
                y: cell.y,
                width: cell.width,
                height: cell.height / 2,
                cellId: cell.id,
                zone: "top",
              });
            } else if (minDistance === distanceToBottom) {
              zones.push({
                x: cell.x,
                y: cell.y + cell.height / 2,
                width: cell.width,
                height: cell.height / 2,
                cellId: cell.id,
                zone: "bottom",
              });
            }
          }
        }
      });

      return zones;
    },
    [gridCells]
  );

  const startDrag = (e: React.MouseEvent<HTMLDivElement>, windowId: number) => {
    e.preventDefault();
    e.stopPropagation();

    const rect = e.currentTarget.parentElement?.getBoundingClientRect();
    if (!rect) return;

    const offsetX = e.clientX - rect.left;
    const offsetY = e.clientY - rect.top;

    setDragState({
      windowId,
      offsetX,
      offsetY,
      isDragging: true,
    });

    // Handle unsnapping
    const window = windows.find((w) => w.id === windowId);
    if (window?.isSnapped && window.gridCellId) {
      const cellToRemove = gridCells.find((c) => c.id === window.gridCellId);
      if (cellToRemove) {
        expandSiblingCell(cellToRemove);
      }
    }

    setWindows((prev) => {
      const floatingWindows = prev.filter(
        (w) => !w.isSnapped || w.id === windowId
      );
      const maxFloatingZ =
        floatingWindows.length > 0
          ? Math.max(...floatingWindows.map((w) => w.zIndex))
          : 1000;

      return prev.map((w) =>
        w.id === windowId
          ? {
              ...w,
              zIndex: maxFloatingZ + 1,
              isSnapped: false,
              snapPosition: null,
              gridCellId: undefined,
              width: w.isSnapped ? 300 : w.width,
              height: w.isSnapped ? 200 : w.height,
            }
          : w
      );
    });
  };

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!dragState?.isDragging) return;
      e.preventDefault();

      const newX = e.clientX - dragState.offsetX;
      const newY = e.clientY - dragState.offsetY;

      const availableZones = findAvailableSnapZones(newX, newY, 300, 200);
      setSnapIndicator(availableZones.length > 0 ? availableZones[0] : null);

      setWindows((prev) =>
        prev.map((w) =>
          w.id === dragState.windowId ? { ...w, x: newX, y: newY } : w
        )
      );
    },
    [dragState, findAvailableSnapZones]
  );

  const handleMouseUp = useCallback(() => {
    if (!dragState) {
      setSnapIndicator(null);
      return;
    }

    if (snapIndicator) {
      const { windowId } = dragState;
      const { cellId, zone, ...snapPos } = snapIndicator;

      if (cellId) {
        setGridCells((prev) => {
          const newCells = [...prev];
          const parentCell = newCells.find((c) => c.id === cellId);

          if (
            parentCell &&
            (!parentCell.children || parentCell.children.length === 0)
          ) {
            const child1Id = `grid_${nextGridIdRef.current++}`;
            const child2Id = `grid_${nextGridIdRef.current++}`;

            const splitDirection =
              zone === "left" || zone === "right" ? "vertical" : "horizontal";

            let child1: GridCell, child2: GridCell;

            if (splitDirection === "vertical") {
              if (zone === "left") {
                child1 = {
                  id: child1Id,
                  x: parentCell.x,
                  y: parentCell.y,
                  width: parentCell.width / 2,
                  height: parentCell.height,
                  windowId: windowId,
                  parent: parentCell.id,
                };
                child2 = {
                  id: child2Id,
                  x: parentCell.x + parentCell.width / 2,
                  y: parentCell.y,
                  width: parentCell.width / 2,
                  height: parentCell.height,
                  windowId: parentCell.windowId,
                  parent: parentCell.id,
                };
              } else {
                child1 = {
                  id: child1Id,
                  x: parentCell.x,
                  y: parentCell.y,
                  width: parentCell.width / 2,
                  height: parentCell.height,
                  windowId: parentCell.windowId,
                  parent: parentCell.id,
                };
                child2 = {
                  id: child2Id,
                  x: parentCell.x + parentCell.width / 2,
                  y: parentCell.y,
                  width: parentCell.width / 2,
                  height: parentCell.height,
                  windowId: windowId,
                  parent: parentCell.id,
                };
              }
            } else {
              if (zone === "top") {
                child1 = {
                  id: child1Id,
                  x: parentCell.x,
                  y: parentCell.y,
                  width: parentCell.width,
                  height: parentCell.height / 2,
                  windowId: windowId,
                  parent: parentCell.id,
                };
                child2 = {
                  id: child2Id,
                  x: parentCell.x,
                  y: parentCell.y + parentCell.height / 2,
                  width: parentCell.width,
                  height: parentCell.height / 2,
                  windowId: parentCell.windowId,
                  parent: parentCell.id,
                };
              } else {
                child1 = {
                  id: child1Id,
                  x: parentCell.x,
                  y: parentCell.y,
                  width: parentCell.width,
                  height: parentCell.height / 2,
                  windowId: parentCell.windowId,
                  parent: parentCell.id,
                };
                child2 = {
                  id: child2Id,
                  x: parentCell.x,
                  y: parentCell.y + parentCell.height / 2,
                  width: parentCell.width,
                  height: parentCell.height / 2,
                  windowId: windowId,
                  parent: parentCell.id,
                };
              }
            }

            parentCell.children = [child1, child2];
            parentCell.splitDirection = splitDirection;
            delete parentCell.windowId;

            newCells.push(child1, child2);

            if (parentCell.windowId) {
              const targetCell =
                parentCell.windowId === child1.windowId ? child1 : child2;
              setWindows((prevWindows) =>
                prevWindows.map((w) =>
                  w.id === parentCell.windowId
                    ? {
                        ...w,
                        x: targetCell.x,
                        y: targetCell.y,
                        width: targetCell.width,
                        height: targetCell.height,
                        isSnapped: true,
                        gridCellId: targetCell.id,
                      }
                    : w
                )
              );
            }
          }

          return newCells;
        });

        setWindows((prev) =>
          prev.map((w) =>
            w.id === windowId
              ? {
                  ...w,
                  ...snapPos,
                  isSnapped: true,
                  snapPosition: zone,
                  gridCellId: cellId,
                  zIndex:
                    Math.max(
                      ...prev
                        .filter((pw) => pw.isSnapped)
                        .map((pw) => pw.zIndex),
                      0
                    ) + 1,
                }
              : w
          )
        );
      } else {
        const newCellId = `grid_${nextGridIdRef.current++}`;
        const newCell: GridCell = {
          id: newCellId,
          x: snapPos.x,
          y: snapPos.y,
          width: snapPos.width,
          height: snapPos.height,
          windowId: windowId,
        };

        setGridCells((prev) => [...prev, newCell]);

        setWindows((prev) => {
          const snappedWindows = prev.filter(
            (w) => w.isSnapped && w.id !== windowId
          );
          const maxSnappedZ =
            snappedWindows.length > 0
              ? Math.max(...snappedWindows.map((w) => w.zIndex))
              : 0;

          return prev.map((w) =>
            w.id === windowId
              ? {
                  ...w,
                  ...snapPos,
                  isSnapped: true,
                  snapPosition: zone,
                  gridCellId: newCellId,
                  zIndex: maxSnappedZ + 1,
                }
              : w
          );
        });
      }
    }

    setDragState(null);
    setSnapIndicator(null);
  }, [dragState, snapIndicator]);

  const renderSnapIndicator = () => {
    if (!snapIndicator) return null;

    return (
      <div
        className="fixed border-2 border-dashed pointer-events-none"
        style={{
          left: snapIndicator.x,
          top: snapIndicator.y,
          width: snapIndicator.width,
          height: snapIndicator.height,
          zIndex: 9999,
          backgroundColor: "rgba(59, 130, 246, 0.4)",
          borderColor: "rgb(59, 130, 246)",
        }}
      />
    );
  };

  return (
    <div
      ref={containerRef}
      className="w-screen h-screen bg-gray-100 relative overflow-hidden select-none"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {windows.map((window) => (
        <div
          key={window.id}
          className={`absolute ${window.color} rounded-lg shadow-lg border border-gray-300`}
          style={{
            left: window.x,
            top: window.y,
            width: window.width,
            height: window.height,
            zIndex: window.zIndex,
            userSelect: "none",
          }}
        >
          <div
            className="h-8 bg-gray-600 rounded-t-lg flex items-center justify-between px-2 cursor-move select-none"
            onMouseDown={(e) => startDrag(e, window.id)}
          >
            <span className="text-white text-sm font-medium select-none"></span>
            <button
              className="w-5 h-5 bg-red-500 rounded-sm flex items-center justify-center hover:bg-red-600 transition-colors text-white text-xs font-bold"
              onClick={(e) => {
                e.stopPropagation();
                closeWindow(window.id);
              }}
            >
              ×
            </button>
          </div>
          <div
            className="p-4 flex items-center justify-center select-none text-white font-semibold text-lg"
            style={{ height: "calc(100% - 32px)" }}
          >
            Node {window.id}
          </div>
        </div>
      ))}

      {renderSnapIndicator()}

      <button
        className="fixed bottom-4 right-4 w-12 h-12 bg-black hover:bg-gray-800 rounded-full flex items-center justify-center shadow-lg transition-colors text-white text-2xl font-bold"
        onClick={createNewWindow}
        style={{ zIndex: 10000 }}
      >
        +
      </button>
    </div>
  );
}

export default App;
