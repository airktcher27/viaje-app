// Viaje · arranque, vistas (Hoy, Plan, Docs, Mapa, SOS, Maleta, Dinero), diálogos, sincronización y ajustes.
import { crearDocumento, ESTADOS } from "./comun/documento.js";
import { aRegistros, desdeRegistros } from "./registros.js";
import * as A from "./archivos.js";
import { kml, gpx, enlaceGeo, enlaceGoogle, enlaceComoLlegar } from "./mapas.js";
import * as M from "./mapa.js";
import { PACKS, SITUACIONES, tienePack, frasesDe, hablar } from "./frases.js";
import { escribir, registrosDe, existe as appExiste, textoResultado, urlApp } from "./escritura.js";
import {
  VERSION, ESQUEMA, estado, ganchos, $, $$, escapar, clonar, nuevoId, normalizar, preferencia, guardarPreferencia,
  ahora, hoyISO, sumarDias, diasEntre, diasDelViaje, fechaCorta, fechaLarga, rangoFechas, horaBonita, momento, duracionTexto,
  PAISES, MONEDAS, dinero, TIPOS_EVENTO, TIPOS_LUGAR, TIPOS_CONTACTO, CATEGORIAS_DOC, CATEGORIAS_GASTO,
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
// Sobrio viene de la base común (js/apariencia.js); su letra va dentro de la app, sin Google Fonts.
if (window.Apariencia?.ESTILO_SOBRIO) ESTILOS.push(window.Apariencia.ESTILO_SOBRIO);
const Mov = () => window.Movimiento; // js/movimiento.js (con defer): puede faltar, todo funciona igual sin él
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
const AJUSTES = () => ({ estilo: estiloCompartido(), ntfyServidor: "https://ntfy.sh", ntfyTema: "", ntfyToken: "", avisos: true });
const COLS = ["viajes", "eventos", "lugares", "contactos", "maleta", "documentos", "archivos", "plantillas", "diario", "gastos", "frases", "avisos", "revisor"];
function datosIniciales() {
  const d = { esquema: ESQUEMA, ajustes: AJUSTES(), tasas: {} };
  for (const c of COLS) d[c] = [];
  return d;
}
function normalizarDatos(d) {
  if (!d || typeof d !== "object") return datosIniciales();
  d.ajustes = { ...AJUSTES(), ...(d.ajustes || {}) };
  d.tasas ||= {};
  for (const c of COLS) if (!Array.isArray(d[c])) d[c] = [];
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
  const enlace = $("#fuentes-estilo");
  if (enlace && estilo.fuentes) {
    const href = `https://fonts.googleapis.com/css2?${estilo.fuentes}&display=swap`;
    if (enlace.href !== href) enlace.href = href;
  } else if (enlace) enlace.removeAttribute("href");
  const fondo = getComputedStyle(raiz).getPropertyValue("--bg").trim() || "#1a1d18";
  $('meta[name="theme-color"]').setAttribute("content", fondo);
  try {
    localStorage.setItem("viaje:apariencia", JSON.stringify({ tema, estilo: estilo.id, fondo }));
    localStorage.setItem("apps:estilo", estilo.id);
  } catch {}
  requestAnimationFrame(medirBarras);
}

// Alto de la cabecera (y de las pestañas cuando van arriba) para los títulos fijos,
// y alto de la barra de abajo en el celular para el botón «Volver arriba».
function medirBarras() {
  const barra = $(".barra"), p = $("#pestanas");
  if (!barra || !p) return;
  const pos = getComputedStyle(p).position;
  const visibles = p.offsetHeight;
  const arriba = barra.offsetHeight + (pos === "sticky" ? visibles : 0);
  const abajo = pos === "fixed" ? visibles : 0;
  const raiz = document.documentElement.style;
  raiz.setProperty("--mv-fijo-arriba", `${arriba}px`);
  raiz.setProperty("--mv-arriba-alto", `${abajo}px`);
}
if ("ResizeObserver" in window) { const ro = new ResizeObserver(() => medirBarras()); ro.observe($(".barra")); ro.observe($("#pestanas")); }
addEventListener("resize", medirBarras);

// Diálogos: en el celular suben desde abajo como hoja; en el PC aparecen en el centro.
const celular = matchMedia("(max-width: 760px)");
function claseDialogos() {
  for (const d of document.querySelectorAll("dialog:not(.visor)")) {
    d.classList.toggle("mv-hoja", celular.matches);
    d.classList.toggle("mv-dialogo", !celular.matches);
  }
}
claseDialogos();
celular.addEventListener("change", claseDialogos);
matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => estado.datos && aplicarApariencia());

// ---------- navegación ----------
const VISTAS = ["hoy", "itinerario", "documentos", "lugares", "contactos", "maleta", "dinero", "frases"];
let vista = VISTAS.includes(location.hash.slice(1)) ? location.hash.slice(1) : preferencia("vista", "hoy");
let entrarVista = true; // la próxima pintada es de una vista recién abierta: sus partes entran escalonadas
function irA(v) {
  const nueva = VISTAS.includes(v) ? v : "hoy";
  const atras = VISTAS.indexOf(nueva) < VISTAS.indexOf(vista);
  const cambio = () => {
    vista = nueva;
    guardarPreferencia("vista", vista);
    history.replaceState(null, "", `#${vista}`);
    entrarVista = true;
    pintarTodo();
    scrollTo({ top: 0 });
  };
  if (Mov() && nueva !== vista) Mov().transicion(cambio, atras ? { direccion: "atras" } : {});
  else cambio();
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
  // Frases: solo si el destino habla otro idioma (o si guardaste frases propias para este viaje).
  const conFrases = !!v && v.idioma !== "es" && (tienePack(v.idioma) || delViaje("frases").length > 0 || v.idioma === "otro");
  $('#pestanas [data-vista="frases"]').classList.toggle("oculto", !conFrases);
  if (vista === "frases" && !conFrases) vista = "hoy";
  if (vista !== "lugares") M.quitarMapa();
  if (!v) { cont.innerHTML = vistaSinViajes(); if (entrarVista) marcarEntrada(cont); return; }
  cont.innerHTML = { hoy: vistaHoy, itinerario: vistaItinerario, documentos: vistaDocumentos, lugares: vistaLugares, contactos: vistaContactos, maleta: vistaMaleta, dinero: vistaDinero, frases: vistaFrases }[vista]();
  if (entrarVista) marcarEntrada(cont);
  if (vista === "documentos") pintarMiniaturas();
  if (vista === "dinero") calcular();
  if (vista === "lugares") montarMapa();
  if (vista === "hoy" || vista === "itinerario") pintarFotosDiario();
}

// Entrada escalonada (efecto 1): solo al abrir la app o cambiar de vista, no en cada repintada.
// Las listas largas (con mv-aparece) aparecen al llegar a ellas y no llevan esta entrada.
function marcarEntrada(cont) {
  entrarVista = false;
  let i = 0;
  for (const el of cont.children) {
    if (i > 9) break;
    if (el.matches(".mv-aparece") || el.querySelector(".mv-aparece")) continue;
    el.classList.add("mv-entra");
    el.style.setProperty("--i", String(i++));
  }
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
      <button class="boton mv-presiona primario" data-accion-app="nuevo-viaje">+ Crear un viaje</button>
      <label class="boton mv-presiona">Importar viaje (.json)<input type="file" accept=".json,application/json" data-importar-viaje hidden></label>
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
  return `<article class="evento mv-vivo tipo-${e.tipo}${papel === "salida" ? " salida" : ""}" data-editar-evento="${e.id}">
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
    partes.push(`<h2 class="subtitulo">Diario de hoy</h2>${bloqueDiario(hoy)}`);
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
  <div class="botones-sos">${lista.map((c) => `<a class="boton-sos mv-vivo" href="tel:${telefonoLimpio(c.telefono)}"><b>${escapar(c.telefono)}</b><span>${escapar(c.nombre)}</span></a>`).join("")}</div>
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
    return `<section class="dia mv-aparece${dia === hoy ? " hoy" : ""}${dia < hoy ? " pasado" : ""}" id="dia-${dia}">
      <header class="dia-cabeza mv-fijo">
        <h2>${fechaCorta(dia)}</h2>
        <span class="dia-n">${n >= 1 && dia <= v.fin ? `Día ${n}` : ""} ${bandera(pais)}</span>
        ${dia === hoy ? chip("Hoy", "hoy") : ""}
        <button class="boton mv-presiona fantasma boton-chico" data-nuevo-evento="${dia}" aria-label="Agregar el ${fechaCorta(dia)}">+</button>
      </header>
      ${evs.length ? `<div class="eventos">${evs.map(({ e, papel }) => tarjetaEvento(e, papel)).join("")}</div>` : ""}
      ${dia >= v.inicio && dia <= v.fin && dia <= hoy ? bloqueDiario(dia, { compacto: true }) : ""}
      ${noche ? `<div class="banda-noche">🌙 Duermes en <b>${escapar(noche.titulo)}</b></div>` : !ultima && dia >= v.inicio && dia <= v.fin ? `<div class="banda-noche falta">🌙 Sin hospedaje para esta noche</div>` : ""}
    </section>`;
  }).join("");
  const sinFecha = lista.filter((e) => !e.fecha);
  const conDiario = (estado.datos.diario || []).some((x) => x.viajeId === v.id && x.texto);
  return tituloVista("Plan", `${conDiario ? `<button class="boton mv-presiona" data-diario-notas title="El diario completo como una nota en Notas › Viajes">📓 Diario a Notas</button>` : ""}<button class="boton mv-presiona primario" data-nuevo-evento="">+ Agregar</button>`)
    + `<p class="sub-vista">${rangoFechas(v.inicio, v.fin)} · ${dias.length} días · ${dias.length - 1} noches</p>`
    + html
    + (sinFecha.length ? `<section class="dia mv-aparece"><header class="dia-cabeza mv-fijo"><h2>Sin fecha</h2></header><div class="eventos">${sinFecha.map((e) => tarjetaEvento(e)).join("")}</div></section>` : "");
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
    return `<h2 class="subtitulo mv-fijo">${c.icono} ${c.nombre}</h2><div class="documentos">${lista.map(tarjetaDocumento).join("")}</div>`;
  }).join("");
  return tituloVista("Documentos", `<button class="boton mv-presiona primario" data-nuevo-documento>+ Documento</button>`)
    + (frontera.length ? `<button class="boton-frontera" data-frontera>🛂 Modo frontera <span>${frontera.length} ${frontera.length === 1 ? "documento" : "documentos"} a pantalla completa</span></button>` : "")
    + `<div id="estado-archivos" class="ayuda"></div>`
    + (grupos || vacio("Guarda aquí fotos o PDF de tu cédula o pasaporte, tiquetes, reservas y la asistencia médica. Quedan en el celular para verlos sin internet.", `<button class="boton mv-presiona primario" data-nuevo-documento>+ Agregar el primero</button>`));
}

function tarjetaDocumento(d) {
  const arch = archivosDe(d.id);
  const ev = d.eventoId ? buscar("eventos", d.eventoId) : null;
  const vence = d.vence ? (d.vence < hoyISO() ? chip(`Vencido ${fechaCorta(d.vence)}`, "alerta") : chip(`Vence ${fechaCorta(d.vence)} ${d.vence.slice(0, 4)}`)) : "";
  return `<article class="documento mv-vivo mv-aparece" data-ver-doc="${d.id}">
    <div class="doc-mini" data-miniatura="${arch[0]?.id || ""}">${arch.length ? "" : "📄"}</div>
    <div class="doc-cuerpo">
      <div class="doc-nombre">${escapar(d.nombre)}</div>
      <div class="doc-meta">${d.persona ? `${escapar(d.persona)} · ` : ""}${arch.length} ${arch.length === 1 ? "archivo" : "archivos"}${d.numero ? ` · Nº ${escapar(d.numero)}` : ""}</div>
      <div class="ev-acciones">${vence}${ev ? chip(`${TIPOS_EVENTO[ev.tipo]?.icono || ""} ${escapar(ev.titulo)}`) : ""}${d.viajeId == null ? chip("Todos los viajes") : ""}${d.frontera ? chip("Frontera") : ""}</div>
    </div>
    <button class="boton mv-presiona fantasma boton-chico" data-editar-documento="${d.id}" aria-label="Editar">✎</button>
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
    return `<h2 class="subtitulo mv-fijo">${t.icono} ${t.nombre}</h2><div class="lugares">${ls.map(tarjetaLugar).join("")}</div>`;
  }).join("");
  const abierto = preferencia("guia-mapas", true);
  return tituloVista("Mapa", `<button class="boton mv-presiona primario" data-nuevo-lugar>+ Lugar</button>`)
    + `<div class="mapa-caja"><div id="mapa" class="mapa"></div><div id="mapa-estado" class="mapa-estado oculto"></div></div>
    <div class="zonas" id="zonas"></div>`
    + `<details class="tarjeta guia" ${abierto ? "open" : ""} data-guia-mapas>
      <summary>🧭 Navegar sin internet con Organic Maps</summary>
      <p class="ayuda">El mapa de arriba sirve para ubicarte y ver tus lugares. Para buscar direcciones o que te guíe paso a paso sin internet, usa Organic Maps.</p>
      <ol>
        <li>Instala <b>Organic Maps</b> desde Play Store (gratis, sin anuncios).</li>
        <li>Con wifi, descarga los mapas de <b>${viajeActual().paises.filter((p) => p !== "CO").map((p) => PAISES[p]?.nombre || p).join("</b> y <b>") || "tu destino"}</b> (Menú → Descargar mapas).</li>
        <li>Toca <b>Descargar para Organic Maps</b> y abre el archivo: tus lugares quedan como una lista con colores.</li>
        <li>Desde aquí, <b>Abrir</b> lleva cada punto a la app de mapas que elijas, también en modo avión.</li>
      </ol>
      <div class="botones-fila">
        <button class="boton mv-presiona primario" data-exportar-mapa="kml">⬇️ Descargar para Organic Maps (.kml)</button>
        <button class="boton mv-presiona" data-exportar-mapa="gpx">.gpx (OsmAnd y otras)</button>
      </div>
    </details>`
    + (grupos || vacio("Agrega hoteles, aeropuertos y sitios para tenerlos en el mapa.", `<button class="boton mv-presiona primario" data-nuevo-lugar>+ Agregar el primero</button>`));
}

function tarjetaLugar(l) {
  const sin = l.lat == null;
  return `<article class="lugar mv-aparece${sin ? "" : " mv-vivo"}" ${sin ? "" : `data-ver-lugar="${l.id}"`}>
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
    <button class="boton mv-presiona fantasma boton-chico" data-editar-lugar="${l.id}" aria-label="Editar">✎</button>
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
    return `<h2 class="subtitulo mv-fijo">${titulo}</h2>
      ${emerg.length ? `<div class="botones-sos">${emerg.map((c) => `<a class="boton-sos mv-vivo" href="tel:${telefonoLimpio(c.telefono)}"><b>${escapar(c.telefono)}</b><span>${escapar(c.nombre)}</span></a>`).join("")}</div>` : ""}
      <div class="contactos">${otros.map(tarjetaContacto).join("")}</div>`;
  };
  const hoy = hoyISO();
  const actual = hoy >= v.inicio && hoy <= v.fin ? paisDelDia(hoy) : null;
  const ordenPaises = actual ? [actual, ...paises.filter((p) => p !== actual)] : paises;
  return tituloVista("SOS y contactos", `<button class="boton mv-presiona primario" data-nuevo-contacto>+ Contacto</button>`)
    + `<p class="sub-vista">Toca un número para llamar. Funciona sin datos (es una llamada normal).</p>`
    + ordenPaises.map((p) => seccion(p, `${bandera(p)} ${PAISES[p]?.nombre || p}${p === actual ? " · estás aquí" : ""}`)).join("")
    + seccion("", "Generales")
    || vacio("Aún no hay contactos.");
}

function tarjetaContacto(c) {
  const t = TIPOS_CONTACTO[c.tipo] || TIPOS_CONTACTO.persona;
  const tel = telefonoLimpio(c.telefono);
  return `<article class="contacto mv-aparece">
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
    <button class="boton mv-presiona fantasma boton-chico" data-editar-contacto="${c.id}" aria-label="Editar">✎</button>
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
    return `<h2 class="subtitulo mv-fijo">${escapar(g)} <span class="contador">${ls.filter((m) => m.hecho).length}/${ls.length}</span></h2>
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
        <button class="boton mv-presiona primario">+</button>
      </form>
      <div class="chips plantillas"><span class="sutil">Plantillas:</span>${plantillas.map((p) => `<button class="chip mv-presiona" data-plantilla="${p.id}">+ ${escapar(p.nombre)}</button>`).join("")}</div>`
    + (html || vacio("Elige una o varias plantillas para empezar; solo se agrega lo que no esté ya en la lista."))
    + (items.length ? `<div class="botones-fila pie-vista">
        <button class="boton mv-presiona" data-maleta-accion="desmarcar">Desmarcar todo (para el regreso)</button>
        <button class="boton mv-presiona" data-maleta-accion="plantilla">Guardar como plantilla</button>
        <button class="boton mv-presiona peligro" data-maleta-accion="vaciar">Vaciar lista</button></div>` : "");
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
      <div class="chips" id="atajos-monto">${[10, 20, 50, 100, 500].map((n) => `<button class="chip mv-presiona" data-monto="${n}">${n}</button>`).join("")}</div>
      <div id="resultados" class="resultados-conversion"></div>
    </div>
    <p class="ayuda">${t.valores ? `Tasas del ${cuando}${t.fuente === "manual" ? " (escritas a mano)" : " (open.er-api.com)"}. Sin internet se usan estas.` : "Aún no hay tasas guardadas: ábrela con internet o escríbelas a mano."}</p>
    <div class="botones-fila">
      <button class="boton mv-presiona" data-tasas="actualizar">↻ Actualizar tasas</button>
      <button class="boton mv-presiona" data-tasas="manual">Escribir tasa a mano</button>
    </div>
    <h2 class="subtitulo">Tabla rápida</h2>
    <div id="tabla-rapida"></div>
    <p class="ayuda">Es la tasa de referencia: en casas de cambio y con tarjeta suele ser un poco peor.</p>`
    + vistaGastos();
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
    `<button type="button" class="chip mv-presiona" data-pais="${k}" aria-pressed="${paisesElegidos.includes(k)}">${p.bandera} ${p.nombre}</button>`).join("");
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
  $("#evento-tipos").innerHTML = Object.entries(TIPOS_EVENTO).map(([k, t]) => `<button type="button" class="chip mv-presiona" data-tipo="${k}" aria-pressed="${k === tipoEvento}">${t.icono} ${t.nombre}</button>`).join("");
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
    ? `<button class="boton mv-presiona" data-paso="-1" ${posicion === 0 ? "disabled" : ""}>← Anterior</button><span>${posicion + 1} de ${secuencia.length}</span><button class="boton mv-presiona" data-paso="1" ${posicion === secuencia.length - 1 ? "disabled" : ""}>Siguiente →</button>`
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
// Check que se dibuja (12) cuando termina de sincronizar.
const CHECK_SYNC = (dibujar) => `<svg viewBox="0 0 12 12" aria-hidden="true"><path${dibujar ? ' class="mv-trazo" pathLength="1"' : ""} d="M2.2 6.4 4.8 9 9.8 3.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function ponerAvisos(html) {
  const avisos = $("#avisos");
  if (avisos.dataset.html === html) return; // mismo aviso: no se vuelve a animar
  avisos.dataset.html = html;
  avisos.innerHTML = html;
}
function pintarEstadoSync(e, mensaje) {
  const b = $("#boton-sync");
  const antes = b.dataset.estado;
  b.dataset.estado = e;
  if (e !== antes) {
    const punto = $(".punto", b);
    punto.innerHTML = e === ESTADOS.SINCRONIZADO ? CHECK_SYNC(antes === ESTADOS.SINCRONIZANDO || antes === ESTADOS.PENDIENTE) : "";
  }
  $(".texto", b).textContent = TEXTO_SYNC[e] || e;
  b.title = mensaje || TEXTO_SYNC[e] || "";
  if (e === ESTADOS.ERROR) {
    ponerAvisos(`<div class="aviso alerta mv-aviso"><p><b>No se pudo sincronizar.</b> ${escapar(mensaje)} Todo sigue guardado en este dispositivo.</p>
      <button class="boton mv-presiona" data-accion-app="reintentar">Reintentar</button></div>`);
  } else if (e === ESTADOS.BLOQUEADO) {
    ponerAvisos(`<div class="aviso alerta mv-aviso"><p>${escapar(mensaje || "Escribe tu contraseña de cifrado para sincronizar en este dispositivo.")}</p>
      <button class="boton mv-presiona primario" data-accion-app="desbloquear">Escribir contraseña</button></div>`);
  } else if (e === ESTADOS.SIN_CONFIGURAR && !preferencia("aviso-sync-oculto", false) && estado.datos?.viajes.length) {
    ponerAvisos(`<div class="aviso mv-aviso"><p>El viaje está guardado solo en este dispositivo. Conecta tu repo privado de GitHub para tenerlo también en el PC o el celular.</p>
      <button class="boton mv-presiona primario" data-accion-app="conectar">Conectar</button>
      <button class="boton mv-presiona fantasma" data-accion-app="ocultar-aviso-sync">Después</button></div>`);
  } else ponerAvisos("");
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
  t.className = "toast mv-aviso";
  t.setAttribute("role", "status");
  t.innerHTML = `<span>${escapar(texto)}</span>${deshacer ? `<button>Deshacer</button>` : ""}`;
  const quitarToast = () => (Mov() ? Mov().quitar(t) : t.remove());
  if (deshacer) $("button", t).onclick = () => { deshacer(); quitarToast(); };
  (document.querySelector("dialog[open]") || document.body).append(t);
  clearTimeout(temporizadorToast);
  temporizadorToast = setTimeout(quitarToast, deshacer ? 6000 : 3500);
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
      case "ocultar-aviso-sync": {
        guardarPreferencia("aviso-sync-oculto", true);
        const a = $("#avisos .aviso");
        $("#avisos").dataset.html = "";
        if (a && Mov()) Mov().quitar(a); else $("#avisos").innerHTML = "";
        break;
      }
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
  pintarAjustesAvisos();
  $("#dialogo-ajustes").showModal();
}
function pintarAjustesApariencia() {
  const a = estado.datos.ajustes;
  for (const b of $("#opciones-tema").children) b.setAttribute("aria-pressed", String(b.dataset.tema === temaDispositivo()));
  $("#opciones-estilo").innerHTML = ESTILOS.map((x) => `<button type="button" class="estilo-opcion" data-estilo="${x.id}" aria-pressed="${x.id === a.estilo}">
    <span class="mini" style="background:${x.muestra[0]}" aria-hidden="true"><i style="background:${x.muestra[1]}"></i><i style="background:${x.muestra[2]}"></i><i style="background:${x.muestra[3]}"></i></span>
    <span class="nombre-estilo" style="font-family:${x.letra};font-weight:${x.peso}">${x.nombre}</span></button>`).join("");
  $("#seccion-tono").classList.toggle("oculto", a.estilo !== "sobrio" || !window.Apariencia);
  window.Apariencia?.pintarTonos($("#opciones-tono"), () => aplicarApariencia());
  window.Apariencia?.pintarMovimiento($("#opciones-movimiento"));
}
function cambiarTema(e, cambio) { if (Mov()) Mov().cambiarTema(e, cambio); else cambio(); }
$("#opciones-tema").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tema]");
  if (!b) return;
  try { localStorage.setItem(K_TEMA, b.dataset.tema); } catch {}
  cambiarTema(e, aplicarApariencia);
  pintarAjustesApariencia();
});
$("#opciones-estilo").addEventListener("click", (e) => {
  const b = e.target.closest("[data-estilo]");
  if (!b) return;
  estado.datos.ajustes.estilo = b.dataset.estilo;
  cambiarTema(e, aplicarApariencia);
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
  $("#botones-offline").innerHTML = `<button class="boton mv-presiona" data-accion-app="bajar-archivos">Bajar/subir documentos ahora</button>
    <button class="boton mv-presiona" id="boton-persistir">Guardar de forma permanente</button>`;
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
    botones.innerHTML = `<button class="boton mv-presiona primario" data-accion-app="conectar">Conectar con GitHub</button>`;
    return;
  }
  const cuandoSync = sync.ultimaSincronizacion ? new Date(sync.ultimaSincronizacion).toLocaleString("es-CO") : "aún no";
  info.innerHTML = `Conectada a <code>${escapar(c.usuario)}/${escapar(c.repo)}</code> · ${escapar(TEXTO_SYNC[sync.estado])} · última revisión: ${escapar(cuandoSync)}`;
  botones.innerHTML = `
    <button class="boton mv-presiona" data-accion-app="sincronizar-ya">Sincronizar ahora</button>
    ${sync.estado === ESTADOS.BLOQUEADO ? `<button class="boton mv-presiona" data-accion-app="desbloquear">Escribir contraseña</button>` : ""}
    <button class="boton mv-presiona" data-accion-app="conectar">Cambiar conexión</button>
    <button class="boton mv-presiona" data-accion-app="olvidar-clave">Olvidar contraseña aquí</button>
    <button class="boton mv-presiona peligro" data-accion-app="desconectar">Desconectar</button>`;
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

// =====================================================================
// Fase 2
// =====================================================================

// ---------- diario ----------
const diarioDe = (dia) => (estado.datos.diario || []).find((x) => x.viajeId === estado.viajeId && x.fecha === dia) || null;
function bloqueDiario(dia, { compacto = false } = {}) {
  const d = diarioDe(dia);
  const fotos = d ? archivosDe(`diario:${d.id}`) : [];
  if (!d || (!d.texto && !fotos.length)) {
    return compacto
      ? `<button class="enlace diario-agregar" data-diario="${dia}">📝 Escribir en el diario</button>`
      : `<button class="tarjeta diario vacio-diario" data-diario="${dia}">📝 ¿Qué pasó hoy? Escribe unas líneas o agrega fotos.</button>`;
  }
  return `<button class="tarjeta diario" data-diario="${dia}">
    ${d.texto ? `<span class="diario-texto${compacto ? " corto" : ""}">${escapar(d.texto)}</span>` : ""}
    ${fotos.length ? `<span class="diario-fotos">${fotos.slice(0, compacto ? 4 : 8).map((a) => `<i data-miniatura-diario="${a.id}"></i>`).join("")}${fotos.length > (compacto ? 4 : 8) ? `<b>+${fotos.length - (compacto ? 4 : 8)}</b>` : ""}</span>` : ""}
  </button>`;
}
async function pintarFotosDiario() {
  for (const el of $$("[data-miniatura-diario]")) {
    const u = await urlDe(el.dataset.miniaturaDiario);
    if (u) el.style.backgroundImage = `url("${u}")`;
    else el.textContent = "☁️";
  }
}

let diaDiario = null;
let fotosNuevas = [];
let fotosQuitadas = [];
function abrirDiario(dia) {
  diaDiario = dia;
  fotosNuevas = [];
  fotosQuitadas = [];
  const d = diarioDe(dia);
  $("#titulo-diario").textContent = `Diario · ${fechaLarga(dia)}`;
  $("#form-diario").texto.value = d?.texto || "";
  pintarFotosDialogo();
  $("#dialogo-diario").showModal();
}
async function pintarFotosDialogo() {
  const d = diarioDe(diaDiario);
  const existentes = d ? archivosDe(`diario:${d.id}`).filter((a) => !fotosQuitadas.includes(a.id)) : [];
  const items = [...existentes.map((a) => ({ id: a.id, nuevo: false })), ...fotosNuevas.map((a) => ({ id: a.id, nuevo: true, blob: a.blob }))];
  const cont = $("#diario-fotos");
  cont.innerHTML = items.map((a) => `<div class="miniatura"><div class="mini-img" data-mini-diario="${a.id}"></div>
    <button type="button" class="quitar" data-quitar-foto="${a.id}" aria-label="Quitar">×</button></div>`).join("");
  for (const a of items) {
    const u = a.nuevo ? URL.createObjectURL(a.blob) : await urlDe(a.id);
    const el = cont.querySelector(`[data-mini-diario="${a.id}"]`);
    if (el && u) el.style.backgroundImage = `url("${u}")`;
  }
}
$("#diario-fotos").addEventListener("click", (e) => {
  const b = e.target.closest("[data-quitar-foto]");
  if (!b) return;
  const id = b.dataset.quitarFoto;
  if (fotosNuevas.some((a) => a.id === id)) fotosNuevas = fotosNuevas.filter((a) => a.id !== id);
  else fotosQuitadas.push(id);
  pintarFotosDialogo();
});
for (const sel of ["#diario-camara", "#diario-galeria"]) {
  $(sel).addEventListener("change", async (e) => {
    for (const f of [...e.target.files]) {
      if (!f.type.startsWith("image/")) continue;
      fotosNuevas.push({ id: nuevoId(), blob: await A.prepararImagen(f, { lado: 1800, calidad: 0.82 }), nombre: f.name || "foto.jpg" });
    }
    e.target.value = "";
    pintarFotosDialogo();
  });
}
$("#form-diario").addEventListener("submit", async (e) => {
  e.preventDefault();
  let d = diarioDe(diaDiario);
  if (!d) { d = { id: nuevoId(), viajeId: estado.viajeId, fecha: diaDiario }; estado.datos.diario.push(d); }
  d.texto = e.target.texto.value.trim();
  d.editado = Date.now();
  for (const id of fotosQuitadas) quitarArchivo(id);
  let orden = archivosDe(`diario:${d.id}`).length;
  for (const a of fotosNuevas) {
    await A.guardarLocal(a.id, a.blob);
    estado.datos.archivos.push({ id: a.id, docId: `diario:${d.id}`, nombre: a.nombre, mime: a.blob.type || "image/jpeg", bytes: a.blob.size, orden: orden++ });
  }
  fotosNuevas = [];
  $("#dialogo-diario").close();
  guardar();
  pintarTodo();
});

// El diario completo del viaje como UNA nota en Notas (cuaderno Viajes › <viaje>). Se puede volver a enviar: se actualiza.
async function enviarDiarioANotas() {
  const v = viajeActual();
  const entradas = (estado.datos.diario || []).filter((x) => x.viajeId === v.id && (x.texto || archivosDe(`diario:${x.id}`).length)).sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (!entradas.length) { mostrarToast("El diario de este viaje está vacío."); return; }
  if (!(await appExiste("notas"))) { mostrarToast("Abre Notas una vez en este dispositivo y vuelve a intentarlo."); return; }
  const regs = await registrosDe("notas");
  const ahora = Date.now();
  const nuevos = [];
  if (!regs.some((r) => r.col === "cuadernos" && r.id === "viajes")) nuevos.push({ col: "cuadernos", id: "viajes", nombre: "Viajes", padreId: null, color: "#2f9e6a", orden: 9 });
  const idCuaderno = `viaje-${v.id}`;
  if (!regs.some((r) => r.col === "cuadernos" && r.id === idCuaderno)) nuevos.push({ col: "cuadernos", id: idCuaderno, nombre: v.nombre, padreId: "viajes", color: "#2b7fc4", orden: 0 });
  const md = entradas.map((x) => {
    const n = diasEntre(v.inicio, x.fecha) + 1;
    const fotos = archivosDe(`diario:${x.id}`).length;
    return `## ${fechaLarga(x.fecha).replace(/^./, (c) => c.toUpperCase())} · día ${n}\n\n${x.texto || ""}${fotos ? `\n\n_${fotos} foto${fotos === 1 ? "" : "s"} en la app Viaje._` : ""}`;
  }).join("\n\n");
  const idNota = `diario-${v.id}`;
  const previa = regs.find((r) => r.col === "notas" && r.id === idNota);
  const { col, updatedAt, dev, deleted, ...campos } = previa || {};
  nuevos.push({ ...campos, col: "notas", id: idNota, titulo: `Diario · ${v.nombre}`, md, etiquetas: ["viaje", "diario"], cuadernoId: idCuaderno, creada: previa?.creada || ahora, editada: ahora });
  const res = await escribir("notas", nuevos);
  mostrarToast(textoResultado("notas", res));
}

// ---------- mapa en la app ----------
async function montarMapa() {
  const cont = $("#mapa");
  if (!cont) return;
  pintarZonas();
  try {
    await M.pintarMapa(cont, delViaje("lugares"), {
      alTocar: (l) => {
        const el = $("#mapa-estado");
        el.classList.remove("oculto");
        el.innerHTML = `<b>${TIPOS_LUGAR[l.tipo]?.icono || "📍"} ${escapar(l.nombre)}</b>${l.direccion ? `<span>${escapar(l.direccion)}</span>` : ""}
          <span class="ev-acciones"><a class="pildora accion" href="${enlaceGeo(l)}">🗺️ Abrir</a><a class="pildora accion" href="${enlaceComoLlegar(l)}" target="_blank" rel="noopener">🧭 Cómo llegar</a>
          <button class="pildora" data-cerrar-estado>Cerrar</button></span>`;
      },
    });
  } catch (e) {
    cont.innerHTML = `<p class="vacio">${escapar(e.message)}</p>`;
  }
}
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-cerrar-estado]")) $("#mapa-estado")?.classList.add("oculto");
});

let descargandoZona = false;
async function pintarZonas() {
  const el = $("#zonas");
  if (!el || descargandoZona) return;
  const r = await M.resumenZonas();
  const plan = M.planAjustado(delViaje("lugares")).plan.length;
  const info = preferencia("zona-guardada", null);
  el.innerHTML = `<div class="zonas-texto">${r.guardada
      ? `✅ Mapa guardado para usar sin internet${info ? ` (${fechaCorta(hoyISO(new Date(info.fecha)))} · ${(info.bytes / 1048576).toFixed(1)} MB)` : ""}. Si agregas lugares, guárdalo otra vez.`
      : `Guarda el mapa de tus ${delViaje("lugares").filter((l) => l.lat != null).length} lugares para verlo sin internet: unas ${plan} piezas del mapa (máximo 50 MB). Hazlo con wifi.`}</div>
    <div class="botones-fila">
      <button class="boton mv-presiona ${r.guardada ? "" : "primario"}" data-zona="guardar" ${navigator.onLine ? "" : "disabled"}>⬇️ ${r.guardada ? "Actualizar mapa guardado" : "Guardar mapa sin internet"}</button>
      ${r.teselas ? `<button class="boton mv-presiona fantasma" data-zona="borrar">Borrar mapa guardado</button>` : ""}
    </div>`;
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-zona]");
  if (!b) return;
  if (b.dataset.zona === "borrar") {
    if (!confirm("¿Borrar el mapa guardado en este dispositivo? Tus lugares no se borran.")) return;
    await M.borrarZonas();
    guardarPreferencia("zona-guardada", null);
    pintarZonas();
    return;
  }
  descargandoZona = true;
  const el = $("#zonas");
  el.innerHTML = `<div class="zonas-texto">Guardando el mapa… <span id="zona-progreso">0 %</span></div><div class="barra-progreso"><i id="zona-barra" style="width:0"></i></div>`;
  try {
    const r = await M.guardarZona(delViaje("lugares"), {
      alProgreso: (h, t, bytes) => {
        const p = Math.round((h / t) * 100);
        const a = $("#zona-progreso"), barra = $("#zona-barra");
        if (a) a.textContent = `${p} % · ${(bytes / 1048576).toFixed(1)} MB`;
        if (barra) barra.style.width = `${p}%`;
      },
    });
    guardarPreferencia("zona-guardada", { fecha: Date.now(), bytes: r.bytes, teselas: r.teselas });
    mostrarToast(r.errores ? `Mapa guardado (${r.errores} piezas fallaron; vuelve a intentarlo con mejor señal).` : "Mapa guardado para usar sin internet");
  } catch (err) {
    mostrarToast(`No pude guardar el mapa: ${err.message}`);
  } finally {
    descargandoZona = false;
    pintarZonas();
  }
});

// ---------- gastos del viaje ----------
const gastosDelViaje = () => (estado.datos.gastos || []).filter((g) => g.viajeId === estado.viajeId).sort((a, b) => (b.fecha || "").localeCompare(a.fecha || "") || (b.creado || 0) - (a.creado || 0));
function vistaGastos() {
  const lista = gastosDelViaje();
  const totalCOP = lista.reduce((s, g) => s + (convertir(g.monto, g.moneda, "COP") ?? 0), 0);
  const porCat = Object.entries(CATEGORIAS_GASTO).map(([k, c]) => {
    const t = lista.filter((g) => (g.categoria || "otros") === k).reduce((s, g) => s + (convertir(g.monto, g.moneda, "COP") ?? 0), 0);
    return t ? `<span class="pildora">${c.icono} ${c.nombre} · ${dinero(t, "COP")}</span>` : "";
  }).join("");
  const sinEnviar = lista.filter((g) => !g.enviado).length;
  return `<div class="vista-cabeza" style="margin-top:26px"><h2 class="h-seccion">Gastos del viaje</h2><button class="boton mv-presiona primario" data-nuevo-gasto>+ Gasto</button></div>
    ${lista.length ? `<div class="total-gastos"><span class="sutil">Total aproximado</span><b>${dinero(totalCOP, "COP")}</b></div><div class="ev-acciones">${porCat}</div>` : `<p class="vacio">Anota lo que gastas (en soles, dólares o pesos) y al final lo pasas a Finanzas.</p>`}
    <div class="gastos">${lista.map((g) => {
      const c = CATEGORIAS_GASTO[g.categoria] || CATEGORIAS_GASTO.otros;
      const cop = g.moneda !== "COP" ? convertir(g.monto, g.moneda, "COP") : null;
      return `<button class="gasto" data-editar-gasto="${g.id}">
        <span class="ev-icono">${c.icono}</span>
        <span class="gasto-cuerpo"><b>${escapar(g.nota || c.nombre)}</b><span class="doc-meta">${fechaCorta(g.fecha)}${g.enviado ? " · ✓ en Finanzas" : ""}</span></span>
        <span class="gasto-monto"><b>${dinero(g.monto, g.moneda)}</b>${cop != null ? `<span class="doc-meta">≈ ${dinero(cop, "COP")}</span>` : ""}</span>
      </button>`;
    }).join("")}</div>
    ${sinEnviar ? `<div class="botones-fila pie-vista"><button class="boton mv-presiona" data-enviar-finanzas>💰 Pasar ${sinEnviar} gasto${sinEnviar === 1 ? "" : "s"} a Finanzas</button></div>` : ""}`;
}

let gastoEditando = null;
function abrirGasto(id) {
  const g = id ? buscar("gastos", id) : null;
  gastoEditando = id;
  const f = $("#form-gasto");
  f.reset();
  $("#titulo-gasto").textContent = g ? "Editar gasto" : "Nuevo gasto";
  const monedas = monedasDelViaje();
  const sugerida = g?.moneda || preferencia("moneda-gasto", PAISES[paisDelDia(hoyISO())]?.moneda || monedas.find((m) => m !== "COP") || "COP");
  f.moneda.innerHTML = [...new Set([...monedas, ...Object.keys(MONEDAS)])].map((m) => `<option value="${m}" ${m === sugerida ? "selected" : ""}>${m}</option>`).join("");
  f.monto.value = g ? String(g.monto) : "";
  f.fecha.value = g?.fecha || hoyISO();
  f.nota.value = g?.nota || "";
  f.categoria.innerHTML = opciones(CATEGORIAS_GASTO, g?.categoria || preferencia("cat-gasto", "comida"));
  $("#boton-borrar-gasto").classList.toggle("oculto", !g);
  $("#info-gasto").textContent = g?.enviado ? "Ya está en Finanzas: si lo cambias aquí, cámbialo también allá." : "";
  $("#dialogo-gasto").showModal();
  f.monto.focus();
}
$("#form-gasto").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target;
  const monto = Number(String(f.monto.value).replace(/\s/g, "").replace(/\.(?=\d{3}\b)/g, "").replace(",", "."));
  if (!(monto > 0)) { $("#info-gasto").textContent = "Escribe un monto mayor que cero."; return; }
  guardarPreferencia("moneda-gasto", f.moneda.value);
  guardarPreferencia("cat-gasto", f.categoria.value);
  cerrarCon($("#dialogo-gasto"), () => {
    let g = gastoEditando ? buscar("gastos", gastoEditando) : null;
    if (!g) { g = { id: nuevoId(), viajeId: estado.viajeId, creado: Date.now() }; estado.datos.gastos.push(g); }
    Object.assign(g, { monto, moneda: f.moneda.value, fecha: f.fecha.value, categoria: f.categoria.value, nota: f.nota.value.trim() });
  });
});
$("#boton-borrar-gasto").addEventListener("click", () => {
  const g = buscar("gastos", gastoEditando);
  if (!g) return;
  const antes = clonar(estado.datos.gastos);
  cerrarCon($("#dialogo-gasto"), () => { estado.datos.gastos = estado.datos.gastos.filter((x) => x.id !== g.id); });
  mostrarToast("Gasto borrado", { deshacer: () => { estado.datos.gastos = antes; guardar(); pintarTodo(); } });
});

// Pasar a Finanzas: un movimiento por gasto, en la cuenta que elijas, convertido a la moneda de esa cuenta.
let finanzas = null;
async function abrirFinanzas() {
  if (!(await appExiste("finanzas"))) { mostrarToast("Abre Finanzas una vez en este dispositivo y vuelve a intentarlo."); return; }
  const regs = await registrosDe("finanzas");
  const cuentas = regs.filter((r) => r.col === "cuentas" && !r.archived).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const cats = regs.filter((r) => r.col === "categorias" && (r.tipo === "gasto" || r.kind === "gasto"));
  if (!cuentas.length) { mostrarToast("Primero crea una cuenta en Finanzas."); return; }
  finanzas = { cuentas, cats };
  const f = $("#form-finanzas");
  const nombre = (x) => x.nombre || x.name || "Cuenta";
  const moneda = (x) => x.moneda || x.currency || "COP";
  f.cuenta.innerHTML = cuentas.map((c) => `<option value="${escapar(c.id)}">${escapar(nombre(c))}${moneda(c) !== "COP" ? ` (${moneda(c)})` : ""}</option>`).join("");
  const ultima = preferencia("cuenta-finanzas", null);
  if (ultima && cuentas.some((c) => c.id === ultima)) f.cuenta.value = ultima;
  const opc = `<option value="">Sin categoría</option>` + cats.map((c) => `<option value="${escapar(c.id)}">${escapar(c.nombre || c.name)}</option>`).join("");
  const guardadas = preferencia("cats-finanzas", {});
  $("#mapa-categorias").innerHTML = Object.entries(CATEGORIAS_GASTO).map(([k, c]) => `<label class="campo fila-cat"><span>${c.icono} ${c.nombre}</span>
    <select data-cat="${k}">${opc}</select></label>`).join("");
  for (const sel of $$("#mapa-categorias select")) {
    const g = guardadas[sel.dataset.cat];
    const parecida = cats.find((c) => normalizar(c.nombre || c.name).includes(normalizar(CATEGORIAS_GASTO[sel.dataset.cat].nombre.split(" ")[0])));
    sel.value = g && cats.some((c) => c.id === g) ? g : parecida?.id || "";
  }
  pintarResumenFinanzas();
  $("#dialogo-finanzas").showModal();
}
function pintarResumenFinanzas() {
  const f = $("#form-finanzas");
  const cuenta = finanzas.cuentas.find((c) => c.id === f.cuenta.value);
  const mon = cuenta?.moneda || cuenta?.currency || "COP";
  const lista = gastosDelViaje().filter((g) => !g.enviado);
  const sinTasa = lista.filter((g) => convertir(g.monto, g.moneda, mon) == null);
  const total = lista.reduce((s, g) => s + (convertir(g.monto, g.moneda, mon) ?? 0), 0);
  $("#resumen-finanzas").innerHTML = `${lista.length} gasto${lista.length === 1 ? "" : "s"} · total ${dinero(total, mon)}${sinTasa.length ? ` · <b style="color:var(--riesgo)">${sinTasa.length} sin tasa de cambio (actualiza las tasas)</b>` : ""}`;
}
$("#form-finanzas").addEventListener("change", (e) => { if (e.target.name === "cuenta") pintarResumenFinanzas(); });
$("#form-finanzas").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const cuenta = finanzas.cuentas.find((c) => c.id === f.cuenta.value);
  const mon = cuenta.moneda || cuenta.currency || "COP";
  const decimales = mon === "COP" ? 0 : 2;
  const mapa = {};
  for (const sel of $$("#mapa-categorias select")) mapa[sel.dataset.cat] = sel.value;
  guardarPreferencia("cuenta-finanzas", cuenta.id);
  guardarPreferencia("cats-finanzas", mapa);
  const v = viajeActual();
  const lista = gastosDelViaje().filter((g) => !g.enviado && convertir(g.monto, g.moneda, mon) != null);
  if (!lista.length) { mostrarToast("No hay gastos para pasar (revisa las tasas de cambio)."); return; }
  const marcas = [];
  const movs = lista.map((g) => {
    const valor = convertir(g.monto, g.moneda, mon);
    const id = crypto.randomUUID();
    marcas.push([g, { cuentaId: cuenta.id, movId: id, en: Date.now() }]);
    const original = g.moneda !== mon ? ` (${dinero(g.monto, g.moneda)})` : "";
    // Mismos campos que un movimiento creado en Finanzas (montos en enteros: pesos o centavos).
    return { col: "movs", id, kind: "gasto", date: g.fecha, accountId: cuenta.id, amount: Math.round(valor * 10 ** decimales),
      categoryId: mapa[g.categoria] || "", note: `${v.nombre}: ${g.nota || CATEGORIAS_GASTO[g.categoria]?.nombre || "gasto"}${original}`, createdAt: Date.now() };
  });
  $("#dialogo-finanzas").close();
  let res;
  try {
    res = await escribir("finanzas", movs);
  } catch (err) {
    // No se alcanzó a guardar nada en Finanzas: los gastos quedan sin marcar para volver a intentarlo.
    mostrarToast(`No se pudieron pasar los gastos a Finanzas (${err.code || err.message || "error"}). Inténtalo de nuevo.`);
    return;
  }
  for (const [g, marca] of marcas) g.enviado = marca;
  guardar();
  pintarTodo();
  mostrarToast(`${movs.length} gasto${movs.length === 1 ? "" : "s"} → ${textoResultado("finanzas", res)}`);
});

// ---------- frases ----------
function vistaFrases() {
  const v = viajeActual();
  const pack = PACKS[v.idioma];
  const lista = frasesDe(v.idioma, delViaje("frases"));
  const filtro = preferencia("frases-filtro", "");
  const grupos = Object.entries(SITUACIONES).map(([k, nombre]) => {
    const fs = lista.filter((f) => f.situacion === k && (!filtro || normalizar(`${f.es} ${f.trad}`).includes(normalizar(filtro))));
    if (!fs.length) return "";
    return `<h2 class="subtitulo">${nombre}</h2><div class="frases">${fs.map((f) => `<article class="frase">
      <button class="frase-cuerpo" data-mostrar-frase="${escapar(f.id)}">
        <span class="frase-es">${escapar(f.es)}</span>
        <span class="frase-trad">${escapar(f.trad)}</span>
        ${f.pron ? `<span class="frase-pron">${escapar(f.pron)}</span>` : ""}
      </button>
      <button class="boton mv-presiona fantasma boton-chico" data-hablar="${escapar(f.id)}" aria-label="Escuchar">🔊</button>
      ${f.propia ? `<button class="boton mv-presiona fantasma boton-chico" data-borrar-frase="${escapar(f.id)}" aria-label="Borrar">×</button>` : ""}
    </article>`).join("")}</div>`;
  }).join("");
  return tituloVista("Frases", `<button class="boton mv-presiona primario" data-nueva-frase>+ Frase</button>`)
    + `<p class="sub-vista">${pack ? escapar(pack.nombre) : "Tus frases"} · toca una frase para mostrarla en grande; 🔊 la lee con la voz del celular.</p>
      <input type="search" class="buscar-frases" id="buscar-frases" placeholder="Buscar frase…" value="${escapar(filtro)}">`
    + (grupos || vacio("No hay frases para este idioma todavía. Agrega las tuyas con «+ Frase»."));
}
const fraseDe = (id) => frasesDe(viajeActual().idioma, delViaje("frases")).find((f) => f.id === id);
document.addEventListener("input", (e) => {
  if (e.target.id !== "buscar-frases") return;
  guardarPreferencia("frases-filtro", e.target.value);
  const pos = e.target.selectionStart;
  pintarTodo();
  const nuevo = $("#buscar-frases");
  nuevo.focus();
  nuevo.setSelectionRange(pos, pos);
});
function mostrarFrase(f) {
  $("#frase-grande").innerHTML = `<span class="fg-trad">${escapar(f.trad)}</span><span class="fg-es">${escapar(f.es)}</span>`;
  $("#frase-grande").dataset.id = f.id;
  $("#dialogo-frase-grande").showModal();
}
$("#frase-hablar").addEventListener("click", () => {
  const f = fraseDe($("#frase-grande").dataset.id);
  if (f && !hablar(f.trad, viajeActual().idioma)) mostrarToast("Este navegador no puede leer en voz alta.");
});
$("#form-frase").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target;
  cerrarCon($("#dialogo-frase"), () => {
    estado.datos.frases.push({ id: nuevoId(), viajeId: estado.viajeId, situacion: f.situacion.value, es: f.es.value.trim(), trad: f.trad.value.trim(), pron: f.pron.value.trim() });
  });
});

// ---------- avisos al celular (ntfy) ----------
function pintarAjustesAvisos() {
  const a = estado.datos.ajustes;
  const f = $("#form-ntfy");
  f.servidor.value = a.ntfyServidor || "https://ntfy.sh";
  f.tema.value = a.ntfyTema || "";
  f.token.value = a.ntfyToken || "";
  f.activos.checked = a.avisos !== false;
  const ultimo = (estado.datos.revisor || []).find((r) => r.id === "ultimo");
  $("#info-ntfy").innerHTML = !a.ntfyTema
    ? "Sin configurar. Puedes usar el mismo tema de ntfy de Vigía."
    : ultimo?.t ? `El revisor de GitHub pasó por última vez el ${new Date(ultimo.t).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" })}.`
    : "Falta activar el revisor en GitHub (ver README: secretos VIAJE_TOKEN y VIAJE_CLAVE).";
}
$("#form-ntfy").addEventListener("change", (e) => {
  const f = e.currentTarget;
  Object.assign(estado.datos.ajustes, { ntfyServidor: f.servidor.value.trim() || "https://ntfy.sh", ntfyTema: f.tema.value.trim(), ntfyToken: f.token.value.trim(), avisos: f.activos.checked });
  guardar();
});
$("#boton-generar-tema").addEventListener("click", () => {
  const f = $("#form-ntfy");
  f.tema.value = `viaje-${crypto.getRandomValues(new Uint32Array(2)).reduce((s, n) => s + n.toString(36), "")}`;
  f.dispatchEvent(new Event("change"));
});
$("#boton-probar-ntfy").addEventListener("click", async () => {
  const a = estado.datos.ajustes;
  if (!a.ntfyTema) { mostrarToast("Primero escribe o genera un tema."); return; }
  try {
    const headers = { "Content-Type": "application/json" };
    if (a.ntfyToken) headers.Authorization = `Bearer ${a.ntfyToken}`;
    const r = await fetch((a.ntfyServidor || "https://ntfy.sh").replace(/\/+$/, "") + "/", { method: "POST", headers,
      body: JSON.stringify({ topic: a.ntfyTema, title: "✈️ Viaje", message: "Así te llegarán los avisos del viaje.", tags: ["airplane"] }) });
    mostrarToast(r.ok ? "Aviso de prueba enviado" : `ntfy respondió ${r.status}`);
  } catch {
    mostrarToast("No pude conectar con ntfy.");
  }
});

// ---------- clics de la Fase 2 ----------
document.addEventListener("click", (e) => {
  const el = (sel) => e.target.closest(sel);
  let b;
  if ((b = el("[data-diario]"))) { abrirDiario(b.dataset.diario); return; }
  if (el("[data-diario-notas]")) { enviarDiarioANotas(); return; }
  if (el("[data-nuevo-gasto]")) { abrirGasto(null); return; }
  if ((b = el("[data-editar-gasto]"))) { abrirGasto(b.dataset.editarGasto); return; }
  if (el("[data-enviar-finanzas]")) { abrirFinanzas(); return; }
  if ((b = el("[data-mostrar-frase]"))) { const f = fraseDe(b.dataset.mostrarFrase); if (f) mostrarFrase(f); return; }
  if ((b = el("[data-hablar]"))) { const f = fraseDe(b.dataset.hablar); if (f && !hablar(f.trad, viajeActual().idioma)) mostrarToast("Este navegador no puede leer en voz alta."); return; }
  if (el("[data-nueva-frase]")) {
    $("#form-frase").reset();
    $("#form-frase").situacion.innerHTML = Object.entries(SITUACIONES).map(([k, n]) => `<option value="${k}">${n}</option>`).join("");
    $("#dialogo-frase").showModal();
    return;
  }
  if ((b = el("[data-borrar-frase]"))) { estado.datos.frases = estado.datos.frases.filter((f) => f.id !== b.dataset.borrarFrase); guardar(); pintarTodo(); return; }
  if ((b = el("[data-ver-lugar]")) && !el("a, button")) { const l = buscar("lugares", b.dataset.verLugar); if (l) { M.irA(l); $("#mapa")?.scrollIntoView({ behavior: "smooth", block: "center" }); } }
});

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
