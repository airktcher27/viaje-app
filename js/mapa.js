// Mapa dentro de la app (MapLibre + OpenFreeMap, datos de OpenStreetMap) y zonas guardadas para verlo sin internet.
//
// OpenFreeMap permite guardar zonas para usarlas sin conexión si cada descarga la pide la persona,
// tiene como mucho 3.000 teselas y 50 MB y usa hasta 4 conexiones a la vez. Este módulo respeta esos topes.
// Lo descargado queda en la caché "viaje-mapas", y el service worker (sw.js) lo sirve primero.
import { TIPOS_LUGAR } from "./nucleo.js";

export const ESTILO = "https://tiles.openfreemap.org/styles/liberty";
export const CACHE_MAPAS = "viaje-mapas";
const MAX_TESELAS = 2900;
const MAX_BYTES = 48 * 1024 * 1024;
const PARALELO = 4;
// Las descargas llevan esta marca en la dirección; el service worker las deja pasar a la red.
const MARCA = "viaje_guardar=1";

let cargando = null;
export function cargarMapLibre() {
  if (window.maplibregl) return Promise.resolve(window.maplibregl);
  cargando ||= new Promise((resolver, fallar) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = new URL("./vendor/maplibre-gl.css", import.meta.url).href;
    document.head.append(css);
    const s = document.createElement("script");
    s.src = new URL("./vendor/maplibre-gl.js", import.meta.url).href;
    s.onload = () => resolver(window.maplibregl);
    s.onerror = () => { cargando = null; fallar(new Error("No pude cargar el mapa.")); };
    document.head.append(s);
  });
  return cargando;
}

// ---------- el mapa ----------
let mapa = null;
let marcadores = [];
export async function pintarMapa(contenedor, lugares, { alTocar = () => {} } = {}) {
  const lib = await cargarMapLibre();
  const conCoord = lugares.filter((l) => l.lat != null);
  if (mapa && mapa.getContainer() !== contenedor) { mapa.remove(); mapa = null; }
  if (!mapa) {
    mapa = new lib.Map({
      container: contenedor,
      style: ESTILO,
      center: conCoord[0] ? [conCoord[0].lon, conCoord[0].lat] : [-74.08, 4.6],
      zoom: 5,
      attributionControl: { compact: true },
      cooperativeGestures: false,
    });
    mapa.addControl(new lib.NavigationControl({ showCompass: false }), "top-right");
    mapa.addControl(new lib.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true }), "top-right");
    mapa.on("error", () => {}); // sin internet, las teselas que faltan solo quedan en blanco
  }
  for (const m of marcadores) m.remove();
  marcadores = conCoord.map((l) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = `marcador tipo-${l.tipo || "otro"}`;
    const ico = document.createElement("span");
    ico.textContent = TIPOS_LUGAR[l.tipo]?.icono || "📍";
    el.append(ico);
    el.title = l.nombre;
    el.addEventListener("click", (e) => { e.stopPropagation(); alTocar(l); });
    return new lib.Marker({ element: el }).setLngLat([l.lon, l.lat]).addTo(mapa);
  });
  if (conCoord.length > 1) {
    const b = new lib.LngLatBounds();
    for (const l of conCoord) b.extend([l.lon, l.lat]);
    mapa.fitBounds(b, { padding: 40, maxZoom: 13, animate: false });
  } else if (conCoord.length === 1) mapa.jumpTo({ center: [conCoord[0].lon, conCoord[0].lat], zoom: 13 });
  return mapa;
}
export function irA(l) {
  if (mapa && l.lat != null) mapa.flyTo({ center: [l.lon, l.lat], zoom: 15 });
}
export function quitarMapa() {
  if (mapa) { mapa.remove(); mapa = null; marcadores = []; }
}

// ---------- teselas ----------
const lon2x = (lon, z) => Math.floor(((lon + 180) / 360) * 2 ** z);
const lat2y = (lat, z) => {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
};
function rango(caja, z) {
  const max = 2 ** z - 1;
  const x0 = Math.max(0, lon2x(caja.oeste, z)), x1 = Math.min(max, lon2x(caja.este, z));
  const y0 = Math.max(0, lat2y(caja.norte, z)), y1 = Math.min(max, lat2y(caja.sur, z));
  const out = [];
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push(`${z}/${x}/${y}`);
  return out;
}
const cajaAlrededor = (l, km) => {
  const dLat = km / 111;
  const dLon = km / (111 * Math.max(0.2, Math.cos((l.lat * Math.PI) / 180)));
  return { norte: l.lat + dLat, sur: l.lat - dLat, este: l.lon + dLon, oeste: l.lon - dLon };
};

// Qué teselas guardar: la región completa en zoom bajo y, alrededor de cada lugar, el detalle de calles.
export function planTeselas(lugares, { kmCiudad = 12, kmCalle = 2.5, zMax = 14 } = {}) {
  const pts = lugares.filter((l) => l.lat != null);
  if (!pts.length) return [];
  const caja = {
    norte: Math.max(...pts.map((l) => l.lat)) + 0.5, sur: Math.min(...pts.map((l) => l.lat)) - 0.5,
    este: Math.max(...pts.map((l) => l.lon)) + 0.5, oeste: Math.min(...pts.map((l) => l.lon)) - 0.5,
  };
  const set = new Set();
  for (let z = 0; z <= 8; z++) for (const t of rango(caja, z)) set.add(t);
  for (const l of pts) {
    for (let z = 9; z <= 12; z++) for (const t of rango(cajaAlrededor(l, kmCiudad), z)) set.add(t);
    for (let z = 13; z <= zMax; z++) for (const t of rango(cajaAlrededor(l, kmCalle), z)) set.add(t);
  }
  return [...set];
}

// Ajusta el radio hasta que quepa en el tope de OpenFreeMap.
export function planAjustado(lugares) {
  let km = { kmCiudad: 12, kmCalle: 2.5 };
  let plan = planTeselas(lugares, km);
  while (plan.length > MAX_TESELAS && km.kmCalle > 0.6) {
    km = { kmCiudad: km.kmCiudad * 0.8, kmCalle: km.kmCalle * 0.8 };
    plan = planTeselas(lugares, km);
  }
  return { plan: plan.slice(0, MAX_TESELAS), recortado: plan.length > MAX_TESELAS, ...km };
}

const conMarca = (u) => u + (u.includes("?") ? "&" : "?") + MARCA;

// Descarga y guarda. alProgreso(hechas, total, bytes). Devuelve { teselas, bytes, errores }.
export async function guardarZona(lugares, { alProgreso = () => {}, cancelado = () => false } = {}) {
  const cache = await caches.open(CACHE_MAPAS);
  let bytes = 0;
  const traerYGuardar = async (url) => {
    const r = await fetch(conMarca(url), { cache: "no-store" });
    if (!r.ok) throw new Error(String(r.status));
    const blob = await r.blob();
    bytes += blob.size;
    await cache.put(url, new Response(blob, { headers: { "Content-Type": r.headers.get("Content-Type") || "application/octet-stream" } }));
    return blob;
  };

  // 1. Estilo, fuentes de datos (TileJSON), letras e íconos.
  const estilo = JSON.parse(await (await traerYGuardar(ESTILO)).text());
  const fuentes = [];
  for (const s of Object.values(estilo.sources || {})) {
    if (s.type !== "vector" && s.type !== "raster") continue;
    let tiles = s.tiles, maxzoom = s.maxzoom ?? 14;
    if (s.url) {
      const tj = JSON.parse(await (await traerYGuardar(s.url)).text());
      tiles = tj.tiles;
      maxzoom = tj.maxzoom ?? maxzoom;
    }
    if (tiles?.[0]) fuentes.push({ plantilla: tiles[0], maxzoom });
  }
  const extra = [];
  if (estilo.glyphs) {
    const pilas = new Set();
    for (const capa of estilo.layers || []) {
      const f = capa.layout?.["text-font"];
      if (Array.isArray(f) && f.every((x) => typeof x === "string")) pilas.add(f.join(","));
    }
    for (const p of pilas) for (const r of ["0-255", "256-511", "8192-8447"]) {
      extra.push(estilo.glyphs.replace("{fontstack}", encodeURIComponent(p)).replace("{range}", r));
    }
  }
  const sprites = Array.isArray(estilo.sprite) ? estilo.sprite.map((s) => s.url) : estilo.sprite ? [estilo.sprite] : [];
  for (const s of sprites) for (const suf of [".json", ".png", "@2x.json", "@2x.png"]) extra.push(s + suf);

  // 2. Teselas.
  const { plan } = planAjustado(lugares);
  const urls = [...extra];
  for (const f of fuentes) {
    for (const t of plan) {
      const [z, x, y] = t.split("/");
      if (Number(z) > f.maxzoom) continue;
      urls.push(f.plantilla.replace("{z}", z).replace("{x}", x).replace("{y}", y));
    }
  }
  const total = Math.min(urls.length, MAX_TESELAS + extra.length);
  let hechas = 0;
  const errores = [];
  let i = 0;
  const trabajador = async () => {
    while (i < total && !cancelado() && bytes < MAX_BYTES) {
      const url = urls[i++];
      if (await cache.match(url)) { hechas++; continue; }
      try { await traerYGuardar(url); } catch (e) { errores.push(e.message); }
      hechas++;
      if (hechas % 10 === 0 || hechas === total) alProgreso(hechas, total, bytes);
    }
  };
  await Promise.all(Array.from({ length: PARALELO }, trabajador));
  await cache.put("https://tiles.openfreemap.org/__viaje_zona", new Response(String(Date.now())));
  alProgreso(hechas, total, bytes);
  return { teselas: hechas, bytes, errores: errores.length, total };
}

export async function borrarZonas() {
  await caches.delete(CACHE_MAPAS);
}
export async function resumenZonas() {
  try {
    if (!(await caches.has(CACHE_MAPAS))) return { teselas: 0 };
    const c = await caches.open(CACHE_MAPAS);
    return { teselas: (await c.keys()).length, guardada: !!(await c.match("https://tiles.openfreemap.org/__viaje_zona")) };
  } catch {
    return { teselas: 0 };
  }
}
