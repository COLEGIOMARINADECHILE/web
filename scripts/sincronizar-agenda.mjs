// Trae los eventos marcados para la web en la planilla de gestión y los guarda en src/data/agenda.json.
// Origen: la aplicación web de Apps Script (integraciones/apps-script/EventosWeb.gs), cuya URL
// llega en la variable EVENTOS_URL. Para probar sin internet: node scripts/sincronizar-agenda.mjs --archivo datos.json
//
// Si algo falla, avisa y deja la agenda anterior: un error aquí nunca impide publicar el sitio.
import { readFile, writeFile } from 'node:fs/promises';

const DESTINO = new URL('../src/data/agenda.json', import.meta.url);
const ZONA = 'America/Santiago';
const aviso = (texto) => console.log(`::warning title=Agenda::${texto}`);

/** Acepta AAAA-MM-DD, DD-MM-AAAA y DD/MM/AAAA. */
function normalizarFecha(texto) {
  const t = String(texto).trim();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = t.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
}

/**
 * El detalle de la plataforma usa «## Sección» y filas «12:00 | | | Gimnasio Matriz».
 * Se convierte en líneas legibles: «Enseñanza Media: 12:00 · Gimnasio Matriz».
 */
function lineasDetalle(texto) {
  const lineas = [];
  let seccion = null;
  const cerrar = () => {
    if (seccion) lineas.push(seccion.partes.length ? `${seccion.titulo}: ${seccion.partes.join('; ')}` : seccion.titulo);
    seccion = null;
  };
  for (const cruda of String(texto ?? '').split(/\r?\n/)) {
    const linea = cruda.trim();
    if (!linea) continue;
    const titulo = linea.match(/^#+\s*(.+)$/);
    if (titulo) { cerrar(); seccion = { titulo: titulo[1].trim(), partes: [] }; continue; }
    const limpia = linea.split('|').map((p) => p.trim()).filter(Boolean).join(' · ');
    if (!limpia) continue;
    if (seccion) seccion.partes.push(limpia); else lineas.push(limpia);
  }
  cerrar();
  return lineas;
}

async function leerOrigen() {
  const i = process.argv.indexOf('--archivo');
  if (i > -1) return JSON.parse(await readFile(process.argv[i + 1], 'utf8'));
  const url = process.env.EVENTOS_URL;
  if (!url) return null;
  const r = await fetch(url, { redirect: 'follow' });
  if (!r.ok) throw new Error(`la planilla respondió ${r.status}`);
  const texto = await r.text();
  try {
    return JSON.parse(texto);
  } catch {
    throw new Error('la respuesta no es JSON. Revisa que la aplicación web de Apps Script tenga acceso «Cualquier persona».');
  }
}

try {
  const origen = await leerOrigen();
  if (!origen) {
    aviso('EVENTOS_URL no está configurada; se mantiene la agenda actual.');
    process.exit(0);
  }
  if (!Array.isArray(origen.eventos)) throw new Error('la respuesta no trae la lista «eventos»');

  const hoy = new Intl.DateTimeFormat('sv-SE', { timeZone: ZONA }).format(new Date());
  const eventos = origen.eventos
    .map((e) => ({
      fecha: normalizarFecha(e.fecha),
      hora: String(e.hora ?? '').trim(),
      titulo: String(e.titulo ?? '').replace(/\s+/g, ' ').trim(),
      detalle: lineasDetalle(e.detalle),
    }))
    .filter((e) => e.fecha && e.titulo && e.fecha >= hoy)
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.hora.localeCompare(b.hora) || a.titulo.localeCompare(b.titulo));

  const nuevo = JSON.stringify({ eventos }, null, 2) + '\n';
  const actual = await readFile(DESTINO, 'utf8').catch(() => '');
  if (nuevo === actual) {
    console.log(`Agenda sin cambios (${eventos.length} eventos próximos).`);
  } else {
    await writeFile(DESTINO, nuevo);
    console.log(`Agenda actualizada: ${eventos.length} eventos próximos.`);
  }
} catch (error) {
  aviso(`No se pudo sincronizar (${error.message}); se mantiene la agenda actual.`);
}
