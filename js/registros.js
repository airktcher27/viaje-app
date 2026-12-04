// Documento ↔ registros para el módulo común de sincronización (cada cosa es un registro aparte).
// "avisos" y "revisor" los escribe el revisor de GitHub Actions: la app los conserva tal cual.
export const COLECCIONES = ["viajes", "eventos", "lugares", "contactos", "maleta", "documentos", "archivos", "plantillas", "diario", "gastos", "frases", "avisos", "revisor"];

export function aRegistros(d) {
  const regs = [
    { col: "ajustes", id: "general", ...d.ajustes },
    { col: "tasas", id: "general", ...(d.tasas || {}) },
  ];
  for (const col of COLECCIONES) for (const x of d[col] || []) regs.push({ col, ...x });
  return regs;
}

export function desdeRegistros(regs) {
  const d = { esquema: 1, ajustes: {}, tasas: {} };
  for (const col of COLECCIONES) d[col] = [];
  for (const r of regs) {
    const { col, updatedAt, dev, deleted, trash, ...resto } = r;
    if (col === "ajustes" || col === "tasas") {
      const { id, ...campos } = resto;
      d[col] = campos;
    } else if (d[col]) d[col].push(resto);
  }
  for (const col of ["maleta", "plantillas"]) d[col].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
  return d;
}
