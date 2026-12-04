# Viaje

Kit de viaje que funciona **sin internet**: itinerario, documentos, mapas, contactos de emergencia, maleta y conversor de moneda.
Está pensado para el celular (instalable desde Chrome en Android) y también sirve en el PC. Se sincroniza cifrado con un repo privado de GitHub, igual que tus otras apps.

**Versión 0.1.0** (Fase 1)

## Qué hace

- **Hoy:** antes del viaje muestra la cuenta regresiva y lo que falta («Antes de salir»: noches sin hospedaje, transportes por definir, maleta, documentos que vencen). Durante el viaje muestra el día N de M, el plan de hoy y de mañana, dónde duermes esta noche y los números de emergencia del país en el que estás.
- **Plan:** el itinerario día por día. Hay vuelos, buses, trenes, hospedajes (cada noche muestra dónde duermes), actividades y cosas «por definir». Cada elemento lleva código de reserva (se copia con un toque), notas, su documento y su lugar en el mapa.
- **Docs:** fotos y PDF de cédula o pasaporte, tiquetes, reservas y asistencia médica. Quedan en el celular para verlos sin internet; los PDF se ven dentro de la app. El **modo frontera** muestra a pantalla completa, uno tras otro, los documentos que marques, y mantiene la pantalla encendida mientras está abierto. Los documentos «para todos mis viajes» aparecen en cada viaje.
- **Mapa:** tus lugares con **Abrir**, que lleva a la app de mapas que elijas (Organic Maps, OsmAnd o Google Maps) también en modo avión, y con **Cómo llegar**. Además puedes descargar todo como `.kml` para Organic Maps o `.gpx` para OsmAnd. Para ubicar un lugar puedes pegar un enlace de Google Maps, escribir unas coordenadas o usar tu ubicación.
- **SOS:** emergencias del país en el que estás (tocas el número y llama), consulados, asistencia médica, hoteles y personas. Hay botón de WhatsApp.
- **Maleta:** plantillas (Básico, Documentos y dinero, Playa, Montaña y frío, Tecnología) y las que guardes tú. Tiene barra de progreso y un botón «Desmarcar todo» para empacar el regreso.
- **Dinero:** conversor entre COP y las monedas del viaje, con tabla rápida. Usa la última tasa guardada si no hay internet; la tasa también se puede escribir a mano.
- Varios viajes, cada uno con sus países, viajeros e idioma. Las frases útiles llegan en la Fase 2 y solo aparecen si el destino habla otro idioma.
- Los cinco estilos de tus apps (Sereno, Daylight, Panel, Gatitos y Tinta), cada uno en claro, oscuro o negro.
- `?hoy=2026-12-22T09:00` en la dirección simula otro día, para ver cómo se verá durante el viaje.

## Publicarla (una sola vez)

1. Crea en GitHub el repo **público** `viaje-app` y sube esta carpeta. En *Settings → Pages* elige la rama `main` y la carpeta raíz.
2. Crea el repo **privado** `viaje-datos` (vacío).
3. Crea un token *fine-grained* con permiso **Contents: Read and write** solo sobre `viaje-datos`.
4. Abre `https://airktcher27.github.io/viaje-app/`, toca **Conectar** y escribe tu usuario, el repo y el token. Luego crea la contraseña de cifrado (la misma en el PC y el celular).
5. En el celular: Chrome → ⋮ → **Instalar app**. Ábrela una vez con wifi y revisa en *Ajustes → Sin internet* que todo diga ✅. Ahí mismo toca **Guardar de forma permanente**.

## Cómo se guarda

- Los datos (viajes, plan, lugares, contactos, maleta) van en el módulo común `js/comun/`, registro por registro y cifrados en `datos.enc.json`.
- Cada foto o PDF va cifrado aparte en `archivos/<id>.enc` con la misma clave (AES-GCM). Así el archivo de datos sigue siendo liviano. Al abrir la app con internet, cada dispositivo sube lo nuevo y baja lo que le falta.
- Las fotos se reducen a 2400 px antes de guardarlas. Los PDF se guardan tal cual (máximo 40 MB).
- Las tasas de cambio vienen de open.er-api.com, se refrescan cada 12 horas si hay internet y se sincronizan con lo demás.

## Estructura

| Archivo | Para qué |
|---|---|
| `js/app.js` | Arranque, vistas, diálogos, visor, ajustes y sincronización |
| `js/nucleo.js` | Estado, fechas, catálogos (países, monedas, tipos) y consultas |
| `js/registros.js` | Documento ↔ registros para el módulo común |
| `js/archivos.js` | Fotos y PDF: en el dispositivo (IndexedDB) y cifrados en GitHub |
| `js/mapas.js` | Exportar a KML/GPX y enlaces `geo:` y de Google Maps |
| `js/vendor/` | [pdf.js](https://github.com/mozilla/pdf.js) 4.10, licencia Apache 2.0 |
| `img/gatos/` | Gatos de una colección de uso libre, para Gatitos y Tinta |

## Importar un viaje

*Ajustes → Importar viaje (.json)* acepta `{ "tipo": "viaje", "viaje": {...}, "eventos": [...], "lugares": [...], "contactos": [...] }`.
Si importas otra vez un archivo con los mismos `id`, el viaje se actualiza sin duplicarse y conserva lo que agregaste aparte. Con `"borrar": { "eventos": ["id"] }` quita lo que ya no va.
