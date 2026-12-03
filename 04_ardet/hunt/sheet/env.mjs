// Заглушки браузера для node: стенд рисует настоящими рисунками игры без браузера.
// Холст — растровый (raster.mjs): fillRect, пути, drawImage, get/putImageData; текста и градиентов нет.
import { makeCanvas } from './raster.mjs';

const noop = () => {};
const storage = new Map();
globalThis.localStorage = { getItem: k => storage.has(k) ? storage.get(k) : null, setItem: (k, v) => storage.set(k, String(v)), removeItem: k => storage.delete(k), clear: () => storage.clear() };
globalThis.window = { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, addEventListener: noop, removeEventListener: noop, visualViewport: null, matchMedia: () => ({ matches: false, addEventListener: noop }) };
const el = () => ({ style: {}, classList: { add: noop, remove: noop, contains: () => false, toggle: noop }, appendChild: noop, removeChild: noop, addEventListener: noop, setAttribute: noop, remove: noop, focus: noop, getContext: () => null, set innerHTML(v) {}, get innerHTML() { return ''; }, set textContent(v) {}, querySelector: () => el(), querySelectorAll: () => [] });
globalThis.document = { getElementById: () => el(), createElement: t => t === 'canvas' ? makeCanvas() : el(), addEventListener: noop, querySelectorAll: () => [], querySelector: () => el(), title: 'x', body: el(), head: el() };
globalThis.requestAnimationFrame = noop;
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = noop;
globalThis.OffscreenCanvas = function (w, h) { return makeCanvas(w, h); };

export const SRC = new URL('../../src/', import.meta.url);
export const imp = p => import(new URL(p, SRC));
