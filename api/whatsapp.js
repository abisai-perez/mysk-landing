// Función de Vercel: GET /api/whatsapp
//
// Devuelve el número de WhatsApp activo de la landing, leído de la celda B1
// de la pestaña "Config" de MYSK-CRM a través del Apps Script (doGet).
//
// Por qué existe: el Apps Script tarda ~2 s en responder. Esta función guarda
// la respuesta en el caché de Vercel (CDN) por 60 s, así la landing recibe el
// número en milisegundos. Pasado ese minuto, Vercel sigue entregando el último
// número bueno mientras lo renueva por detrás (stale-while-revalidate), y si
// Google falla, no se reemplaza lo que ya estaba guardado.
//
// Respuestas:
//   200 {"whatsapp":"584244178242"} → número válido en B1
//   200 {"whatsapp":""}             → B1 vacía o inválida: la landing usa su respaldo
//   502 {"whatsapp":""}             → no se pudo leer la hoja (no se guarda en caché)

const APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbz8D_mgZ768CcyZ5GeYXAM6IF6h6Ir9WCvjjbrDCwnF0ckfaAEgbHgMxqfBA5m_mhGjpA/exec?accion=config';

const TIEMPO_MAXIMO_MS = 8000;

module.exports = async function handler(req, res) {
  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), TIEMPO_MAXIMO_MS);

  try {
    const respuesta = await fetch(APPS_SCRIPT_URL, { signal: control.signal, redirect: 'follow' });
    if (!respuesta.ok) throw new Error('Apps Script respondió ' + respuesta.status);

    const datos = await respuesta.json();
    const num = String((datos && datos.whatsapp) || '').replace(/\D/g, '');

    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=86400');
    res.status(200).json({ whatsapp: /^\d{10,15}$/.test(num) ? num : '' });
  } catch (error) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ whatsapp: '' });
  } finally {
    clearTimeout(temporizador);
  }
};
