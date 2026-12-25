import * as THREE from "three";
import {
  SUBMARINE_DIMENSIONS as D,
  SUBMARINE_PALETTE as PAL,
} from "./design-contract.js";
import { mulberry32, smooth01, TAU } from "./mesh-kit.js";

const ATLAS_WIDTH = 2048;
const ATLAS_HEIGHT = 1024;

function buildDetailAtlas(random) {
  const canvas = document.createElement("canvas");
  canvas.width = ATLAS_WIDTH / 2;
  canvas.height = ATLAS_HEIGHT / 2;
  const context = canvas.getContext("2d");
  context.scale(0.5, 0.5);
  context.fillStyle = "#000000";
  context.fillRect(0, 0, ATLAS_WIDTH, ATLAS_HEIGHT);
  context.globalCompositeOperation = "lighter";
  const xAt = (uValue) => uValue * ATLAS_WIDTH;
  const yAt = (vValue) => vValue * ATLAS_HEIGHT;

  function curl(x, y, angle, length, curvature, width, growth = 1.1) {
    const steps = Math.max(10, (length / 5) | 0);
    const stepLength = length / steps;
    const spine = [];
    let currentAngle = angle;
    let currentCurvature = curvature;
    for (let index = 0; index <= steps; index += 1) {
      spine.push({ x, y, a: currentAngle, t: index / steps });
      x += Math.cos(currentAngle) * stepLength;
      y += Math.sin(currentAngle) * stepLength;
      currentAngle += currentCurvature;
      currentCurvature *= growth;
    }
    const left = [];
    const right = [];
    for (const sample of spine) {
      const sampleWidth = width * Math.pow(1 - sample.t, 1.25) * 0.5 + 0.25;
      left.push([
        sample.x - Math.sin(sample.a) * sampleWidth,
        sample.y + Math.cos(sample.a) * sampleWidth,
      ]);
      right.push([
        sample.x + Math.sin(sample.a) * sampleWidth,
        sample.y - Math.cos(sample.a) * sampleWidth,
      ]);
    }
    context.beginPath();
    context.moveTo(left[0][0], left[0][1]);
    for (const point of left) context.lineTo(point[0], point[1]);
    for (let index = right.length - 1; index >= 0; index -= 1) {
      context.lineTo(right[index][0], right[index][1]);
    }
    context.closePath();
    context.fill();
    return spine;
  }

  function fern(x, y, angle, length, width, direction = 1) {
    const spine = curl(
      x,
      y,
      angle,
      length,
      direction * 0.028,
      width,
      1.065,
    );
    for (let index = 2; index < spine.length - 2; index += 1) {
      const sample = spine[index];
      if ((index - 2) % 2) continue;
      const taper = 1 - sample.t;
      const side = index % 4 < 2 ? 1 : -1;
      curl(
        sample.x,
        sample.y,
        sample.a + side * (1.25 + 0.2 * random()),
        length * 0.24 * taper + 6,
        side * direction * 0.16,
        width * 0.55 * taper,
        1.22,
      );
    }
  }

  function scroll(x, y, angle, length, width, direction = 1) {
    curl(x, y, angle, length, direction * 0.075, width, 1.16);
    curl(
      x,
      y,
      angle + Math.PI * 0.92,
      length * 0.45,
      -direction * 0.11,
      width * 0.8,
      1.2,
    );
  }

  function paintSide() {
    const windowU = D.window.uCenter;
    const windowV = D.window.vCenter;
    const centerX = xAt(windowU);
    const centerY = yAt(windowV);
    const halfWidth = D.window.uHalf * ATLAS_WIDTH;
    const halfHeight = D.window.vHalf * ATLAS_HEIGHT;

    function windowPath(scale = 1, target = context) {
      target.beginPath();
      target.moveTo(centerX, centerY - halfHeight * scale);
      target.bezierCurveTo(
        centerX + halfWidth * scale,
        centerY - halfHeight * scale,
        centerX + halfWidth * scale,
        centerY - halfHeight * 0.15 * scale,
        centerX + halfWidth * 0.92 * scale,
        centerY + halfHeight * 0.12 * scale,
      );
      target.bezierCurveTo(
        centerX + halfWidth * 0.72 * scale,
        centerY + halfHeight * 0.62 * scale,
        centerX + halfWidth * 0.3 * scale,
        centerY + halfHeight * 1.02 * scale,
        centerX - halfWidth * 0.12 * scale,
        centerY + halfHeight * 1.06 * scale,
      );
      target.bezierCurveTo(
        centerX - halfWidth * 0.5 * scale,
        centerY + halfHeight * 1.02 * scale,
        centerX - halfWidth * 0.86 * scale,
        centerY + halfHeight * 0.6 * scale,
        centerX - halfWidth * 0.98 * scale,
        centerY + halfHeight * 0.1 * scale,
      );
      target.bezierCurveTo(
        centerX - halfWidth * scale,
        centerY - halfHeight * 0.2 * scale,
        centerX - halfWidth * 0.85 * scale,
        centerY - halfHeight * scale,
        centerX,
        centerY - halfHeight * scale,
      );
      target.closePath();
    }

    context.fillStyle = "#ff0000";
    windowPath();
    context.fill();
    context.fillStyle = "#00cc00";
    context.strokeStyle = "#00cc00";
    context.lineCap = "round";
    context.lineWidth = 7;
    windowPath(1.1);
    context.stroke();
    context.lineWidth = 3;
    windowPath(1.2);
    context.stroke();

    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(xAt(windowU + 0.075), yAt(0.035));
    context.bezierCurveTo(
      xAt(windowU + 0.095), yAt(0.18),
      xAt(windowU + 0.075), yAt(0.42),
      xAt(windowU + 0.02), yAt(0.66),
    );
    context.bezierCurveTo(
      xAt(windowU - 0.01), yAt(0.78),
      xAt(windowU - 0.03), yAt(0.84),
      xAt(windowU - 0.045), yAt(0.9),
    );
    context.stroke();
    context.lineWidth = 2.5;
    context.beginPath();
    context.moveTo(xAt(windowU + 0.088), yAt(0.035));
    context.bezierCurveTo(
      xAt(windowU + 0.108), yAt(0.2),
      xAt(windowU + 0.086), yAt(0.44),
      xAt(windowU + 0.028), yAt(0.68),
    );
    context.bezierCurveTo(
      xAt(windowU - 0.002), yAt(0.8),
      xAt(windowU - 0.024), yAt(0.86),
      xAt(windowU - 0.04), yAt(0.92),
    );
    context.stroke();
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(xAt(windowU - 0.065), yAt(0.06));
    context.bezierCurveTo(
      xAt(windowU - 0.1), yAt(0.22),
      xAt(windowU - 0.088), yAt(0.4),
      xAt(windowU - 0.052), yAt(0.52),
    );
    context.stroke();

    fern(centerX + halfWidth * 0.4, centerY + halfHeight * 1.55, Math.PI * 0.44, 200, 10, 1);
    fern(centerX - halfWidth * 1.7, centerY + halfHeight * 0.28, Math.PI * 0.52, 150, 8, -1);
    fern(xAt(windowU + 0.058), yAt(0.083), Math.PI * 0.62, 120, 7, -1);
    scroll(xAt(windowU - 0.052), yAt(0.6), Math.PI * 0.35, 70, 6, 1);
    scroll(xAt(windowU + 0.01), yAt(0.76), Math.PI * 0.3, 84, 6, -1);

    context.save();
    context.filter = "blur(14px)";
    context.strokeStyle = "rgba(0,0,90,1)";
    context.lineWidth = 16;
    windowPath(1.16);
    context.stroke();
    context.restore();
  }

  paintSide();
  context.save();
  context.translate(ATLAS_WIDTH, 0);
  context.scale(-1, 1);
  paintSide();
  context.restore();

  context.strokeStyle = "#00cc00";
  const ring = (vValue, width) => {
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(0, yAt(vValue));
    context.lineTo(ATLAS_WIDTH, yAt(vValue));
    context.stroke();
  };
  ring(0.022, 6);
  ring(0.045, 2.5);
  ring(0.865, 6);
  ring(0.895, 2.5);
  ring(0.925, 10);
  context.save();
  context.filter = "blur(18px)";
  context.strokeStyle = "rgba(0,0,70,1)";
  ring(0.94, 26);
  context.restore();

  const detailAtlas = new THREE.CanvasTexture(canvas);
  detailAtlas.flipY = false;
  detailAtlas.wrapS = THREE.RepeatWrapping;
  detailAtlas.wrapT = THREE.ClampToEdgeWrapping;
  detailAtlas.colorSpace = THREE.NoColorSpace;
  detailAtlas.anisotropy = 8;
  return detailAtlas;
}

function buildGaugeFace() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  context.fillStyle = "#f7f2e4";
  context.beginPath();
  context.arc(64, 64, 62, 0, TAU);
  context.fill();
  context.strokeStyle = "#5a4a30";
  context.lineWidth = 2;
  for (let index = 0; index <= 12; index += 1) {
    const angle = Math.PI * 0.75 + (index / 12) * Math.PI * 1.5;
    const innerRadius = index % 3 === 0 ? 44 : 50;
    context.beginPath();
    context.moveTo(64 + Math.cos(angle) * innerRadius, 64 + Math.sin(angle) * innerRadius);
    context.lineTo(64 + Math.cos(angle) * 56, 64 + Math.sin(angle) * 56);
    context.stroke();
  }
  context.strokeStyle = "#8a2f1d";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(64, 64);
  const needleAngle = Math.PI * 0.75 + 0.62 * Math.PI * 1.5;
  context.lineTo(64 + Math.cos(needleAngle) * 46, 64 + Math.sin(needleAngle) * 46);
  context.stroke();
  context.fillStyle = "#5a4a30";
  context.beginPath();
  context.arc(64, 64, 4, 0, TAU);
  context.fill();
  const gaugeFace = new THREE.CanvasTexture(canvas);
  gaugeFace.colorSpace = THREE.SRGBColorSpace;
  gaugeFace.anisotropy = 4;
  return gaugeFace;
}

function buildQuiltNormalTexture(cells = 6) {
  const size = 256;
  const height = new Float32Array(size * size);
  const cell = size / cells;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const rotatedX = (x + y) / cell;
      const rotatedY = (x - y) / cell;
      const fractionX = Math.abs(rotatedX - Math.round(rotatedX));
      const fractionY = Math.abs(rotatedY - Math.round(rotatedY));
      const distance = Math.min(fractionX, fractionY);
      let value = smooth01(Math.min(distance * 6, 1));
      const gridX = rotatedX - Math.round(rotatedX);
      const gridY = rotatedY - Math.round(rotatedY);
      const centerDistance = Math.hypot(gridX, gridY);
      value *= 1 - 0.85 * Math.exp(-centerDistance * centerDistance * 90);
      height[y * size + x] = value;
    }
  }
  const data = new Uint8Array(size * size * 4);
  const heightAt = (x, y) => height[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (heightAt(x + 1, y) - heightAt(x - 1, y)) * 2.2;
      const dy = (heightAt(x, y + 1) - heightAt(x, y - 1)) * 2.2;
      const inverseLength = 1 / Math.hypot(dx, dy, 1);
      const index = (y * size + x) * 4;
      data[index] = (-dx * inverseLength * 0.5 + 0.5) * 255;
      data[index + 1] = (dy * inverseLength * 0.5 + 0.5) * 255;
      data[index + 2] = (inverseLength * 0.5 + 0.5) * 255;
      data[index + 3] = 255;
    }
  }
  const quiltTexture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  quiltTexture.wrapS = THREE.RepeatWrapping;
  quiltTexture.wrapT = THREE.RepeatWrapping;
  quiltTexture.needsUpdate = true;
  quiltTexture.anisotropy = 8;
  return quiltTexture;
}

/* ============================================================
   WebGL 等效材质层（原 WebGPU/TSL MeshPhysicalNodeMaterial 移植）
   - detail atlas 三通道仍按原图绘制（R=舷窗开孔 G=金纹 B=污渍晕），
     派生 color / alphaMap / metalness+roughness 三张 CanvasTexture，
     等效原 colorNode/metalnessNode/roughnessNode/opacityNode。
   - frontFacing 内壁色 -> onBeforeCompile 按 gl_FrontFacing 切内壁色。
   - 玻璃 transmission 在透明背景小画布上贵且易发灰，改 transparent
     opacity + clearcoat + envMap 反射等效（实测截图定版）。
   - atlas 逻辑尺寸不变、实际画布减半（1024x512）：230px 画布下
     金纹/开孔边缘无可见损失，上传与显存减半（性能硬指标）。
   ============================================================ */
function deriveHullTextures(detailCanvas) {
  const width = detailCanvas.width;
  const height = detailCanvas.height;
  const src = detailCanvas.getContext("2d").getImageData(0, 0, width, height).data;
  const make = () => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  };
  const colorCanvas = make();
  const alphaCanvas = make();
  const metalRoughCanvas = make();
  const colorCtx = colorCanvas.getContext("2d");
  const alphaCtx = alphaCanvas.getContext("2d");
  const metalRoughCtx = metalRoughCanvas.getContext("2d");
  const colorImg = colorCtx.createImageData(width, height);
  const alphaImg = alphaCtx.createImageData(width, height);
  const metalRoughImg = metalRoughCtx.createImageData(width, height);
  // porcelain 0xf8f4ea / porcelainLow 0xe9e2d2 取中段，brass 0xc7973f
  const paint = [238, 230, 214];
  const gold = [176, 128, 48];
  for (let i = 0; i < src.length; i += 4) {
    const hole = src[i] / 255;
    const goldMask = Math.min(src[i + 1] / 255, 1);
    const grime = Math.min(src[i + 2] / 255, 1);
    const shade = 1 - grime * 0.22;
    colorImg.data[i] = (paint[0] + (gold[0] - paint[0]) * goldMask) * shade;
    colorImg.data[i + 1] = (paint[1] + (gold[1] - paint[1]) * goldMask) * shade;
    colorImg.data[i + 2] = (paint[2] + (gold[2] - paint[2]) * goldMask) * shade;
    colorImg.data[i + 3] = 255;
    const alpha = 255 * (1 - hole);
    alphaImg.data[i] = alpha;
    alphaImg.data[i + 1] = alpha; // alphaMap 取绿通道
    alphaImg.data[i + 2] = alpha;
    alphaImg.data[i + 3] = 255;
    metalRoughImg.data[i] = 255;
    // roughnessMap 取绿通道：瓷面 0.34 / 金纹 0.22
    metalRoughImg.data[i + 1] = 255 * (0.34 + (0.22 - 0.34) * goldMask);
    // metalnessMap 取蓝通道：金纹 0.95 / 瓷面 0
    metalRoughImg.data[i + 2] = 255 * goldMask * 0.95;
    metalRoughImg.data[i + 3] = 255;
  }
  colorCtx.putImageData(colorImg, 0, 0);
  alphaCtx.putImageData(alphaImg, 0, 0);
  metalRoughCtx.putImageData(metalRoughImg, 0, 0);
  const wrap = (canvas, srgb) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.flipY = false;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 4;
    return tex;
  };
  return {
    map: wrap(colorCanvas, true),
    alphaMap: wrap(alphaCanvas, false),
    metalRoughMap: wrap(metalRoughCanvas, false),
  };
}

function buildWoodTexture(random) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#5c4430";
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 1) {
    const grain = 0.5 + 0.5 * Math.sin(y * 0.55 + Math.sin(y * 0.07) * 3.2);
    ctx.fillStyle = `rgba(${38 + grain * 30},${26 + grain * 20},${16 + grain * 12},0.55)`;
    ctx.fillRect(0, y, size, 1);
  }
  ctx.strokeStyle = "rgba(30,20,12,0.35)";
  for (let i = 0; i < 46; i += 1) {
    const y = random() * size;
    ctx.lineWidth = 0.6 + random() * 1.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.3, y + (random() - 0.5) * 9, size * 0.7, y + (random() - 0.5) * 9, size, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createSubmarineMaterials({ seed = 20260714 } = {}) {
  const random = mulberry32(seed);
  const detailAtlas = buildDetailAtlas(random);
  const hullTex = deriveHullTextures(detailAtlas.image);
  const gaugeFace = buildGaugeFace();
  const quiltTexture = buildQuiltNormalTexture();
  const woodTexture = buildWoodTexture(random);
  const materials = {};
  const ownedTextures = [
    detailAtlas, hullTex.map, hullTex.alphaMap, hullTex.metalRoughMap,
    gaugeFace, quiltTexture, woodTexture,
  ];

  const hull = new THREE.MeshPhysicalMaterial({
    map: hullTex.map,
    alphaMap: hullTex.alphaMap,
    alphaTest: 0.5,
    metalness: 1,
    metalnessMap: hullTex.metalRoughMap,
    roughness: 1,
    roughnessMap: hullTex.metalRoughMap,
    clearcoat: 0.9,
    clearcoatRoughness: 0.14,
    envMapIntensity: 0.9,
    side: THREE.DoubleSide,
  });
  hull.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.052, 0.040, 0.026);`,
      )
      .replace(
        "#include <metalnessmap_fragment>",
        `#include <metalnessmap_fragment>
         if (!gl_FrontFacing) metalnessFactor = 0.0;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
         if (!gl_FrontFacing) roughnessFactor = 0.85;`,
      );
  };
  materials.hull = hull;

  materials.porcelain = new THREE.MeshPhysicalMaterial({
    color: PAL.porcelain,
    metalness: 0,
    roughness: 0.33,
    clearcoat: 0.9,
    clearcoatRoughness: 0.14,
    envMapIntensity: 0.9,
  });

  function brass(roughness, color) {
    return new THREE.MeshStandardMaterial({
      color,
      metalness: 1,
      roughness,
      envMapIntensity: 1.1,
    });
  }
  materials.brass = brass(0.17, PAL.brass);
  materials.brassSatin = brass(0.3, PAL.brass);
  materials.brassDark = materials.brass; // LOD v4 材质共享：铆钉 1px，深黄铜与黄铜不可分辨，省 1 draw call

  materials.glass = new THREE.MeshPhysicalMaterial({
    color: 0xeaf4f0,
    metalness: 0,
    roughness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    ior: 1.52,
    transparent: true,
    opacity: 0.13,
    envMapIntensity: 1.5,
    depthWrite: false,
    // LOD v4: FrontSide — DoubleSide 透明材质会被 three 分前后两遍绘制（+1 draw/+492 面）；相机只看玻璃外表面
    side: THREE.FrontSide,
  });

  function leather(repeat, quilted) {
    const material = new THREE.MeshPhysicalMaterial({
      color: PAL.leather,
      metalness: 0,
      roughness: 0.52,
      sheen: 0.5,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0xfff6e0),
      clearcoat: 0.12,
      clearcoatRoughness: 0.4,
      envMapIntensity: 0.55,
    });
    if (quilted) {
      const normalMap = quiltTexture.clone();
      normalMap.repeat.set(repeat, repeat);
      normalMap.needsUpdate = true;
      ownedTextures.push(normalMap);
      material.normalMap = normalMap;
      material.normalScale = new THREE.Vector2(0.55, 0.55);
    }
    return material;
  }
  materials.leatherQ = leather(1.4, true); // 头枕/扶手共用同一皮革材质（合并 draw call）

  materials.wood = new THREE.MeshStandardMaterial({
    map: woodTexture,
    metalness: 0,
    roughness: 0.42,
    envMapIntensity: 0.6,
  });

  materials.lampCore = new THREE.MeshBasicMaterial({
    color: PAL.lamp,
    toneMapped: false,
  });
  materials.lampGlass = new THREE.MeshPhysicalMaterial({
    color: PAL.lamp,
    emissive: PAL.lamp,
    emissiveIntensity: 1.15,
    roughness: 0.18,
    metalness: 0,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });


  materials.gauge = new THREE.MeshBasicMaterial({ map: gaugeFace });

  return { materials, textures: ownedTextures };
}
