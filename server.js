const http = require("http");
const https = require("https");
const fs = require("fs");
const os = require("os");
const path = require("path");

const PORT = 5173;
const HTTPS_PORT = 5174;
const PFX_PASSPHRASE = "christmas-tree-local";
const ROOT = __dirname;
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".bmp": "image/bmp",
  ".wasm": "application/wasm",
  ".task": "application/octet-stream",
  ".tgz": "application/gzip",
};
const IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp"]);

/** 扫描根目录里的图片，作为「自动上树」的照片列表 */
function scanRootPhotos() {
  const out = [];
  let names = [];
  try { names = fs.readdirSync(ROOT); } catch (e) { console.error("扫描目录失败", e); return out; }
  for (const name of names) {
    const ext = path.extname(name).toLowerCase();
    if (!IMAGE_EXT.has(ext)) continue;
    const abs = path.join(ROOT, name);
    try {
      const st = fs.statSync(abs);
      if (!st.isFile()) continue;
      const base = name.replace(/\.[^.]+$/, "");
      // 哈希风格的长文件名不适合做相框标题，换成简短 label
      const title = /^[0-9a-f]{16,}$/i.test(base) ? "" : base;
      out.push({
        name: title,
        url: "/" + encodeURIComponent(name),   // 中文文件名安全编码
        mtime: st.mtimeMs,
      });
    } catch (e) { /* 跳过无法读取的文件 */ }
  }
  // 按修改时间排序，先放的图在前面，顺序稳定
  out.sort((a, b) => a.mtime - b.mtime);
  return out;
}

const handler = (req, res) => {
  // 统一解码 URL（支持中文文件名），去掉查询串
  let urlPath;
  try { urlPath = decodeURIComponent((req.url || "/").split("?")[0]); }
  catch (e) { urlPath = req.url || "/"; }
  if (urlPath === "/") urlPath = "/index.html";

  // API：列出根目录图片
  if (urlPath === "/api/photos") {
    const body = JSON.stringify({ photos: scanRootPhotos() });
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(body);
    return;
  }

  // 静态文件：限制在根目录内，防止路径穿越
  const fp = path.resolve(ROOT, "." + urlPath);
  if (fp !== ROOT && !fp.startsWith(ROOT + path.sep)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("403 Forbidden");
    return;
  }
  const ext = path.extname(fp).toLowerCase();
  const ctype = MIME[ext] || "application/octet-stream";
  fs.readFile(fp, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("404 Not Found");
      return;
    }
    res.writeHead(200, { "Content-Type": ctype });
    res.end(data);
  });
};

/** 本机局域网 IPv4 地址（手机同 WiFi 访问用） */
function lanAddresses() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const it of list || []) {
      if (it.family === "IPv4" && !it.internal) out.push(it.address);
    }
  }
  return out;
}

const server = http.createServer(handler);

server.listen(PORT, "0.0.0.0", () => {
  console.log(`✅ Server running at http://127.0.0.1:${PORT}`);
  for (const ip of lanAddresses()) {
    console.log(`📱 手机访问（同一 WiFi）: http://${ip}:${PORT}`);
  }
  const n = scanRootPhotos().length;
  console.log(`🖼️  根目录检测到 ${n} 张图片，将自动挂到树上`);

  // HTTPS：手机浏览器只在安全上下文（https 或 localhost）开放摄像头，
  // 因此局域网手机要用手势功能必须走这里（自签名证书，浏览器信任一次即可）
  const pfx = path.join(ROOT, "certs", "server.pfx");
  if (fs.existsSync(pfx)) {
    try {
      const opts = { pfx: fs.readFileSync(pfx), passphrase: PFX_PASSPHRASE };
      https.createServer(opts, handler).listen(HTTPS_PORT, "0.0.0.0", () => {
        console.log(`🔒 HTTPS running at https://127.0.0.1:${HTTPS_PORT}`);
        for (const ip of lanAddresses()) {
          console.log(`📱 手机手势版（推荐）: https://${ip}:${HTTPS_PORT}`);
        }
        console.log("   （自签名证书：浏览器提示不安全时选「高级 → 继续访问」）");
      });
    } catch (e) {
      console.error("⚠️ HTTPS 启动失败:", e.message);
    }
  } else {
    console.log("ℹ️ 未找到 certs/server.pfx，跳过 HTTPS（手机摄像头手势将不可用）");
  }
});
