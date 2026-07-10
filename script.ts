const CONFIG = {
  height: 600,
  width: 600,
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
const PERSPECTIVE_Z_OFFSET = 2 as const;
function findCenterZ(): number {
  let max = 0,
    min = Infinity;
  points.forEach((point) => {
    min = Math.min(min, point.z + PERSPECTIVE_Z_OFFSET);
    max = Math.max(max, point.z + PERSPECTIVE_Z_OFFSET);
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
  ctx.save();

  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.rect(x - width / 2, y - height / 2, width, height);
  ctx.fill();

  ctx.restore();
}

let da = 0;
function drawBlocks(
  ctx: CanvasRenderingContext2D,
  { height, width, size }: Dims & { size: number },
): void {
  const dt = 1 / CONFIG.fps;
  da += dt;
  const cosA = Math.cos(da);
  const sinA = Math.sin(da);
  clear(ctx, { height, width });
  console.log(cz);
  const toScreenHelper = (point: Cord3d): Cord => {
    let { x, y, z } = point;
    z += PERSPECTIVE_Z_OFFSET;
    //subtract the center and rotate assumign 0,0,0 as origin and
    const [dx, dz] = [x - 0, z - cz];
    //add again to translate the rotation to block y axis,
    //rotating in x-z plane.
    const xPrime = 0 + (dx * cosA + dz * sinA);
    const zPrime = cz + (-dx * sinA + dz * cosA);
    return toScreenCord({
      ...project({ x: xPrime, y: y, z: zPrime }),
      height,
      width,
    });
  };
  faces.forEach((face) => {
    for (let i = 0; i < face.length; i++) {
      const [p1, p2] = [face[i], face[(i + 1) % face.length]];
      const { x: xScreen1, y: yScreen1 } = toScreenHelper(points[p1]);
      const { x: xScreen2, y: yScreen2 } = toScreenHelper(points[p2]);
      ctx.beginPath();
      ctx.moveTo(xScreen1, yScreen1);
      ctx.lineTo(xScreen2, yScreen2);
      ctx.strokeStyle = CONFIG.color.foreground;
      ctx.stroke();
    }
  });

  setTimeout(() => {
    drawBlocks(ctx, { height, width, size });
  }, 1000 / CONFIG.fps);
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
  setupCanvas(window.innerWidth, window.innerHeight);
  window.addEventListener("resize", () => {
    setupCanvas(window.innerWidth, window.innerHeight);
  });
  draw(ctx);
}
console.log(Object.getPrototypeOf(ctx));
