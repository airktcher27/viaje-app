// Viaje · arranque, vistas (Hoy, Plan, Docs, Mapa, SOS, Maleta, Dinero), diálogos, sincronización y ajustes.
import { crearDocumento, ESTADOS } from "./comun/documento.js";
import { aRegistros, desdeRegistros } from "./registros.js";
import * as A from "./archivos.js";
import { kml, gpx, enlaceGeo, enlaceGoogle, enlaceComoLlegar } from "./mapas.js";
import {
  VERSION, ESQUEMA, estado, ganchos, $, $$, escapar, clonar, nuevoId, normalizar, preferencia, guardarPreferencia,
  ahora, hoyISO, sumarDias, diasEntre, diasDelViaje, fechaCorta, fechaLarga, rangoFechas, horaBonita, momento, duracionTexto,
  PAISES, MONEDAS, dinero, TIPOS_EVENTO, TIPOS_LUGAR, TIPOS_CONTACTO, CATEGORIAS_DOC,
  viajes, viajeActual, delViaje, buscar, viajeSugerido, eventosOrdenados, eventosDelDia, hospedajeDeLaNoche, paisDelDia,
  nochesSinHospedaje, siguienteEvento, coordenadasDe, telefonoLimpio,
} from "./nucleo.js";

// Estilos del sistema de diseño "Apps de Mateo" (los colores están en css/temas.css).
const ESTILOS = [
  { id: "sereno", nombre: "Sereno", muestra: ["#f2ede3", "#33452f", "#dce3d0", "#fbf8f2"], letra: "Fraunces, Georgia, serif", peso: 400,
    fuentes: "family=Fraunces:opsz,wght@9..144,400;9..144,500&family=Manrope:wght@400;500;600;700" },
  { id: "daylight", nombre: "Daylight", muestra: ["#f7f5f0", "#7c84d6", "#f7de7e", "#1d2252"], letra: "Outfit, system-ui, sans-serif", peso: 500,
    fuentes: "family=Outfit:wght@300;400;500;600" },
  { id: "panel", nombre: "Panel", muestra: ["#161714", "#ee6b2f", "#d6d9c2", "#2e2f29"], letra: "'Space Grotesk', system-ui, sans-serif", peso: 600,
    fuentes: "family=Space+Grotesk:wght@400;500;600;700&family=DotGothic16" },
  { id: "gatitos", nombre: "Gatitos", muestra: ["#fbf7f0", "#1e1b33", "#f9c393", "#ffffff"], letra: "Fredoka, Nunito, sans-serif", peso: 600,
    fuentes: "family=Fredoka:wght@400;500;600;700&family=Nunito:wght@400;600;700;800" },
  { id: "tinta", nombre: "Tinta", muestra: ["#ffffff", "#111111", "#e4e3de", "#111111"], letra: "Montserrat, Nunito, sans-serif", peso: 800,
    fuentes: "family=Montserrat:wght@500;600;700;800&family=Nunito:wght@400;600;700;800" },
];
function estiloCompartido() {
  try { const e = localStorage.getItem("apps:estilo"); if (ESTILOS.some((x) => x.id === e)) return e; } catch {}
  return "sereno";
}

// Plantillas de maleta que vienen de partida (las tuyas se guardan en datos.plantillas).
const PLANTILLAS_BASE = [
  { id: "basico", nombre: "Básico", items: [
    ["Ropa", "Camisetas"], ["Ropa", "Ropa interior y medias"], ["Ropa", "Pantalones"], ["Ropa", "Pijama"], ["Ropa", "Zapatos cómodos para caminar"],
    ["Aseo", "Cepillo y crema de dientes"], ["Aseo", "Desodorante"], ["Aseo", "Champú y jabón"], ["Aseo", "Protector solar"],
    ["Botiquín", "Medicamentos de siempre"], ["Botiquín", "Curitas y analgésico"],
    ["Tecnología", "Cargador del celular"], ["Tecnología", "Batería externa"], ["Tecnología", "Audífonos"],
  ] },
  { id: "documentos", nombre: "Documentos y dinero", items: [
    ["Documentos", "Cédula o pasaporte (vigente)"], ["Documentos", "Tiquetes descargados en la app"], ["Documentos", "Voucher de la asistencia médica"],
    ["Documentos", "Reservas de hoteles y tours"], ["Dinero", "Tarjeta débito y crédito (avisar al banco del viaje)"],
    ["Dinero", "Efectivo en la moneda local para entradas"], ["Dinero", "Algo de dólares en efectivo"],
  ] },
  { id: "playa", nombre: "Playa", items: [
    ["Ropa", "Vestidos de baño"], ["Ropa", "Chanclas"], ["Ropa", "Gorra o sombrero"], ["Ropa", "Gafas de sol"],
    ["Aseo", "Bloqueador resistente al agua"], ["Aseo", "Repelente"], ["Aseo", "After sun"], ["Otros", "Bolsa seca o estuche para el celular"],
  ] },
  { id: "altura", nombre: "Montaña y frío (Cusco)", items: [
    ["Ropa", "Chaqueta abrigada"], ["Ropa", "Impermeable o poncho (diciembre es época de lluvias)"], ["Ropa", "Gorro y guantes"],
    ["Ropa", "Capas térmicas"], ["Ropa", "Zapatos de caminata"], ["Aseo", "Bálsamo para labios"], ["Botiquín", "Lo que te recomiende el médico para la altura"],
    ["Otros", "Morral pequeño para las excursiones"], ["Otros", "Termo o botella de agua"],
  ] },
  { id: "tecnologia", nombre: "Tecnología", items: [
    ["Tecnología", "Mapas de Organic Maps descargados"], ["Tecnología", "Esta app abierta una vez con internet"], ["Tecnología", "Adaptador de enchufe (si hace falta)"],
    ["Tecnología", "Cable de repuesto"], ["Tecnología", "SIM o eSIM / plan de roaming"],
  ] },
];

// ---------- datos ----------
const AJUSTES = () => ({ estilo: estiloCompartido() });
function datosIniciales() {
  return { esquema: ESQUEMA, ajustes: AJUSTES(), tasas: {}, viajes: [], eventos: [], lugares: [], contactos: [], maleta: [], documentos: [], archivos: [], plantillas: [] };
}
function normalizarDatos(d) {
  if (!d || typeof d !== "object") return datosIniciales();
  d.ajustes = { ...AJUSTES(), ...(d.ajustes || {}) };
  d.tasas ||= {};
  for (const c of ["viajes", "eventos", "lugares", "contactos", "maleta", "documentos", "archivos", "plantillas"]) if (!Array.isArray(d[c])) d[c] = [];
  for (const v of d.viajes) { v.paises ||= []; v.viajeros ||= []; v.idioma ||= "es"; }
  d.esquema = ESQUEMA;
  return d;
}

let listo = false;
const sync = await crearDocumento({
  app: "viaje",
  version: VERSION,
  inicial: datosIniciales,
  aRegistros,
  desdeRegistros,
  pedirContrasena,
  alCambiar: ({ estado: e, mensaje, datosCambiaron }) => {
    if (!listo) return;
    if (datosCambiaron) {
      estado.datos = normalizarDatos(clonar(sync.datos));
      if (!viajeActual()) estado.viajeId = viajeSugerido()?.id || null;
      aplicarApariencia();
      if (!document.querySelector("dialog[open]")) pintarTodo();
    }
    pintarEstadoSync(e, mensaje);
    if (e === ESTADOS.SINCRONIZADO) sincronizarArchivos();
  },
});
function guardar() { sync.guardar(clonar(estado.datos)); }

// ---------- apariencia ----------
const K_TEMA = "viaje:tema";
const TEMAS = ["auto", "claro", "oscuro", "negro"];
function temaDispositivo() {
  try { const t = localStorage.getItem(K_TEMA); if (TEMAS.includes(t)) return t; } catch {}
  return "auto";
}
function aplicarApariencia() {
  if (!ESTILOS.some((x) => x.id === estado.datos.ajustes.estilo)) estado.datos.ajustes.estilo = estiloCompartido();
  const estilo = ESTILOS.find((x) => x.id === estado.datos.ajustes.estilo);
  const tema = temaDispositivo();
  const modo = tema !== "auto" ? tema : matchMedia("(prefers-color-scheme: light)").matches ? "claro" : "oscuro";
  const raiz = document.documentElement;
  raiz.dataset.estilo = estilo.id;
  raiz.dataset.modo = modo;
  raiz.dataset.tema = modo === "claro" ? "claro" : "oscuro";
  const href = `https://fonts.googleapis.com/css2?${estilo.fuentes}&display=swap`;
  const enlace = $("#fuentes-estilo");
  if (enlace && enlace.href !== href) enlace.href = href;
  const fondo = getComputedStyle(raiz).getPropertyValue("--bg").trim() || "#1a1d18";
  $('meta[name="theme-color"]').setAttribute("content", fondo);
  try {
    localStorage.setItem("viaje:apariencia", JSON.stringify({ tema, estilo: estilo.id, fondo }));
    localStorage.setItem("apps:estilo", estilo.id);
  } catch {}
}
matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => estado.datos && aplicarApariencia());

// ---------- navegación ----------
const VISTAS = ["hoy", "itinerario", "documentos", "lugares", "contactos", "maleta", "dinero"];
let vista = VISTAS.includes(location.hash.slice(1)) ? location.hash.slice(1) : preferencia("vista", "hoy");
function irA(v) {
  vista = VISTAS.includes(v) ? v : "hoy";
  guardarPreferencia("vista", vista);
  history.replaceState(null, "", `#${vista}`);
  pintarTodo();
  scrollTo({ top: 0 });
}
$("#pestanas").addEventListener("click", (e) => { const b = e.target.closest("[data-vista]"); if (b) irA(b.dataset.vista); });
window.addEventListener("hashchange", () => { const v = location.hash.slice(1); if (VISTAS.includes(v) && v !== vista) irA(v); });

$("#selector-viaje").addEventListener("change", (e) => {
  if (e.target.value === "__nuevo") { e.target.value = estado.viajeId || ""; abrirViaje(null); return; }
  estado.viajeId = e.target.value;
  guardarPreferencia("viaje", estado.viajeId);
  pintarTodo();
});

function pintarSelector() {
  const s = $("#selector-viaje");
  const lista = viajes();
  s.innerHTML = lista.map((v) => `<option value="${v.id}">${escapar(v.nombre)}</option>`).join("") + `<option value="__nuevo">+ Nuevo viaje…</option>`;
  s.value = estado.viajeId || "__nuevo";
  s.classList.toggle("oculto", !lista.length);
}

function pintarTodo() {
  document.body.dataset.vista = vista;
  for (const b of $$("#pestanas [data-vista]")) b.setAttribute("aria-current", String(b.dataset.vista === vista));
  pintarSelector();
  const v = viajeActual();
  const cont = $("#vista");
  if (!v) { cont.innerHTML = vistaSinViajes(); return; }
  cont.innerHTML = { hoy: vistaHoy, itinerario: vistaItinerario, documentos: vistaDocumentos, lugares: vistaLugares, contactos: vistaContactos, maleta: vistaMaleta, dinero: vistaDinero }[vista]();
  if (vista === "documentos") pintarMiniaturas();
  if (vista === "dinero") calcular();
}

// ---------- piezas comunes ----------
const tituloVista = (t, extra = "") => `<div class="vista-cabeza"><h1>${t}</h1>${extra}</div>`;
const vacio = (texto, boton = "") => `<div class="vacio-grande"><p>${texto}</p>${boton}</div>`;
const chip = (texto, clase = "") => `<span class="pildora ${clase}">${texto}</span>`;
const bandera = (p) => (p && PAISES[p] ? PAISES[p].bandera : "");

function vistaSinViajes() {
  return `<div class="bienvenida tarjeta-destacada">
    <h1>Kit de viaje</h1>
    <p>Itinerario, documentos, mapas, contactos de emergencia, maleta y conversor de moneda en un solo lugar, también sin internet.</p>
    <div class="botones-fila">
      <button class="boton primario" data-accion-app="nuevo-viaje">+ Crear un viaje</button>
      <label class="boton">Importar viaje (.json)<input type="file" accept=".json,application/json" data-importar-viaje hidden></label>
    </div>
  </div>`;
}

function tarjetaEvento(e, papel = "inicio", { conFecha = false } = {}) {
  const t = TIPOS_EVENTO[e.tipo] || TIPOS_EVENTO.otro;
  let hora = "";
  if (e.tipo === "hotel") hora = papel === "salida" ? `Salida ${horaBonita(e.horaFin) || ""}` : `Llegada ${horaBonita(e.hora) || ""}`;
  else if (papel === "sigue") hora = "Continúa";
  else hora = horaBonita(e.hora) || "";
  const fin = e.horaFin && e.tipo !== "hotel" && (!e.fechaFin || e.fechaFin === e.fecha) ? ` – ${horaBonita(e.horaFin)}` : "";
  const ruta = e.desde || e.hasta ? `<div class="ev-ruta">${escapar(e.desde || "?")} → ${escapar(e.hasta || "?")}${e.fechaFin && e.fechaFin !== e.fecha && e.tipo !== "hotel" ? ` · llega ${fechaCorta(e.fechaFin)} ${horaBonita(e.horaFin)}` : ""}</div>` : "";
  const docs = documentosDelViaje().filter((d) => d.eventoId === e.id);
  const lugar = e.lugarId ? buscar("lugares", e.lugarId) : null;
  const notas = e.notas ? `<div class="ev-notas">${escapar(e.notas).replace(/\n/g, "<br>")}</div>` : "";
  return `<article class="evento tipo-${e.tipo}${papel === "salida" ? " salida" : ""}" data-editar-evento="${e.id}">
    <div class="ev-icono" aria-hidden="true">${t.icono}</div>
    <div class="ev-cuerpo">
      <div class="ev-hora">${conFecha && e.fecha ? `${fechaCorta(e.fecha)} · ` : ""}${hora}${fin}${e.pais ? ` <span class="ev-pais">${bandera(e.pais)}</span>` : ""}</div>
      <div class="ev-titulo">${escapar(e.titulo)}</div>
      ${ruta}
      ${e.direccion ? `<div class="ev-dir">📍 ${escapar(e.direccion)}</div>` : ""}
      ${notas}
      <div class="ev-acciones">
        ${e.codigo ? `<button class="pildora codigo" data-copiar="${escapar(e.codigo)}" title="Copiar código">🔖 ${escapar(e.codigo)}</button>` : ""}
        ${e.proveedor ? chip(escapar(e.proveedor)) : ""}
        ${docs.map((d) => `<button class="pildora accion" data-ver-doc="${d.id}">📄 ${escapar(d.nombre)}</button>`).join("")}
        ${lugar ? `<a class="pildora accion" href="${enlaceGeo(lugar)}" data-no-editar>🗺️ Mapa</a>` : ""}
      </div>
    </div>
  </article>`;
}

// ---------- Hoy ----------
function vistaHoy() {
  const v = viajeActual();
  const hoy = hoyISO();
  const total = diasEntre(v.inicio, v.fin) + 1;
  const partes = [];
  const paises = v.paises.map((p) => `${bandera(p)} ${PAISES[p]?.nombre || p}`).join(" · ");

  if (hoy < v.inicio) {
    const faltan = diasEntre(hoy, v.inicio);
    partes.push(`<div class="tarjeta-destacada hero">
      <div class="hero-etiqueta">${escapar(v.nombre)}</div>
      <div class="hero-cifra">${faltan}</div>
      <div class="hero-texto">${faltan === 1 ? "día para salir" : "días para salir"}</div>
      <div class="hero-pie">${rangoFechas(v.inicio, v.fin)} · ${total} días · ${paises}</div>
    </div>`);
    partes.push(bloqueProximo());
    partes.push(bloquePendientes());
  } else if (hoy > v.fin) {
    partes.push(`<div class="tarjeta-destacada hero">
      <div class="hero-etiqueta">${escapar(v.nombre)}</div>
      <div class="hero-texto grande">Viaje terminado</div>
      <div class="hero-pie">${rangoFechas(v.inicio, v.fin)} · ${paises}</div>
    </div>`);
    partes.push(`<p class="ayuda">Puedes crear otro viaje con el selector de arriba. Los documentos marcados «para todos mis viajes» te acompañan.</p>`);
  } else {
    const n = diasEntre(v.inicio, hoy) + 1;
    const pais = paisDelDia(hoy);
    partes.push(`<div class="tarjeta-destacada hero">
      <div class="hero-etiqueta">Día ${n} de ${total} ${pais ? `· ${bandera(pais)} ${PAISES[pais]?.nombre || ""}` : ""}</div>
      <div class="hero-texto grande">${fechaLarga(hoy)}</div>
      <div class="hero-pie">${escapar(v.nombre)}</div>
    </div>`);
    const delDia = eventosDelDia(hoy);
    partes.push(`<h2 class="subtitulo">Hoy</h2>${delDia.length ? `<div class="eventos">${delDia.map(({ e, papel }) => tarjetaEvento(e, papel)).join("")}</div>` : `<p class="vacio">Nada en el plan para hoy.</p>`}`);
    const noche = hospedajeDeLaNoche(hoy);
    if (noche) partes.push(bloqueNoche(noche));
    const manana = eventosDelDia(sumarDias(hoy, 1));
    if (manana.length && hoy < v.fin) partes.push(`<h2 class="subtitulo">Mañana · ${fechaCorta(sumarDias(hoy, 1))}</h2><div class="eventos">${manana.map(({ e, papel }) => tarjetaEvento(e, papel)).join("")}</div>`);
    // Lo próximo solo si no sale ya en «Hoy» o «Mañana».
    const s = siguienteEvento();
    if (s && s.e.fecha > sumarDias(hoy, 1)) partes.push(bloqueProximo());
    partes.push(bloqueEmergencias(pais));
  }
  return partes.join("");
}

function bloqueProximo() {
  const s = siguienteEvento();
  if (!s) return "";
  const falta = s.m - ahora();
  return `<h2 class="subtitulo">Lo próximo · en ${duracionTexto(falta)}</h2><div class="eventos">${tarjetaEvento(s.e, s.e.tipo === "hotel" ? "entrada" : "inicio", { conFecha: true })}</div>`;
}

function bloqueNoche(h) {
  const lugar = h.lugarId ? buscar("lugares", h.lugarId) : null;
  return `<h2 class="subtitulo">Esta noche duermes en</h2>
  <div class="tarjeta noche">
    <div class="noche-nombre">🏨 ${escapar(h.titulo)}</div>
    ${h.direccion ? `<div class="ev-dir">${escapar(h.direccion)}</div>` : ""}
    <div class="ev-acciones">
      ${h.codigo ? `<button class="pildora codigo" data-copiar="${escapar(h.codigo)}">🔖 ${escapar(h.codigo)}</button>` : ""}
      ${chip(`Salida ${fechaCorta(h.fechaFin)}${h.horaFin ? ` ${horaBonita(h.horaFin)}` : ""}`)}
      ${lugar ? `<a class="pildora accion" href="${enlaceGeo(lugar)}">🗺️ Abrir en el mapa</a><a class="pildora accion" href="${enlaceComoLlegar(lugar)}" target="_blank" rel="noopener">🧭 Cómo llegar</a>` : ""}
    </div>
  </div>`;
}

const ordenarEmergencias = (l) => l.slice().sort((a, b) => telefonoLimpio(a.telefono).length - telefonoLimpio(b.telefono).length || telefonoLimpio(a.telefono).localeCompare(telefonoLimpio(b.telefono)));
function bloqueEmergencias(pais) {
  const lista = ordenarEmergencias(delViaje("contactos").filter((c) => c.tipo === "emergencia" && (!pais || c.pais === pais)));
  if (!lista.length) return "";
  return `<h2 class="subtitulo">Emergencias ${pais ? `en ${PAISES[pais]?.nombre || pais}` : ""}</h2>
  <div class="botones-sos">${lista.map((c) => `<a class="boton-sos" href="tel:${telefonoLimpio(c.telefono)}"><b>${escapar(c.telefono)}</b><span>${escapar(c.nombre)}</span></a>`).join("")}</div>
  <button class="enlace" data-ir="contactos">Ver todos los contactos →</button>`;
}

function bloquePendientes() {
  const v = viajeActual();
  const items = [];
  const sinNoche = nochesSinHospedaje(v);
  if (sinNoche.length) items.push(`🏨 ${sinNoche.length === 1 ? "Una noche" : `${sinNoche.length} noches`} sin hospedaje: ${sinNoche.map(fechaCorta).join(", ")}`);
  const porDefinir = delViaje("eventos").filter((e) => e.tipo === "pendiente");
  for (const e of porDefinir) items.push(`❓ ${escapar(e.titulo)}${e.fecha ? ` (${fechaCorta(e.fecha)})` : ""}`);
  const maleta = delViaje("maleta");
  if (!maleta.length) items.push(`🧳 La maleta está vacía: <button class="enlace" data-ir="maleta">agrega una plantilla</button>`);
  else {
    const hechos = maleta.filter((m) => m.hecho).length;
    if (hechos < maleta.length) items.push(`🧳 Maleta: ${hechos} de ${maleta.length} listos`);
  }
  if (!documentosDelViaje().length) items.push(`🪪 Aún no hay documentos: <button class="enlace" data-ir="documentos">agrega cédula o pasaporte y tiquetes</button>`);
  const vencen = documentosDelViaje().filter((d) => d.vence && d.vence <= sumarDias(v.fin, 180));
  for (const d of vencen) items.push(`⚠️ ${escapar(d.nombre)}${d.persona ? ` (${escapar(d.persona)})` : ""} vence el ${fechaCorta(d.vence)} ${d.vence.slice(0, 4)}`);
  const sinCoord = delViaje("lugares").filter((l) => l.lat == null);
  if (sinCoord.length) items.push(`📍 ${sinCoord.length} lugar(es) sin ubicación exacta`);
  if (!items.length) return `<h2 class="subtitulo">Antes de salir</h2><p class="vacio">Todo listo. ✨</p>`;
  return `<h2 class="subtitulo">Antes de salir</h2><ul class="pendientes">${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
}

// ---------- Plan (itinerario) ----------
function vistaItinerario() {
  const v = viajeActual();
  const hoy = hoyISO();
  const lista = delViaje("eventos");
  const dias = diasDelViaje(v);
  const extra = [...new Set(lista.map((e) => e.fecha).filter((f) => f && (f < v.inicio || f > v.fin)))].sort();
  const todos = [...dias, ...extra].sort();
  const html = todos.map((dia) => {
    const evs = eventosDelDia(dia, lista);
    const noche = hospedajeDeLaNoche(dia, lista);
    const n = diasEntre(v.inicio, dia) + 1;
    const pais = paisDelDia(dia);
    const ultima = dia === v.fin;
    return `<section class="dia${dia === hoy ? " hoy" : ""}${dia < hoy ? " pasado" : ""}" id="dia-${dia}">
      <header class="dia-cabeza">
        <h2>${fechaCorta(dia)}</h2>
        <span class="dia-n">${n >= 1 && dia <= v.fin ? `Día ${n}` : ""} ${bandera(pais)}</span>
        ${dia === hoy ? chip("Hoy", "hoy") : ""}
        <button class="boton fantasma boton-chico" data-nuevo-evento="${dia}" aria-label="Agregar el ${fechaCorta(dia)}">+</button>
      </header>
      ${evs.length ? `<div class="eventos">${evs.map(({ e, papel }) => tarjetaEvento(e, papel)).join("")}</div>` : ""}
      ${noche ? `<div class="banda-noche">🌙 Duermes en <b>${escapar(noche.titulo)}</b></div>` : !ultima && dia >= v.inicio && dia <= v.fin ? `<div class="banda-noche falta">🌙 Sin hospedaje para esta noche</div>` : ""}
    </section>`;
  }).join("");
  const sinFecha = lista.filter((e) => !e.fecha);
  return tituloVista("Plan", `<button class="boton primario" data-nuevo-evento="">+ Agregar</button>`)
    + `<p class="sub-vista">${rangoFechas(v.inicio, v.fin)} · ${dias.length} días · ${dias.length - 1} noches</p>`
    + html
    + (sinFecha.length ? `<section class="dia"><header class="dia-cabeza"><h2>Sin fecha</h2></header><div class="eventos">${sinFecha.map((e) => tarjetaEvento(e)).join("")}</div></section>` : "");
}

// ---------- Documentos ----------
const documentosDelViaje = () => (estado.datos.documentos || []).filter((d) => d.viajeId === estado.viajeId || d.viajeId == null);
const archivosDe = (docId) => estado.datos.archivos.filter((a) => a.docId === docId).sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));

function vistaDocumentos() {
  const docs = documentosDelViaje();
  const frontera = docs.filter((d) => d.frontera);
  const grupos = Object.entries(CATEGORIAS_DOC).map(([k, c]) => {
    const lista = docs.filter((d) => (d.categoria || "otro") === k).sort((a, b) => (a.persona || "").localeCompare(b.persona || "") || a.nombre.localeCompare(b.nombre));
    if (!lista.length) return "";
    return `<h2 class="subtitulo">${c.icono} ${c.nombre}</h2><div class="documentos">${lista.map(tarjetaDocumento).join("")}</div>`;
  }).join("");
  return tituloVista("Documentos", `<button class="boton primario" data-nuevo-documento>+ Documento</button>`)
    + (frontera.length ? `<button class="boton-frontera" data-frontera>🛂 Modo frontera <span>${frontera.length} ${frontera.length === 1 ? "documento" : "documentos"} a pantalla completa</span></button>` : "")
    + `<div id="estado-archivos" class="ayuda"></div>`
    + (grupos || vacio("Guarda aquí fotos o PDF de tu cédula o pasaporte, tiquetes, reservas y la asistencia médica. Quedan en el celular para verlos sin internet.", `<button class="boton primario" data-nuevo-documento>+ Agregar el primero</button>`));
}

function tarjetaDocumento(d) {
  const arch = archivosDe(d.id);
  const ev = d.eventoId ? buscar("eventos", d.eventoId) : null;
  const vence = d.vence ? (d.vence < hoyISO() ? chip(`Vencido ${fechaCorta(d.vence)}`, "alerta") : chip(`Vence ${fechaCorta(d.vence)} ${d.vence.slice(0, 4)}`)) : "";
  return `<article class="documento" data-ver-doc="${d.id}">
    <div class="doc-mini" data-miniatura="${arch[0]?.id || ""}">${arch.length ? "" : "📄"}</div>
    <div class="doc-cuerpo">
      <div class="doc-nombre">${escapar(d.nombre)}</div>
      <div class="doc-meta">${d.persona ? `${escapar(d.persona)} · ` : ""}${arch.length} ${arch.length === 1 ? "archivo" : "archivos"}${d.numero ? ` · Nº ${escapar(d.numero)}` : ""}</div>
      <div class="ev-acciones">${vence}${ev ? chip(`${TIPOS_EVENTO[ev.tipo]?.icono || ""} ${escapar(ev.titulo)}`) : ""}${d.viajeId == null ? chip("Todos los viajes") : ""}${d.frontera ? chip("Frontera") : ""}</div>
    </div>
    <button class="boton fantasma boton-chico" data-editar-documento="${d.id}" aria-label="Editar">✎</button>
  </article>`;
}

const urls = new Map();
async function urlDe(id) {
  if (urls.has(id)) return urls.get(id);
  const blob = await A.leerLocal(id);
  if (!blob) return null;
  const u = URL.createObjectURL(blob);
  urls.set(id, u);
  return u;
}
async function pintarMiniaturas() {
  for (const el of $$("[data-miniatura]")) {
    const id = el.dataset.miniatura;
    if (!id) continue;
    const a = buscar("archivos", id);
    if (a?.mime === "application/pdf") { el.textContent = "PDF"; el.classList.add("pdf"); continue; }
    const u = await urlDe(id);
    if (u) el.style.backgroundImage = `url("${u}")`;
    else { el.textContent = "☁️"; el.title = "Aún no está en este dispositivo"; }
  }
  const r = await A.resumenLocal(estado.datos.archivos);
  const el = $("#estado-archivos");
  if (!el) return;
  const partes = [];
  if (r.faltan) partes.push(`☁️ ${r.faltan} archivo(s) aún no están en este dispositivo${navigator.onLine ? " (bajando…)" : ": abre la app con internet para tenerlos sin conexión"}.`);
  if (r.sinSubir) partes.push(`⬆️ ${r.sinSubir} archivo(s) por subir a tu repo${sync.config ? "" : " (conecta GitHub en Ajustes)"}.`);
  el.textContent = partes.join(" ");
}

// ---------- Mapa (lugares) ----------
function vistaLugares() {
  const lista = delViaje("lugares");
  const grupos = Object.entries(TIPOS_LUGAR).map(([k, t]) => {
    const ls = lista.filter((l) => (l.tipo || "otro") === k).sort((a, b) => a.nombre.localeCompare(b.nombre));
    if (!ls.length) return "";
    return `<h2 class="subtitulo">${t.icono} ${t.nombre}</h2><div class="lugares">${ls.map(tarjetaLugar).join("")}</div>`;
  }).join("");
  const abierto = preferencia("guia-mapas", true);
  return tituloVista("Mapa", `<button class="boton primario" data-nuevo-lugar>+ Lugar</button>`)
    + `<details class="tarjeta guia" ${abierto ? "open" : ""} data-guia-mapas>
      <summary>🧭 Mapas sin internet con Organic Maps</summary>
      <ol>
        <li>Instala <b>Organic Maps</b> desde Play Store (gratis, sin anuncios).</li>
        <li>Con wifi, descarga los mapas de <b>${viajeActual().paises.filter((p) => p !== "CO").map((p) => PAISES[p]?.nombre || p).join("</b> y <b>") || "tu destino"}</b> (Menú → Descargar mapas).</li>
        <li>Toca <b>Descargar para Organic Maps</b> y abre el archivo: tus lugares quedan como una lista con colores.</li>
        <li>Desde aquí, <b>Abrir</b> lleva cada punto a la app de mapas que elijas, también en modo avión.</li>
      </ol>
      <div class="botones-fila">
        <button class="boton primario" data-exportar-mapa="kml">⬇️ Descargar para Organic Maps (.kml)</button>
        <button class="boton" data-exportar-mapa="gpx">.gpx (OsmAnd y otras)</button>
      </div>
    </details>`
    + (grupos || vacio("Agrega hoteles, aeropuertos y sitios para tenerlos en el mapa.", `<button class="boton primario" data-nuevo-lugar>+ Agregar el primero</button>`));
}

function tarjetaLugar(l) {
  const sin = l.lat == null;
  return `<article class="lugar">
    <div class="lugar-cuerpo">
      <div class="lugar-nombre">${escapar(l.nombre)}</div>
      ${l.direccion ? `<div class="ev-dir">${escapar(l.direccion)}</div>` : ""}
      ${l.notas ? `<div class="ev-notas">${escapar(l.notas)}</div>` : ""}
      <div class="ev-acciones">
        <a class="pildora accion" href="${enlaceGeo(l)}">🗺️ Abrir</a>
        <a class="pildora accion" href="${enlaceComoLlegar(l)}" target="_blank" rel="noopener">🧭 Cómo llegar</a>
        ${sin ? chip("Sin ubicación exacta", "alerta") : `<button class="pildora" data-copiar="${l.lat}, ${l.lon}">${l.lat.toFixed(4)}, ${l.lon.toFixed(4)}</button>`}
      </div>
    </div>
    <button class="boton fantasma boton-chico" data-editar-lugar="${l.id}" aria-label="Editar">✎</button>
  </article>`;
}

// ---------- SOS (contactos) ----------
function vistaContactos() {
  const v = viajeActual();
  const lista = delViaje("contactos");
  const paises = [...new Set([...v.paises, ...lista.map((c) => c.pais).filter(Boolean)])];
  const orden = Object.keys(TIPOS_CONTACTO);
  const porPais = (p) => lista.filter((c) => (c.pais || "") === p).sort((a, b) => orden.indexOf(a.tipo) - orden.indexOf(b.tipo) || a.nombre.localeCompare(b.nombre));
  const seccion = (p, titulo) => {
    const cs = porPais(p);
    if (!cs.length) return "";
    const emerg = ordenarEmergencias(cs.filter((c) => c.tipo === "emergencia"));
    const otros = cs.filter((c) => c.tipo !== "emergencia");
    return `<h2 class="subtitulo">${titulo}</h2>
      ${emerg.length ? `<div class="botones-sos">${emerg.map((c) => `<a class="boton-sos" href="tel:${telefonoLimpio(c.telefono)}"><b>${escapar(c.telefono)}</b><span>${escapar(c.nombre)}</span></a>`).join("")}</div>` : ""}
      <div class="contactos">${otros.map(tarjetaContacto).join("")}</div>`;
  };
  const hoy = hoyISO();
  const actual = hoy >= v.inicio && hoy <= v.fin ? paisDelDia(hoy) : null;
  const ordenPaises = actual ? [actual, ...paises.filter((p) => p !== actual)] : paises;
  return tituloVista("SOS y contactos", `<button class="boton primario" data-nuevo-contacto>+ Contacto</button>`)
    + `<p class="sub-vista">Toca un número para llamar. Funciona sin datos (es una llamada normal).</p>`
    + ordenPaises.map((p) => seccion(p, `${bandera(p)} ${PAISES[p]?.nombre || p}${p === actual ? " · estás aquí" : ""}`)).join("")
    + seccion("", "Generales")
    || vacio("Aún no hay contactos.");
}

function tarjetaContacto(c) {
  const t = TIPOS_CONTACTO[c.tipo] || TIPOS_CONTACTO.persona;
  const tel = telefonoLimpio(c.telefono);
  return `<article class="contacto">
    <div class="ev-icono" aria-hidden="true">${t.icono}</div>
    <div class="lugar-cuerpo">
      <div class="lugar-nombre">${escapar(c.nombre)}</div>
      <div class="doc-meta">${t.nombre}${c.telefono ? ` · ${escapar(c.telefono)}` : ""}</div>
      ${c.direccion ? `<div class="ev-dir">📍 ${escapar(c.direccion)}</div>` : ""}
      ${c.notas ? `<div class="ev-notas">${escapar(c.notas)}</div>` : ""}
      <div class="ev-acciones">
        ${tel ? `<a class="pildora accion" href="tel:${tel}">📞 Llamar</a>` : ""}
        ${tel && c.whatsapp ? `<a class="pildora accion" href="https://wa.me/${tel.replace("+", "")}" target="_blank" rel="noopener">💬 WhatsApp</a>` : ""}
      </div>
    </div>
    <button class="boton fantasma boton-chico" data-editar-contacto="${c.id}" aria-label="Editar">✎</button>
  </article>`;
}

// ---------- Maleta ----------
function vistaMaleta() {
  const items = delViaje("maleta");
  const hechos = items.filter((m) => m.hecho).length;
  const grupos = [...new Set(items.map((m) => m.grupo || "Otros"))];
  const plantillas = [...PLANTILLAS_BASE, ...estado.datos.plantillas];
  const html = grupos.map((g) => {
    const ls = items.filter((m) => (m.grupo || "Otros") === g);
    return `<h2 class="subtitulo">${escapar(g)} <span class="contador">${ls.filter((m) => m.hecho).length}/${ls.length}</span></h2>
      <ul class="lista-maleta">${ls.map((m) => `<li class="${m.hecho ? "hecho" : ""}">
        <label><input type="checkbox" data-maleta="${m.id}" ${m.hecho ? "checked" : ""}> <span>${escapar(m.texto)}</span></label>
        <button class="quitar" data-quitar-maleta="${m.id}" aria-label="Quitar">×</button></li>`).join("")}</ul>`;
  }).join("");
  return tituloVista("Maleta")
    + (items.length ? `<div class="progreso"><div class="barra-progreso"><i style="width:${(hechos / items.length) * 100}%"></i></div><span>${hechos} de ${items.length}</span></div>` : "")
    + `<form class="agregar-maleta" id="form-maleta">
        <input type="text" name="texto" placeholder="Agregar algo…" autocomplete="off" required>
        <input type="text" name="grupo" placeholder="Grupo" list="grupos-maleta" autocomplete="off" value="${escapar(preferencia("grupo-maleta", "Otros"))}">
        <datalist id="grupos-maleta">${[...new Set([...grupos, "Ropa", "Aseo", "Botiquín", "Documentos", "Dinero", "Tecnología", "Otros"])].map((g) => `<option value="${escapar(g)}">`).join("")}</datalist>
        <button class="boton primario">+</button>
      </form>
      <div class="chips plantillas"><span class="sutil">Plantillas:</span>${plantillas.map((p) => `<button class="chip" data-plantilla="${p.id}">+ ${escapar(p.nombre)}</button>`).join("")}</div>`
    + (html || vacio("Elige una o varias plantillas para empezar; solo se agrega lo que no esté ya en la lista."))
    + (items.length ? `<div class="botones-fila pie-vista">
        <button class="boton" data-maleta-accion="desmarcar">Desmarcar todo (para el regreso)</button>
        <button class="boton" data-maleta-accion="plantilla">Guardar como plantilla</button>
        <button class="boton peligro" data-maleta-accion="vaciar">Vaciar lista</button></div>` : "");
}

// ---------- Dinero ----------
function monedasDelViaje() {
  const v = viajeActual();
  const m = ["COP", ...v.paises.map((p) => PAISES[p]?.moneda).filter(Boolean), "USD"];
  return [...new Set(m)];
}
function vistaDinero() {
  const t = estado.datos.tasas;
  const monedas = monedasDelViaje();
  const desde = preferencia("moneda", monedas.find((m) => m !== "COP") || "USD");
  const cuando = t.fecha ? new Date(t.fecha).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" }) : null;
  return tituloVista("Dinero")
    + `<div class="tarjeta conversor">
      <label class="campo"><span>Cantidad</span>
        <div class="fila-monto"><input type="number" id="monto" inputmode="decimal" step="any" min="0" value="${escapar(preferencia("monto", "100"))}">
        <select id="moneda-desde">${Object.keys(MONEDAS).map((m) => `<option value="${m}" ${m === desde ? "selected" : ""}>${m}</option>`).join("")}</select></div>
      </label>
      <div class="chips" id="atajos-monto">${[10, 20, 50, 100, 500].map((n) => `<button class="chip" data-monto="${n}">${n}</button>`).join("")}</div>
      <div id="resultados" class="resultados-conversion"></div>
    </div>
    <p class="ayuda">${t.valores ? `Tasas del ${cuando}${t.fuente === "manual" ? " (escritas a mano)" : " (open.er-api.com)"}. Sin internet se usan estas.` : "Aún no hay tasas guardadas: ábrela con internet o escríbelas a mano."}</p>
    <div class="botones-fila">
      <button class="boton" data-tasas="actualizar">↻ Actualizar tasas</button>
      <button class="boton" data-tasas="manual">Escribir tasa a mano</button>
    </div>
    <h2 class="subtitulo">Tabla rápida</h2>
    <div id="tabla-rapida"></div>
    <p class="ayuda">Es la tasa de referencia: en casas de cambio y con tarjeta suele ser un poco peor.</p>`;
}

function convertir(valor, de, a) {
  const v = estado.datos.tasas.valores;
  if (!v || !v[de] || !v[a]) return null;
  return (valor / v[de]) * v[a];
}
function calcular() {
  const monto = Number($("#monto")?.value) || 0;
  const de = $("#moneda-desde")?.value;
  if (!de) return;
  guardarPreferencia("monto", String($("#monto").value));
  guardarPreferencia("moneda", de);
  const monedas = monedasDelViaje().filter((m) => m !== de);
  const res = monedas.map((m) => {
    const x = convertir(monto, de, m);
    return `<div class="resultado"><span class="res-moneda">${m}</span><b>${x == null ? "—" : dinero(x, m)}</b><span class="sutil">${MONEDAS[m]?.nombre || ""}</span></div>`;
  }).join("");
  $("#resultados").innerHTML = res;
  const montos = de === "COP" ? [10000, 50000, 100000, 200000, 500000] : de === "USD" ? [1, 5, 10, 20, 50, 100] : [1, 5, 10, 20, 50, 100, 200];
  const otras = monedasDelViaje().filter((m) => m !== de);
  $("#tabla-rapida").innerHTML = estado.datos.tasas.valores ? `<table class="tabla"><thead><tr><th>${de}</th>${otras.map((m) => `<th>${m}</th>`).join("")}</tr></thead>
    <tbody>${montos.map((n) => `<tr><td>${dinero(n, de)}</td>${otras.map((m) => `<td>${dinero(convertir(n, de, m), m)}</td>`).join("")}</tr>`).join("")}</tbody></table>` : "";
}
document.addEventListener("input", (e) => { if (e.target.id === "monto") calcular(); });
document.addEventListener("change", (e) => { if (e.target.id === "moneda-desde") calcular(); });

async function actualizarTasas({ silencioso = false } = {}) {
  try {
    const r = await fetch("https://open.er-api.com/v6/latest/USD", { cache: "no-store" });
    const j = await r.json();
    if (j.result !== "success") throw new Error("respuesta");
    const valores = {};
    for (const m of Object.keys(MONEDAS)) if (j.rates[m]) valores[m] = j.rates[m];
    estado.datos.tasas = { base: "USD", valores, fecha: (j.time_last_update_unix || Date.now() / 1000) * 1000, fuente: "open.er-api.com" };
    guardar();
    if (vista === "dinero") pintarTodo();
    if (!silencioso) mostrarToast("Tasas actualizadas");
  } catch {
    if (!silencioso) mostrarToast("No pude traer las tasas (¿sin internet?). Se siguen usando las guardadas.");
  }
}
function tasaManual() {
  const monedas = monedasDelViaje().filter((m) => m !== "USD");
  const v = estado.datos.tasas.valores || { USD: 1 };
  for (const m of monedas) {
    const r = prompt(`¿Cuántos ${m} da 1 dólar (USD)?`, v[m] ? String(Math.round(v[m] * 10000) / 10000) : "");
    if (r === null) return;
    const n = Number(r.replace(/\./g, (x, i, s) => (s.indexOf(",") >= 0 ? "" : x)).replace(",", "."));
    if (n > 0) v[m] = n;
  }
  v.USD = 1;
  estado.datos.tasas = { base: "USD", valores: v, fecha: Date.now(), fuente: "manual" };
  guardar();
  pintarTodo();
}

// ---------- clics en las vistas ----------
document.addEventListener("click", async (e) => {
  const t = e.target;
  const el = (sel) => t.closest(sel);
  let b;
  if ((b = el("[data-copiar]"))) {
    e.stopPropagation();
    try { await navigator.clipboard.writeText(b.dataset.copiar); mostrarToast("Copiado"); } catch { prompt("Cópialo:", b.dataset.copiar); }
    return;
  }
  if (el("[data-no-editar]") || el("a[href]")) return;
  if ((b = el("[data-ver-doc]")) && !el("[data-editar-documento]")) { abrirVisor([b.dataset.verDoc]); return; }
  if ((b = el("[data-editar-documento]"))) { abrirDocumento(b.dataset.editarDocumento); return; }
  if (el("[data-nuevo-documento]")) { abrirDocumento(null); return; }
  if (el("[data-frontera]")) { abrirVisor(documentosDelViaje().filter((d) => d.frontera).map((d) => d.id)); return; }
  if ((b = el("[data-editar-evento]"))) { abrirEvento(b.dataset.editarEvento); return; }
  if ((b = el("[data-nuevo-evento]"))) { abrirEvento(null, b.dataset.nuevoEvento || null); return; }
  if ((b = el("[data-editar-lugar]"))) { abrirLugar(b.dataset.editarLugar); return; }
  if (el("[data-nuevo-lugar]")) { abrirLugar(null); return; }
  if ((b = el("[data-editar-contacto]"))) { abrirContacto(b.dataset.editarContacto); return; }
  if (el("[data-nuevo-contacto]")) { abrirContacto(null); return; }
  if ((b = el("[data-ir]"))) { irA(b.dataset.ir); return; }
  if ((b = el("[data-exportar-mapa]"))) {
    const v = viajeActual();
    const tipo = b.dataset.exportarMapa;
    const nombre = `${(v.nombre || "viaje").replace(/[^\p{L}\p{N} _-]+/gu, "").trim() || "viaje"}.${tipo}`;
    descargar(nombre, tipo === "kml" ? kml(v, delViaje("lugares")) : gpx(v, delViaje("lugares")), tipo === "kml" ? "application/vnd.google-earth.kml+xml" : "application/gpx+xml");
    return;
  }
  if ((b = el("[data-plantilla]"))) { agregarPlantilla(b.dataset.plantilla); return; }
  if ((b = el("[data-quitar-maleta]"))) {
    estado.datos.maleta = estado.datos.maleta.filter((m) => m.id !== b.dataset.quitarMaleta);
    guardar(); pintarTodo(); return;
  }
  if ((b = el("[data-maleta-accion]"))) { accionMaleta(b.dataset.maletaAccion); return; }
  if ((b = el("[data-monto]"))) { $("#monto").value = b.dataset.monto; calcular(); return; }
  if ((b = el("[data-tasas]"))) { b.dataset.tasas === "manual" ? tasaManual() : actualizarTasas(); return; }
});

document.addEventListener("toggle", (e) => {
  if (e.target.matches?.("[data-guia-mapas]")) guardarPreferencia("guia-mapas", e.target.open);
}, true);

document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.matches("[data-maleta]")) {
    const m = buscar("maleta", t.dataset.maleta);
    if (m) { m.hecho = t.checked; guardar(); pintarTodo(); }
  }
  if (t.matches("[data-importar-viaje]")) importarViaje(t);
});

document.addEventListener("submit", (e) => {
  if (e.target.id !== "form-maleta") return;
  e.preventDefault();
  const f = e.target;
  const texto = f.texto.value.trim();
  if (!texto) return;
  const grupo = f.grupo.value.trim() || "Otros";
  guardarPreferencia("grupo-maleta", grupo);
  estado.datos.maleta.push({ id: nuevoId(), viajeId: estado.viajeId, texto, grupo, hecho: false, orden: Date.now() });
  guardar();
  pintarTodo();
  $("#form-maleta input[name=texto]")?.focus();
});

function agregarPlantilla(id) {
  const p = [...PLANTILLAS_BASE, ...estado.datos.plantillas].find((x) => x.id === id);
  if (!p) return;
  const ya = new Set(delViaje("maleta").map((m) => normalizar(m.texto)));
  let n = 0, orden = Date.now();
  for (const [grupo, texto] of p.items) {
    if (ya.has(normalizar(texto))) continue;
    estado.datos.maleta.push({ id: nuevoId(), viajeId: estado.viajeId, texto, grupo, hecho: false, orden: orden++ });
    n++;
  }
  guardar();
  pintarTodo();
  mostrarToast(n ? `${n} cosas agregadas de «${p.nombre}»` : "Ya estaba todo en la lista");
}
function accionMaleta(accion) {
  const items = delViaje("maleta");
  if (accion === "desmarcar") { for (const m of items) m.hecho = false; guardar(); pintarTodo(); }
  if (accion === "vaciar" && confirm("¿Vaciar la lista de este viaje?")) {
    const antes = clonar(estado.datos.maleta);
    estado.datos.maleta = estado.datos.maleta.filter((m) => m.viajeId !== estado.viajeId);
    guardar(); pintarTodo();
    mostrarToast("Lista vaciada", { deshacer: () => { estado.datos.maleta = antes; guardar(); pintarTodo(); } });
  }
  if (accion === "plantilla") {
    const nombre = prompt("Nombre de la plantilla:", viajeActual().nombre);
    if (!nombre) return;
    estado.datos.plantillas.push({ id: nuevoId(), nombre, items: items.map((m) => [m.grupo || "Otros", m.texto]), orden: Date.now() });
    guardar(); pintarTodo(); mostrarToast("Plantilla guardada");
  }
}

// ---------- diálogos de edición ----------
const opciones = (obj, sel, { vacio = null } = {}) =>
  (vacio != null ? `<option value="">${vacio}</option>` : "") + Object.entries(obj).map(([k, v]) => `<option value="${k}" ${k === sel ? "selected" : ""}>${v.icono ? `${v.icono} ` : ""}${escapar(v.nombre)}</option>`).join("");
const opcionesPais = (sel) => `<option value="">—</option>` + Object.entries(PAISES).map(([k, p]) => `<option value="${k}" ${k === sel ? "selected" : ""}>${p.bandera} ${p.nombre}</option>`).join("");

function cerrarCon(dlg, fn) {
  dlg.close();
  fn();
  guardar();
  pintarTodo();
}

// Viaje
let viajeEditando = null;
let paisesElegidos = [];
function abrirViaje(id) {
  const v = id ? buscar("viajes", id) : null;
  viajeEditando = id;
  const f = $("#form-viaje");
  f.reset();
  $("#titulo-viaje").textContent = v ? "Editar viaje" : "Nuevo viaje";
  f.nombre.value = v?.nombre || "";
  f.inicio.value = v?.inicio || "";
  f.fin.value = v?.fin || "";
  f.viajeros.value = (v?.viajeros || []).join(", ");
  f.idioma.value = v?.idioma || "es";
  paisesElegidos = [...(v?.paises || [])];
  pintarPaisesViaje();
  $("#boton-borrar-viaje").classList.toggle("oculto", !v);
  $("#error-viaje").textContent = "";
  $("#dialogo-ajustes").open && $("#dialogo-ajustes").close();
  $("#dialogo-viaje").showModal();
}
function pintarPaisesViaje() {
  $("#viaje-paises").innerHTML = Object.entries(PAISES).map(([k, p]) =>
    `<button type="button" class="chip" data-pais="${k}" aria-pressed="${paisesElegidos.includes(k)}">${p.bandera} ${p.nombre}</button>`).join("");
}
$("#viaje-paises").addEventListener("click", (e) => {
  const b = e.target.closest("[data-pais]");
  if (!b) return;
  const p = b.dataset.pais;
  paisesElegidos = paisesElegidos.includes(p) ? paisesElegidos.filter((x) => x !== p) : [...paisesElegidos, p];
  pintarPaisesViaje();
});
$("#form-viaje").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target;
  if (f.fin.value < f.inicio.value) { $("#error-viaje").textContent = "El regreso es antes de la salida."; return; }
  cerrarCon($("#dialogo-viaje"), () => {
    let v = viajeEditando ? buscar("viajes", viajeEditando) : null;
    if (!v) { v = { id: nuevoId() }; estado.datos.viajes.push(v); }
    Object.assign(v, {
      nombre: f.nombre.value.trim(), inicio: f.inicio.value, fin: f.fin.value, paises: paisesElegidos,
      viajeros: f.viajeros.value.split(",").map((x) => x.trim()).filter(Boolean), idioma: f.idioma.value,
    });
    estado.viajeId = v.id;
    guardarPreferencia("viaje", v.id);
  });
});
$("#boton-borrar-viaje").addEventListener("click", () => {
  const v = buscar("viajes", viajeEditando);
  if (!v || !confirm(`¿Borrar «${v.nombre}» con su plan, lugares, contactos, maleta y documentos propios? No se puede deshacer.`)) return;
  cerrarCon($("#dialogo-viaje"), () => {
    for (const d of estado.datos.documentos.filter((d) => d.viajeId === v.id)) quitarArchivosDe(d.id);
    for (const c of ["eventos", "lugares", "contactos", "maleta", "documentos"]) estado.datos[c] = estado.datos[c].filter((x) => x.viajeId !== v.id);
    estado.datos.viajes = estado.datos.viajes.filter((x) => x.id !== v.id);
    estado.viajeId = viajeSugerido()?.id || null;
  });
});

// Evento
let eventoEditando = null;
let tipoEvento = "actividad";
function abrirEvento(id, fecha = null) {
  const ev = id ? buscar("eventos", id) : null;
  eventoEditando = id;
  tipoEvento = ev?.tipo || "actividad";
  const f = $("#form-evento");
  f.reset();
  $("#titulo-evento").textContent = ev ? "Editar" : "Nuevo en el plan";
  for (const k of ["titulo", "fecha", "hora", "fechaFin", "horaFin", "desde", "hasta", "codigo", "proveedor", "direccion", "notas"]) f[k].value = ev?.[k] || "";
  if (!ev && fecha) f.fecha.value = fecha;
  $("#evento-lugar").innerHTML = `<option value="">—</option>` + delViaje("lugares").map((l) => `<option value="${l.id}" ${l.id === ev?.lugarId ? "selected" : ""}>${TIPOS_LUGAR[l.tipo]?.icono || "📍"} ${escapar(l.nombre)}</option>`).join("");
  $("#evento-pais").innerHTML = opcionesPais(ev?.pais ?? (fecha ? paisDelDia(fecha) : ""));
  $("#boton-borrar-evento").classList.toggle("oculto", !ev);
  $("#error-evento").textContent = "";
  pintarTipoEvento();
  $("#dialogo-evento").showModal();
}
function pintarTipoEvento() {
  $("#evento-tipos").innerHTML = Object.entries(TIPOS_EVENTO).map(([k, t]) => `<button type="button" class="chip" data-tipo="${k}" aria-pressed="${k === tipoEvento}">${t.icono} ${t.nombre}</button>`).join("");
  const hotel = tipoEvento === "hotel";
  const transp = ["vuelo", "bus", "tren"].includes(tipoEvento);
  $("#et-fecha").textContent = hotel ? "Llegada (check-in)" : transp ? "Sale" : "Fecha";
  $("#et-hora").textContent = hotel ? "Hora de check-in" : "Hora";
  $("#et-fecha-fin").textContent = hotel ? "Salida (check-out)" : transp ? "Llega" : "Termina (si dura varios días)";
  $("#et-hora-fin").textContent = hotel ? "Hora de check-out" : transp ? "Hora de llegada" : "Hora de fin";
  for (const el of $$("#form-evento .solo-transporte")) el.classList.toggle("oculto", !transp);
  $("#form-evento").fechaFin.required = hotel;
}
$("#evento-tipos").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tipo]");
  if (b) { tipoEvento = b.dataset.tipo; pintarTipoEvento(); }
});
$("#form-evento").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target;
  if (f.fechaFin.value && f.fecha.value && f.fechaFin.value < f.fecha.value) { $("#error-evento").textContent = "La fecha final es antes de la inicial."; return; }
  cerrarCon($("#dialogo-evento"), () => {
    let ev = eventoEditando ? buscar("eventos", eventoEditando) : null;
    if (!ev) { ev = { id: nuevoId(), viajeId: estado.viajeId }; estado.datos.eventos.push(ev); }
    ev.tipo = tipoEvento;
    for (const k of ["titulo", "fecha", "hora", "fechaFin", "horaFin", "desde", "hasta", "codigo", "proveedor", "direccion", "notas", "lugarId", "pais"]) {
      const val = f[k].value.trim();
      if (val) ev[k] = val; else delete ev[k];
    }
  });
});
$("#boton-borrar-evento").addEventListener("click", () => {
  const ev = buscar("eventos", eventoEditando);
  if (!ev) return;
  const antes = clonar(estado.datos);
  cerrarCon($("#dialogo-evento"), () => {
    estado.datos.eventos = estado.datos.eventos.filter((x) => x.id !== ev.id);
    for (const d of estado.datos.documentos) if (d.eventoId === ev.id) delete d.eventoId;
  });
  mostrarToast("Borrado del plan", { deshacer: () => { estado.datos = antes; guardar(); pintarTodo(); } });
});

// Lugar
let lugarEditando = null;
function abrirLugar(id) {
  const l = id ? buscar("lugares", id) : null;
  lugarEditando = id;
  const f = $("#form-lugar");
  f.reset();
  $("#titulo-lugar").textContent = l ? "Editar lugar" : "Nuevo lugar";
  f.nombre.value = l?.nombre || "";
  $("#lugar-tipo").innerHTML = opciones(TIPOS_LUGAR, l?.tipo || "atraccion");
  f.ubicacion.value = l?.lat != null ? `${l.lat}, ${l.lon}` : "";
  f.direccion.value = l?.direccion || "";
  f.notas.value = l?.notas || "";
  $("#boton-borrar-lugar").classList.toggle("oculto", !l);
  $("#error-lugar").textContent = "";
  $("#dialogo-lugar").showModal();
}
$("#boton-aqui").addEventListener("click", () => {
  if (!navigator.geolocation) return;
  $("#boton-aqui").textContent = "Buscando…";
  navigator.geolocation.getCurrentPosition(
    (p) => { $("#form-lugar").ubicacion.value = `${p.coords.latitude.toFixed(6)}, ${p.coords.longitude.toFixed(6)}`; $("#boton-aqui").textContent = "📍 Usar mi ubicación"; },
    () => { $("#error-lugar").textContent = "No pude leer tu ubicación."; $("#boton-aqui").textContent = "📍 Usar mi ubicación"; },
    { enableHighAccuracy: true, timeout: 15000 },
  );
});
$("#form-lugar").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target;
  const texto = f.ubicacion.value.trim();
  const c = texto ? coordenadasDe(texto) : null;
  if (texto && !c) {
    $("#error-lugar").textContent = "No encuentro coordenadas en eso. Los enlaces cortos (maps.app.goo.gl) no las traen: abre el enlace y copia las coordenadas.";
    return;
  }
  cerrarCon($("#dialogo-lugar"), () => {
    let l = lugarEditando ? buscar("lugares", lugarEditando) : null;
    if (!l) { l = { id: nuevoId(), viajeId: estado.viajeId }; estado.datos.lugares.push(l); }
    Object.assign(l, { nombre: f.nombre.value.trim(), tipo: f.tipo.value, direccion: f.direccion.value.trim(), notas: f.notas.value.trim() });
    if (c) { l.lat = c.lat; l.lon = c.lon; } else { delete l.lat; delete l.lon; }
  });
});
$("#boton-borrar-lugar").addEventListener("click", () => {
  const l = buscar("lugares", lugarEditando);
  if (!l || !confirm(`¿Borrar «${l.nombre}»?`)) return;
  cerrarCon($("#dialogo-lugar"), () => {
    estado.datos.lugares = estado.datos.lugares.filter((x) => x.id !== l.id);
    for (const ev of estado.datos.eventos) if (ev.lugarId === l.id) delete ev.lugarId;
  });
});

// Contacto
let contactoEditando = null;
function abrirContacto(id) {
  const c = id ? buscar("contactos", id) : null;
  contactoEditando = id;
  const f = $("#form-contacto");
  f.reset();
  $("#titulo-contacto").textContent = c ? "Editar contacto" : "Nuevo contacto";
  f.nombre.value = c?.nombre || "";
  $("#contacto-tipo").innerHTML = opciones(TIPOS_CONTACTO, c?.tipo || "persona");
  $("#contacto-pais").innerHTML = opcionesPais(c?.pais || "");
  f.telefono.value = c?.telefono || "";
  f.whatsapp.checked = !!c?.whatsapp;
  f.direccion.value = c?.direccion || "";
  f.notas.value = c?.notas || "";
  $("#boton-borrar-contacto").classList.toggle("oculto", !c);
  $("#dialogo-contacto").showModal();
}
$("#form-contacto").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target;
  cerrarCon($("#dialogo-contacto"), () => {
    let c = contactoEditando ? buscar("contactos", contactoEditando) : null;
    if (!c) { c = { id: nuevoId(), viajeId: estado.viajeId }; estado.datos.contactos.push(c); }
    Object.assign(c, { nombre: f.nombre.value.trim(), tipo: f.tipo.value, pais: f.pais.value, telefono: f.telefono.value.trim(), whatsapp: f.whatsapp.checked, direccion: f.direccion.value.trim(), notas: f.notas.value.trim() });
  });
});
$("#boton-borrar-contacto").addEventListener("click", () => {
  const c = buscar("contactos", contactoEditando);
  if (!c || !confirm(`¿Borrar «${c.nombre}»?`)) return;
  cerrarCon($("#dialogo-contacto"), () => { estado.datos.contactos = estado.datos.contactos.filter((x) => x.id !== c.id); });
});

// Documento
let docEditando = null;
let archivosNuevos = []; // { id, blob, nombre } aún sin guardar
let archivosQuitados = [];
function abrirDocumento(id) {
  const d = id ? buscar("documentos", id) : null;
  docEditando = id;
  archivosNuevos = [];
  archivosQuitados = [];
  const f = $("#form-documento");
  f.reset();
  $("#titulo-documento").textContent = d ? "Editar documento" : "Nuevo documento";
  f.nombre.value = d?.nombre || "";
  $("#documento-categoria").innerHTML = opciones(CATEGORIAS_DOC, d?.categoria || "identidad");
  f.persona.value = d?.persona || "";
  f.numero.value = d?.numero || "";
  f.vence.value = d?.vence || "";
  f.notas.value = d?.notas || "";
  f.todos.checked = d ? d.viajeId == null : false;
  f.frontera.checked = !!d?.frontera;
  $("#lista-viajeros").innerHTML = (viajeActual()?.viajeros || []).map((p) => `<option value="${escapar(p)}">`).join("");
  $("#documento-evento").innerHTML = `<option value="">—</option>` + eventosOrdenados().filter((e) => e.tipo !== "pendiente").map((e) =>
    `<option value="${e.id}" ${e.id === d?.eventoId ? "selected" : ""}>${TIPOS_EVENTO[e.tipo]?.icono || ""} ${e.fecha ? `${fechaCorta(e.fecha)} · ` : ""}${escapar(e.titulo)}</option>`).join("");
  $("#boton-borrar-documento").classList.toggle("oculto", !d);
  $("#error-documento").textContent = "";
  pintarArchivosDialogo();
  $("#dialogo-documento").showModal();
}
async function pintarArchivosDialogo() {
  const existentes = docEditando ? archivosDe(docEditando).filter((a) => !archivosQuitados.includes(a.id)) : [];
  const cont = $("#documento-archivos");
  const items = [
    ...existentes.map((a) => ({ id: a.id, nombre: a.nombre, mime: a.mime, nuevo: false })),
    ...archivosNuevos.map((a) => ({ id: a.id, nombre: a.nombre, mime: a.blob.type, nuevo: true, blob: a.blob })),
  ];
  cont.innerHTML = items.map((a) => `<div class="miniatura" data-id="${a.id}">
    <div class="mini-img" data-mini="${a.id}">${a.mime === "application/pdf" ? "PDF" : ""}</div>
    <span class="mini-nombre">${escapar(a.nombre || "")}</span>
    <button type="button" class="quitar" data-quitar-archivo="${a.id}" aria-label="Quitar">×</button></div>`).join("") || `<p class="vacio" style="padding:4px 0">Sin archivos todavía.</p>`;
  for (const a of items) {
    if (a.mime === "application/pdf") continue;
    const u = a.nuevo ? URL.createObjectURL(a.blob) : await urlDe(a.id);
    const el = cont.querySelector(`[data-mini="${a.id}"]`);
    if (el && u) el.style.backgroundImage = `url("${u}")`;
  }
}
$("#documento-archivos").addEventListener("click", (e) => {
  const b = e.target.closest("[data-quitar-archivo]");
  if (!b) return;
  const id = b.dataset.quitarArchivo;
  if (archivosNuevos.some((a) => a.id === id)) archivosNuevos = archivosNuevos.filter((a) => a.id !== id);
  else archivosQuitados.push(id);
  pintarArchivosDialogo();
});
async function recibirArchivos(lista) {
  for (const archivo of lista) {
    if (!/^image\/|^application\/pdf$/.test(archivo.type)) { mostrarToast(`«${archivo.name}» no es foto ni PDF.`); continue; }
    if (archivo.size > 40 * 1024 * 1024) { mostrarToast(`«${archivo.name}» pesa más de 40 MB.`); continue; }
    const blob = await A.prepararImagen(archivo);
    archivosNuevos.push({ id: nuevoId(), blob, nombre: archivo.name || "foto.jpg" });
  }
  const f = $("#form-documento");
  if (!f.nombre.value && archivosNuevos[0]) f.nombre.value = archivosNuevos[0].nombre.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").slice(0, 60);
  pintarArchivosDialogo();
}
$("#doc-camara").addEventListener("change", (e) => { recibirArchivos([...e.target.files]); e.target.value = ""; });
$("#doc-archivos").addEventListener("change", (e) => { recibirArchivos([...e.target.files]); e.target.value = ""; });

$("#form-documento").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const dlg = $("#dialogo-documento");
  let d = docEditando ? buscar("documentos", docEditando) : null;
  if (!d) { d = { id: nuevoId() }; estado.datos.documentos.push(d); }
  Object.assign(d, {
    nombre: f.nombre.value.trim(), categoria: f.categoria.value, persona: f.persona.value.trim(), numero: f.numero.value.trim(),
    vence: f.vence.value, notas: f.notas.value.trim(), frontera: f.frontera.checked, viajeId: f.todos.checked ? null : estado.viajeId,
  });
  if (f.eventoId.value && !f.todos.checked) d.eventoId = f.eventoId.value; else delete d.eventoId;
  for (const k of ["persona", "numero", "vence", "notas"]) if (!d[k]) delete d[k];
  for (const id of archivosQuitados) quitarArchivo(id);
  let orden = archivosDe(d.id).length;
  for (const a of archivosNuevos) {
    await A.guardarLocal(a.id, a.blob);
    estado.datos.archivos.push({ id: a.id, docId: d.id, nombre: a.nombre, mime: a.blob.type || "application/octet-stream", bytes: a.blob.size, orden: orden++ });
  }
  archivosNuevos = [];
  dlg.close();
  guardar();
  pintarTodo();
});
function quitarArchivo(id) {
  estado.datos.archivos = estado.datos.archivos.filter((a) => a.id !== id);
  URL.revokeObjectURL(urls.get(id) || "");
  urls.delete(id);
  A.marcarParaBorrar(id);
}
function quitarArchivosDe(docId) { for (const a of archivosDe(docId)) quitarArchivo(a.id); }
$("#boton-borrar-documento").addEventListener("click", () => {
  const d = buscar("documentos", docEditando);
  if (!d || !confirm(`¿Borrar «${d.nombre}» y sus archivos? También se borran de tu repo.`)) return;
  cerrarCon($("#dialogo-documento"), () => {
    quitarArchivosDe(d.id);
    estado.datos.documentos = estado.datos.documentos.filter((x) => x.id !== d.id);
  });
});

// ---------- visor (también «modo frontera») ----------
let secuencia = [];
let posicion = 0;
let giro = 0;
let candado = null;
async function abrirVisor(ids) {
  secuencia = ids.filter((id) => buscar("documentos", id));
  if (!secuencia.length) return;
  posicion = 0;
  giro = 0;
  $("#visor").showModal();
  try { candado = await navigator.wakeLock?.request("screen"); } catch {}
  pintarVisor();
}
$("#visor").addEventListener("close", () => {
  candado?.release?.().catch(() => {});
  candado = null;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  $("#visor-cuerpo").innerHTML = "";
});
$("#visor-girar").addEventListener("click", () => { giro = (giro + 90) % 360; $("#visor-cuerpo").dataset.giro = giro; });
$("#visor-completa").addEventListener("click", () => {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else $("#visor").requestFullscreen?.().catch(() => {});
});
$("#visor-pie").addEventListener("click", (e) => {
  const b = e.target.closest("[data-paso]");
  if (!b) return;
  posicion = Math.max(0, Math.min(secuencia.length - 1, posicion + Number(b.dataset.paso)));
  giro = 0;
  pintarVisor();
});

let pdfjs = null;
async function cargarPdf() {
  if (pdfjs) return pdfjs;
  pdfjs = await import("./vendor/pdf.min.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdf.worker.min.mjs", import.meta.url).href;
  return pdfjs;
}
async function pintarVisor() {
  const d = buscar("documentos", secuencia[posicion]);
  const cuerpo = $("#visor-cuerpo");
  cuerpo.dataset.giro = giro;
  $("#visor-titulo").innerHTML = `${escapar(d.nombre)}${d.persona ? ` <span class="sutil">· ${escapar(d.persona)}</span>` : ""}${d.numero ? ` <span class="sutil">· Nº ${escapar(d.numero)}</span>` : ""}`;
  $("#visor-pie").innerHTML = secuencia.length > 1
    ? `<button class="boton" data-paso="-1" ${posicion === 0 ? "disabled" : ""}>← Anterior</button><span>${posicion + 1} de ${secuencia.length}</span><button class="boton" data-paso="1" ${posicion === secuencia.length - 1 ? "disabled" : ""}>Siguiente →</button>`
    : `<span class="sutil">Sube el brillo de la pantalla si lo van a escanear.</span>`;
  const arch = archivosDe(d.id);
  cuerpo.innerHTML = arch.length ? "" : `<p class="visor-vacio">Este documento no tiene archivos.${d.notas ? `<br><br>${escapar(d.notas)}` : ""}</p>`;
  const token = secuencia[posicion];
  for (const a of arch) {
    const blob = await A.leerLocal(a.id);
    if (secuencia[posicion] !== token) return;
    if (!blob) { cuerpo.insertAdjacentHTML("beforeend", `<p class="visor-vacio">☁️ «${escapar(a.nombre)}» todavía no está en este dispositivo. Ábrelo con internet para bajarlo.</p>`); continue; }
    if (blob.type === "application/pdf") {
      try {
        const lib = await cargarPdf();
        const pdf = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
        for (let i = 1; i <= pdf.numPages; i++) {
          const pag = await pdf.getPage(i);
          const ancho = Math.min(cuerpo.clientWidth || 800, 1400);
          const base = pag.getViewport({ scale: 1 });
          const escala = (ancho / base.width) * (window.devicePixelRatio || 1);
          const vp = pag.getViewport({ scale: escala });
          const c = document.createElement("canvas");
          c.width = vp.width; c.height = vp.height;
          c.className = "pagina";
          await pag.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
          if (secuencia[posicion] !== token) return;
          cuerpo.append(c);
        }
      } catch (err) {
        cuerpo.insertAdjacentHTML("beforeend", `<p class="visor-vacio">No pude mostrar el PDF (${escapar(err.message)}).</p>`);
      }
    } else {
      const img = new Image();
      img.className = "pagina";
      img.alt = a.nombre || d.nombre;
      img.src = await urlDe(a.id);
      cuerpo.append(img);
    }
  }
  if (d.notas && arch.length) cuerpo.insertAdjacentHTML("beforeend", `<p class="visor-notas">${escapar(d.notas)}</p>`);
}
document.addEventListener("visibilitychange", async () => {
  if (document.visibilityState === "visible" && $("#visor").open && !candado) { try { candado = await navigator.wakeLock?.request("screen"); } catch {} }
});

// ---------- sincronización de archivos ----------
let ultimaSyncArchivos = 0;
let pendienteArchivos = null;
async function sincronizarArchivos({ forzar = false } = {}) {
  const cfg = (() => { try { return JSON.parse(localStorage.getItem("viaje:sync")); } catch { return null; } })();
  if (!cfg?.token || !navigator.onLine) return;
  const espera = 8000 - (Date.now() - ultimaSyncArchivos);
  if (!forzar && espera > 0) {
    // Se juntan las llamadas seguidas en una sola, un poco después.
    clearTimeout(pendienteArchivos);
    pendienteArchivos = setTimeout(() => sincronizarArchivos(), espera + 200);
    return;
  }
  ultimaSyncArchivos = Date.now();
  const r = await A.sincronizarArchivos({
    archivos: estado.datos.archivos, store: sync.store, cfg,
    alProgreso: (texto) => { const el = $("#estado-archivos"); if (el && texto) el.textContent = texto; },
  });
  if (r.bajados && vista === "documentos") pintarTodo();
  else if (vista === "documentos") pintarMiniaturas();
  if (r.errores.length) console.warn("Archivos:", r.errores);
  if (forzar) mostrarToast(r.errores.length ? `Hubo ${r.errores.length} error(es) con los archivos.` : `Archivos al día (${r.subidos} subidos, ${r.bajados} bajados).`);
  if ($("#dialogo-ajustes").open) pintarAjustesOffline();
}

// ---------- estado de la sincronización ----------
const TEXTO_SYNC = {
  [ESTADOS.SIN_CONFIGURAR]: "Sin conectar",
  [ESTADOS.BLOQUEADO]: "Falta contraseña",
  [ESTADOS.SINCRONIZADO]: "Sincronizado",
  [ESTADOS.PENDIENTE]: "Guardando…",
  [ESTADOS.SINCRONIZANDO]: "Sincronizando…",
  [ESTADOS.ERROR]: "Error",
  [ESTADOS.SIN_CONEXION]: "Sin conexión",
};
function pintarEstadoSync(e, mensaje) {
  const b = $("#boton-sync");
  b.dataset.estado = e;
  $(".texto", b).textContent = TEXTO_SYNC[e] || e;
  b.title = mensaje || TEXTO_SYNC[e] || "";
  const avisos = $("#avisos");
  if (e === ESTADOS.ERROR) {
    avisos.innerHTML = `<div class="aviso alerta"><p><b>No se pudo sincronizar.</b> ${escapar(mensaje)} Todo sigue guardado en este dispositivo.</p>
      <button class="boton" data-accion-app="reintentar">Reintentar</button></div>`;
  } else if (e === ESTADOS.BLOQUEADO) {
    avisos.innerHTML = `<div class="aviso alerta"><p>${escapar(mensaje || "Escribe tu contraseña de cifrado para sincronizar en este dispositivo.")}</p>
      <button class="boton primario" data-accion-app="desbloquear">Escribir contraseña</button></div>`;
  } else if (e === ESTADOS.SIN_CONFIGURAR && !preferencia("aviso-sync-oculto", false) && estado.datos?.viajes.length) {
    avisos.innerHTML = `<div class="aviso"><p>El viaje está guardado solo en este dispositivo. Conecta tu repo privado de GitHub para tenerlo también en el PC o el celular.</p>
      <button class="boton primario" data-accion-app="conectar">Conectar</button>
      <button class="boton fantasma" data-accion-app="ocultar-aviso-sync">Después</button></div>`;
  } else avisos.innerHTML = "";
  if ($("#dialogo-ajustes").open) pintarAjustesSync();
}

function pintarRed() { $("#sin-red").classList.toggle("oculto", navigator.onLine); }
window.addEventListener("online", () => { pintarRed(); sincronizarArchivos(); });
window.addEventListener("offline", pintarRed);

// ---------- toast ----------
let temporizadorToast;
function mostrarToast(texto, { deshacer = null } = {}) {
  document.querySelector(".toast")?.remove();
  const t = document.createElement("div");
  t.className = "toast";
  t.setAttribute("role", "status");
  t.innerHTML = `<span>${escapar(texto)}</span>${deshacer ? `<button>Deshacer</button>` : ""}`;
  if (deshacer) $("button", t).onclick = () => { deshacer(); t.remove(); };
  (document.querySelector("dialog[open]") || document.body).append(t);
  clearTimeout(temporizadorToast);
  temporizadorToast = setTimeout(() => t.remove(), deshacer ? 6000 : 3500);
}
ganchos.guardar = guardar;
ganchos.pintar = pintarTodo;
ganchos.toast = mostrarToast;

// ---------- acciones generales ----------
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-accion-app]");
  if (b) {
    switch (b.dataset.accionApp) {
      case "conectar": abrirConectar(); break;
      case "desbloquear": sync.sincronizar({ interactivo: true }); break;
      case "reintentar": case "sincronizar-ya": sync.sincronizar({ interactivo: true }); break;
      case "olvidar-clave":
        if (confirm("¿Olvidar la contraseña en este dispositivo? Se pedirá otra vez al sincronizar.")) sync.olvidarContrasena();
        break;
      case "ocultar-aviso-sync": guardarPreferencia("aviso-sync-oculto", true); $("#avisos").innerHTML = ""; break;
      case "desconectar":
        if (confirm("¿Desconectar este dispositivo de GitHub? Todo sigue aquí y en GitHub; solo deja de sincronizar.")) sync.desconectar();
        break;
      case "nuevo-viaje": abrirViaje(null); break;
      case "editar-viaje": if (estado.viajeId) abrirViaje(estado.viajeId); break;
      case "bajar-archivos": sincronizarArchivos({ forzar: true }); break;
    }
  }
  if (e.target.matches("[data-cerrar]")) e.target.closest("dialog").close();
});
document.querySelectorAll("dialog:not(.visor)").forEach((d) =>
  d.addEventListener("click", (e) => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
  }));

// ---------- ajustes ----------
$("#boton-ajustes").addEventListener("click", abrirAjustes);
$("#boton-sync").addEventListener("click", () => {
  if (sync.estado === ESTADOS.SIN_CONFIGURAR) abrirConectar();
  else { sync.sincronizar({ interactivo: true }); sincronizarArchivos({ forzar: true }); }
});
function abrirAjustes() {
  $("#version").textContent = VERSION;
  pintarAjustesApariencia();
  pintarAjustesSync();
  pintarAjustesOffline();
  $("#dialogo-ajustes").showModal();
}
function pintarAjustesApariencia() {
  const a = estado.datos.ajustes;
  for (const b of $("#opciones-tema").children) b.setAttribute("aria-pressed", String(b.dataset.tema === temaDispositivo()));
  $("#opciones-estilo").innerHTML = ESTILOS.map((x) => `<button type="button" class="estilo-opcion" data-estilo="${x.id}" aria-pressed="${x.id === a.estilo}">
    <span class="mini" style="background:${x.muestra[0]}" aria-hidden="true"><i style="background:${x.muestra[1]}"></i><i style="background:${x.muestra[2]}"></i><i style="background:${x.muestra[3]}"></i></span>
    <span class="nombre-estilo" style="font-family:${x.letra};font-weight:${x.peso}">${x.nombre}</span></button>`).join("");
}
$("#opciones-tema").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tema]");
  if (!b) return;
  try { localStorage.setItem(K_TEMA, b.dataset.tema); } catch {}
  aplicarApariencia();
  pintarAjustesApariencia();
});
$("#opciones-estilo").addEventListener("click", (e) => {
  const b = e.target.closest("[data-estilo]");
  if (!b) return;
  estado.datos.ajustes.estilo = b.dataset.estilo;
  aplicarApariencia();
  pintarAjustesApariencia();
  guardar();
});

async function pintarAjustesOffline() {
  const sw = "serviceWorker" in navigator && navigator.serviceWorker.controller;
  const r = await A.resumenLocal(estado.datos.archivos);
  const mb = (r.bytes / 1048576).toFixed(1);
  const partes = [sw ? "✅ La app ya abre sin internet en este dispositivo." : "⏳ Abre la app una vez más con internet para que quede instalada sin conexión."];
  partes.push(r.faltan ? `☁️ Faltan ${r.faltan} archivo(s) de documentos por bajar.` : `✅ Todos los documentos (${mb} MB) están en este dispositivo.`);
  if (r.sinSubir) partes.push(`⬆️ ${r.sinSubir} archivo(s) por subir a GitHub.`);
  if (estado.datos.tasas.valores) partes.push("✅ Tasas de cambio guardadas.");
  try {
    if (navigator.storage?.persisted && !(await navigator.storage.persisted())) partes.push("Toca «Guardar de forma permanente» para que Android no borre los datos si falta espacio.");
  } catch {}
  $("#info-offline").innerHTML = partes.join("<br>");
  $("#botones-offline").innerHTML = `<button class="boton" data-accion-app="bajar-archivos">Bajar/subir documentos ahora</button>
    <button class="boton" id="boton-persistir">Guardar de forma permanente</button>`;
  $("#boton-persistir").onclick = async () => {
    const ok = await navigator.storage?.persist?.().catch(() => false);
    mostrarToast(ok ? "Listo: Android no borrará estos datos." : "El navegador no lo permitió (instala la app en la pantalla de inicio e inténtalo otra vez).");
    pintarAjustesOffline();
  };
}

function pintarAjustesSync() {
  const c = sync.config;
  const info = $("#info-sync");
  const botones = $("#botones-sync");
  if (!c) {
    info.textContent = "No está conectada. El viaje vive solo en este dispositivo.";
    botones.innerHTML = `<button class="boton primario" data-accion-app="conectar">Conectar con GitHub</button>`;
    return;
  }
  const cuandoSync = sync.ultimaSincronizacion ? new Date(sync.ultimaSincronizacion).toLocaleString("es-CO") : "aún no";
  info.innerHTML = `Conectada a <code>${escapar(c.usuario)}/${escapar(c.repo)}</code> · ${escapar(TEXTO_SYNC[sync.estado])} · última revisión: ${escapar(cuandoSync)}`;
  botones.innerHTML = `
    <button class="boton" data-accion-app="sincronizar-ya">Sincronizar ahora</button>
    ${sync.estado === ESTADOS.BLOQUEADO ? `<button class="boton" data-accion-app="desbloquear">Escribir contraseña</button>` : ""}
    <button class="boton" data-accion-app="conectar">Cambiar conexión</button>
    <button class="boton" data-accion-app="olvidar-clave">Olvidar contraseña aquí</button>
    <button class="boton peligro" data-accion-app="desconectar">Desconectar</button>`;
}

function abrirConectar() {
  const f = $("#form-conectar");
  const c = sync.config;
  if (c) { f.usuario.value = c.usuario; f.repo.value = c.repo; }
  else if (!f.usuario.value) f.usuario.value = "airktcher27";
  $("#error-conectar").textContent = "";
  $("#dialogo-ajustes").open && $("#dialogo-ajustes").close();
  $("#dialogo-conectar").showModal();
}
$("#form-conectar").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const boton = $("#boton-conectar-ok");
  boton.disabled = true;
  boton.textContent = "Probando…";
  $("#error-conectar").textContent = "";
  try {
    $("#dialogo-conectar").close();
    await sync.configurar({ usuario: f.usuario.value, repo: f.repo.value, token: f.token.value });
    f.token.value = "";
    if (sync.estado === ESTADOS.SINCRONIZADO) { mostrarToast("Conectado con GitHub"); sincronizarArchivos({ forzar: true }); }
  } catch (err) {
    $("#error-conectar").textContent = err.message || String(err);
    $("#dialogo-conectar").showModal();
  } finally {
    boton.disabled = false;
    boton.textContent = "Conectar";
  }
});

function pedirContrasena({ isNew }) {
  return new Promise((resolver) => {
    const dlg = $("#dialogo-desbloquear");
    const f = $("#form-desbloquear");
    f.reset();
    $("#titulo-contrasena").textContent = isNew ? "Crea una contraseña de cifrado" : "Escribe tu contraseña de cifrado";
    $("#texto-contrasena").textContent = isNew
      ? "Cifra el viaje y los documentos antes de subirlos a GitHub. Usa la misma en el PC y en el celular. Si la pierdes, no se pueden recuperar."
      : "Es la contraseña con la que cifraste el viaje en tu otro dispositivo.";
    $("#repetir-contrasena").classList.toggle("oculto", !isNew);
    f.repetir.required = !!isNew;
    $("#error-desbloquear").textContent = "";
    const terminar = (valor) => {
      f.removeEventListener("submit", enviar);
      dlg.removeEventListener("close", cerrar);
      if (dlg.open) dlg.close();
      resolver(valor);
    };
    const enviar = (e) => {
      e.preventDefault();
      if (isNew && f.contrasena.value.length < 8) { $("#error-desbloquear").textContent = "Usa al menos 8 caracteres."; return; }
      if (isNew && f.contrasena.value !== f.repetir.value) { $("#error-desbloquear").textContent = "Las contraseñas no coinciden."; return; }
      terminar(f.contrasena.value);
    };
    const cerrar = () => terminar(null);
    f.addEventListener("submit", enviar);
    dlg.addEventListener("close", cerrar);
    dlg.showModal();
    f.contrasena.focus();
  });
}

// ---------- respaldo e importar ----------
function descargar(nombre, contenido, tipo) {
  const blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$("#boton-exportar").addEventListener("click", () => {
  descargar(`viaje-respaldo-${hoyISO()}.json`, JSON.stringify({ app: "viaje", version: VERSION, exportado: new Date().toISOString(), datos: estado.datos }, null, 2), "application/json");
});
$("#archivo-importar").addEventListener("change", async (e) => {
  const archivo = e.target.files[0];
  e.target.value = "";
  if (!archivo) return;
  try {
    const json = JSON.parse(await archivo.text());
    if (json.app !== "viaje" || !json.datos?.viajes) throw new Error("formato");
    if (!confirm("Esto reemplaza todos los datos por los del respaldo. ¿Seguir?")) return;
    const antes = clonar(estado.datos);
    estado.datos = normalizarDatos(json.datos);
    estado.viajeId = viajeSugerido()?.id || null;
    guardar(); aplicarApariencia(); pintarTodo();
    $("#dialogo-ajustes").close();
    mostrarToast("Respaldo restaurado", { deshacer: () => { estado.datos = antes; guardar(); pintarTodo(); } });
  } catch {
    mostrarToast("Ese archivo no es un respaldo de Viaje.");
  }
});
$("#archivo-viaje").addEventListener("change", (e) => importarViaje(e.target));

// Un viaje en un .json ({ tipo: "viaje", viaje, eventos, lugares, contactos, maleta }), p. ej. el que preparó Claude.
// Los ids que traiga se respetan: si lo importas dos veces, se actualiza en vez de duplicarse.
async function importarViaje(input) {
  const archivo = input.files[0];
  input.value = "";
  if (!archivo) return;
  try {
    const j = JSON.parse(await archivo.text());
    if (j.tipo !== "viaje" || !j.viaje?.inicio) throw new Error("formato");
    const v = { id: j.viaje.id || nuevoId(), paises: [], viajeros: [], idioma: "es", ...j.viaje };
    const existe = buscar("viajes", v.id);
    if (existe && !confirm(`«${existe.nombre}» ya existe. ¿Actualizarlo con lo del archivo? (lo que agregaste aparte se conserva)`)) return;
    const poner = (col, x) => {
      const i = estado.datos[col].findIndex((y) => y.id === x.id);
      if (i >= 0) estado.datos[col][i] = { ...estado.datos[col][i], ...x };
      else estado.datos[col].push(x);
    };
    poner("viajes", v);
    let orden = Date.now();
    for (const col of ["lugares", "eventos", "contactos", "maleta"]) {
      for (const x of j[col] || []) poner(col, { id: x.id || nuevoId(), viajeId: v.id, ...(col === "maleta" ? { hecho: false, orden: orden++ } : {}), ...x });
    }
    for (const d of j.documentos || []) poner("documentos", { id: d.id || nuevoId(), viajeId: v.id, ...d });
    // Lo que el archivo pide quitar (p. ej. un pendiente que ya se resolvió).
    for (const [col, ids] of Object.entries(j.borrar || {})) {
      if (!["eventos", "lugares", "contactos", "maleta"].includes(col) || !Array.isArray(ids)) continue;
      estado.datos[col] = estado.datos[col].filter((x) => !(x.viajeId === v.id && ids.includes(x.id)));
    }
    estado.viajeId = v.id;
    guardarPreferencia("viaje", v.id);
    guardar();
    pintarTodo();
    $("#dialogo-ajustes").open && $("#dialogo-ajustes").close();
    mostrarToast(`Viaje «${v.nombre}» ${existe ? "actualizado" : "importado"}`);
  } catch {
    mostrarToast("Ese archivo no es un viaje para importar.");
  }
}

// ---------- arranque ----------
estado.datos = normalizarDatos(clonar(sync.datos));
const guardado = preferencia("viaje", null);
estado.viajeId = (guardado && buscar("viajes", guardado)?.id) || viajeSugerido()?.id || null;
aplicarApariencia();
listo = true;
pintarRed();
pintarTodo();
pintarEstadoSync(sync.estado, sync.mensaje);
sync.iniciar();
// Las tasas se refrescan solas si tienen más de 12 horas y hay internet.
if (navigator.onLine && (!estado.datos.tasas.fecha || Date.now() - estado.datos.tasas.fecha > 12 * 36e5) && estado.datos.tasas.fuente !== "manual") actualizarTasas({ silencioso: true });
// Cada minuto se repinta «Hoy» (cuenta regresiva y lo próximo).
setInterval(() => { if (vista === "hoy" && !document.querySelector("dialog[open]")) pintarTodo(); }, 60000);

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
