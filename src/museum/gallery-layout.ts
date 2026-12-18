import {
  EYE_HEIGHT,
  PLAYER_RADIUS,
  planarForward,
  planarRight,
  type Aabb,
  type FocusTarget,
  type Pose,
} from "./motion";

export interface ExhibitPlacement {
  id: string;
  kind: "project" | "hidden" | "terminal" | "sculpture";
  x: number;
  y: number;
  z: number;
  yaw: number;
  width: number;
  height: number;
}

export interface Viewpoint {
  id: string;
  label: string;
  pose: Pose;
}

export const SPAWN: Pose = { x: 0, y: EYE_HEIGHT, z: -6.2, yaw: 0, pitch: 0 };

export const WALLS: Aabb[] = [
  { minX: -5.78, maxX: 5.78, minZ: 8, maxZ: 8.32 },
  { minX: -5.78, maxX: -1.55, minZ: -8.32, maxZ: -8 },
  { minX: 1.55, maxX: 5.78, minZ: -8.32, maxZ: -8 },
  { minX: 5.5, maxX: 5.82, minZ: -13.32, maxZ: 8 },
  { minX: -5.82, maxX: -5.5, minZ: -4.7, maxZ: 8 },
  { minX: -5.82, maxX: -5.5, minZ: -8, maxZ: -6.55 },
  { minX: -5.82, maxX: -5.5, minZ: -13.32, maxZ: -8 },
  { minX: -5.82, maxX: 5.82, minZ: -13.32, maxZ: -13 },
  { minX: -10.55, maxX: -10.22, minZ: -7.45, maxZ: -3.85 },
  { minX: -10.55, maxX: -5.5, minZ: -3.85, maxZ: -3.55 },
  { minX: -10.55, maxX: -5.5, minZ: -7.75, maxZ: -7.45 },
  { minX: -1.75, maxX: 1.75, minZ: 2.12, maxZ: 2.48 },
];

export const EXHIBITS: ExhibitPlacement[] = [
  { id: "gitdelta", kind: "project", x: 0, y: 1.72, z: 2.02, yaw: Math.PI, width: 2.35, height: 1.5 },
  { id: "listpilot", kind: "project", x: 0, y: 1.72, z: 2.58, yaw: 0, width: 2.35, height: 1.5 },
  { id: "fig", kind: "project", x: -2.65, y: 1.72, z: 7.86, yaw: Math.PI, width: 2.2, height: 1.45 },
  { id: "timetrove", kind: "project", x: 2.65, y: 1.72, z: 7.86, yaw: Math.PI, width: 2.2, height: 1.45 },
  {
    id: "actions-insights",
    kind: "project",
    x: -5.36,
    y: 1.72,
    z: -1.35,
    yaw: -Math.PI / 2,
    width: 2.2,
    height: 1.45,
  },
  { id: "notey", kind: "project", x: 5.36, y: 1.72, z: -1.35, yaw: Math.PI / 2, width: 2.2, height: 1.45 },
  { id: "study", kind: "hidden", x: -10.05, y: 1.62, z: -5.65, yaw: -Math.PI / 2, width: 1.55, height: 1.05 },
  { id: "terminal", kind: "terminal", x: -8.15, y: 1.15, z: -4.15, yaw: Math.PI, width: 0.62, height: 0.42 },
  { id: "sculpture", kind: "sculpture", x: 3.65, y: 1.05, z: -4.15, yaw: 0, width: 0.55, height: 1.2 },
];

export const VIEWPOINTS: Viewpoint[] = [
  { id: "entrance", label: "Entrance", pose: { ...SPAWN } },
  { id: "gitdelta", label: "GitDelta", pose: { x: 0, y: EYE_HEIGHT, z: -2.7, yaw: 0, pitch: 0 } },
  { id: "fig", label: "Fig", pose: { x: -2.65, y: EYE_HEIGHT, z: 3.2, yaw: 0, pitch: 0 } },
  { id: "timetrove", label: "TimeTrove", pose: { x: 2.65, y: EYE_HEIGHT, z: 3.2, yaw: 0, pitch: 0 } },
  { id: "actions", label: "Actions", pose: { x: -0.55, y: EYE_HEIGHT, z: -1.35, yaw: Math.PI / 2, pitch: 0 } },
  { id: "notey", label: "Notey", pose: { x: 0.55, y: EYE_HEIGHT, z: -1.35, yaw: -Math.PI / 2, pitch: 0 } },
  { id: "listpilot", label: "ListPilot", pose: { x: 0, y: EYE_HEIGHT, z: 6.85, yaw: Math.PI, pitch: 0 } },
  { id: "study", label: "Side room", pose: { x: -7.15, y: EYE_HEIGHT, z: -5.65, yaw: Math.PI / 2, pitch: 0 } },
];

export function exhibitFocus(exhibit: ExhibitPlacement): FocusTarget {
  return {
    id: exhibit.id,
    x: exhibit.x,
    y: exhibit.y,
    z: exhibit.z,
    yaw: exhibit.yaw,
  };
}

export function exhibitAabb(exhibit: ExhibitPlacement): Aabb {
  const facing = planarForward(exhibit.yaw);
  const right = planarRight(exhibit.yaw);
  const depth = exhibit.kind === "sculpture" ? 0.45 : 0.16;
  const halfWidth = exhibit.kind === "sculpture" ? 0.4 : exhibit.width / 2;
  const halfX = Math.abs(right.x) * halfWidth + Math.abs(facing.x) * depth;
  const halfZ = Math.abs(right.z) * halfWidth + Math.abs(facing.z) * depth;
  return {
    minX: exhibit.x - halfX,
    maxX: exhibit.x + halfX,
    minZ: exhibit.z - halfZ,
    maxZ: exhibit.z + halfZ,
  };
}

export const FURNITURE: Aabb[] = [
  { minX: -4.15, maxX: -2.55, minZ: -0.12, maxZ: 0.42 },
  { minX: 2.55, maxX: 4.15, minZ: -0.12, maxZ: 0.42 },
  { minX: -2.14, maxX: -1.76, minZ: -7.34, maxZ: -6.96 },
  { minX: 1.76, maxX: 2.14, minZ: -7.34, maxZ: -6.96 },
];

export function collisionBoxes(): Aabb[] {
  return [...WALLS, ...FURNITURE, ...EXHIBITS.map(exhibitAabb)];
}

export function projectExhibits(): ExhibitPlacement[] {
  return EXHIBITS.filter((exhibit) => exhibit.kind === "project");
}

export const COURTYARD_Z = -8.55;
export const VIEW_DISTANCE = 2.2;

export function standingClearance(x: number, z: number): boolean {
  return !collisionBoxes().some((box) => {
    const nearestX = Math.min(Math.max(x, box.minX), box.maxX);
    const nearestZ = Math.min(Math.max(z, box.minZ), box.maxZ);
    const dx = x - nearestX;
    const dz = z - nearestZ;
    return dx * dx + dz * dz < PLAYER_RADIUS * PLAYER_RADIUS;
  });
}
