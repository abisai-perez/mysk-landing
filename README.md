# MYSK — Landing page

Landing de conversión para campañas de Meta Ads de MYSK (cosmética de lujo árabe, hecha en Siria, distribuida en Venezuela).

En producción: https://mysk-landing.vercel.app/ — cada push a `main` en GitHub se publica solo en Vercel.

## Estructura de carpetas

```
.
├── index.html          → estructura HTML; incluye el Píxel de Meta en <head>
├── api/
│   └── whatsapp.js     → función de Vercel (GET /api/whatsapp): pide el número de
│                          WhatsApp al Apps Script y lo guarda 60 s en el caché de Vercel
├── css/
│   └── styles.css      → todos los estilos del sitio
├── js/
│   ├── main.js          → estrellitas decorativas, aviso flotante de oferta, modal
│   │                       de pedido, validación de campos, evento "Lead" del Píxel,
│   │                       apertura de WhatsApp, captura de UTM/fbclid y envío al
│   │                       Google Apps Script
│   └── model3d.js       → visor 3D del pote (Three.js) y su fallback a imagen estática
├── img/
│   ├── jar-fallback.jpg           → imagen estática de respaldo si el visor 3D no carga
│   ├── jar-body-front.jpg         → textura frontal del pote para el modelo 3D
│   ├── jar-body-side.jpg          → textura lateral del pote para el modelo 3D
│   ├── jar-top.jpg                → textura de la tapa del pote para el modelo 3D
│   ├── silk-ivory.jpg             → foto de producto Silk Ivory
│   ├── pink-musk-powder-bliss.jpg → foto del combo Pink Musk + Powder Bliss
│   ├── coleccion-completa.jpg     → foto de la oferta "Toda la Línea MYSK"
│   └── esencia-*.jpg              → fotos de las 7 esencias de MYSK Fragrances
│                                     (rose, vainilla, granada, tahara-musk,
│                                     feromonas, marshmallow, powder-fresh)
└── apps-script/
    ├── meta-capi-purchase.gs      → envía el evento "Purchase" a la Conversions API
    │                                 de Meta cuando se registra una venta en la hoja
    ├── registro-ciudad.gs         → guarda el campo "Ciudad" del formulario en la
    │                                 columna T (20) de la hoja MYSK-CRM
    └── config-whatsapp.gs         → doGet que devuelve el número de WhatsApp de la
                                      celda B1 de la pestaña "Config" de MYSK-CRM
```

Los archivos de `apps-script/` **no se despliegan**: son copia de respaldo/documentación del código que corre en el Apps Script real (dentro de la hoja MYSK-CRM). Cualquier cambio se pega a mano en Extensiones → Apps Script → `Código.gs`.

Antes, todo (HTML + CSS + JS + imágenes en base64) vivía en un único archivo de ~725 KB (`index_2.html`, guardado solo como respaldo local e ignorado por git). Ahora está separado en archivos independientes sin cambiar ningún comportamiento.

### Productos en la landing

**Línea de cuidado de la piel**

| Producto | Precio |
|---|---|
| Velvet Rose (hero, con visor 3D) | $25 |
| Silk Ivory | $28 |
| Combo Pink Musk + Powder Bliss | $23 |
| Toda la Línea MYSK (los 4 productos) | $60 |

"Toda la Línea MYSK" también se promociona con un aviso flotante que hace scroll directo a su tarjeta. El aviso solo aparece cuando el botón principal del hero ya no está en la franja inferior de la pantalla, para no taparlo en móvil.

**MYSK Fragrances (esencias árabes)** — todas a $15: Rose (3ml), Vanilla, Granada, Tahara Musk, Feromonas, Marshmallow y Powder Fresh (6ml).

### Flujo de pedido

1. El cliente toca un botón "Quiero mi…" → se abre el modal de pedido y se dispara `Lead` en el Píxel.
2. Llena **nombre, correo, teléfono y ciudad** (los cuatro obligatorios, con validación de correo).
3. Se abre WhatsApp (584244178242) con el mensaje: *"Saludos, soy {nombre}, de {ciudad}, y quiero realizar una compra del producto {producto}."*
4. En paralelo se envía un `POST` al Apps Script con los datos del cliente, el producto y el origen (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `fbclid`), que se escribe en la hoja MYSK-CRM.

### Meta Pixel + Conversions API

- El Píxel de Meta (`1899634771433428`, "Pixel Mysk") está instalado en `index.html`: dispara `PageView` al cargar y `Lead` al abrir el modal de pedido.
- El evento `Purchase` **no** se dispara desde el navegador — se envía desde el servidor (Apps Script) cuando se llena la columna "Monto de compra (USD)" en la hoja MYSK-CRM, vía Conversions API. El token va en las Propiedades del script (`META_ACCESS_TOKEN`), nunca en el código de la landing. Ver `apps-script/meta-capi-purchase.gs`.

## Cómo levantar el sitio en local

Se necesita un servidor local (no basta con abrir `index.html` con doble clic, porque los `fetch`/módulos externos requieren `http://`, no `file://`).

Con Node.js instalado:

```bash
npx serve .
```

O con la extensión **Live Server** de VS Code: clic derecho sobre `index.html` → "Open with Live Server".

Luego abre la URL que indique la terminal (normalmente `http://localhost:3000` o similar).

## Notas

- **Número de WhatsApp:** se cambia sin tocar código, editando la celda B1 de la pestaña "Config" en MYSK-CRM (los cambios se ven en ~1 minuto, por el caché). Al cargar, la landing:
  1. aplica al instante el último número que guardó en ese navegador (`localStorage`, clave `mysk_wa`);
  2. lo pide a `/api/whatsapp` (función de Vercel con caché, responde en milisegundos);
  3. si esa falla, lo pide directo al Apps Script (`?accion=config`, ~2 s);
  4. si todo falla, se queda con el número de respaldo escrito en `index.html` (`data-wa`) y `js/main.js` (`WA_RESPALDO`).

  Si B1 está vacía, se usa el número de respaldo. Ver `api/whatsapp.js` y `apps-script/config-whatsapp.gs`.
- El formato del mensaje de pedido está fijo en `js/main.js`, no se debe cambiar sin avisar.
- WhatsApp se abre simulando un clic en un `<a target="_blank">`, no con `window.open()` (los navegadores lo bloquean como pop-up).
- La variable `SHEET_WEBAPP_URL` en `js/main.js` apunta al Google Apps Script en producción — no reemplazar.
- En el Apps Script: se escribe en la primera fila vacía (no `appendRow()`) y se usa el activador instalado `onEditInstalado` (no el `onEdit` simple).
- ⚠️ Guardar el Apps Script (Ctrl+S) **no** actualiza la URL pública del Web App. Cada cambio en `doPost` requiere: Implementar → Administrar implementaciones → ✏️ → Versión: "Nueva versión" → Implementar.
- El teléfono del cliente se limpia asumiendo Venezuela (código 58) del lado del Apps Script; es una limitación conocida.
- `MYSK-clientes-potenciales.xlsx` tiene datos de clientes y está en `.gitignore` a propósito — no subirlo al repo.
