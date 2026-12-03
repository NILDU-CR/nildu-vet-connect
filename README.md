# Nildu · landing

Sitio público de www.nildu.com. Vite + React + TypeScript + Tailwind. Vercel lo despliega
(equipo "nildus-projects") en cada push a `main`.

## Correr en local

```bash
pnpm install
pnpm dev
```

Abre http://localhost:8080. "Próximamente" solo aparece en nildu.com, así que en local se ve la landing.

El formulario de demo funciona completo en local sin configurar nada: `pnpm dev` sirve `POST /api/lead`
(`vite-plugins/api-lead.ts`) con la llave secreta de prueba de Turnstile y `LEADS_DRY_RUN=1`, así que no escribe en
Microsoft 365 y muestra en la terminal la fila que habría creado.

## Formulario de demo

El formulario envía la solicitud a la función de Vercel `api/lead.ts` (lógica en `src/server/lead.ts`), que:

1. verifica el token de Cloudflare Turnstile (widget "Nildu landing - demo form", modo Managed);
2. con Microsoft Graph (app "Nildu landing - demo form" en Microsoft Entra, con permiso Sites.Selected solo sobre
   el sitio "Comercial"), agrega una fila a la lista "Leads from Landing".

El aviso por correo a info@nildu.com no lo manda la función: lo manda el flow de Power Automate "Leads from Landing -
email notice" (de root@nildu.com) cuando se crea la fila, con todos los campos y Reply-To al interesado. Así la app
no tiene ningún permiso de correo. La lista tiene una vista de tablero (Kanban) por Status.
Si la lista falla, el formulario muestra el error con el correo y WhatsApp. Los errores quedan en los logs de la
función en Vercel, sin datos de la persona. La configuración completa en Microsoft 365 está en
`C:\NLD\DEMO-FORM-M365-TURNSTILE-GUIDE.md`.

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
| `M365_TENANT_ID` | ID del directorio (tenant) de Microsoft 365. |
| `M365_CLIENT_ID` | ID de la aplicación "Nildu landing - demo form" en Microsoft Entra. |
| `M365_CLIENT_SECRET` | Secreta. Secreto de esa aplicación; vence, hay que renovarlo antes. |
| `LEADS_SITE_ID` | ID del sitio de SharePoint donde está la lista (el texto completo, con sus dos comas). |
| `LEADS_LIST_ID` | ID de la lista "Leads from Landing". |
| `LEADS_DRY_RUN` | `1`: no escribe en Microsoft 365, solo registra lo que escribiría. Solo para desarrollo; nunca en Vercel. |

Si falta una variable, la función responde 503 y el log nombra las que faltan.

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

> Con `main` en Vercel, la landing completa (precios incluidos) queda pública en nildu-vet-connect.vercel.app y dentro del JS de nildu.com, aunque ahí se vea "Próximamente". `index.html` (description y og.png) también describe el producto completo en nildu.com.
