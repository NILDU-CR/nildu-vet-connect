# Nildu · landing

Sitio público de www.nildu.com. Vite + React + TypeScript + Tailwind. Vercel lo despliega
(equipo "nildus-projects") en cada push a `main`.

Node.js 26.x (LTS) en el build y en la función: lo fija `engines.node` en `package.json`, que gana sobre la
versión de Settings → Build and Deployment en Vercel.

## Correr en local

```bash
pnpm install
pnpm dev
```

Abre http://localhost:8080. "Próximamente" solo aparece en nildu.com, así que en local se ve la landing.

`pnpm build && pnpm preview` sirve lo mismo que Vercel: cada ruta con su HTML ya armado (ver "SEO" abajo). Para ver
"Próximamente" en local: `pnpm dev` y abrir http://localhost:8080/?proximamente.

El formulario de demo funciona completo en local sin configurar nada: `pnpm dev` sirve `POST /api/lead`
(`vite-plugins/api-lead.ts`) con la llave secreta de prueba de Turnstile y `LEADS_DRY_RUN=1`, así que no escribe en
ninguna parte y muestra en la terminal lo que habría guardado.

Para que guarde en un PortalAPI local, en `.env.local`: `LEADS_API_URL=http://localhost:701`, `LEADS_API_KEY` con la
llave que ese PortalAPI tenga en `Leads:IntakeKey`, y `LEADS_DRY_RUN=0`. No hacen falta las variables de SharePoint.

## Formulario de demo

El formulario envía la solicitud a la función de Vercel `api/lead.ts` (lógica en `src/server/lead.ts`), que verifica
el token de Cloudflare Turnstile (widget "Nildu landing - demo form", modo Managed) y guarda la solicitud. Hay dos
destinos, y mientras se pasa de SharePoint al back office se escribe en los dos a la vez:

- **Back office** (sección Leads): `POST {LEADS_API_URL}/leads/intake` de PortalAPI, con la llave en `X-Job-Key`. Solo un
  204 quiere decir que se guardó. PortalAPI manda el aviso por correo al equipo.
- **SharePoint**: con Microsoft Graph (app "Nildu landing - demo form" en Microsoft Entra, con permiso Sites.Selected
  solo sobre el sitio "Comercial"), agrega una fila a la lista "Leads from Landing". El aviso por correo a info@nildu.com
  lo manda el flow de Power Automate "Leads from Landing - email notice" (de root@nildu.com) cuando se crea la fila, con
  todos los campos y Reply-To al interesado; así la app no tiene ningún permiso de correo. La lista tiene una vista de
  tablero (Kanban) por Status. La configuración completa está en `C:\NLD\DEMO-FORM-M365-TURNSTILE-GUIDE.md`.

Cada destino se usa solo si tiene todas sus variables (abajo): sin las del back office todo va a SharePoint, y para
retirar SharePoint basta con quitar las suyas. Con que uno de los dos guarde la solicitud, la persona ve que se envió; si
no la guarda ninguno, ve el error con el correo y WhatsApp. Cada falla queda en los logs de la función en Vercel, sin
datos de la persona, aunque el otro destino sí haya guardado.

## Google Analytics

Propiedad "Nildu landing" (`G-09E8Q9LN72`), en `src/lib/analytics.ts`. Solo carga en nildu.com y www.nildu.com, y
solo desde el lanzamiento: mientras se ve "Próximamente" (`VITE_COMING_SOON=1`) no carga nada. En *.vercel.app, vistas
previas y localhost tampoco. Las vistas de página las manda gtag.js (la carga de cada página y, con la medición
mejorada, los cambios de URL al cambiar de idioma, de `/` a `/en` por ejemplo, y al volver atrás). El formulario
manda `generate_lead` solo cuando `/api/lead` guardó la solicitud, con el plan y el idioma, nunca los datos de la
persona. El CSP de `vercel.json` permite gtag.js y sus envíos, y la política de privacidad lo explica (sección 6, y
la 8 para sus cookies): si cambia lo que se mide o lo que se guarda en el navegador, hay que revisar las dos cosas.

## Variables

Del navegador (`.env`, que está en el repositorio):

| Variable | Uso |
|---|---|
| `VITE_COMING_SOON` | `1`: nildu.com y www.nildu.com muestran solo "Próximamente"; la URL de Vercel (*.vercel.app) muestra la landing. |
| `VITE_LAUNCH_DATE` | Fecha ISO opcional para la cuenta regresiva de "Próximamente". |

Si Vercel define alguna de estas variables, gana sobre `.env`.

Del servidor (función `/api/lead`): en Vercel, en el proyecto, para Production y Preview; en local, en `.env.local`
(git la ignora). Nunca en `.env`. Ver `.env.example`.

| Variable | Uso |
|---|---|
| `TURNSTILE_SECRET_KEY` | Secreta. Llave secreta del widget de Turnstile. En local, la de prueba `1x0000000000000000000000000000000AA`. |
| `LEADS_API_URL` | Back office: dirección de PortalAPI, sin barra al final. |
| `LEADS_API_KEY` | Secreta. Back office: la llave con que PortalAPI recibe las solicitudes (`Leads:IntakeKey` de su lado). |
| `M365_TENANT_ID` | SharePoint, como las cuatro que siguen. ID del directorio (tenant) de Microsoft 365. |
| `M365_CLIENT_ID` | ID de la aplicación "Nildu landing - demo form" en Microsoft Entra. |
| `M365_CLIENT_SECRET` | Secreta. Secreto de esa aplicación; vence, hay que renovarlo antes. |
| `LEADS_SITE_ID` | ID del sitio de SharePoint donde está la lista (el texto completo, con sus dos comas). |
| `LEADS_LIST_ID` | ID de la lista "Leads from Landing". |
| `LEADS_DRY_RUN` | `1`: no escribe en ninguna parte, solo registra lo que escribiría. Solo para desarrollo; nunca en Vercel. |

Hacen falta `TURNSTILE_SECRET_KEY` y las variables de al menos un destino: las dos del back office o las cinco de
SharePoint. Si no, la función responde 503. Si a un destino le falta solo una parte, no se usa. En los dos casos el log
nombra las que faltan.

## SEO

`pnpm build` escribe el HTML de cada ruta ya armado (`vite-plugins/prerender.ts`): `dist/index.html` para `/`,
`dist/en.html` para `/en`, `dist/soporte.html` para `/soporte`, etc., más `dist/sitemap.xml`. Así los buscadores y
las vistas previas de redes ven el contenido, el título, la descripción y la URL canónica de cada página sin correr
JavaScript. En el navegador, React toma ese HTML (hidrata) si es el que toca mostrar, o pinta desde cero si no (la
landing en la URL de Vercel cuando nildu.com está en "Próximamente", o un `?lang=` distinto del de la ruta en local).

- Rutas e idiomas: `src/lib/rutas.ts` (`PAGINAS`, `rutasPublicadas`). Una página nueva va ahí y en `src/main.tsx` y
  `src/entry-server.tsx`; el sitemap y el prearmado la toman solos.
- Título, descripción, Open Graph, canónica, hreflang y datos estructurados (JSON-LD): `src/lib/seo.ts`. Los
  precios del JSON-LD salen de `src/lib/pricing.ts`. Nunca calificaciones, reseñas ni datos que no podamos respaldar
  (`src/lib/seo.test.ts` lo revisa).
- Cada página tiene una URL por idioma: `/` y `/en`, `/terminos` y `/terms`, `/privacidad` y `/privacy`,
  `/soporte` y `/support`, `/accesibilidad` y `/accessibility`. La ruta dice el idioma (no se guarda nada en el
  navegador); cada URL es su propia canónica y declara la del otro idioma con hreflang (x-default: la de español). El
  botón de idioma lleva a la otra URL sin recargar.
- Las URL viejas con `?lang=` (`/?lang=en`, `/terminos?lang=en`…) redirigen de forma permanente (308) a la del
  idioma, en `vercel.json`; `src/lib/rutas.test.ts` revisa que estén todas. `/ayuda` y `/help` siguen yendo a
  soporte (307).
- Con `VITE_COMING_SOON=1`, todas las rutas llevan el HTML de "Próximamente" en su idioma; solo `/` se puede indexar
  (`/en` y las demás llevan `noindex`) y el sitemap lleva solo `/`.
- `vercel.json`: `cleanUrls` sirve `/soporte` desde `soporte.html` (el build falla sin él), y `*.vercel.app` responde
  con `X-Robots-Tag: noindex` para que Google no la indexe como copia de nildu.com.
- El script en línea del `<head>` (`vite-plugins/hero-preload.ts`) va con su hash en la CSP de `vercel.json`: si
  cambia, `pnpm build` dice el hash nuevo.

El plan completo (competencia, palabras clave, pasos del lanzamiento) está en `C:\NLD\LANDING-SEO-PLAN-2026-12.md`.

## Verificar

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

## Capturas del portal

Las capturas salen del portal de QA con la clínica demo.

- Hero (una sola imagen compuesta, `capturas/hero-compuesto.webp`) y pestañas de módulos: las fuentes van en `capturas/` (ignorada por git) y se procesan con
  `python scripts/hero-screens.py`, que también genera `public/og.png`. Las de la landing en inglés (`*-en.webp`)
  salen de las mismas pantallas con el portal en inglés, en `capturas/en/`.
- Sección de flujo: a 1440×778, como PNG (`consulta.png`, `caja.png`, `fiscal.png`) en una carpeta, y luego:

```bash
python scripts/optimize-screens.py <carpeta>
```

## Publicar

1. `dev` de NLD.PortalAPI en producción (inventario, caja y factura electrónica).
2. El plan de Nildu cargado con el precio de la landing.
3. Costo por comprobante de Monedly revisado.
4. `VITE_COMING_SOON=0` en `.env` y verificar que Vercel no la sobrescriba.
5. Merge a `main`.
6. Revisar que https://www.nildu.com/sitemap.xml lleve las 10 URL y que `/soporte` y `/en` muestren su propio título
   al ver el código fuente; después, enviar el sitemap en Google Search Console y Bing Webmaster Tools (lista completa
   en `C:\NLD\LANDING-SEO-PLAN-2026-12.md`).
7. Publicar `llms.txt` y `llms-full.txt` para los asistentes de IA, con su prueba (`src/lib/llms.test.ts`) y el enlace
   en el comentario de `robots.txt`: no van antes del lanzamiento.

> Con `main` en Vercel, la landing completa (precios incluidos) queda pública en nildu-vet-connect.vercel.app (con `noindex`) y dentro del JS de nildu.com, aunque ahí se vea "Próximamente". El HTML de nildu.com solo lleva "Próximamente": la descripción y og.png describen el producto, sin precios.
