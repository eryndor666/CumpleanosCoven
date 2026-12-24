# Coven Bogotá · El círculo de los cumpleaños

Aplicación para Cloudflare Workers + Static Assets + KV. Incluye acceso por código compartido, rol de administración separado, privacidad de cumpleaños, importación JSON, gestión de cumpleaños, fases lunares aproximadas, signos zodiacales, estaciones animadas y avisos de eclipses.

## Datos iniciales
`private-data/cumpleanos-iniciales.json` se entrega por separado y está excluido de Git mediante `.gitignore`. No lo subas a un repositorio público. Contiene solo nombre de presentación, día, mes y visibilidad; no incluye correos ni años de nacimiento.

Reglas aplicadas:
- Nan: se conserva una sola respuesta (21 de febrero).
- Manzanita: se conserva el 20 de mayo, según indicación expresa.
- Se conservan dos personas diferentes aunque compartan fecha (Anita y Ana Maria Palomino Rugeles el 25 de julio; Lizz y Liz el 11 de abril).
- Felipe queda como `private`, solo visible para el administrador.
- Laura y Harol Montoya quedan como `discreet`.
- En los dos registros con nombre de felicitación poco claro se usa el nombre mágico del formulario y se deja una nota para revisión administrativa.

## Requisitos y publicación
1. Crear un proyecto Cloudflare Workers.
2. Crear un namespace KV llamado `BIRTHDAYS` y copiar su ID en `wrangler.toml`.
3. Instalar Wrangler en un equipo con Node.js y ejecutar `npx wrangler login`.
4. Desde esta carpeta, ejecutar `npx wrangler secret put VISITOR_CODE`, luego introducir un código largo (idealmente 14+ caracteres).
5. Ejecutar `npx wrangler secret put ADMIN_CODE` y definir un código distinto, solo para Brayan.
6. Ejecutar `npx wrangler secret put SESSION_SECRET` e introducir un secreto aleatorio largo (32+ caracteres).
7. Ejecutar `npx wrangler deploy`.
8. Abrir la dirección publicada, entrar con el código de administración, abrir ⚙ y cargar `private-data/cumpleanos-iniciales.json`.
9. Probar en una ventana privada con el código de visitantes y verificar que Felipe no aparezca. Entrar como administrador y comprobar que sí aparece.

Comandos:
```bash
npm install -D wrangler
npx wrangler login
npx wrangler kv namespace create BIRTHDAYS
# Pegar el id devuelto en wrangler.toml
npx wrangler secret put VISITOR_CODE
npx wrangler secret put ADMIN_CODE
npx wrangler secret put SESSION_SECRET
npx wrangler deploy
```

## Seguridad
- Los códigos y el secreto de sesión viven en secretos del Worker, no en el navegador.
- La sesión se firma con HMAC y cookie HttpOnly, Secure, SameSite=Strict.
- Los visitantes nunca reciben registros `private`.
- Las operaciones de administración requieren sesión de administrador y mismo origen.
- La lista vive en KV, no en el repositorio.
- No reutilices el mismo código para visitantes y administrador.
- Para privacidad adicional, activa Cloudflare Access o reglas de rate limiting según tu plan. La app no usa inicio de sesión por correo electrónico.

## Datos que faltan para terminar la identidad visual
Los enlaces reales de Instagram, Facebook y TikTok deben configurarse en `public/app.js` en `socialLinks`. También conviene que Brayan revise los dos nombres señalados en el JSON antes de importar.

## Cálculos astronómicos
La fase lunar se estima mediante el ciclo sinódico medio y se calcula para el cumpleaños en el año actual; no representa efemérides de precisión. Los eclipses mostrados están cargados para 2026 y 2027 y deben ampliarse/actualizarse anualmente con una fuente astronómica fiable. El signo zodiacal usa los límites tropicales occidentales.


## Configuración privada en Cloudflare Pages

La puerta de acceso usa `ACCESS_CODE` y `SESSION_SECRET`; el acceso administrativo usa `ADMIN_CODE`. Los tres valores se configuran como secretos tanto en Preview como en Production. Los registros se guardan en el binding KV `BIRTHDAYS` y nunca se incluyen credenciales en el repositorio.


## Supabase como base de datos

La API de cumpleaños usa Supabase cuando están configuradas las variables privadas `SUPABASE_URL` y `SUPABASE_SECRET_KEY` en Cloudflare Pages. La clave debe ser una **Secret API key** moderna (`sb_secret_...`), no la publishable key. Nunca debe guardarse en GitHub ni en el navegador.

Configura ambas variables en **Settings → Variables and Secrets → Production** y también en **Preview**:
- `SUPABASE_URL`: `https://xfskzybpopfshgcklyki.supabase.co` (texto normal).
- `SUPABASE_SECRET_KEY`: una Secret API key de Supabase (tipo secreto).

La aplicación conserva el control de acceso por código compartido y el inicio de sesión administrativo de Cloudflare. Las peticiones a Supabase se realizan exclusivamente desde Pages Functions con la clave privada en el encabezado `apikey`. La tabla `public.coven_birthdays` mantiene RLS activado y no concede acceso a `anon` ni a `authenticated`; solo el servidor con la clave secreta puede leer y modificar registros.

Si las variables no están configuradas, la API conserva temporalmente el almacenamiento KV para evitar interrumpir el sitio. La sesión informa qué almacenamiento está activo (`database` en `/api/session`). Cuando Supabase esté conectado, la importación JSON hace *upsert* por identificador (agrega o actualiza registros, no elimina los que ya existan).

La tabla se creó y verificó en Supabase. En la revisión inicial no había claves en KV ni filas en la tabla, por lo que no había datos que migrar.
