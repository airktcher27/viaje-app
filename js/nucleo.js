// Núcleo compartido: estado, utilidades, fechas y consultas sobre viajes.

export const VERSION = "0.3.0";
export const ESQUEMA = 1;
import { ZONA_PAIS } from "./zonas.js";

export const estado = { datos: null, viajeId: null };

// app.js conecta estas funciones al arrancar.
export const ganchos = { guardar: () => {}, pintar: () => {}, toast: () => {} };
export const guardar = () => ganchos.guardar();
export const pintar = () => ganchos.pintar();
export const toast = (texto, opciones) => ganchos.toast(texto, opciones);

// ---------- utilidades ----------
export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
export const nuevoId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
export const clonar = (o) => JSON.parse(JSON.stringify(o));

export function escapar(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
export const normalizar = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function preferencia(clave, porDefecto) {
  try {
    const v = localStorage.getItem(`viaje:${clave}`);
    return v === null ? porDefecto : JSON.parse(v);
  } catch {
    return porDefecto;
  }
}
export function guardarPreferencia(clave, valor) {
  try { localStorage.setItem(`viaje:${clave}`, JSON.stringify(valor)); } catch {}
}

// ---------- fechas (hora local; en Perú, Ecuador y Colombia es la misma: UTC−5) ----------
// ?hoy=2026-12-22T09:00 en la dirección simula otro día (para revisar cómo se verá durante el viaje).
const simulado = (() => {
  try { const h = new URLSearchParams(location.search).get("hoy"); return h ? new Date(h.length <= 10 ? `${h}T09:00` : h) : null; } catch { return null; }
})();
export const ahora = () => (simulado && !isNaN(simulado) ? new Date(simulado) : new Date());

export function hoyISO(d = ahora()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function deISO(iso) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
}
export function sumarDias(iso, n) {
  const d = deISO(iso);
  d.setDate(d.getDate() + n);
  return hoyISO(d);
}
export const diasEntre = (a, b) => Math.round((deISO(b) - deISO(a)) / 864e5);
export function diasDelViaje(v) {
  const out = [];
  if (!v?.inicio || !v?.fin) return out;
  for (let d = v.inicio; d <= v.fin; d = sumarDias(d, 1)) out.push(d);
  return out;
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const DIAS_LARGOS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
export function fechaCorta(iso) {
  const d = deISO(iso);
  return `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`;
}
export function fechaLarga(iso) {
  const d = deISO(iso);
  return `${DIAS_LARGOS[d.getDay()]} ${d.getDate()} de ${MESES_LARGOS[d.getMonth()]}`;
}
export function rangoFechas(a, b) {
  if (!a) return "";
  if (!b || a === b) return fechaCorta(a);
  const da = deISO(a), db = deISO(b);
  if (da.getFullYear() !== db.getFullYear()) return `${da.getDate()} ${MESES[da.getMonth()]} ${da.getFullYear()} – ${db.getDate()} ${MESES[db.getMonth()]} ${db.getFullYear()}`;
  if (da.getMonth() === db.getMonth()) return `${da.getDate()}–${db.getDate()} ${MESES[db.getMonth()]}`;
  return `${da.getDate()} ${MESES[da.getMonth()]} – ${db.getDate()} ${MESES[db.getMonth()]}`;
}
export function horaBonita(hhmm) {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  const s = h < 12 ? "a. m." : "p. m.";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${s}`;
}
export const momento = (fecha, hora) => (fecha ? new Date(`${fecha}T${hora || "00:00"}`) : null);
export function duracionTexto(ms) {
  const min = Math.round(ms / 60000);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  if (h < 48) return m ? `${h} h ${m} min` : `${h} h`;
  const d = Math.floor(h / 24);
  return `${d} días`;
}

// ---------- catálogos ----------
export const PAISES = {
  CO: { nombre: "Colombia", bandera: "🇨🇴", moneda: "COP", zona: ZONA_PAIS.CO },
  PE: { nombre: "Perú", bandera: "🇵🇪", moneda: "PEN", zona: ZONA_PAIS.PE },
  EC: { nombre: "Ecuador", bandera: "🇪🇨", moneda: "USD", zona: ZONA_PAIS.EC },
};
export const MONEDAS = {
  COP: { nombre: "Peso colombiano", simbolo: "$", decimales: 0 },
  PEN: { nombre: "Sol peruano", simbolo: "S/", decimales: 2 },
  USD: { nombre: "Dólar", simbolo: "US$", decimales: 2 },
  EUR: { nombre: "Euro", simbolo: "€", decimales: 2 },
  BRL: { nombre: "Real brasileño", simbolo: "R$", decimales: 2 },
  MXN: { nombre: "Peso mexicano", simbolo: "MX$", decimales: 2 },
  ARS: { nombre: "Peso argentino", simbolo: "AR$", decimales: 0 },
  CLP: { nombre: "Peso chileno", simbolo: "CL$", decimales: 0 },
};
export function dinero(valor, moneda) {
  const m = MONEDAS[moneda] || { simbolo: moneda, decimales: 2 };
  const n = Number(valor) || 0;
  const dec = m.decimales === 0 || Math.abs(n) >= 100000 ? 0 : m.decimales;
  return `${m.simbolo} ${n.toLocaleString("es-CO", { minimumFractionDigits: dec, maximumFractionDigits: dec })}`;
}

export const TIPOS_EVENTO = {
  vuelo: { nombre: "Vuelo", icono: "✈️" },
  bus: { nombre: "Bus o traslado", icono: "🚌" },
  tren: { nombre: "Tren", icono: "🚆" },
  hotel: { nombre: "Hospedaje", icono: "🏨" },
  actividad: { nombre: "Actividad", icono: "🎟️" },
  comida: { nombre: "Comida", icono: "🍽️" },
  pendiente: { nombre: "Por definir", icono: "❓" },
  otro: { nombre: "Otro", icono: "📌" },
};
export const TIPOS_LUGAR = {
  hotel: { nombre: "Hospedaje", icono: "🏨" },
  transporte: { nombre: "Aeropuerto o terminal", icono: "✈️" },
  atraccion: { nombre: "Para visitar", icono: "📸" },
  comida: { nombre: "Comida", icono: "🍽️" },
  servicio: { nombre: "Servicio (salud, consulado, banco)", icono: "🏥" },
  otro: { nombre: "Otro", icono: "📍" },
};
export const TIPOS_CONTACTO = {
  emergencia: { nombre: "Emergencias", icono: "🚨" },
  consulado: { nombre: "Consulado o embajada", icono: "🏛️" },
  seguro: { nombre: "Asistencia o seguro", icono: "🩺" },
  hospedaje: { nombre: "Hospedaje", icono: "🏨" },
  agencia: { nombre: "Agencia o aerolínea", icono: "🧳" },
  persona: { nombre: "Persona", icono: "👤" },
};
export const CATEGORIAS_DOC = {
  identidad: { nombre: "Identidad", icono: "🪪" },
  transporte: { nombre: "Vuelos y transporte", icono: "🎫" },
  hospedaje: { nombre: "Hospedaje", icono: "🏨" },
  actividades: { nombre: "Actividades", icono: "🎟️" },
  seguro: { nombre: "Asistencia médica", icono: "🩺" },
  salud: { nombre: "Salud y vacunas", icono: "💉" },
  otro: { nombre: "Otros", icono: "📄" },
};

export const CATEGORIAS_GASTO = {
  comida: { nombre: "Comida", icono: "🍽️" },
  transporte: { nombre: "Transporte", icono: "🚕" },
  entradas: { nombre: "Entradas y tours", icono: "🎟️" },
  hospedaje: { nombre: "Hospedaje", icono: "🏨" },
  compras: { nombre: "Compras y recuerdos", icono: "🛍️" },
  otros: { nombre: "Otros", icono: "💸" },
};

// ---------- consultas ----------
export const viajes = () => (estado.datos?.viajes || []).slice().sort((a, b) => (a.inicio || "").localeCompare(b.inicio || ""));
export const viajeActual = () => estado.datos?.viajes.find((v) => v.id === estado.viajeId) || null;
export const delViaje = (col) => (estado.datos?.[col] || []).filter((x) => x.viajeId === estado.viajeId);
export const buscar = (col, id) => (estado.datos?.[col] || []).find((x) => x.id === id) || null;

// El viaje que conviene abrir: el que está en curso, si no el próximo, si no el último.
export function viajeSugerido() {
  const hoy = hoyISO();
  const lista = viajes();
  return lista.find((v) => v.inicio <= hoy && hoy <= v.fin) || lista.find((v) => v.inicio > hoy) || lista[lista.length - 1] || null;
}

const clave = (e) => `${e.fecha || "9999"}T${e.hora || "99:99"}`;
export function eventosOrdenados(lista = delViaje("eventos")) {
  return lista.slice().sort((a, b) => clave(a).localeCompare(clave(b)) || (a.titulo || "").localeCompare(b.titulo || ""));
}

// Eventos que pasan un día (los hospedajes cuentan cada noche; el día de salida aparece como "check-out").
export function eventosDelDia(dia, lista = delViaje("eventos")) {
  const out = [];
  for (const e of lista) {
    if (e.tipo === "hotel") {
      if (e.fecha === dia) out.push({ e, papel: "entrada" });
      else if (e.fechaFin === dia) out.push({ e, papel: "salida" });
      continue;
    }
    if (e.fecha === dia) out.push({ e, papel: "inicio" });
    else if (e.fechaFin && e.fecha < dia && dia <= e.fechaFin) out.push({ e, papel: "sigue" });
  }
  const hora = ({ e, papel }) => (papel === "salida" ? e.horaFin || "10:00" : papel === "entrada" ? e.hora || "15:00" : e.hora || "99:99");
  return out.sort((a, b) => hora(a).localeCompare(hora(b)));
}

// Dónde duermes esa noche.
export function hospedajeDeLaNoche(dia, lista = delViaje("eventos")) {
  return lista.find((e) => e.tipo === "hotel" && e.fecha <= dia && dia < (e.fechaFin || e.fecha)) || null;
}

// País en el que estás ese día (por el hospedaje o por los eventos).
export function paisDelDia(dia) {
  const h = hospedajeDeLaNoche(dia) || hospedajeDeLaNoche(sumarDias(dia, -1));
  if (h?.pais) return h.pais;
  const e = eventosDelDia(dia).find(({ e }) => e.pais);
  return e?.e.pais || viajeActual()?.paises?.[0] || null;
}

// Noches sin hospedaje dentro del viaje (para avisar).
export function nochesSinHospedaje(v = viajeActual()) {
  if (!v) return [];
  const dias = diasDelViaje(v).slice(0, -1);
  return dias.filter((d) => !hospedajeDeLaNoche(d));
}

export function siguienteEvento(desde = ahora()) {
  let mejor = null;
  for (const e of delViaje("eventos")) {
    if (!e.fecha || e.tipo === "pendiente") continue;
    const m = momento(e.fecha, e.hora || "00:00");
    if (m > desde && (!mejor || m < mejor.m)) mejor = { e, m };
  }
  return mejor;
}

// Coordenadas desde texto pegado: "-13.52, -71.97", un enlace de Google Maps, geo:, Organic Maps…
export function coordenadasDe(texto) {
  const t = String(texto || "");
  const patrones = [
    /@(-?\d+\.\d+),(-?\d+\.\d+)/, // google.com/maps/@lat,lon
    /[?&](?:q|ll|query|destination)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i,
    /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,
    /geo:(-?\d+\.\d+),(-?\d+\.\d+)/,
    /^\s*(-?\d{1,2}\.\d+)\s*[,; ]\s*(-?\d{1,3}\.\d+)\s*$/,
  ];
  for (const p of patrones) {
    const m = t.match(p);
    if (m) {
      const lat = Number(m[1]), lon = Number(m[2]);
      if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return { lat, lon };
    }
  }
  return null;
}

export function telefonoLimpio(t) {
  return String(t || "").replace(/[^\d+]/g, "");
}
