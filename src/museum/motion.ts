export interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

export interface MoveInput {
  forward: number;
  strafe: number;
  lookX: number;
  lookY: number;
  sprint: boolean;
}

export interface Aabb {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface FocusTarget {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export const EYE_HEIGHT = 1.62;
export const WALK_SPEED = 2.35;
export const SPRINT_SPEED = 4.05;
export const PITCH_LIMIT = 1.02;
export const PLAYER_RADIUS = 0.32;
export const WALK_FOCUS_DISTANCE = 4.5;
export const WALK_FOCUS_DOT = 0.72;
export const EXPLORE_FOCUS_DISTANCE = 9;
export const EXPLORE_FOCUS_DOT = 0.45;

export const WALK_BOUNDS: Aabb = {
  minX: -10.3,
  maxX: 5.35,
  minZ: -12.85,
  maxZ: 7.72,
};

/** Yaw 0 faces +Z. Positive yaw turns left, toward -X. */
export function planarForward(yaw: number): { x: number; z: number } {
  return { x: -Math.sin(yaw), z: Math.cos(yaw) };
}

export function planarRight(yaw: number): { x: number; z: number } {
  return { x: Math.cos(yaw), z: Math.sin(yaw) };
}

export function circleHitsAabb(x: number, z: number, radius: number, box: Aabb): boolean {
  const nearestX = Math.min(Math.max(x, box.minX), box.maxX);
  const nearestZ = Math.min(Math.max(z, box.minZ), box.maxZ);
  const dx = x - nearestX;
  const dz = z - nearestZ;
  return dx * dx + dz * dz < radius * radius;
}

export function blocked(x: number, z: number, radius: number, boxes: readonly Aabb[]): boolean {
  if (
    x - radius < WALK_BOUNDS.minX ||
    x + radius > WALK_BOUNDS.maxX ||
    z - radius < WALK_BOUNDS.minZ ||
    z + radius > WALK_BOUNDS.maxZ
  ) {
    return true;
  }
  for (const box of boxes) {
    if (circleHitsAabb(x, z, radius, box)) return true;
  }
  return false;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function wrapAngle(angle: number): number {
  let value = angle;
  while (value > Math.PI) value -= Math.PI * 2;
  while (value < -Math.PI) value += Math.PI * 2;
  return value;
}

export function integrate(
  pose: Pose,
  input: MoveInput,
  dt: number,
  boxes: readonly Aabb[],
): Pose {
  const step = clamp(dt, 0, 0.05);
  const yaw = wrapAngle(pose.yaw + input.lookX);
  const pitch = clamp(pose.pitch + input.lookY, -PITCH_LIMIT, PITCH_LIMIT);
  let forward = clamp(input.forward, -1, 1);
  let strafe = clamp(input.strafe, -1, 1);
  const length = Math.hypot(forward, strafe);
  if (length > 1) {
    forward /= length;
    strafe /= length;
  }
  const speed = (input.sprint ? SPRINT_SPEED : WALK_SPEED) * step;
  const facing = planarForward(yaw);
  const right = planarRight(yaw);
  const moveX = (facing.x * forward + right.x * strafe) * speed;
  const moveZ = (facing.z * forward + right.z * strafe) * speed;

  let x = pose.x + moveX;
  let z = pose.z;
  if (blocked(x, z, PLAYER_RADIUS, boxes)) x = pose.x;
  z = pose.z + moveZ;
  if (blocked(x, z, PLAYER_RADIUS, boxes)) z = pose.z;

  return { x, y: EYE_HEIGHT, z, yaw, pitch };
}

export function lookVector(pose: Pose): { x: number; y: number; z: number } {
  const facing = planarForward(pose.yaw);
  const cosPitch = Math.cos(pose.pitch);
  return {
    x: facing.x * cosPitch,
    y: Math.sin(pose.pitch),
    z: facing.z * cosPitch,
  };
}

export function focusScore(
  pose: Pose,
  target: FocusTarget,
): { distance: number; dot: number } | null {
  const dx = target.x - pose.x;
  const dy = target.y - pose.y;
  const dz = target.z - pose.z;
  const distance = Math.hypot(dx, dy, dz);
  if (distance < 0.001) return null;
  const look = lookVector(pose);
  const dot = (look.x * dx + look.y * dy + look.z * dz) / distance;
  return { distance, dot };
}

function facesVisitor(pose: Pose, target: FocusTarget): boolean {
  const facing = planarForward(target.yaw);
  return facing.x * (pose.x - target.x) + facing.z * (pose.z - target.z) > 0.2;
}

export function exhibitsInView(
  pose: Pose,
  targets: readonly FocusTarget[],
  maxDistance: number,
  minDot: number,
): FocusTarget[] {
  return targets
    .map((target) => ({ target, score: focusScore(pose, target) }))
    .filter(
      (item): item is { target: FocusTarget; score: { distance: number; dot: number } } =>
        item.score !== null &&
        item.score.distance <= maxDistance &&
        item.score.dot >= minDot &&
        facesVisitor(pose, item.target),
    )
    .sort((a, b) => b.score.dot - a.score.dot || a.score.distance - b.score.distance)
    .map((item) => item.target);
}

export function viewPoseFor(target: FocusTarget, distance: number): Pose {
  const facing = planarForward(target.yaw);
  return {
    x: target.x + facing.x * distance,
    y: EYE_HEIGHT,
    z: target.z + facing.z * distance,
    yaw: wrapAngle(target.yaw + Math.PI),
    pitch: Math.atan2(target.y - EYE_HEIGHT, distance),
  };
}

export function lerpAngle(from: number, to: number, t: number): number {
  let difference = to - from;
  while (difference > Math.PI) difference -= Math.PI * 2;
  while (difference < -Math.PI) difference += Math.PI * 2;
  return from + difference * t;
}

export function lerpPose(from: Pose, to: Pose, t: number): Pose {
  const smooth = t * t * (3 - 2 * t);
  return {
    x: from.x + (to.x - from.x) * smooth,
    y: from.y + (to.y - from.y) * smooth,
    z: from.z + (to.z - from.z) * smooth,
    yaw: lerpAngle(from.yaw, to.yaw, smooth),
    pitch: from.pitch + (to.pitch - from.pitch) * smooth,
  };
}

export function canReach(
  start: { x: number; z: number },
  goal: { x: number; z: number },
  boxes: readonly Aabb[],
  radius = PLAYER_RADIUS,
): boolean {
  if (blocked(start.x, start.z, radius, boxes) || blocked(goal.x, goal.z, radius, boxes)) {
    return false;
  }
  const step = 0.4;
  const key = (x: number, z: number) => `${Math.round(x / step)}:${Math.round(z / step)}`;
  const queue: { x: number; z: number }[] = [start];
  const seen = new Set<string>([key(start.x, start.z)]);
  const directions = [
    [step, 0],
    [-step, 0],
    [0, step],
    [0, -step],
    [step, step],
    [step, -step],
    [-step, step],
    [-step, -step],
  ];
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (Math.hypot(current.x - goal.x, current.z - goal.z) <= step * 1.2) return true;
    for (const [dx, dz] of directions) {
      const next = { x: current.x + dx, z: current.z + dz };
      const id = key(next.x, next.z);
      if (seen.has(id) || blocked(next.x, next.z, radius, boxes)) continue;
      seen.add(id);
      queue.push(next);
    }
  }
  return false;
}
