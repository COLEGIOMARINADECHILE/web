/**
 * Publica para la web solo los eventos de «02_Eventos_Calendario» que tienen SI en la columna «web».
 *
 * Instalación (una vez):
 *   1. En la planilla Gestión-BD: Extensiones → Apps Script (o en el proyecto de la plataforma de gestión)
 *      y crea un archivo nuevo con este código.
 *   2. Implementar → Nueva implementación → Tipo: Aplicación web.
 *        Ejecutar como: Yo      ·      Quién tiene acceso: Cualquier persona
 *      Copia la URL que termina en /exec y guárdala en GitHub como el secreto EVENTOS_URL.
 *   3. (Opcional) Para publicar al instante: en Configuración del proyecto → Propiedades del script,
 *      crea GITHUB_TOKEN con un token fine-grained de GitHub (solo colegiomarinadechile/web,
 *      permiso «Contents: Read and write») y llama a publicarWeb() desde la plataforma o un botón.
 *
 * La URL solo entrega fecha, hora, título y detalle de los eventos marcados para la web:
 * nunca el resto de la planilla.
 */
const ID_PLANILLA = '18G7XKc5rfJYTVpZD4AOObVcXYrkpp-P_UabbJlSv1AE';
const HOJA_EVENTOS = '02_Eventos_Calendario';
const REPOSITORIO = 'colegiomarinadechile/web';

function eventosWeb_() {
  const hoja = SpreadsheetApp.openById(ID_PLANILLA).getSheetByName(HOJA_EVENTOS);
  // getDisplayValues: las fechas y horas llegan como se ven en la planilla (texto), no como objetos Date.
  const [encabezados, ...filas] = hoja.getDataRange().getDisplayValues();
  const col = {};
  encabezados.forEach((nombre, i) => (col[String(nombre).trim().toLowerCase()] = i));
  for (const nombre of ['fecha', 'titulo', 'web']) {
    if (col[nombre] === undefined) throw new Error('Falta la columna «' + nombre + '» en ' + HOJA_EVENTOS);
  }
  const valor = (fila, nombre) => (col[nombre] === undefined ? '' : String(fila[col[nombre]] || '').trim());

  return filas
    .filter((f) => valor(f, 'web').toUpperCase() === 'SI' && !valor(f, '_del') && valor(f, 'fecha') && valor(f, 'titulo'))
    .map((f) => ({
      id: valor(f, 'id'),
      fecha: valor(f, 'fecha'),
      hora: valor(f, 'hora'),
      titulo: valor(f, 'titulo'),
      detalle: valor(f, 'detalle'),
    }));
}

function doGet() {
  const respuesta = { generado: new Date().toISOString(), eventos: eventosWeb_() };
  return ContentService.createTextOutput(JSON.stringify(respuesta)).setMimeType(ContentService.MimeType.JSON);
}

/** Pide a GitHub que sincronice y publique la web ahora (tarda 1 a 2 minutos). */
function publicarWeb() {
  const token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!token) throw new Error('Falta la propiedad del script GITHUB_TOKEN');
  const r = UrlFetchApp.fetch('https://api.github.com/repos/' + REPOSITORIO + '/dispatches', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' },
    payload: JSON.stringify({ event_type: 'sincronizar' }),
    muteHttpExceptions: true,
  });
  if (r.getResponseCode() !== 204) throw new Error('GitHub respondió ' + r.getResponseCode() + ': ' + r.getContentText());
}
