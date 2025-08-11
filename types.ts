export type SnapSide = "left" | "right" | "top" | "bottom" | "full";

export interface ParentSnapshot {
  ownerKey: string; // "SCREEN" or window id
  area: { x: number; y: number; width: number; height: number };
  createdAt: number;
}

export interface SnapData {
  targetId: string | null;
  side: SnapSide;
  parentSnapshot: ParentSnapshot;
}

export interface WindowData {
  id: string;
  title: string;
  color: string;
  mode: "floating" | "snapped";
  x: number;
  y: number;
  width: number;
  height: number;
  snapped: SnapData | null;
  z: number;
}

export interface SnapPreview {
  area: { x: number; y: number; width: number; height: number };
  side: SnapSide;
  ownerKey: string;
}
