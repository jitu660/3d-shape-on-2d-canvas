const CONFIG = {
  height: 1500,
  width: 1500,
  fps: 60,
  dz: 0,
  color: {
    background: "#1B1212",
    foreground: "#AAFF00",
  },
} as const;

type Cord = { x: number; y: number };
type Cord3d = Cord & { z: number };
type Dims = { height: number; width: number };
import { points, faces } from "./shapeData.js";
// Model taken from https://github.com/Max-Kawula/penger-obj
//center z
const PERSPECTIVE_Z_OFFSET = 1.5 as const;
function findCenterZ(): number {
  let max = 0,
    min = Infinity;
  points.forEach((point) => {
    min = Math.min(min, point.z);
    max = Math.max(max, point.z);
  });
  return (min + max) / 2;
}
const cz = findCenterZ();
const canvas = document.getElementById("canvas") as HTMLCanvasElement;

const ctx = canvas.getContext("2d");
/** Converts 3d cordinated to 2d projection cordinate */
function project({ x: x3d, y: y3d, z: z3d }: Cord3d): Cord {
  return {
    x: x3d / z3d,
    y: y3d / z3d,
  };
}
/** Converts our normalised [-1, 1] cords to actual width and height
 *  Assumes that the canvas [0,0] is at the center not in the corner
 */
function toScreenCord({ x, y, height, width }: Cord & Dims): Cord {
  //assuming our canvas 0,0 is at center
  return {
    x: x * (width / 2),
    y: -1 * y * (height / 2),
  };
}

function drawSquare(
  ctx: CanvasRenderingContext2D,
  {
    x,
    y,
    height,
    width,
    fillColor = CONFIG.color.foreground,
  }: Cord & Dims & { fillColor?: string },
): void {
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.rect(x - width / 2, y - height / 2, width, height);
  ctx.fill();
}

let da = 0;
function drawBlocks(
  ctx: CanvasRenderingContext2D,
  { height, width, size }: Dims & { size: number },
): void {
  const dt = 1 / CONFIG.fps;
  da += Math.PI * dt;
  clear(ctx, { height, width });

  faces.forEach((face) => {
    for (let i = 0; i < face.length; i++) {
      const [p1, p2] = [face[i], face[(i + 1) % face.length]];
      line(
        toScreenCord({
          ...project(translate_z(rotate(points[p1], da), PERSPECTIVE_Z_OFFSET)),
          height,
          width,
        }),
        toScreenCord({
          ...project(translate_z(rotate(points[p2], da), PERSPECTIVE_Z_OFFSET)),
          height,
          width,
        }),
      );
    }
  });

  setTimeout(() => {
    drawBlocks(ctx, { height, width, size });
  }, 1000 / CONFIG.fps);
}
function translate_z({ x, y, z }: Cord3d, dz: number): Cord3d {
  return {
    x,
    y,
    z: z + dz,
  };
}
function rotate({ x, y, z }: Cord3d, angle: number): Cord3d {
  const cosA = Math.cos(da);
  const sinA = Math.sin(da);
  const xPrime = x * cosA + z * sinA;
  const zPrime = -x * sinA + z * cosA;
  return {
    x: xPrime,
    y,
    z: zPrime,
  };
}
function line(p1: Cord, p2: Cord): void {
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.strokeStyle = CONFIG.color.foreground;
  ctx.stroke();
}
function clear(ctx: CanvasRenderingContext2D, { width, height }: Dims): void {
  //fill canvas background
  drawSquare(ctx, {
    x: 0,
    y: 0,
    width,
    height,
    fillColor: CONFIG.color.background,
  });
}

function draw(ctx: CanvasRenderingContext2D): void {
  const { clientHeight: height, clientWidth: width } = ctx.canvas;
  //move 0,0 to center.
  ctx.translate(width / 2, height / 2);
  //fill canvas background
  clear(ctx, { height, width });
  drawBlocks(ctx, { height, width, size: 10 });
}

function setupCanvas(desiredCSSWidth: number, desiredCSSHeight: number) {
  const dpr = window.devicePixelRatio || 1;

  // 1. Set the INTERNAL buffer size (multiplied by DPR for crispness)
  canvas.width = desiredCSSWidth * dpr;
  canvas.height = desiredCSSHeight * dpr;

  // 2. Set the EXTERNAL display size using inline CSS (logical pixels)
  // This stops the canvas from physically doubling in size on the monitor
  canvas.style.width = desiredCSSWidth + "px";
  canvas.style.height = desiredCSSHeight + "px";

  // 3. Scale the context to normalize coordinate drawing
  ctx?.scale(dpr, dpr);
}

if (ctx) {
  setupCanvas(CONFIG.width, CONFIG.height);
  draw(ctx);
}
