/**
 * build-skins.js — skins-3d.bundle.js 可复现构建
 * 用法:
 *   npm run build:skins          重建 bundle
 *   node build-skins.js --check  内存构建并与现有 bundle 逐字节比对（不写文件）
 * 依赖版本在 package.json / package-lock.json 锁定（three + esbuild），
 * pet.html 运行路径只加载 bundle，改 skins-3d.js / submarine/*.js 后必须重建。
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const esbuild = require("esbuild");

const outfile = path.join(__dirname, "skins-3d.bundle.js");
const check = process.argv.includes("--check");

const result = esbuild.buildSync({
  entryPoints: [path.join(__dirname, "skins-3d.js")],
  bundle: true,
  minify: true,
  format: "iife",
  platform: "browser",
  target: ["es2020"],
  outfile,
  write: !check,
  logLevel: "info",
});

const bytes = check
  ? Buffer.from(result.outputFiles[0].contents)
  : fs.readFileSync(outfile);
const sha = crypto.createHash("sha256").update(bytes).digest("hex");
console.log(`skins-3d.bundle.js ${bytes.length} bytes sha256=${sha}`);

if (check) {
  const existing = fs.readFileSync(outfile);
  if (!existing.equals(bytes)) {
    console.error("CHECK FAILED: 现有 bundle 与源码构建不一致，请运行 npm run build:skins");
    process.exit(1);
  }
  console.log("CHECK OK: bundle 与源码逐字节一致（可复现）");
}
