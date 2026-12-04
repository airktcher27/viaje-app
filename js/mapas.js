// Lugares → apps de mapas sin conexión (Organic Maps, OsmAnd) y enlaces para abrir cada punto.
import { TIPOS_LUGAR } from "./nucleo.js";

const xml = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);

// Colores de los marcadores en Organic Maps (lee el estilo del KML).
const COLOR_KML = { hotel: "ff3a3ae0", transporte: "ffd38b2f", atraccion: "ff2fa4ee", comida: "ff4caf50", servicio: "ffb05ca8", otro: "ff8a8a8a" };

export function kml(viaje, lugares) {
  const estilos = Object.entries(COLOR_KML).map(([t, c]) =>
    `<Style id="${t}"><IconStyle><color>${c}</color></IconStyle></Style>`).join("");
  const marcas = lugares.filter((l) => l.lat != null && l.lon != null).map((l) => `
    <Placemark>
      <name>${xml(`${TIPOS_LUGAR[l.tipo]?.icono || "📍"} ${l.nombre}`)}</name>
      <description>${xml([l.direccion, l.notas].filter(Boolean).join("\n"))}</description>
      <styleUrl>#${l.tipo || "otro"}</styleUrl>
      <Point><coordinates>${l.lon},${l.lat},0</coordinates></Point>
    </Placemark>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document>
  <name>${xml(viaje?.nombre || "Viaje")}</name>
  ${estilos}${marcas}
</Document>
</kml>
`;
}

export function gpx(viaje, lugares) {
  const pts = lugares.filter((l) => l.lat != null && l.lon != null).map((l) => `
  <wpt lat="${l.lat}" lon="${l.lon}"><name>${xml(l.nombre)}</name><desc>${xml([l.direccion, l.notas].filter(Boolean).join(" · "))}</desc><type>${xml(TIPOS_LUGAR[l.tipo]?.nombre || "")}</type></wpt>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Kit de viaje" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>${xml(viaje?.nombre || "Viaje")}</name></metadata>${pts}
</gpx>
`;
}

// geo: abre el selector de apps de mapas en Android (Organic Maps, OsmAnd, Google Maps…), también sin internet.
export function enlaceGeo(l) {
  if (l.lat == null) return `geo:0,0?q=${encodeURIComponent([l.nombre, l.direccion].filter(Boolean).join(", "))}`;
  return `geo:${l.lat},${l.lon}?q=${l.lat},${l.lon}(${encodeURIComponent(l.nombre)})`;
}
export function enlaceGoogle(l) {
  const q = l.lat != null ? `${l.lat},${l.lon}` : [l.nombre, l.direccion].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}
export function enlaceComoLlegar(l) {
  const q = l.lat != null ? `${l.lat},${l.lon}` : [l.nombre, l.direccion].filter(Boolean).join(", ");
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`;
}

// Distancia en línea recta (km).
export function distanciaKm(a, b) {
  const R = 6371, rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
