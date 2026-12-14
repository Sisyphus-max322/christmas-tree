// ============================================================
// perf.js — 设备性能档位（低端设备自动降档，保证流畅优先）
// index.html 的内联脚本会在首帧前算好 __XMAS_LOW_POWER__；
// 这里兜底重算一次，并导出给 main.js / app.js 使用。
// ============================================================
function detect() {
  if (typeof window.__XMAS_LOW_POWER__ === "boolean") return window.__XMAS_LOW_POWER__;
  const ua = navigator.userAgent;
  const touch = ("ontouchstart" in window) || navigator.maxTouchPoints > 0;
  const mobile = /Android|iPhone|iPad|iPod|Mobile|Mobi/i.test(ua);
  const small = Math.min(screen.width, screen.height) < 820;
  const weak = (navigator.hardwareConcurrency || 8) <= 4;
  return (mobile && (small || weak)) || (touch && weak && small);
}

export const isLowPower = detect();
if (isLowPower) document.documentElement.classList.add("low-power");

// 手势模型检测的最小间隔（ms）：低端机降频到 ~14fps，把 CPU 让给渲染
export const DETECT_MIN_INTERVAL = isLowPower ? 70 : 33;
