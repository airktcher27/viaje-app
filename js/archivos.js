// Archivos de los documentos (fotos y PDF).
// · En el dispositivo: IndexedDB aparte ("viaje-archivos"), para tenerlos sin internet.
// · En GitHub: cada archivo va cifrado (AES-GCM con la misma clave de la sincronización) en
//   archivos/<id>.enc del repo privado de datos. El documento con los datos solo guarda la lista.
import { b64encode, b64decode } from "./comun/crypto.js";

const BD = "viaje-archivos";
const abrir = () => new Promise((res, rej) => {
  const req = indexedDB.open(BD, 1);
  req.onupgradeneeded = () => {
    req.result.createObjectStore("blobs");
    req.result.createObjectStore("estado");
  };
  req.onsuccess = () => res(req.result);
  req.onerror = () => rej(req.error);
});
let bd = null;
const db = async () => (bd ||= await abrir());
const pedir = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function tx(tienda, modo, fn) {
  const t = (await db()).transaction(tienda, modo);
  const out = await fn(t.objectStore(tienda));
  await new Promise((res, rej) => { t.oncomplete = res; t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); });
  return out;
}

export const guardarLocal = (id, blob) => tx("blobs", "readwrite", (s) => s.put(blob, id));
export const leerLocal = (id) => tx("blobs", "readonly", (s) => pedir(s.get(id)));
export const idsLocales = () => tx("blobs", "readonly", (s) => pedir(s.getAllKeys()));
export const borrarLocal = (id) => tx("blobs", "readwrite", (s) => s.delete(id));
const leerEstado = (id) => tx("estado", "readonly", (s) => pedir(s.get(id)));
const ponerEstado = (id, v) => tx("estado", "readwrite", (s) => (v == null ? s.delete(id) : s.put(v, id)));
const todosLosEstados = async () => {
  const claves = await tx("estado", "readonly", (s) => pedir(s.getAllKeys()));
  const vals = await tx("estado", "readonly", (s) => pedir(s.getAll()));
  return new Map(claves.map((k, i) => [k, vals[i]]));
};

// Se llama al borrar un documento: el archivo se quita de aquí y, en la próxima sincronización, de GitHub.
export async function marcarParaBorrar(id) {
  await borrarLocal(id);
  await ponerEstado(id, { borrar: true });
}

// ---------- fotos: se reducen para que pesen poco pero se lean bien ----------
export async function prepararImagen(archivo, { lado = 2400, calidad = 0.86 } = {}) {
  if (!/^image\/(jpeg|png|webp)$/.test(archivo.type)) return archivo;
  const bmp = await createImageBitmap(archivo).catch(() => null);
  if (!bmp) return archivo;
  const escala = Math.min(1, lado / Math.max(bmp.width, bmp.height));
  if (escala === 1 && archivo.size < 900 * 1024) return archivo;
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * escala);
  c.height = Math.round(bmp.height * escala);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", calidad));
  return blob && blob.size < archivo.size ? blob : archivo;
}

// ---------- GitHub ----------
function cliente(cfg) {
  const base = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/archivos`;
  const headers = { Authorization: `Bearer ${cfg.token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
  const url = (id) => `${base}/${encodeURIComponent(id)}.enc`;
  const ok = async (r) => {
    if (r.ok) return r;
    throw new Error(r.status === 401 ? "Token inválido o vencido." : `GitHub respondió ${r.status}.`);
  };
  return {
    async sha(id) {
      const r = await fetch(`${url(id)}?ref=${encodeURIComponent(cfg.branch || "main")}&_=${Date.now()}`, { headers, cache: "no-store" });
      if (r.status === 404) return null;
      return (await (await ok(r)).json()).sha;
    },
    async bajar(id) {
      const r = await fetch(`${url(id)}?ref=${encodeURIComponent(cfg.branch || "main")}&_=${Date.now()}`, {
        headers: { ...headers, Accept: "application/vnd.github.raw+json" }, cache: "no-store",
      });
      if (r.status === 404) return null;
      return (await ok(r)).text();
    },
    async subir(id, texto, nombre) {
      const body = { message: `Archivo: ${nombre || id}`, content: btoa(texto), branch: cfg.branch || "main" };
      const sha = await this.sha(id);
      if (sha) body.sha = sha;
      await ok(await fetch(url(id), { method: "PUT", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify(body) }));
    },
    async borrar(id) {
      const sha = await this.sha(id);
      if (!sha) return;
      await ok(await fetch(url(id), {
        method: "DELETE", headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ message: `Borrar archivo ${id}`, sha, branch: cfg.branch || "main" }),
      }));
    },
  };
}

async function cifrar(clave, blob) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const datos = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, clave.key, await blob.arrayBuffer()));
  return JSON.stringify({ v: 1, salt: clave.salt, iter: clave.iter, iv: b64encode(iv), mime: blob.type || "application/octet-stream", data: b64encode(datos) });
}
async function descifrar(clave, texto) {
  const f = JSON.parse(texto);
  if (f.salt !== clave.salt) throw new Error("El archivo se cifró con otra contraseña.");
  const plano = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64decode(f.iv) }, clave.key, b64decode(f.data));
  return new Blob([plano], { type: f.mime });
}

let enCurso = null;
// Sube lo nuevo, baja lo que falta en este dispositivo y borra lo que se quitó.
// archivos: la lista de archivos vivos (del documento). Devuelve un resumen.
export function sincronizarArchivos({ archivos, store, cfg, alProgreso = () => {} }) {
  if (enCurso) return enCurso;
  enCurso = (async () => {
    const r = { subidos: 0, bajados: 0, borrados: 0, errores: [] };
    const clave = await store.getMeta("syncKey");
    if (!cfg?.token || !clave) return r;
    const gh = cliente(cfg);
    const vivos = new Map(archivos.map((a) => [a.id, a]));
    const estados = await todosLosEstados();
    const locales = new Set(await idsLocales());
    const total = archivos.length;
    let hechos = 0;

    // 1. Borrados pendientes (aquí) y archivos que otro dispositivo borró.
    for (const [id, est] of estados) {
      if (!est?.borrar || vivos.has(id)) continue;
      try { await gh.borrar(id); await ponerEstado(id, null); r.borrados++; } catch (e) { r.errores.push(e.message); }
    }
    for (const id of locales) if (!vivos.has(id)) { await borrarLocal(id); await ponerEstado(id, null); }

    // 2. Subir los que se crearon aquí; bajar los que faltan.
    for (const a of archivos) {
      try {
        const est = estados.get(a.id);
        if (locales.has(a.id) && !est?.subido) {
          alProgreso(`Subiendo ${a.nombre || "archivo"}…`, hechos, total);
          await gh.subir(a.id, await cifrar(clave, await leerLocal(a.id)), a.nombre);
          await ponerEstado(a.id, { subido: true });
          r.subidos++;
        } else if (!locales.has(a.id)) {
          alProgreso(`Bajando ${a.nombre || "archivo"}…`, hechos, total);
          const texto = await gh.bajar(a.id);
          if (texto) {
            await guardarLocal(a.id, await descifrar(clave, texto));
            await ponerEstado(a.id, { subido: true });
            r.bajados++;
          }
        }
      } catch (e) {
        r.errores.push(`${a.nombre || a.id}: ${e.message}`);
      }
      hechos++;
    }
    alProgreso("", total, total);
    return r;
  })().finally(() => { enCurso = null; });
  return enCurso;
}

export async function resumenLocal(archivos) {
  const locales = new Set(await idsLocales());
  const faltan = archivos.filter((a) => !locales.has(a.id));
  const estados = await todosLosEstados();
  const sinSubir = archivos.filter((a) => locales.has(a.id) && !estados.get(a.id)?.subido);
  return { faltan: faltan.length, sinSubir: sinSubir.length, bytes: archivos.reduce((s, a) => s + (a.bytes || 0), 0) };
}
