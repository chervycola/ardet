// ═══════════════════════════════════════
// АВТОБЕГАЛКА · ТРЕКИ — какой файл за каким местом (weave/AUTORUN_2027-01-01.md). Слово автора 01.01.2027: «чтобы я накидывал музыку, пока ты проходишь».
//   Мест тринадцать, в порядке дороги: заставка, городок, девять колец, край, брейнрот — те же имена, что у файлов игры (src/audio/ardet-tracks.js TRACKS, ORDER_3D): примерил — и файл ложится в assets/music под этим именем.
//   Бросил один — он за местом, где странник сейчас. Бросил на строку — за ней. Бросил пачку — сперва по именам (axial.mp3, 08 neon.wav), остальные по порядку от нынешнего места к краю.
//   Файлы живут в браузере автора (IndexedDB) и переживают перезагрузку; наружу не уходит ничего.
//   Что браузер не читает сам: AIFF. Это тот же несжатый звук, что и WAV, только записан другим концом, — переписываем заголовок и порядок байтов.
// Чистое — наверху, без страницы (test/autorun.mjs); хранилище — внизу.
// ═══════════════════════════════════════
import { EPOCHS } from '../src/content/world_weave.js';

// места: id — имя файла игры, name — как зовётся в описи, ring — кольцо (0 — городок, 10 — край за огнём)
const RINGS = Array.from({ length: 9 }, (_, k) => EPOCHS[k + 1]);
export const PLACES = [
  { id: 'title', name: 'заставка', ring: 0 }, { id: 'townlet', name: 'городок', ring: 0 },
  ...RINGS.map((e, k) => ({ id: e.id, name: e.name, ring: k + 1 })),
  { id: 'edge', name: 'край', ring: 10 }, { id: 'brainrot', name: 'брейнрот', ring: 10 },
];
export const placeNo = id => PLACES.findIndex(p => p.id === id);
export const SIDES = [['south', 'юг'], ['east', 'восток'], ['north', 'север'], ['west', 'запад'], ['plain', 'равнина']];
export const sideName = s => (SIDES.find(q => q[0] === s) || ['', ''])[1];

// похож ли файл на звук: по имени или по типу. Картинку, брошенную мимо, треком не считаем
export const SOUND = /\.(mp3|wav|wave|m4a|m4b|aac|flac|ogg|oga|opus|aif|aiff|aifc|weba|webm|mp4|caf)$/i;
export const isSound = f => !!f && (SOUND.test(f.name || '') || /^audio\//.test(f.type || ''));
// имя места в имени файла: как у файлов игры (axial.mp3, two hearths.wav), как в описи («неон», «пар и тени») или номером кольца («кольцо 3», «ring 8»). Голое число — не место, а порядок
const words = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').replace(/([0-9]+)/g, ' $1 ').trim().split(/\s+/), glued = p => [p.id, words(p.name).join('')];
const COMMON = new Set(['now', 'edge', 'сейчас', 'край']);   // обычные слова: за имя места — только когда кроме них ничего нет
export function placeIn(name) {
  const L = words(String(name || '').replace(/\.[a-z0-9]{1,5}$/i, '')), all = L.join(''), whole = PLACES.find(p => glued(p).includes(all)); if (whole) return whole.id;
  const k = L.findIndex(w => w === 'кольцо' || w === 'ring'), no = k < 0 ? 0 : [L[k + 1], L[k - 1]].map(Number).find(n => n >= 1 && n <= 9); if (no) return PLACES[no + 1].id;
  const runs = new Set(); for (let i = 0; i < L.length; i++) for (let j = i + 1; j <= Math.min(L.length, i + 4); j++) runs.add(L.slice(i, j).join(''));
  const hit = PLACES.filter(p => glued(p).some(s => !COMMON.has(s) && runs.has(s))); return hit.length === 1 ? hit[0].id : null;
}
const order = new Intl.Collator('ru', { numeric: true, sensitivity: 'base' });
// кому какой файл. files — [{ name, type }…], here — место странника, row — строка описи, на которую бросили (или null), busy(id) — лежит ли там уже брошенный. Отдаёт { set: [[id, файл], …], odd: [не звук, …], left: [не легли, …] }.
// Безымянные ложатся подряд от нынешнего места к краю; дошли до края — дальше только на свободные места: чужое молча не затирают
export function deal(files, here, row = null, busy = () => false) {
  const L = [...files].filter(isSound), odd = [...files].filter(f => !isSound(f)), set = [], from = placeNo(row || here) < 0 ? 1 : placeNo(row || here);
  if (L.length === 1) return { set: [[PLACES[from].id, L[0]]], odd, left: [] };
  const taken = new Set(), rest = []; for (const f of L) { const id = placeIn(f.name); if (id && !taken.has(id)) { taken.add(id); set.push([id, f]); } else rest.push(f); }
  rest.sort((a, b) => order.compare(a.name || '', b.name || ''));
  for (let k = from; k < from + PLACES.length && rest.length; k++) { const p = PLACES[k % PLACES.length]; if (taken.has(p.id) || (k >= PLACES.length && busy(p.id))) continue; taken.add(p.id); set.push([p.id, rest.shift()]); }
  return { set: set.sort((a, b) => placeNo(a[0]) - placeNo(b[0])), odd, left: rest };
}
// текст для папки: что под каким именем положить в assets/music. Не mp3 — имя с его же хвостом: игра просит mp3
export function listText(names) {
  const L = PLACES.filter(p => names[p.id]).map(p => `${p.id}.mp3 ← ${names[p.id]}${/\.mp3$/i.test(names[p.id]) ? '' : '  (перевести в mp3)'}`);
  return L.length ? 'assets/music\n' + L.join('\n') : '';
}
// сколько прошло и осталось: 65 → «1:05»
export const clockOf = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// ── AIFF → WAV ── buf — ArrayBuffer файла; не AIFF или сжатый — null
export function aiffToWav(buf) {
  const v = new DataView(buf), u = new Uint8Array(buf), id = o => String.fromCharCode(u[o], u[o + 1], u[o + 2], u[o + 3]); if (buf.byteLength < 54 || id(0) !== 'FORM' || !/^AIF[FC]$/.test(id(8))) return null;
  let ch = 0, frames = 0, bits = 0, rate = 0, little = false, float = false, data = -1, size = 0;
  for (let o = 12; o + 8 <= buf.byteLength;) {
    const k = id(o), n = v.getUint32(o + 4), at = o + 8;
    if (k === 'COMM') { ch = v.getUint16(at); frames = v.getUint32(at + 2); bits = v.getUint16(at + 6); const e = v.getUint16(at + 8) & 0x7fff, hi = v.getUint32(at + 10), lo = v.getUint32(at + 14); rate = Math.round((hi + lo / 4294967296) * 2 ** (e - 16383 - 31));       // частота — восьмьюдесятью битами
      if (id(8) === 'AIFC') { const c = id(at + 18); if (c === 'sowt') little = true; else if (/^fl(32|64)$/i.test(c)) float = true; else if (!/^(NONE|twos|in24|in32)$/.test(c)) return null; } }
    else if (k === 'SSND') { data = at + 8 + v.getUint32(at); size = n - 8; }
    o = at + n + (n & 1);
  }
  const B = Math.ceil(bits / 8); if (!ch || !rate || data < 0 || ![1, 2, 3, 4, 8].includes(B)) return null;
  const len = Math.min(size, frames * ch * B, buf.byteLength - data), out = new Uint8Array(44 + len), w = new DataView(out.buffer), put = (o, s) => { for (let i = 0; i < s.length; i++) out[o + i] = s.charCodeAt(i); };
  put(0, 'RIFF'); w.setUint32(4, 36 + len, true); put(8, 'WAVEfmt '); w.setUint32(16, 16, true); w.setUint16(20, float ? 3 : 1, true); w.setUint16(22, ch, true); w.setUint32(24, rate, true); w.setUint32(28, rate * ch * B, true); w.setUint16(32, ch * B, true); w.setUint16(34, B * 8, true); put(36, 'data'); w.setUint32(40, len, true);
  if (little) out.set(u.subarray(data, data + len), 44); else if (B === 1) for (let i = 0; i < len; i++) out[44 + i] = u[data + i] + 128; else for (let i = 0; i + B <= len; i += B) for (let k = 0; k < B; k++) out[44 + i + k] = u[data + i + B - 1 - k];
  return out.buffer;
}

// ═══ ХРАНИЛИЩЕ ═══ файлы автора в его браузере. Не даёт — живут до закрытия вкладки, и об этом говорит строка (autoui.js)
const BASE = 'ardet-auto', SHELF = 'tracks';
export function makeShelf(idb = typeof indexedDB !== 'undefined' ? indexedDB : null) {
  let db = null; const ask = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const open = async () => { if (db) return db; if (!idb) throw new Error('хранилища нет'); const r = idb.open(BASE, 1); r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(SHELF)) r.result.createObjectStore(SHELF, { keyPath: 'id' }); }; db = await ask(r); db.onversionchange = () => { db.close(); db = null; }; return db; };
  const shelf = async mode => (await open()).transaction(SHELF, mode).objectStore(SHELF);
  return {
    async all() { const L = await ask((await shelf('readonly')).getAll()); return L.filter(q => q && placeNo(q.id) >= 0 && q.file); },
    async put(id, name, file) { await ask((await shelf('readwrite')).put({ id, name, file })); },
    async drop(id) { await ask((await shelf('readwrite')).delete(id)); },
  };
}
