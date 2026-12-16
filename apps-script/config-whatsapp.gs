// ================================================================
// NÚMERO DE WHATSAPP EDITABLE DESDE LA HOJA — GUÍA DE APLICACIÓN
// ================================================================
// Archivo de referencia local, NO se despliega solo. Copia este
// código a mano en Extensiones → Apps Script → Código.gs (dentro
// de la hoja MYSK-CRM).
//
// Qué hace: la landing, al cargar, pide el número de WhatsApp a este
// script (GET a la misma URL del Web App con ?accion=config). El
// script lo lee de la celda B1 de la pestaña "Config" y lo devuelve.
// Si algo falla, la landing usa su número de respaldo (js/main.js).
//
// Pasos:
//   1. En la hoja MYSK-CRM crea una pestaña nueva llamada exactamente
//      Config  (se usa una pestaña aparte para no mover ninguna
//      columna de la hoja principal).
//   2. En esa pestaña escribe:  A1 → WhatsApp    B1 → el número.
//      El número puede ir como 584127765070, 0412-7765070 o
//      412 7765070: el script quita guiones/espacios y agrega el
//      58 (Venezuela) si falta.
//   3. Pega el código de abajo al final de Código.gs.
//      ⚠️ Si tu Código.gs YA tiene una función doGet(e), no pegues
//      la doGet de abajo: agrega solo el bloque "if" dentro de la tuya,
//      al principio, y pega obtenerNumeroWhatsApp tal cual.
//   4. ⚠️ Guardar (Ctrl+S) NO basta. Implementar → Administrar
//      implementaciones → ícono de lápiz ✏️ → Versión: "Nueva versión"
//      → Implementar. La URL del Web App no cambia.
//   5. Prueba: abre en el navegador la URL del Web App terminada en
//      ?accion=config  — debe mostrar algo como {"whatsapp":"584127765070"}
//
// Para cambiar el número en el futuro: solo edita la celda B1.
// No hace falta volver a implementar ni tocar la landing.


var CONFIG_SHEET_NAME = 'Config';
var CONFIG_CELDA_WHATSAPP = 'B1';

function doGet(e) {
  if (e && e.parameter && e.parameter.accion === 'config') {
    return ContentService
      .createTextOutput(JSON.stringify({ whatsapp: obtenerNumeroWhatsApp() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  return ContentService.createTextOutput('OK');
}

// Devuelve el número solo con dígitos y con código de país, o "" si no
// hay uno válido (en ese caso la landing usa su número de respaldo).
function obtenerNumeroWhatsApp() {
  var hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG_SHEET_NAME);
  if (!hoja) return '';

  var valor = hoja.getRange(CONFIG_CELDA_WHATSAPP).getValue();
  // si Sheets lo guardó como número, evitamos el formato 5.84E+11
  var texto = (typeof valor === 'number') ? valor.toFixed(0) : String(valor);
  var num = texto.replace(/\D/g, '');

  // 04127765070 (formato local venezolano) → 584127765070
  if (/^0\d{10}$/.test(num)) num = '58' + num.slice(1);
  // 4127765070 (sin 0 ni 58) → 584127765070
  if (/^4\d{9}$/.test(num)) num = '58' + num;

  return /^\d{10,15}$/.test(num) ? num : '';
}
