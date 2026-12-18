import { projects } from "../projects/project-data";
import { escapeHtml, isCoarsePointer, prefersReducedMotion } from "../ui/dom";
import { terminalResponse } from "../easter-eggs/terminal-commands";
import {
  COURTYARD_Z,
  EXHIBITS,
  SPAWN,
  VIEWPOINTS,
  VIEW_DISTANCE,
  collisionBoxes,
} from "./gallery-layout";
import {
  EYE_HEIGHT,
  EXPLORE_FOCUS_DISTANCE,
  EXPLORE_FOCUS_DOT,
  WALK_FOCUS_DISTANCE,
  WALK_FOCUS_DOT,
  exhibitsInView,
  integrate,
  lerpPose,
  viewPoseFor,
  type MoveInput,
  type Pose,
} from "./motion";
import {
  readNavMode,
  readQualitySetting,
  resolveQuality,
  writeNavMode,
  writeQualitySetting,
  type NavMode,
  type QualityName,
  type QualitySetting,
} from "./quality";
import { createGallery, type BuiltExhibit } from "./scene-builder";

declare global {
  interface Window {
    __pose: (next?: Pose) => Pose;
  }
}

export interface MuseumDebug {
  getPose: () => Pose;
  setPose: (pose: Pose) => void;
}

export interface MuseumHandle {
  destroy: () => void;
  restore: () => void;
  getPose: () => Pose;
}

export interface MuseumOptions {
  onOpenProject: (id: string) => void;
  onLeave: () => void;
}

interface InputSource {
  forward: number;
  strafe: number;
  lookX: number;
  lookY: number;
  sprint: boolean;
  interact: boolean;
}

const boxes = collisionBoxes();

export async function startMuseum(host: HTMLElement, options: MuseumOptions): Promise<MuseumHandle> {
  host.innerHTML = "";
  const canvas = document.createElement("canvas");
  canvas.dataset.testid = "museum-canvas";
  canvas.setAttribute("aria-label", "Gallery view");
  const hud = document.createElement("div");
  hud.className = "hud";
  hud.dataset.testid = "museum-hud";
  host.append(canvas, hud);

  const coarse = isCoarsePointer();
  let mode: NavMode = readNavMode();
  let qualitySetting: QualitySetting = readQualitySetting();
  let quality: QualityName = resolveQuality(qualitySetting);
  let pose: Pose = { ...SPAWN };
  let modeBase: Pose = { ...SPAWN };
  let saved: Pose | null = null;
  let animating = false;
  let uiLock = false;
  let instructionsOn = true;
  let cancelAnimation = false;
  let disposed = false;
  let highlighted = "";
  const keys = new Set<string>();
  const touch = { forward: 0, strafe: 0, lookX: 0, lookY: 0 };

  const world = await createGallery(canvas, quality);
  if (disposed) {
    world.dispose();
    return { destroy: () => undefined, restore: () => undefined, getPose: () => pose };
  }

  const exhibitById = new Map<string, BuiltExhibit>(world.exhibits.map((exhibit) => [exhibit.id, exhibit]));

  hud.innerHTML = `
    <button type="button" class="hud-button menu-button" data-testid="menu-button">Menu</button>
    <button type="button" class="hud-button mode-button" data-testid="explore-toggle">${mode === "explore" ? "Walk" : "Viewpoints"}</button>
    <p class="instructions" data-testid="instructions"></p>
    <div class="prompt" data-testid="prompt" hidden>
      <p class="prompt-kicker"></p>
      <p class="prompt-title"></p>
      <p class="prompt-sub"></p>
      <p class="prompt-hint"></p>
    </div>
    <button type="button" class="interact" data-testid="interact" hidden>Enter artwork</button>
    <div class="joystick" data-testid="joystick" aria-hidden="true"><div class="knob"></div></div>
    <div class="dock" data-testid="view-dock" hidden></div>
    <div class="menu" data-testid="museum-menu" hidden></div>
    <div class="toast" data-testid="toast" hidden></div>
    <div class="study" data-testid="study" hidden>
      <div class="study-card" role="dialog" aria-modal="true" aria-labelledby="study-title">
        <h2 id="study-title">Study</h2>
        <p>Not everything makes it to the exhibition.</p>
        <button type="button" data-testid="study-close">Close</button>
      </div>
    </div>
    <div class="terminal" data-testid="terminal" hidden>
      <div class="terminal-card" role="dialog" aria-modal="true" aria-label="Developer terminal">
        <header><span>gallery terminal</span><button type="button" data-testid="terminal-close" aria-label="Close terminal">×</button></header>
        <pre data-testid="terminal-log"></pre>
        <form>
          <label for="terminal-input">&gt;</label>
          <input id="terminal-input" data-testid="terminal-input" autocomplete="off" spellcheck="false" />
        </form>
      </div>
    </div>
  `;

  const instructions = hud.querySelector<HTMLElement>("[data-testid=instructions]")!;
  const prompt = hud.querySelector<HTMLElement>("[data-testid=prompt]")!;
  const interact = hud.querySelector<HTMLButtonElement>("[data-testid=interact]")!;
  const joystick = hud.querySelector<HTMLElement>("[data-testid=joystick]")!;
  const knob = joystick.querySelector<HTMLElement>(".knob")!;
  const dock = hud.querySelector<HTMLElement>("[data-testid=view-dock]")!;
  const menu = hud.querySelector<HTMLElement>("[data-testid=museum-menu]")!;
  const toast = hud.querySelector<HTMLElement>("[data-testid=toast]")!;
  const study = hud.querySelector<HTMLElement>("[data-testid=study]")!;
  const terminal = hud.querySelector<HTMLElement>("[data-testid=terminal]")!;
  const terminalLog = terminal.querySelector<HTMLElement>("[data-testid=terminal-log]")!;
  const terminalInput = terminal.querySelector<HTMLInputElement>("[data-testid=terminal-input]")!;
  const modeButton = hud.querySelector<HTMLButtonElement>("[data-testid=explore-toggle]")!;

  const syncChrome = () => {
    host.dataset.mode = mode;
    host.dataset.pointer = coarse ? "coarse" : "fine";
    instructions.textContent = mode === "explore"
      ? "Choose a viewpoint, then tap a work to open it."
      : coarse
        ? "Drag the joystick to walk. Drag the right side of the screen to look."
        : "Click to look. Use WASD to walk. Approach a work and press E.";
    modeButton.textContent = mode === "explore" ? "Walk" : "Viewpoints";
    dock.hidden = mode !== "explore";
    instructions.hidden = !instructionsOn;
  };

  const renderDock = () => {
    dock.innerHTML = VIEWPOINTS.map(
      (viewpoint) =>
        `<button type="button" data-view="${viewpoint.id}" ${viewpoint.id === "entrance" && pose === modeBase ? "aria-current=\"true\"" : ""}>${escapeHtml(viewpoint.label)}</button>`,
    ).join("");
  };
  renderDock();
  syncChrome();

  const applyCamera = () => {
    world.camera.position.set(pose.x, pose.y, pose.z);
    world.camera.rotation.set(-pose.pitch, -pose.yaw, 0);
  };
  applyCamera();

  let motionToken = 0;
  const animateTo = (target: Pose) => {
    const token = ++motionToken;
    return new Promise<number>((resolve) => {
      const from = { ...pose };
      const duration = prefersReducedMotion() ? 0 : 560;
      const finish = () => resolve(token);
      if (duration === 0) {
        if (token === motionToken) {
          pose = { ...target, y: EYE_HEIGHT };
          applyCamera();
        }
        finish();
        return;
      }
      const started = performance.now();
      const step = (now: number) => {
        if (token !== motionToken || cancelAnimation || disposed) {
          finish();
          return;
        }
        const t = Math.min(1, (now - started) / duration);
        pose = lerpPose(from, target, t);
        pose.y = EYE_HEIGHT;
        applyCamera();
        if (t < 1) requestAnimationFrame(step);
        else finish();
      };
      requestAnimationFrame(step);
    });
  };

  const setHighlight = (id: string) => {
    if (id === highlighted) return;
    exhibitById.get(highlighted)?.setHighlighted(false);
    highlighted = id;
    exhibitById.get(id)?.setHighlighted(true);
  };

  const showToast = (message: string) => {
    toast.textContent = message;
    toast.hidden = false;
    window.setTimeout(() => {
      if (toast.textContent === message) toast.hidden = true;
    }, 3200);
  };

  const openStudy = () => {
    uiLock = true;
    study.hidden = false;
    study.querySelector<HTMLButtonElement>("button")?.focus();
  };

  const closeStudy = () => {
    study.hidden = true;
    uiLock = false;
    void restore();
  };

  const openTerminal = () => {
    uiLock = true;
    terminal.hidden = false;
    terminalLog.textContent = "gallery terminal\nType help to begin.\n";
    terminalInput.value = "";
    terminalInput.focus();
  };

  const closeTerminal = () => {
    terminal.hidden = true;
    uiLock = false;
  };

  const focusExhibit = async (id: string) => {
    if (uiLock || saved) return;
    if (id === "exit") {
      options.onLeave();
      return;
    }
    const exhibit = EXHIBITS.find((item) => item.id === id);
    const built = exhibitById.get(id);
    if (!exhibit || !built) return;
    document.exitPointerLock?.();
    saved = { ...pose };
    animating = true;
    uiLock = true;
    const distance = exhibit.kind === "terminal" || exhibit.kind === "sculpture" ? 1.6 : VIEW_DISTANCE;
    await animateTo(viewPoseFor(built.focus, distance));
    animating = false;
    if (disposed) return;
    if (exhibit.kind === "terminal") {
      saved = null;
      openTerminal();
      return;
    }
    if (exhibit.kind === "sculpture") {
      showToast("A study in unfinished form.");
      await restore();
      return;
    }
    if (exhibit.kind === "hidden") {
      openStudy();
      return;
    }
    options.onOpenProject(id);
  };

  const restore = async () => {
    const target = saved;
    saved = null;
    if (!target) {
      uiLock = false;
      return;
    }
    animating = true;
    uiLock = true;
    await animateTo(target);
    animating = false;
    uiLock = false;
  };

  const readInput = (): InputSource => {
    const forward =
      (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0);
    const strafe =
      (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
    const sample: InputSource = {
      forward: forward + touch.forward,
      strafe: strafe + touch.strafe,
      lookX: touch.lookX,
      lookY: touch.lookY,
      sprint: keys.has("shift"),
      interact: false,
    };
    touch.lookX = 0;
    touch.lookY = 0;
    return sample;
  };

  let pendingInteract = false;

  const onKeyDown = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;
    const tag = target?.tagName ?? "";
    const editable = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    const onControl = tag === "BUTTON" || tag === "A";
    if (event.key === "Escape") {
      if (editable) return;
      if (!study.hidden) {
        closeStudy();
        return;
      }
      if (!terminal.hidden) {
        closeTerminal();
        return;
      }
      if (!menu.hidden) {
        menu.hidden = true;
        uiLock = false;
        return;
      }
      if (document.pointerLockElement) return;
      if (!saved) options.onLeave();
      return;
    }
    if (editable || uiLock) return;
    if (event.key === "e" || event.key === "E") {
      pendingInteract = true;
      return;
    }
    if (event.key === "Enter") {
      if (!onControl) pendingInteract = true;
      return;
    }
    if (onControl) return;
    keys.add(event.key.toLowerCase());
    if (event.key.startsWith("Arrow")) event.preventDefault();
  };
  const onKeyUp = (event: KeyboardEvent) => {
    keys.delete(event.key.toLowerCase());
  };
  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("keyup", onKeyUp);

  const onMouse = (event: MouseEvent) => {
    if (document.pointerLockElement !== canvas || mode !== "walk" || uiLock) return;
    touch.lookX += -event.movementX * 0.00215;
    touch.lookY += -event.movementY * 0.00215;
  };
  document.addEventListener("mousemove", onMouse);

  canvas.addEventListener("click", () => {
    if (coarse || uiLock || mode !== "walk") return;
    const lock = canvas.requestPointerLock?.();
    void Promise.resolve(lock).catch(() => undefined);
  });

  const pickExhibit = (event: PointerEvent) => {
    if (uiLock || animating) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const pick = world.scene.pick((event.clientX - rect.left) * scaleX, (event.clientY - rect.top) * scaleY, (mesh) =>
      Boolean(mesh.metadata && typeof mesh.metadata === "object" && "exhibitId" in mesh.metadata),
    );
    const id = pick.hit ? (pick.pickedMesh?.metadata as { exhibitId?: string } | null)?.exhibitId : undefined;
    if (!id) return;
    if (mode === "explore") {
      void focusExhibit(id);
      return;
    }
    const visible = exhibitsInView(
      pose,
      world.exhibits.map((item) => item.focus),
      WALK_FOCUS_DISTANCE + 1.2,
      0.35,
    ).some((item) => item.id === id);
    if (visible) void focusExhibit(id);
  };
  let tap: { x: number; y: number; id: number } | null = null;
  canvas.addEventListener("pointerdown", (event) => {
    if (uiLock || animating) return;
    tap = { x: event.clientX, y: event.clientY, id: event.pointerId };
  });
  canvas.addEventListener("pointerup", (event) => {
    if (!tap || event.pointerId !== tap.id) return;
    const moved = Math.hypot(event.clientX - tap.x, event.clientY - tap.y);
    tap = null;
    if (moved > 14) return;
    pickExhibit(event);
  });
  canvas.addEventListener("pointercancel", () => {
    tap = null;
  });

  interact.addEventListener("click", () => {
    const id = interact.dataset.exhibit;
    if (id) void focusExhibit(id);
  });

  modeButton.addEventListener("click", () => {
    mode = mode === "walk" ? "explore" : "walk";
    writeNavMode(mode);
    if (mode === "explore") {
      modeBase = { ...pose };
      document.exitPointerLock?.();
    }
    syncChrome();
  });

  dock.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-view]");
    if (!button) return;
    const viewpoint = VIEWPOINTS.find((item) => item.id === button.dataset.view);
    if (!viewpoint) return;
    modeBase = { ...viewpoint.pose };
    animating = true;
    void animateTo({ ...viewpoint.pose }).then((token) => {
      if (token !== motionToken) return;
      pose = { ...viewpoint.pose };
      animating = false;
    });
    instructionsOn = false;
    syncChrome();
  });

  const buildMenu = () => {
    menu.innerHTML = `
      <div class="menu-card" role="dialog" aria-label="Museum menu">
        <header><h2>Museum</h2><button type="button" data-action="close" aria-label="Close menu">×</button></header>
        <button type="button" data-action="leave">Leave the museum</button>
        <button type="button" data-action="mode">${mode === "explore" ? "Switch to walking" : "Switch to viewpoints"}</button>
        <fieldset>
          <legend>Graphics</legend>
          ${(["auto", "high", "medium", "low"] as const)
            .map(
              (level) =>
                `<label><input type="radio" name="quality" value="${level}" ${qualitySetting === level ? "checked" : ""}/> ${level}</label>`,
            )
            .join("")}
        </fieldset>
        <h3>Projects</h3>
        <ul>
          ${projects.map((project) => `<li><button type="button" data-project="${project.id}">${escapeHtml(project.name)}</button></li>`).join("")}
        </ul>
      </div>
    `;
  };

  hud.querySelector<HTMLButtonElement>("[data-testid=menu-button]")!.addEventListener("click", () => {
    buildMenu();
    menu.hidden = false;
    uiLock = true;
    document.exitPointerLock?.();
  });

  menu.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    if (target === menu) {
      menu.hidden = true;
      uiLock = false;
      return;
    }
    const action = target.closest<HTMLElement>("[data-action]")?.dataset.action;
    if (action === "close") {
      menu.hidden = true;
      uiLock = false;
    } else if (action === "leave") {
      options.onLeave();
    } else if (action === "mode") {
      mode = mode === "walk" ? "explore" : "walk";
      writeNavMode(mode);
      menu.hidden = true;
      uiLock = false;
      syncChrome();
    }
    const projectId = target.closest<HTMLElement>("[data-project]")?.dataset.project;
    if (projectId) {
      menu.hidden = true;
      uiLock = false;
      void focusExhibit(projectId);
    }
    const radio = target.closest<HTMLInputElement>("input[name=quality]");
    if (radio) {
      qualitySetting = radio.value as QualitySetting;
      writeQualitySetting(qualitySetting);
      quality = resolveQuality(qualitySetting);
      world.applyQuality(quality);
    }
  });

  study.querySelector<HTMLButtonElement>("[data-testid=study-close]")!.addEventListener("click", closeStudy);
  terminal.querySelector<HTMLButtonElement>("[data-testid=terminal-close]")!.addEventListener("click", closeTerminal);
  terminal.querySelector("form")!.addEventListener("submit", (event) => {
    event.preventDefault();
    const line = terminalInput.value;
    terminalInput.value = "";
    const result = terminalResponse(line, projects);
    if (result === "exit") {
      closeTerminal();
      return;
    }
    if (result === "clear") {
      terminalLog.textContent = "";
      return;
    }
    terminalLog.textContent += `\n> ${line}\n${result}\n`;
    terminalLog.scrollTop = terminalLog.scrollHeight;
  });

  const joyState = { active: false, pointer: -1, originX: 0, originY: 0 };
  const moveKnob = (clientX: number, clientY: number) => {
    const rect = joystick.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - (joyState.active ? joyState.originX : cx);
    let dy = clientY - (joyState.active ? joyState.originY : cy);
    const max = rect.width * 0.36;
    const length = Math.hypot(dx, dy) || 1;
    if (length > max) {
      dx = (dx / length) * max;
      dy = (dy / length) * max;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    touch.strafe = dx / max;
    touch.forward = -dy / max;
  };
  joystick.addEventListener("pointerdown", (event) => {
    joyState.active = true;
    joyState.pointer = event.pointerId;
    const rect = joystick.getBoundingClientRect();
    joyState.originX = rect.left + rect.width / 2;
    joyState.originY = rect.top + rect.height / 2;
    joystick.setPointerCapture(event.pointerId);
    moveKnob(event.clientX, event.clientY);
  });
  joystick.addEventListener("pointermove", (event) => {
    if (!joyState.active || event.pointerId !== joyState.pointer) return;
    moveKnob(event.clientX, event.clientY);
  });
  const endJoy = (event: PointerEvent) => {
    if (event.pointerId !== joyState.pointer) return;
    joyState.active = false;
    touch.forward = 0;
    touch.strafe = 0;
    knob.style.transform = "translate(0, 0)";
  };
  joystick.addEventListener("pointerup", endJoy);
  joystick.addEventListener("pointercancel", endJoy);

  let lookPointer = -1;
  let lastX = 0;
  let lastY = 0;
  const hostInput = new AbortController();
  const hostSignal = { signal: hostInput.signal };
  host.addEventListener("pointerdown", (event) => {
    if (mode !== "walk" || uiLock) return;
    const target = event.target as HTMLElement;
    if (target.closest("button, .joystick, .menu, .terminal, .study, .dock, a, input")) return;
    if (event.clientX < window.innerWidth * 0.42 && coarse) return;
    lookPointer = event.pointerId;
    lastX = event.clientX;
    lastY = event.clientY;
  }, hostSignal);
  host.addEventListener("pointermove", (event) => {
    if (event.pointerId !== lookPointer || mode !== "walk") return;
    touch.lookX += -(event.clientX - lastX) * 0.0045;
    touch.lookY += -(event.clientY - lastY) * 0.0045;
    lastX = event.clientX;
    lastY = event.clientY;
  }, hostSignal);
  const endLook = (event: PointerEvent) => {
    if (event.pointerId === lookPointer) lookPointer = -1;
  };
  host.addEventListener("pointerup", endLook, hostSignal);
  host.addEventListener("pointercancel", endLook, hostSignal);

  host.addEventListener(
    "touchmove",
    (event) => {
      if ((event.target as HTMLElement).closest(".terminal, .menu, .study, .panel")) return;
      event.preventDefault();
    },
    { passive: false, signal: hostInput.signal },
  );

  const focusedExhibitId = () => {
    const maxDistance = mode === "explore" ? EXPLORE_FOCUS_DISTANCE : WALK_FOCUS_DISTANCE;
    const minDot = mode === "explore" ? EXPLORE_FOCUS_DOT : WALK_FOCUS_DOT;
    const visible = exhibitsInView(
      pose,
      world.exhibits.map((item) => item.focus),
      maxDistance,
      minDot,
    );
    if (visible[0]?.id) return visible[0].id;
    if (mode === "walk" && pose.z < COURTYARD_Z) return "exit";
    return "";
  };

  const updatePrompt = () => {
    const focusId = focusedExhibitId();
    setHighlight(focusId === "exit" ? "" : focusId);
    if (!focusId || uiLock) {
      prompt.hidden = true;
      interact.hidden = true;
      delete interact.dataset.exhibit;
      return;
    }
    prompt.hidden = false;
    const project = projects.find((item) => item.id === focusId);
    const title = prompt.querySelector(".prompt-title")!;
    const sub = prompt.querySelector(".prompt-sub")!;
    const kicker = prompt.querySelector(".prompt-kicker")!;
    const hint = prompt.querySelector(".prompt-hint")!;
    if (focusId === "exit") {
      kicker.textContent = "Courtyard";
      title.textContent = "Leave the exhibition";
      sub.textContent = "";
      hint.textContent = coarse ? "" : "Press E";
      interact.textContent = "Leave";
    } else if (focusId === "terminal") {
      kicker.textContent = "Object";
      title.textContent = "Terminal";
      sub.textContent = "An old machine, still switched on.";
      hint.textContent = coarse ? "" : "Press E";
      interact.textContent = "Use terminal";
    } else if (focusId === "sculpture") {
      kicker.textContent = "Object";
      title.textContent = "Study";
      sub.textContent = "Bronze, unfinished.";
      hint.textContent = coarse ? "" : "Press E";
      interact.textContent = "Inspect";
    } else if (focusId === "study") {
      kicker.textContent = "Aside";
      title.textContent = "Study";
      sub.textContent = "Not on the main wall.";
      hint.textContent = coarse ? "" : "Press E";
      interact.textContent = "Look closer";
    } else {
      kicker.textContent = project?.category ?? "Work";
      title.textContent = project?.name ?? focusId;
      sub.textContent = project?.subtitle ?? "";
      hint.textContent = coarse ? "" : "Press E to enter";
      interact.textContent = "Enter artwork";
    }
    interact.hidden = false;
    interact.dataset.exhibit = focusId;
  };

  const frame = () => {
    if (disposed) return;
    const dt = Math.min(world.engine.getDeltaTime() / 1000, 0.05);
    const input = readInput();
    const moving =
      Math.abs(input.forward) > 0.05 ||
      Math.abs(input.strafe) > 0.05 ||
      Math.abs(input.lookX) > 0 ||
      Math.abs(input.lookY) > 0;
    if (!animating && !uiLock && !saved) {
      if (mode === "walk") {
        const move: MoveInput = input;
        pose = integrate(pose, move, dt, boxes);
      }
      if (pendingInteract) {
        pendingInteract = false;
        const id = focusedExhibitId();
        if (id) void focusExhibit(id);
      }
      if (moving) {
        instructionsOn = false;
        instructions.hidden = true;
      }
    } else {
      pendingInteract = false;
    }
    applyCamera();
    updatePrompt();
    world.scene.render();
  };
  world.engine.runRenderLoop(frame);

  const onResize = () => world.engine.resize();
  window.addEventListener("resize", onResize);
  const onVisibility = () => {
    if (document.hidden) {
      keys.clear();
      touch.forward = 0;
      touch.strafe = 0;
      touch.lookX = 0;
      touch.lookY = 0;
      joyState.active = false;
      lookPointer = -1;
      knob.style.transform = "translate(0, 0)";
      world.engine.stopRenderLoop();
    } else world.engine.runRenderLoop(frame);
  };
  document.addEventListener("visibilitychange", onVisibility);

  const debug: MuseumDebug = {
    getPose: () => ({ ...pose }),
    setPose: (next) => {
      pose = { ...next, y: EYE_HEIGHT };
      applyCamera();
    },
  };
  (canvas as HTMLCanvasElement & { __museum?: MuseumDebug }).__museum = debug;
  window.__pose = ((next?: Pose) => {
    if (next) debug.setPose(next);
    return debug.getPose();
  }) as Window["__pose"];
  host.dataset.testid = "museum-ready";

  const destroy = () => {
    if (disposed) return;
    disposed = true;
    cancelAnimation = true;
    hostInput.abort();
    document.removeEventListener("keydown", onKeyDown);
    document.removeEventListener("keyup", onKeyUp);
    document.removeEventListener("mousemove", onMouse);
    window.removeEventListener("resize", onResize);
    document.removeEventListener("visibilitychange", onVisibility);
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
    world.engine.stopRenderLoop();
    world.dispose();
    host.innerHTML = "";
    delete (window as Partial<Window>).__pose;
  };

  return { destroy, restore: () => void restore(), getPose: () => ({ ...pose }) };
}
