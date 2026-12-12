// Viaje · revisor de avisos. Lo corre GitHub Actions cada 15 minutos.
//
// 1. Baja tus datos cifrados de viaje-datos y los descifra con la contraseña (secreto VIAJE_CLAVE).
// 2. Mira qué viene en el plan y manda los avisos que tocan por ntfy:
//    vuelos, buses y trenes: 1 día y 3 horas antes · tours y demás con hora: 1 hora antes
//    (y la noche anterior, a las 8 p. m., si empiezan antes de las 9 a. m.) · el día que sales de un hotel: a las 7 a. m.
// 3. Guarda cuáles avisos ya mandó (cifrado, en viaje-datos) para no repetirlos.
//
// Este repositorio es público: el registro de cada ejecución lo puede ver cualquiera, así que aquí
// nunca se imprime nada del viaje; solo cuántos avisos se mandaron.
import { createGithub } from "../js/comun/github.js";
import { runSync, CAP_GZ } from "../js/comun/sync.js";
import { pathToFileURL } from "node:url";
import { instanteLocal, zonaDe } from "../js/zonas.js";

export const VERSION = "0.2.1";
const VENTANA_MS = 50 * 60 * 1000; // un aviso que se pasó por más de esto (p. ej. GitHub se retrasó mucho) ya no se manda
const H = 3600 * 1000;

export function memoria() {
  const registros = new Map();
  const meta = new Map();
  return {
    async getAllRecords() { return [...registros.values()].map((r) => ({ ...r })); },
    async putRecords(lista) { for (const r of lista) registros.set(`${r.col}/${r.id}`, { ...r }); },
    async getMeta(k) { return meta.get(k); },
    async setMeta(k, v) { meta.set(k, v); },
    async delMeta(k) { meta.delete(k); },
  };
}

// Hora local del viaje → instante, con la zona horaria del país del evento (o del viaje).
export const instante = (fecha, hora, zona) => instanteLocal(fecha, hora, zona);
const horaBonita = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`;
};
const ICONO = { vuelo: "✈️", bus: "🚌", tren: "🚆", hotel: "🏨", actividad: "🎟️", comida: "🍽️", otro: "📌" };
const ETIQUETA = { vuelo: "airplane", bus: "bus", tren: "train", hotel: "hotel", actividad: "ticket", comida: "fork_and_knife", otro: "pushpin" };

// Todos los avisos que corresponden a un evento: [{ id, en, titulo, mensaje, prioridad, etiquetas }]
export function avisosDe(e, zona) {
  if (!e.fecha || e.tipo === "pendiente") return [];
  const out = [];
  const t = `${ICONO[e.tipo] || "📌"} ${e.titulo}`;
  const etiquetas = [ETIQUETA[e.tipo] || "pushpin"];
  if (e.tipo === "hotel") {
    if (e.fechaFin) {
      const sale = e.horaFin ? ` a las ${horaBonita(e.horaFin)}` : "";
      out.push({ id: `${e.id}:salida`, en: instante(e.fechaFin, "07:00", zona), titulo: `Hoy sales del hotel${sale}`, mensaje: t, prioridad: 3, etiquetas });
    }
    return out;
  }
  if (!e.hora) return out;
  const inicio = instante(e.fecha, e.hora, zona);
  const cuando = horaBonita(e.hora);
  if (["vuelo", "bus", "tren"].includes(e.tipo)) {
    // Un día antes; si sale de madrugada, mejor la noche anterior a las 8 p. m. que a esa misma hora de madrugada.
    const dia = new Date(Date.parse(`${e.fecha}T12:00:00Z`) - 24 * H).toISOString().slice(0, 10);
    const antes = e.hora < "09:00" ? instante(dia, "20:00", zona) : inicio - 24 * H;
    out.push({ id: `${e.id}:24h`, en: antes, titulo: `Mañana a las ${cuando}`, mensaje: t, prioridad: 3, etiquetas });
    out.push({ id: `${e.id}:3h`, en: inicio - 3 * H, titulo: `Sale a las ${cuando} (en 3 horas)`, mensaje: t, prioridad: 4, etiquetas });
  } else {
    if (e.hora < "09:00") {
      const dia = new Date(Date.parse(`${e.fecha}T12:00:00Z`) - 24 * H).toISOString().slice(0, 10);
      out.push({ id: `${e.id}:noche`, en: instante(dia, "20:00", zona), titulo: `Mañana temprano: ${cuando}`, mensaje: t, prioridad: 3, etiquetas });
    }
    out.push({ id: `${e.id}:1h`, en: inicio - 1 * H, titulo: `A las ${cuando} (en 1 hora)`, mensaje: t, prioridad: 4, etiquetas });
  }
  return out;
}

export async function mandar(ajustes, aviso, { fetchFn = fetch, url = "" } = {}) {
  const servidor = (ajustes.ntfyServidor || "https://ntfy.sh").replace(/\/+$/, "");
  const cuerpo = { topic: ajustes.ntfyTema.trim(), title: aviso.titulo, message: aviso.mensaje, priority: aviso.prioridad, tags: aviso.etiquetas };
  if (url) cuerpo.click = url;
  const headers = { "Content-Type": "application/json" };
  if (ajustes.ntfyToken) headers.Authorization = `Bearer ${ajustes.ntfyToken}`;
  try {
    const r = await fetchFn(servidor + "/", { method: "POST", headers, body: JSON.stringify(cuerpo) });
    return r.ok;
  } catch {
    return false;
  }
}

export async function revisar({ store, ahora = () => Date.now(), fetchFn = fetch, urlApp = "", log = () => {} }) {
  const vivos = (await store.getAllRecords()).filter((r) => !r.deleted);
  const ajustes = vivos.find((r) => r.col === "ajustes" && r.id === "general") || {};
  const marca = (r) => ({ deleted: false, ...r, updatedAt: ahora(), dev: "revisor" });
  const cambios = [marca({ col: "revisor", id: "ultimo", t: ahora(), version: VERSION })];
  let mandados = 0;
  if (ajustes.ntfyTema && ajustes.avisos !== false) {
    const enviados = new Set(vivos.filter((r) => r.col === "avisos").map((r) => r.id));
    const viajes = new Map(vivos.filter((r) => r.col === "viajes").map((v) => [v.id, v]));
    const n = ahora();
    for (const e of vivos.filter((r) => r.col === "eventos" && viajes.has(r.viajeId))) {
      for (const a of avisosDe(e, zonaDe(e, viajes.get(e.viajeId)))) {
        if (enviados.has(a.id) || n < a.en || n > a.en + VENTANA_MS) continue;
        const ok = await mandar(ajustes, a, { fetchFn, url: urlApp ? `${urlApp}#hoy` : "" });
        if (ok) {
          mandados++;
          cambios.push(marca({ col: "avisos", id: a.id, viajeId: e.viajeId, t: n }));
        }
      }
    }
  }
  const yo = vivos.find((r) => r.col === "dispositivos" && r.id === "revisor");
  if (!yo || yo.version !== VERSION || ahora() - (yo.seenAt || 0) > 7 * 864e5) {
    cambios.push(marca({ col: "dispositivos", id: "revisor", caps: [CAP_GZ], version: VERSION, name: "GitHub Actions", seenAt: ahora() }));
  }
  log(`Avisos mandados: ${mandados}`);
  return { cambios, mandados };
}

export async function ejecutar({ gh, clave, log = () => {}, ...opciones }) {
  if (!(await gh.get())) {
    log("Todavía no hay datos: abre la app y conéctala con GitHub.");
    return { cambios: [], mandados: 0 };
  }
  const store = memoria();
  const getPassphrase = async () => clave;
  await runSync({ store, gh, getPassphrase });
  const res = await revisar({ store, log, ...opciones });
  // El latido ("revisor/ultimo") se sube como mucho cada 6 horas para no llenar el historial; los avisos, siempre.
  const previo = (await store.getAllRecords()).find((r) => r.col === "revisor" && r.id === "ultimo");
  const soloLatido = res.cambios.every((c) => c.col === "revisor" || c.col === "dispositivos");
  if (!soloLatido || !previo || Date.now() - (previo.t || 0) > 6 * H) {
    await store.putRecords(res.cambios);
    await runSync({ store, gh, getPassphrase });
  }
  return res;
}

export async function principal(env = process.env) {
  const token = env.VIAJE_TOKEN;
  const clave = env.VIAJE_CLAVE;
  if (!token || !clave) {
    console.log("::notice::Falta configurar los secretos VIAJE_TOKEN y VIAJE_CLAVE (ver README). No se revisó nada.");
    return 0;
  }
  const [owner, repo] = (env.VIAJE_DATOS || "").split("/");
  const gh = createGithub({ owner, repo: repo || "viaje-datos", branch: "main", path: "datos.enc.json", token, fetchFn: fetch });
  const urlApp = owner ? `https://${owner.toLowerCase()}.github.io/viaje-app/` : "";
  await ejecutar({ gh, clave, urlApp, log: (m) => console.log(m) });
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  principal().then(
    (c) => process.exit(c),
    (e) => {
      const pistas = {
        WRONG_KEY: "La contraseña (VIAJE_CLAVE) no abre los datos.",
        BAD_TOKEN: "El token (VIAJE_TOKEN) no es válido o venció.",
        REPO_NOT_FOUND: "No encuentro viaje-datos con ese token.",
      };
      console.log(`::error::${pistas[e.code] || `Falló la revisión (${e.code || "error"}).`}`);
      process.exit(1);
    }
  );
}
