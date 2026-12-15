# Guía para agentes: sitio del Colegio Marina de Chile

Sitio estático (Astro 5) de colegiomarinadechile.cl. Reemplaza al WordPress antiguo. Se edita con
Pages CMS (app.pagescms.org) y se publica en GitHub Pages con `.github/workflows/deploy.yml` («Publicar sitio»).
El DNS del dominio está en Cloudflare. Ver también `README.md`.

## Cómo trabajar
- **Antes de cada cambio, traer `main`** (`git pull`): el colegio edita a diario desde el CMS; no pisar sus cambios.
- Trabajar en una rama, probar con `npx astro build` y recién entonces pasar a `main`.
- **`main` es lo publicado: pedir confirmación al usuario antes de pasar cambios a `main`.**
- Cada publicación tarda 1 a 2 minutos. Revisar con
  `gh api repos/COLEGIOMARINADECHILE/web/actions/workflows/deploy.yml/runs`.
- El usuario escribe en español y no es programador: respuestas claras y breves.

## Dónde está cada cosa (Pages CMS, `.pages.yml`)
| Sección del CMS | Archivo |
|---|---|
| 1. Noticias y circulares | `src/content/noticias/*.md` (PDF en `public/uploads/`) |
| 2. Portada | `src/data/portada.json` (carrusel y hasta 5 tarjetas) |
| 3. Próximas actividades | `src/data/actividades.json` (destacada y agenda) |
| 4. Instagram | `src/data/instagram.json` |
| 5. Páginas | `src/content/paginas/*.md` (`reune` junta varias páginas en una) |
| 6. Sitio: menú, pie y datos | `src/data/sitio.json` |
| 7. Enlaces permanentes | `src/data/redirecciones.json` → `src/pages/[atajo].astro` |

El CMS guarda las referencias a páginas o noticias como `nombre.md`; se resuelven con `idDe()` y
`resolverEnlace()` (`src/lib/util.ts`, `src/lib/menu.ts`).

## Decisiones de diseño a respetar
- **Portada:** carrusel con flechas y panel azul translúcido; 5 tarjetas del mismo tamaño; bloques
  «Próxima actividad», «Esta semana» (con «Ver todas») y «Circulares» (hoja amarilla con el número).
  Debajo, «Últimas actividades»: 3 elementos que mezclan noticias e Instagram por fecha, con al menos uno de cada tipo.
- **Páginas interiores:** contenido centrado y, al final, 3 bloques: Esta semana, Última actividad y Redes sociales.
- **Identidad:** logo de los 70 años en el encabezado; escudo circular dorado en el pie y en el favicon.
- **Estilos** incluidos en cada página (`inlineStylesheets: 'always'`) para evitar páginas sin diseño por la caché.
- **Contenido:** solo información publicada por el colegio. No inventar cifras ni testimonios.

## Precauciones
- Planillas y documentos internos (por ejemplo, datos del personal o de estudiantes) **no van a la web pública**.
  Ante una circular o documento con datos personales, preguntar antes de publicarlo.
- Pages CMS necesita la aplicación de GitHub instalada en la organización con permiso de escritura (ya está).

## Pendientes conocidos
- GitHub Pages: activar *Enforce HTTPS* y dejar *Source: GitHub Actions* (el proceso antiguo de Jekyll falla en cada cambio).
- No cancelar hosty.cl hasta respaldar el WordPress y revisar los registros MX del correo.
- Seguridad: verificación en dos pasos para todas las cuentas con acceso; actualizar Astro 5 → 7 (`npm audit`).
- Contenido: resultados SIMCE y PAES en «Cifras y resultados»; testimonios reales.
- Instagram automático: sin decidir (API oficial o un servicio como Behold).
