# DECISIONES — Bingo Jacinto

Registro de decisiones tomadas durante la reconstruccion del proyecto.
Cada entrada documenta el porque, para no re-discutirla mas adelante.

---

## Fase 0 — Higiene (base limpia)

### D-01. Se descarta el andamiaje de Bolt.new

El repositorio recibido tenia 22 archivos y 763 LOC, pero no compilaba ni
arrancaba: no existia `index.html`, no habia lockfile, `src/lib/supabase.ts`
estaba importado por 4 archivos sin existir, se mezclaban las APIs de React
Router v5 y v6, y `package.json` declaraba el paquete `supabase-js`, que en
npm es un stub de seguridad (`0.0.1-security`), no el cliente oficial.

Se conservaron 7 archivos utiles (configs + `src/main.tsx`) y se eliminaron los
12 archivos rotos:

```
src/pages/Auth.tsx              src/pages/Dashboard.tsx        src/pages/Verifier.tsx
src/components/BingoCard.tsx    src/components/CartonSheet.tsx src/components/FileUploader.tsx
src/components/ProtectedRoute.tsx  src/components/RoleGuard.tsx
src/utils/bingoParser.ts        src/utils/bingoValidator.ts
src/types/bingo.ts              src/styles/print.css
```

Se conservaron como referencia para fases posteriores (valores, no codigo):
el rango `80-90` de la columna 9 y el esbozo de `print.css` en A4.

### D-02. Supabase remoto, sin Docker

La maquina no tiene Docker instalado, por lo que `supabase start` (base local)
no es viable. Se usara un **proyecto Supabase remoto**.

Consecuencias:

- Las migraciones se aplican con `supabase db push` en vez de `supabase db reset`.
- El criterio de aceptacion de la Fase 2 se adapta a:
  `supabase db push --dry-run` limpio + script de verificacion de RLS con dos
  usuarios de prueba contra el remoto.
- El CLI de Supabase **no** se agrega como `devDependency`: ya esta instalado
  globalmente (v3.1.0) y la v2 del prompt pide preferir pocas dependencias.

### D-03. Arquitectura autoritativa: esquema de 6 tablas

Se toma como especificacion vigente `PROMPT_BINGO_JACINTO_VSCODE 22.md`.
Su esquema de 6 tablas es el aceptado:

`organizadores` · `eventos` · `cartones` · `jugadores` · `sorteo_bolillas` · `ganadores`

Esto implica, de forma explicita:

- `eventos.serie` y `jugadores.carton_id` **son parte del diseno aceptado**,
  no deuda tecnica a eliminar.
- Las tablas `lotes`, `jugador_cartones`, `sorteo_estado` y `auditoria` **no
  estan especificadas** en ningun documento del repositorio y quedan **fuera de
  alcance**. Si mas adelante se quieren:
  - el estado del sorteo se deriva de `sorteo_bolillas` (fuente unica de verdad),
  - los duplicados los protege `matriz_hash` + `unique_evento_matriz`,
  - el desempate lo resuelve `ganadores.orden_bolilla`.
  Cualquier modelo N:M jugador-carton sera una migracion evolutiva posterior.

### D-04. Variables de entorno: solo `VITE_`, y sin secretos

`.env.example` expone unicamente `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
La anon key es publica por diseno y su proteccion real es RLS.

Prohibido en el cliente y en cualquier variable `VITE_`:
`SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_PASSWORD`, `JWT_SECRET`,
`GOOGLE_CLIENT_SECRET` y claves de proveedores de OCR. Esos valores van como
secrets de Supabase Edge Functions / del CLI, nunca en el frontend.

### D-05. Desvios aprobados respecto del alcance original

1. **`src/index.css` se reescribio, no se borro.** `main.tsx` lo importa; sin el
   Tailwind no tendria entrypoint. Contiene solo las 3 directivas `@tailwind`.
2. **Se agrego `eslint.config.js`.** ESLint 9 no arranca sin archivo de config,
   y `npm run lint` debia quedar en verde.
3. **CLI de Supabase fuera de `devDependencies`** (ver D-02).
4. **Prettier postergado.** No hay script `format` en el alcance de la Fase 0.

### D-06. Desvio adicional: `postcss.config.js` migrado a ESM

No previsto en el plan. Al declarar `"type": "module"` en `package.json`,
`postcss.config.js` (que usaba `module.exports`) dejo de cargarse y rompia
`npm run test` con `ReferenceError: module is not defined in ES module scope`.
Se cambio a `export default`. Es un ajuste de 1 linea en un archivo de
configuracion conservado.

### D-07. `passWithNoTests: true` en Vitest

En la Fase 0 todavia no existen specs. Sin esta opcion `vitest run` sale con
codigo 1 al no encontrar archivos de test, lo que impediria tener la linea base
en verde. Se quitara cuando la Fase 1 agregue los primeros tests.

### D-08. Piso de versiones del stack

React 18.3 · React Router 6.28 · TypeScript 5.6 · Vite 5.4 · Vitest 2.1 ·
Tailwind 3.4 · ESLint 9 + typescript-eslint 8 · Node >= 18 (probado en Node 24).
React Router se instala ya en la Fase 0 aunque se usa recien cuando exista el
ruteo (`/login`, `/dashboard/*`, `/proyeccion/:eventoId`).

---

## Pendiente para fases siguientes

- **Fase 1:** fuente unica de rangos por columna (col 9 = 80-90, col 8 = 70-79).
  Hoy ese valor se elimino junto con `src/types/bingo.ts` y debe reaparecer en
  `src/lib/math/constants.ts` como unica definicion, con test que garantice que
  80-90 no aparece nunca en la columna 8.
- **Fase 1:** convencion de vacios = `null` exclusivamente (rechazar `""` y
  `undefined` en la normalizacion de matrices).
- **Fase 1:** PRNG con semilla para que el generador sea reproducible en tests.
- **Fase 2:** migraciones en `supabase/migrations/` + RLS en las 6 tablas +
  `validar_carton()` SECURITY DEFINER.
