// Zona horaria de cada país (IANA) y cómo pasar una hora local a un instante.
// La usan la app (PAISES) y el revisor de avisos, que corre en GitHub (UTC).
export const ZONA_PAIS = {
  CO: "America/Bogota", PE: "America/Lima", EC: "America/Guayaquil", PA: "America/Panama",
  MX: "America/Mexico_City", BR: "America/Sao_Paulo", AR: "America/Argentina/Buenos_Aires", CL: "America/Santiago",
  BO: "America/La_Paz", UY: "America/Montevideo", PY: "America/Asuncion", VE: "America/Caracas",
  CR: "America/Costa_Rica", GT: "America/Guatemala", DO: "America/Santo_Domingo", CU: "America/Havana",
  US: "America/New_York", CA: "America/Toronto", ES: "Europe/Madrid", PT: "Europe/Lisbon",
  FR: "Europe/Paris", IT: "Europe/Rome", DE: "Europe/Berlin", GB: "Europe/London", NL: "Europe/Amsterdam",
};
export const ZONA_POR_DEFECTO = "America/Bogota";

// Cuánto se adelanta (ms) la hora de esa zona respecto a UTC en ese instante.
function desfase(t, zona) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: zona, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(new Date(t)).map((x) => [x.type, x.value])
  );
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - Math.floor(t / 1000) * 1000;
}

// "2027-01-10", "06:30", "America/Lima" → milisegundos. También acepta un desfase fijo como "-05:00".
export function instanteLocal(fecha, hora, zona = ZONA_POR_DEFECTO) {
  const hhmm = hora || "00:00";
  if (/^[+-]\d\d:\d\d$/.test(zona)) return Date.parse(`${fecha}T${hhmm}:00${zona}`);
  const comoUTC = Date.parse(`${fecha}T${hhmm}:00Z`);
  let t = comoUTC - desfase(comoUTC, zona);
  const d2 = desfase(t, zona);
  if (comoUTC - d2 !== t) t = comoUTC - d2; // cambio de horario de verano entre medio
  return t;
}

// Zona de un evento: la de su país; si no tiene, la del primer país del viaje.
export const zonaDe = (e, viaje) => ZONA_PAIS[e?.pais] || ZONA_PAIS[viaje?.paises?.[0]] || ZONA_POR_DEFECTO;
