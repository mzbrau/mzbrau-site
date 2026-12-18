import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera.js";
import { Engine } from "@babylonjs/core/Engines/engine.js";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight.js";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight.js";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator.js";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color.js";
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial.js";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture.js";
import { Texture } from "@babylonjs/core/Materials/Textures/texture.js";
import { type AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh.js";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder.js";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder.js";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder.js";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder.js";
import { CreateTorus } from "@babylonjs/core/Meshes/Builders/torusBuilder.js";
import { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js";
import { Scene } from "@babylonjs/core/scene.js";
import { projectById } from "../projects/project-data";
import { artworkUrl } from "./artwork-urls";
import { EXHIBITS, SPAWN, WALLS, exhibitFocus, type ExhibitPlacement } from "./gallery-layout";
import type { FocusTarget } from "./motion";
import { scalingFor, type QualityName } from "./quality";

export interface BuiltExhibit {
  id: string;
  kind: ExhibitPlacement["kind"];
  focus: FocusTarget;
  setHighlighted: (on: boolean) => void;
}

export interface GalleryWorld {
  engine: Engine;
  scene: Scene;
  camera: FreeCamera;
  exhibits: BuiltExhibit[];
  applyQuality: (quality: QualityName) => void;
  dispose: () => void;
}

const WALL = Color3.FromHexString("#4E4944");
const FRAME = Color3.FromHexString("#141210");
const BRONZE = Color3.FromHexString("#B08958");
const CEILING = Color3.FromHexString("#3A3632");

function material(
  scene: Scene,
  name: string,
  diffuse: Color3,
  specular: number,
  power: number,
): StandardMaterial {
  const mat = new StandardMaterial(name, scene);
  mat.diffuseColor = diffuse;
  mat.specularColor = new Color3(specular, specular, specular * 0.95);
  mat.specularPower = power;
  return mat;
}

function tag(mesh: AbstractMesh, id: string): void {
  mesh.metadata = { exhibitId: id };
  mesh.isPickable = true;
}

function frameExhibit(
  scene: Scene,
  exhibit: ExhibitPlacement,
  frameMat: StandardMaterial,
  label: string,
  textureUrl: string | undefined,
  casters: AbstractMesh[],
): BuiltExhibit {
  const root = new TransformNode(exhibit.id, scene);
  root.position.set(exhibit.x, exhibit.y, exhibit.z);
  root.rotation.y = -exhibit.yaw;

  const canvasMat = new StandardMaterial(`${exhibit.id}-canvas`, scene);
  canvasMat.specularColor = Color3.Black();
  canvasMat.emissiveColor = new Color3(0.34, 0.32, 0.28);
  if (textureUrl) {
    const texture = new Texture(
      textureUrl,
      scene,
      false,
      true,
      Texture.TRILINEAR_SAMPLINGMODE,
      undefined,
      () => {
        canvasMat.diffuseColor = new Color3(0.83, 0.8, 0.74);
      },
    );
    texture.wrapU = Texture.CLAMP_ADDRESSMODE;
    texture.wrapV = Texture.CLAMP_ADDRESSMODE;
    canvasMat.diffuseTexture = texture;
  } else {
    canvasMat.diffuseColor = new Color3(0.83, 0.8, 0.74);
  }

  const plateMat = new StandardMaterial(`${exhibit.id}-plate`, scene);
  plateMat.diffuseColor = Color3.FromHexString("#4A453F");
  plateMat.specularColor = new Color3(0.04, 0.04, 0.04);
  const plate = CreateBox(
    `${exhibit.id}-plate`,
    { width: exhibit.width + 0.62, height: exhibit.height + 0.78, depth: 0.025 },
    scene,
  );
  plate.parent = root;
  plate.position.z = -0.03;
  plate.material = plateMat;
  plate.isPickable = false;

  const lampMat = new StandardMaterial(`${exhibit.id}-lamp`, scene);
  lampMat.diffuseColor = BRONZE;
  lampMat.emissiveColor = new Color3(0.72, 0.5, 0.22);
  const lamp = CreateBox(
    `${exhibit.id}-lamp-bar`,
    { width: Math.min(exhibit.width * 0.7, 1.5), height: 0.035, depth: 0.07 },
    scene,
  );
  lamp.parent = root;
  lamp.position.set(0, exhibit.height / 2 + 0.22, 0.09);
  lamp.material = lampMat;
  lamp.isPickable = false;

  const canvas = CreatePlane(`${exhibit.id}-plane`, { width: exhibit.width, height: exhibit.height }, scene);
  canvas.rotation.y = Math.PI;
  canvas.parent = root;
  canvas.position.z = 0.045;
  canvas.material = canvasMat;
  tag(canvas, exhibit.id);

  const border = 0.085;
  const depth = 0.07;
  const bars: Array<[number, number, number, number, number, number]> = [
    [0, exhibit.height / 2 + border / 2, 0.02, exhibit.width + border * 2, border, depth],
    [0, -(exhibit.height / 2 + border / 2), 0.02, exhibit.width + border * 2, border, depth],
    [-(exhibit.width / 2 + border / 2), 0, 0.02, border, exhibit.height, depth],
    [exhibit.width / 2 + border / 2, 0, 0.02, border, exhibit.height, depth],
  ];
  const ownFrame = frameMat.clone(`${exhibit.id}-frame`);
  for (const [index, bar] of bars.entries()) {
    const mesh = CreateBox(`${exhibit.id}-frame-${index}`, { width: bar[3], height: bar[4], depth: bar[5] }, scene);
    mesh.parent = root;
    mesh.position.set(bar[0], bar[1], bar[2]);
    mesh.material = ownFrame;
    mesh.isPickable = true;
    tag(mesh, exhibit.id);
    casters.push(mesh);
  }

  const plaqueTexture = new DynamicTexture(`${exhibit.id}-plaque-tex`, { width: 512, height: 128 }, scene, false);
  const context = plaqueTexture.getContext() as CanvasRenderingContext2D;
  context.clearRect(0, 0, 512, 128);
  context.fillStyle = "#252525";
  context.fillRect(0, 0, 512, 128);
  context.fillStyle = "#F4F1EA";
  context.font = "46px 'Instrument Serif', Palatino, Georgia, serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(label, 256, 66);
  plaqueTexture.update();
  const plaqueMat = new StandardMaterial(`${exhibit.id}-plaque`, scene);
  plaqueMat.diffuseTexture = plaqueTexture;
  plaqueMat.specularColor = Color3.Black();
  plaqueMat.emissiveColor = new Color3(0.15, 0.15, 0.15);
  const plaque = CreatePlane(`${exhibit.id}-plaque`, { width: 0.78, height: 0.18 }, scene);
  plaque.parent = root;
  plaque.position.set(0, -(exhibit.height / 2 + 0.28), 0.04);
  plaque.material = plaqueMat;
  plaque.isPickable = false;

  return {
    id: exhibit.id,
    kind: exhibit.kind,
    focus: exhibitFocus(exhibit),
    setHighlighted: (on: boolean) => {
      ownFrame.emissiveColor = on ? new Color3(0.22, 0.16, 0.08) : Color3.Black();
      canvasMat.emissiveColor = on ? new Color3(0.48, 0.44, 0.36) : new Color3(0.34, 0.32, 0.28);
    },
  };
}

function marbleTexture(scene: Scene): DynamicTexture {
  const size = 512;
  const texture = new DynamicTexture("marble", { width: size, height: size }, scene, false);
  const ctx = texture.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#9a948b";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 14; i += 1) {
    const dark = i % 3 === 0;
    const tone = dark ? 62 : 210;
    ctx.strokeStyle = `rgba(${tone}, ${tone - 4}, ${tone - 8}, ${dark ? 0.28 : 0.16})`;
    ctx.lineWidth = dark ? 16 : 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    const y0 = ((i * 67) % size) - 40;
    for (let x = -10; x <= size + 10; x += 8) {
      const y =
        y0 +
        Math.sin(x * 0.012 + i * 1.4) * 36 +
        Math.sin(x * 0.004 + i * 0.6) * 70;
      if (x <= -10) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  for (let n = 0; n < 900; n += 1) {
    const x = (n * 47) % size;
    const y = (n * 83) % size;
    ctx.fillStyle = n % 2 === 0 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)";
    ctx.fillRect(x, y, 2, 1);
  }
  texture.update();
  texture.wrapU = Texture.WRAP_ADDRESSMODE;
  texture.wrapV = Texture.WRAP_ADDRESSMODE;
  texture.uScale = 2.1;
  texture.vScale = 2.4;
  return texture;
}

function placeBox(
  scene: Scene,
  name: string,
  width: number,
  height: number,
  depth: number,
  x: number,
  y: number,
  z: number,
  mat: StandardMaterial,
  casters?: AbstractMesh[],
): void {
  const mesh = CreateBox(name, { width, height, depth }, scene);
  mesh.position.set(x, y, z);
  mesh.material = mat;
  mesh.isPickable = false;
  mesh.receiveShadows = true;
  if (casters) casters.push(mesh);
}

function addArchitecture(
  scene: Scene,
  wallMat: StandardMaterial,
  bronzeMat: StandardMaterial,
  floorMat: StandardMaterial,
  casters: AbstractMesh[],
): void {
  const trim = wallMat.clone("trim");
  trim.diffuseColor = Color3.FromHexString("#514C46");
  const dark = wallMat.clone("trim-dark");
  dark.diffuseColor = Color3.FromHexString("#221E1B");
  const put = (name: string, w: number, h: number, d: number, x: number, y: number, z: number, mat: StandardMaterial, cast = false) =>
    placeBox(scene, name, w, h, d, x, y, z, mat, cast ? casters : undefined);

  put("bb-n", 10.8, 0.16, 0.08, 0, 0.08, 7.94, trim);
  put("bb-sl", 3.9, 0.16, 0.08, -3.7, 0.08, -7.94, trim);
  put("bb-sr", 3.9, 0.16, 0.08, 3.7, 0.08, -7.94, trim);
  put("bb-e", 0.08, 0.16, 15.4, 5.44, 0.08, -0.1, trim);
  put("bb-w-a", 0.08, 0.16, 11.6, -5.44, 0.08, 2.1, trim);
  put("bb-w-b", 0.08, 0.16, 1.2, -5.44, 0.08, -7.35, trim);
  put("co-n", 11, 0.12, 0.14, 0, 5.08, 7.88, dark);
  put("co-e", 0.14, 0.12, 15.6, 5.38, 5.08, -0.1, dark);
  put("co-w", 0.14, 0.12, 12.2, -5.38, 5.08, 1.7, dark);
  for (const [index, z] of [-4.2, 0.5, 4.8].entries()) {
    put(`beam-${index}`, 10.2, 0.1, 0.2, 0, 5.1, z, dark);
  }
  put("jamb-l", 0.14, 3.85, 0.22, -1.68, 1.92, -8.02, trim);
  put("jamb-r", 0.14, 3.85, 0.22, 1.68, 1.92, -8.02, trim);
  put("wain-n", 10.4, 0.82, 0.045, 0, 0.58, 7.9, trim);
  put("wain-s-l", 3.7, 0.82, 0.045, -3.65, 0.58, -7.9, trim);
  put("wain-s-r", 3.7, 0.82, 0.045, 3.65, 0.58, -7.9, trim);
  put("wain-e", 0.045, 0.82, 15.2, 5.42, 0.58, -0.1, trim);
  put("wain-w-a", 0.045, 0.82, 11.4, -5.42, 0.58, 2.05, trim);
  put("wain-w-b", 0.045, 0.82, 1.1, -5.42, 0.58, -7.3, trim);
  put("rail-n", 10.5, 0.045, 0.07, 0, 1.02, 7.88, dark);
  put("rail-e", 0.07, 0.045, 15.3, 5.4, 1.02, -0.1, dark);
  put("rail-w", 0.07, 0.045, 11.5, -5.4, 1.02, 2, dark);
  put("in-n", 9.4, 0.012, 0.16, 0, 0.01, 7.5, dark);
  put("in-s", 9.4, 0.012, 0.16, 0, 0.01, -7.5, dark);
  put("in-e", 0.16, 0.012, 14.6, 5.02, 0.01, 0, dark);
  put("in-w", 0.16, 0.012, 14.6, -5.02, 0.01, 0, dark);

  for (const [index, x] of [-1.95, 1.95].entries()) {
    const column = CreateCylinder(`column-${index}`, { height: 5.05, diameter: 0.28, tessellation: 12 }, scene);
    column.position.set(x, 2.52, -7.15);
    column.material = trim;
    column.isPickable = false;
    column.receiveShadows = true;
    casters.push(column);
  }
  put("bench-w", 1.5, 0.42, 0.46, -3.35, 0.21, 0.15, floorMat, true);
  put("bench-e", 1.5, 0.42, 0.46, 3.35, 0.21, 0.15, floorMat, true);

  const glass = new StandardMaterial("glass", scene);
  glass.diffuseColor = new Color3(0.12, 0.16, 0.22);
  glass.emissiveColor = new Color3(0.38, 0.46, 0.58);
  const openings: Array<[string, number, number, number]> = [
    ["w", -5.34, Math.PI / 2, 1],
    ["e", 5.34, -Math.PI / 2, -1],
  ];
  for (const [side, x, yaw, facing] of openings) {
    const frame = CreatePlane(
      `window-frame-${side}`,
      { width: 1.85, height: 2.4, sideOrientation: Mesh.DOUBLESIDE },
      scene,
    );
    frame.position.set(x, 2.75, 4.35);
    frame.rotation.y = yaw;
    frame.material = bronzeMat;
    frame.isPickable = false;
    const pane = CreatePlane(
      `window-${side}`,
      { width: 1.5, height: 2.05, sideOrientation: Mesh.DOUBLESIDE },
      scene,
    );
    pane.position.set(x + facing * 0.02, 2.75, 4.35);
    pane.rotation.y = yaw;
    pane.material = glass;
    pane.isPickable = false;
    const mullionV = CreateBox(`mullion-v-${side}`, { width: 0.045, height: 2.05, depth: 0.03 }, scene);
    mullionV.position.set(x + facing * 0.04, 2.75, 4.35);
    mullionV.rotation.y = yaw;
    mullionV.material = bronzeMat;
    mullionV.isPickable = false;
    const mullionH = CreateBox(`mullion-h-${side}`, { width: 1.5, height: 0.045, depth: 0.03 }, scene);
    mullionH.position.set(x + facing * 0.04, 2.75, 4.35);
    mullionH.rotation.y = yaw;
    mullionH.material = bronzeMat;
    mullionH.isPickable = false;
  }
}

export async function createGallery(canvas: HTMLCanvasElement, quality: QualityName): Promise<GalleryWorld> {
  await document.fonts.load("46px 'Instrument Serif'");
  const engine = new Engine(canvas, quality === "high", {
    adaptToDeviceRatio: true,
    stencil: false,
    antialias: quality === "high",
    powerPreference: quality === "low" ? "low-power" : "high-performance",
    doNotHandleContextLost: false,
  });
  engine.setHardwareScalingLevel(scalingFor(quality, window.devicePixelRatio || 1));

  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.06, 0.07, 0.09, 1);
  scene.ambientColor = new Color3(0.07, 0.065, 0.06);

  const camera = new FreeCamera("visitor", new Vector3(SPAWN.x, SPAWN.y, SPAWN.z), scene);
  camera.minZ = 0.08;
  camera.maxZ = 80;
  camera.fov = 1.05;
  camera.inertia = 0;
  scene.activeCamera = camera;

  const hemi = new HemisphericLight("sky", new Vector3(0.05, 1, 0.1), scene);
  hemi.intensity = quality === "low" ? 0.72 : 0.58;
  hemi.diffuse = new Color3(0.82, 0.86, 0.95);
  hemi.groundColor = new Color3(0.28, 0.24, 0.2);

  const sun = new DirectionalLight("sun", new Vector3(0.15, -1, 0.12), scene);
  sun.position = new Vector3(-6, 18, -4);
  sun.intensity = quality === "low" ? 0.55 : 0.72;
  sun.diffuse = new Color3(1, 0.94, 0.84);

  const wallMat = material(scene, "wall", WALL, 0.04, 48);
  const floorMat = material(scene, "floor", Color3.FromHexString("#8C877F"), 0.42, 16);
  floorMat.diffuseTexture = marbleTexture(scene);
  const ceilingMat = material(scene, "ceiling", CEILING, 0.03, 32);
  const frameMat = material(scene, "frame", FRAME, 0.35, 24);
  const bronzeMat = material(scene, "bronze", BRONZE, 0.62, 20);
  const stoneMat = material(scene, "stone", new Color3(0.34, 0.32, 0.3), 0.2, 18);

  const floor = CreateGround("floor", { width: 18, height: 24 }, scene);
  floor.position.set(-2.4, 0, -2.4);
  floor.material = floorMat;
  floor.isPickable = false;
  floor.receiveShadows = true;

  const casters: AbstractMesh[] = [];
  for (const [index, wall] of WALLS.entries()) {
    const width = wall.maxX - wall.minX;
    const depth = wall.maxZ - wall.minZ;
    const mesh = CreateBox(
      `wall-${index}`,
      { width, height: index === 11 ? 3.6 : 5.25, depth },
      scene,
    );
    mesh.position.set((wall.minX + wall.maxX) / 2, index === 11 ? 1.8 : 2.625, (wall.minZ + wall.maxZ) / 2);
    mesh.material = wallMat;
    mesh.isPickable = false;
    mesh.receiveShadows = true;
    if (index === 11) casters.push(mesh);
  }

  const ceiling = CreateBox("ceiling", { width: 11.3, height: 0.18, depth: 16.3 }, scene);
  ceiling.position.set(0, 5.28, 0);
  ceiling.material = ceilingMat;
  ceiling.isPickable = false;

  const sideCeiling = CreateBox("side-ceiling", { width: 5.1, height: 0.16, depth: 4 }, scene);
  sideCeiling.position.set(-8, 4.55, -5.65);
  sideCeiling.material = ceilingMat;
  sideCeiling.isPickable = false;

  const lintel = CreateBox("lintel", { width: 3.2, height: 1.35, depth: 0.36 }, scene);
  lintel.position.set(0, 4.55, -8.16);
  lintel.material = wallMat;
  lintel.isPickable = false;

  const threshold = CreateBox("threshold", { width: 3.15, height: 0.02, depth: 0.28 }, scene);
  threshold.position.set(0, 0.02, -8.05);
  threshold.material = bronzeMat;
  threshold.isPickable = false;

  if (quality !== "low") {
    const skylightMat = new StandardMaterial("skylight", scene);
    skylightMat.disableLighting = true;
    skylightMat.emissiveColor = new Color3(0.72, 0.66, 0.52);
    const recess = new StandardMaterial("recess", scene);
    recess.disableLighting = true;
    recess.emissiveColor = new Color3(0.09, 0.075, 0.06);
    for (const [index, z] of [-2.4, 3.1, 6.4].entries()) {
      const well = CreatePlane(
        `skylight-well-${index}`,
        { width: 3.1, height: 1.55, sideOrientation: Mesh.DOUBLESIDE },
        scene,
      );
      well.rotation.x = Math.PI / 2;
      well.position.set(0, 5.16, z);
      well.material = recess;
      well.isPickable = false;
      const panel = CreatePlane(`skylight-${index}`, { width: 2.4, height: 0.95, sideOrientation: Mesh.DOUBLESIDE }, scene);
      panel.rotation.x = Math.PI / 2;
      panel.position.set(0, 5.12, z);
      panel.material = skylightMat;
      panel.isPickable = false;
    }
  }

  const castersReady = casters;
  addArchitecture(scene, wallMat, bronzeMat, floorMat, castersReady);

  const exhibits: BuiltExhibit[] = [];
  for (const exhibit of EXHIBITS) {
    if (exhibit.kind === "project" || exhibit.kind === "hidden") {
      const project = projectById(exhibit.id);
      const label = project?.name ?? "Study";
      const file = project?.artwork ?? "study.webp";
      exhibits.push(frameExhibit(scene, exhibit, frameMat, label, artworkUrl(file), casters));
      continue;
    }
    if (exhibit.kind === "sculpture") {
      const plinth = CreateCylinder("plinth", { height: 0.86, diameter: 0.42, tessellation: 20 }, scene);
      plinth.position.set(exhibit.x, 0.43, exhibit.z);
      plinth.material = stoneMat;
      tag(plinth, exhibit.id);
      casters.push(plinth);
      const ring = CreateTorus("ring", { diameter: 0.36, thickness: 0.055, tessellation: 28 }, scene);
      ring.position.set(exhibit.x, 1.08, exhibit.z);
      ring.rotation.x = Math.PI / 2.6;
      ring.rotation.z = 0.4;
      ring.material = bronzeMat;
      tag(ring, exhibit.id);
      casters.push(ring);
      exhibits.push({
        id: exhibit.id,
        kind: exhibit.kind,
        focus: exhibitFocus(exhibit),
        setHighlighted: (on) => {
          bronzeMat.emissiveColor = on ? new Color3(0.18, 0.12, 0.04) : Color3.Black();
        },
      });
      continue;
    }
    const desk = CreateBox("terminal-desk", { width: 0.72, height: 0.78, depth: 0.42 }, scene);
    desk.position.set(exhibit.x, 0.39, exhibit.z);
    desk.material = frameMat;
    tag(desk, exhibit.id);
    const screenMat = new StandardMaterial("terminal-screen", scene);
    screenMat.diffuseColor = new Color3(0.12, 0.1, 0.08);
    screenMat.emissiveColor = new Color3(0.28, 0.16, 0.05);
    const screen = CreateBox("terminal-screen", { width: 0.48, height: 0.3, depth: 0.04 }, scene);
    screen.position.set(exhibit.x, 1.05, exhibit.z - 0.12);
    screen.material = screenMat;
    tag(screen, exhibit.id);
    exhibits.push({
      id: exhibit.id,
      kind: exhibit.kind,
      focus: exhibitFocus(exhibit),
      setHighlighted: (on) => {
        screenMat.emissiveColor = on ? new Color3(0.55, 0.32, 0.1) : new Color3(0.28, 0.16, 0.05);
      },
    });
  }

  let shadow: ShadowGenerator | null = null;
  const makeShadow = (level: QualityName) => {
    const generator = new ShadowGenerator(level === "high" ? 1024 : 512, sun);
    generator.useBlurExponentialShadowMap = true;
    generator.blurKernel = 16;
    generator.setDarkness(0.58);
    generator.bias = 0.012;
    generator.normalBias = 0.02;
    for (const mesh of casters) generator.addShadowCaster(mesh);
    sun.autoUpdateExtends = true;
    sun.autoCalcShadowZBounds = true;
    sun.shadowMinZ = 0.2;
    sun.shadowMaxZ = 40;
    return generator;
  };
  if (quality !== "low") shadow = makeShadow(quality);

  const applyQuality = (next: QualityName) => {
    engine.setHardwareScalingLevel(scalingFor(next, window.devicePixelRatio || 1));
    hemi.intensity = next === "low" ? 0.72 : 0.58;
    sun.intensity = next === "low" ? 0.55 : 0.72;
    if (next === "low") {
      shadow?.dispose();
      shadow = null;
    } else if (!shadow) {
      shadow = makeShadow(next);
    }
    engine.resize();
  };

  return {
    engine,
    scene,
    camera,
    exhibits,
    applyQuality,
    dispose: () => {
      scene.dispose();
      engine.dispose();
    },
  };
}
