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

const WALL = Color3.FromHexString("#F1F0EC");
const FLOOR = Color3.FromHexString("#B9B8B2");
const FRAME = Color3.FromHexString("#252525");
const BRONZE = Color3.FromHexString("#A68C65");
const CEILING = Color3.FromHexString("#E6E4DE");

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
  canvasMat.emissiveColor = new Color3(0.1, 0.095, 0.085);
  canvasMat.backFaceCulling = false;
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

  const canvas = CreatePlane(
    `${exhibit.id}-plane`,
    { width: exhibit.width, height: exhibit.height, sideOrientation: Mesh.DOUBLESIDE },
    scene,
  );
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
      canvasMat.emissiveColor = on ? new Color3(0.2, 0.18, 0.15) : new Color3(0.1, 0.095, 0.085);
    },
  };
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
  scene.clearColor = new Color4(0.9, 0.885, 0.85, 1);
  scene.ambientColor = new Color3(0.16, 0.15, 0.14);

  const camera = new FreeCamera("visitor", new Vector3(SPAWN.x, SPAWN.y, SPAWN.z), scene);
  camera.minZ = 0.08;
  camera.maxZ = 80;
  camera.fov = 1.05;
  camera.inertia = 0;
  scene.activeCamera = camera;

  const hemi = new HemisphericLight("sky", new Vector3(0.1, 1, 0.15), scene);
  hemi.intensity = quality === "low" ? 0.7 : 0.62;
  hemi.diffuse = new Color3(1, 0.97, 0.92);
  hemi.groundColor = new Color3(0.9, 0.87, 0.8);

  const sun = new DirectionalLight("sun", new Vector3(0.2, -1, 0.16), scene);
  sun.position = new Vector3(-8, 18, -6);
  sun.intensity = quality === "low" ? 0.18 : 0.24;
  sun.diffuse = new Color3(1, 0.96, 0.9);

  const wallMat = material(scene, "wall", WALL, 0.02, 64);
  const floorMat = material(scene, "floor", FLOOR, 0.045, 32);
  const ceilingMat = material(scene, "ceiling", CEILING, 0.02, 32);
  const frameMat = material(scene, "frame", FRAME, 0.22, 40);
  const bronzeMat = material(scene, "bronze", BRONZE, 0.55, 28);
  const stoneMat = material(scene, "stone", new Color3(0.55, 0.54, 0.5), 0.08, 24);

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
    skylightMat.emissiveColor = new Color3(1, 0.96, 0.88);
    for (const [index, z] of [-2.4, 3.1, 6.4].entries()) {
      const panel = CreatePlane(`skylight-${index}`, { width: 2.6, height: 1.15, sideOrientation: Mesh.DOUBLESIDE }, scene);
      panel.rotation.x = Math.PI / 2;
      panel.position.set(0, 5.16, z);
      panel.material = skylightMat;
      panel.isPickable = false;
    }
  }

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
    hemi.intensity = next === "low" ? 0.7 : 0.62;
    sun.intensity = next === "low" ? 0.18 : 0.24;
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
