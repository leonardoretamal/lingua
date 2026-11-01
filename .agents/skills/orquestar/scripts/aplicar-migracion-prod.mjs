#!/usr/bin/env node
// aplicar-migracion-prod.mjs: aplica UNA migracion SQL a la base de PRODUCCION de un proyecto Supabase, con mas
// salvaguardas que la de dev. Es un script APARTE de aplicar-migracion-dev.mjs a proposito: el de dev rechaza por codigo
// cualquier mencion de produccion y eso no se toca. Este solo acepta el proyecto de produccion del perfil
// (profiles/<perfil>.migraciones.json, clave prodRef + objeto "produccion"; sin secretos). Reutiliza el analizador de SQL
// del script de dev (sentencias bloqueantes, transaccion propia, SQL no transaccional).
//
// TOKEN personal de Supabase de produccion (permisos: Project lectura + Database SQL con escritura, lo que el usuario le dio):
//   - Por defecto UN solo token (produccion.credFile). Las LECTURAS (--check, --estado, --consultar, --dry-run, verificaciones) van
//     siempre por el endpoint database/query/read-only: el SERVIDOR impide escribir en ellas aunque el SQL lo intente. Las
//     ESCRITURAS (--file sin --dry-run, --registrar) van por database/query, y solo tras pasar las compuertas de abajo.
//   - Opcional, mas estricto: DOS tokens (produccion.credFileLectura + credVarLectura): uno solo de lectura (90 dias) y otro de
//     escritura que se crea unicamente para la ventana autorizada (1 dia) y se revoca al terminar.
//
//   aplicar-migracion-prod.mjs --perfil <p> --check                                 (lectura: proyecto, tabla de control)
//   aplicar-migracion-prod.mjs --perfil <p> --repo <backend> --estado               (lectura: cada archivo, registrada o pendiente)
//   aplicar-migracion-prod.mjs --perfil <p> --consultar "<SELECT ...>"              (lectura, UNA sentencia SELECT)
//   aplicar-migracion-prod.mjs --perfil <p> --repo <backend> --file <ruta.sql> --dry-run [--sin-red] [--allow-destructive] [--fuera-de-orden]
//   aplicar-migracion-prod.mjs --perfil <p> --repo <backend> --file <ruta.sql> --confirmo <codigo> --respaldo-ok [--allow-destructive] [--fuera-de-orden]
//   aplicar-migracion-prod.mjs --perfil <p> --repo <backend> --registrar <ruta.sql> --confirmo <codigo> --verifica "<SELECT ... as ok>"
//   aplicar-migracion-prod.mjs --selftest
//
// Garantias (por codigo):
//   - Solo el proyecto prodRef del perfil: la URL se arma SIEMPRE con prodRef, la API debe devolver ese mismo proyecto
//     (si devuelve otro, incluido el de dev, se rechaza) y ningun token se imprime ni se manda a otra URL.
//   - Escribir exige a la vez: --confirmo <codigo> (el CONFIRMACION que imprime el --dry-run, derivado del sha256 del archivo
//     Y de las banderas --allow-destructive / --fuera-de-orden: cambiar el archivo o agregar una bandera invalida el codigo),
//     --respaldo-ok (el perfil puede apagar la exigencia), no tener definida ORQUESTAR_MODO_AUTONOMO y poder dejar el registro
//     de auditoria ANTES de escribir (~/.cache/orquestar/prod-migraciones.log, sin secretos). Sin ellas no se escribe nada.
//   - Orden: no se aplica una migracion si hay otra con numero menor (y mayor que lineaBaseHasta) sin registrar con el mismo
//     contenido, salvo --fuera-de-orden.
//   - Una transaccion con candado por tabla de control, fila de control ANTES del SQL, begin/commit exterior quitado, SQL no
//     transaccional o con control de transaccion propio rechazado (codigo 2), bloqueantes (DROP de datos, DELETE, TRUNCATE...)
//     rechazados sin --allow-destructive.
//   - Si la peticion de escritura se corta (red, timeout, 5xx) NO se asume nada: se lee la tabla de control; si la fila esta,
//     APLICADA; si no, ESTADO_INCIERTO (el servidor puede seguir ejecutando): no se reintenta, se revisa con --estado.
//   - --registrar solo inserta la fila de control (para lo ya aplicado a mano) y exige --verifica: un SELECT de solo lectura
//     que devuelva true en su primera columna; sin verificacion no se registra nada.
//   - Las credenciales viven en archivos del perfil (regulares, propios, permisos 600, bajo ~/.config/orquestar), distintos entre si
//     y del de dev. --consultar rechaza ademas los esquemas sensibles (auth, vault, pgsodium) y las tablas de roles.
// LIMITES honestos: ORQUESTAR_MODO_AUTONOMO y las banderas son barreras de proceso, no de seguridad: un agente que controle el
// entorno puede darlas. La barrera real son (1) el token de escritura que solo existe durante la ventana autorizada, (2) la
// confirmacion del usuario en Claude Code antes de cada comando de escritura y (3) el token de lectura que no puede escribir.
// Salida: una linea final `RESULTADO: <estado>`. Codigos: 0 ok, 2 requiere decision, 3 error de entorno o de la base, 4 error de uso o de perfil.
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { basename, isAbsolute, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { analizar, avisoVencimiento, normalizarTexto, validarConsulta, validarToken } from './aplicar-migracion-dev.mjs';

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const val = (n) => {
  const i = args.indexOf(n);
  return i >= 0 ? args[i + 1] : undefined;
};

function fin(codigo, estado, detalle) {
  if (detalle) console.log(detalle);
  console.log(`RESULTADO: ${estado}`);
  process.exit(codigo);
}

const REF_RE = /^[a-z0-9]{20}$/;
const NOMBRE_RE = /^\d{3}_[a-z0-9_]+\.sql$/i;
const API_BASE = 'https://api.supabase.com/v1/projects';
const RUTA_ESCRITURA = 'database/query';
const RUTA_LECTURA = 'database/query/read-only';
let CFG = null;

// ---------- perfil ----------
export function validarPerfil(c, ruta = 'el perfil') {
  const err = (m) => ({ error: m });
  if (!c || typeof c !== 'object' || Array.isArray(c)) return err(`${ruta} debe ser un objeto JSON.`);
  for (const k of ['devRef', 'prodRef', 'carpetaMigraciones']) {
    if (typeof c[k] !== 'string' || !c[k]) return err(`Falta ${k} (texto) en ${ruta}.`);
  }
  if (!REF_RE.test(c.devRef) || !REF_RE.test(c.prodRef)) return err('devRef y prodRef deben ser referencias de proyecto (20 caracteres a-z 0-9).');
  if (c.devRef === c.prodRef) return err('devRef y prodRef no pueden ser iguales.');
  if (isAbsolute(c.carpetaMigraciones) || c.carpetaMigraciones.split(/[\\/]/).includes('..')) return err('carpetaMigraciones debe ser una ruta relativa sin "..".');
  const p = c.produccion;
  if (!p || typeof p !== 'object' || Array.isArray(p)) return err(`Falta el objeto "produccion" en ${ruta} (credFile, credVar, tablaControl, lineaBaseHasta).`);
  for (const k of ['credFile', 'credVar', 'tablaControl']) {
    if (typeof p[k] !== 'string' || !p[k]) return err(`Falta produccion.${k} (texto) en ${ruta}.`);
  }
  // Token de lectura APARTE: opcional (los dos campos o ninguno). Sin el, un solo token (credFile) sirve para leer y escribir.
  const conLectura = p.credFileLectura !== undefined || p.credVarLectura !== undefined;
  if (conLectura) {
    for (const k of ['credFileLectura', 'credVarLectura']) {
      if (typeof p[k] !== 'string' || !p[k]) return err(`produccion.credFileLectura y credVarLectura van juntas (falta ${k}).`);
    }
  }
  for (const k of conLectura ? ['credVar', 'credVarLectura'] : ['credVar']) {
    if (!/^[A-Z_][A-Z0-9_]*$/.test(p[k])) return err(`produccion.${k} debe ser un nombre de variable en mayusculas.`);
  }
  if (!/^[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*$/.test(p.tablaControl)) return err('produccion.tablaControl debe ser esquema.tabla en minusculas.');
  if (!Number.isInteger(p.lineaBaseHasta) || p.lineaBaseHasta < 0) return err('produccion.lineaBaseHasta debe ser un entero >= 0.');
  // Excepciones a la linea base: migraciones con numero <= lineaBaseHasta que se comprobo que NO estan aplicadas en produccion.
  const fueraDeBase = p.fueraDeBase ?? [];
  if (!Array.isArray(fueraDeBase) || fueraDeBase.some((n) => !Number.isInteger(n) || n < 0 || n > p.lineaBaseHasta)) return err('produccion.fueraDeBase debe ser una lista de enteros entre 0 y lineaBaseHasta.');
  const st = p.statementTimeoutSegundos ?? 120;
  if (!Number.isInteger(st) || st < 10 || st > 600) return err('produccion.statementTimeoutSegundos debe estar entre 10 y 600.');
  if (p.ramaFuente !== undefined && (typeof p.ramaFuente !== 'string' || !/^[A-Za-z0-9._][A-Za-z0-9._/-]*$/.test(p.ramaFuente) || p.ramaFuente.includes('..'))) return err('produccion.ramaFuente debe ser una referencia de git simple (por ejemplo origin/dev).');
  const base = join(homedir(), '.config', 'orquestar') + sep;
  const abs = (f) => resolve(f.replace(/^~(?=\/)/, homedir()));
  const credFile = abs(p.credFile);
  const credFileLectura = conLectura ? abs(p.credFileLectura) : undefined;
  for (const [k, f] of [['credFile', credFile], ['credFileLectura', credFileLectura]]) {
    if (f !== undefined && (!isAbsolute(f) || !f.startsWith(base))) return err(`produccion.${k} debe estar bajo ${base}`);
  }
  if (conLectura && credFile === credFileLectura) return err('los archivos de credencial de lectura y de escritura deben ser distintos (o quita los campos de lectura para usar un solo token).');
  if (conLectura && p.credVar === p.credVarLectura) return err('credVar y credVarLectura deben ser distintas.');
  if (typeof c.credFile === 'string') {
    const dev = abs(c.credFile);
    if (dev === credFile || dev === credFileLectura) return err('los archivos de credencial de produccion no pueden ser el de dev.');
  }
  return {
    cfg: {
      devRef: c.devRef, prodRef: c.prodRef, carpetaMigraciones: c.carpetaMigraciones,
      credFile, credVar: p.credVar, credFileLectura, credVarLectura: conLectura ? p.credVarLectura : undefined,
      tablaControl: p.tablaControl, lineaBaseHasta: p.lineaBaseHasta, fueraDeBase, ramaFuente: p.ramaFuente,
      exigirRespaldo: p.exigirRespaldo !== false, statementTimeout: st,
    },
  };
}

function cargarPerfil(nombre) {
  if (!/^[a-z0-9_-]+$/i.test(nombre ?? '')) fin(4, 'USO', 'Falta --perfil <nombre> (por ejemplo buybolivia).');
  const ruta = join(homedir(), '.claude', 'skills', 'orquestar', 'profiles', `${nombre}.migraciones.json`);
  if (!existsSync(ruta)) fin(4, 'SIN_PERFIL', `No existe ${ruta}.`);
  let c;
  try {
    c = JSON.parse(readFileSync(ruta, 'utf8'));
  } catch {
    fin(4, 'PERFIL_INVALIDO', `${ruta} no es un JSON valido.`);
  }
  const r = validarPerfil(c, ruta);
  if (r.error) fin(4, 'PERFIL_INVALIDO', r.error);
  return r.cfg;
}

// ---------- credenciales ----------
function leerToken(tipo) {
  // Con un solo token (perfil sin credFileLectura), el mismo sirve para las dos cosas; las lecturas siguen yendo por el endpoint de solo lectura.
  const lectura = tipo === 'lectura' && !!CFG.credFileLectura;
  const credFile = lectura ? CFG.credFileLectura : CFG.credFile;
  const credVar = lectura ? CFG.credVarLectura : CFG.credVar;
  const script = `configurar-credencial-prod.sh ${lectura ? 'lectura' : CFG.credFileLectura ? 'escritura' : 'token'}`;
  if (!existsSync(credFile)) fin(3, 'SIN_CREDENCIAL', `Falta ${credFile} (una linea ${credVar}=sbp_..., permisos 600). Se crea con ${script}.`);
  const st = lstatSync(credFile);
  if (!st.isFile()) fin(3, 'CREDENCIAL_INVALIDA', `${credFile} debe ser un archivo regular (no un enlace).`);
  if (typeof process.getuid === 'function' && st.uid !== process.getuid()) fin(3, 'PERMISOS_INSEGUROS', `${credFile} no es de tu usuario.`);
  const modo = st.mode & 0o777;
  if (modo & 0o077) fin(3, 'PERMISOS_INSEGUROS', `${credFile} tiene permisos ${modo.toString(8)}; debe ser 600 (chmod 600).`);
  const lineas = readFileSync(credFile, 'utf8').split(/\r?\n/);
  const av = avisoVencimiento(lineas.find((l) => /^#\s*expira:\s*\d{4}-\d{2}-\d{2}\s*$/.test(l)));
  if (av) console.log(av.replace('configurar-credencial-dev.sh', script));
  const linea = lineas.find((l) => l.startsWith(`${credVar}=`));
  const token = linea ? linea.slice(credVar.length + 1).trim().replace(/^["']|["']$/g, '') : '';
  const e = validarToken(token);
  if (e) fin(3, 'CREDENCIAL_INVALIDA', e);
  return token;
}

// ---------- API de gestion (solo prodRef) ----------
async function consultaApi(token, prodRef, query, ruta = RUTA_ESCRITURA, metodo = 'POST') {
  const url = ruta ? `${API_BASE}/${prodRef}/${ruta}` : `${API_BASE}/${prodRef}`;
  // El cliente espera mas que el statement_timeout del servidor (max 600 s) menos un margen: si cortara antes, no sabriamos que paso.
  const opts = { method: metodo, redirect: 'error', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(200000) };
  if (metodo === 'POST') opts.body = JSON.stringify({ query });
  let r;
  try {
    r = await fetch(url, opts);
  } catch (e) {
    return { ok: false, red: true, mensaje: String(e?.cause?.code ?? e?.name ?? 'error de red').slice(0, 60) };
  }
  let cuerpo = null;
  try {
    cuerpo = await r.json();
  } catch {
    cuerpo = null;
  }
  if (!r.ok) return { ok: false, estado: r.status, mensaje: String(cuerpo?.message ?? cuerpo?.error ?? r.statusText ?? '').split('\n')[0].slice(0, 160) };
  return { ok: true, cuerpo };
}

// Lecturas: SIEMPRE por el endpoint de solo lectura del servidor, sin retroceso al de escritura.
async function leer(token, cfg, query) {
  const r = await consultaApi(token, cfg.prodRef, query, RUTA_LECTURA);
  return !r.ok && r.estado === 404 ? { ...r, endpointLectura: true } : r;
}

function errorApi(r) {
  if (r.endpointLectura) return { codigo: 3, estado: 'ENDPOINT_LECTURA_NO_DISPONIBLE', detalle: 'La API respondio 404 al endpoint de SQL de solo lectura. No hay retroceso al endpoint de escritura: hay que ajustar el script.' };
  if (r.red) return { codigo: 3, estado: 'SIN_CONEXION', detalle: `No se pudo llegar a la API de Supabase (${r.mensaje}).` };
  if (r.estado === 401 || r.estado === 403) return { codigo: 3, estado: 'CREDENCIAL_INVALIDA', detalle: `La API rechazo el token (HTTP ${r.estado}): revisa sus permisos (Project lectura y Database SQL), que no haya vencido o crea otro.` };
  if (r.estado === 404) return { codigo: 3, estado: 'SIN_CONEXION', detalle: 'La API no encontro el proyecto de produccion (HTTP 404): revisa prodRef del perfil y que el token sea de una cuenta que lo vea.' };
  return { codigo: 3, estado: 'ERROR_SQL', detalle: `Fallo (HTTP ${r.estado}): ${r.mensaje}` };
}

// Comprueba que la API devuelva exactamente el proyecto de produccion del perfil. Devuelve { error } o { info }.
export async function verificarProyecto(token, cfg) {
  const p = await consultaApi(token, cfg.prodRef, null, '', 'GET');
  if (!p.ok) return { error: errorApi(p) };
  if (p.cuerpo?.ref !== cfg.prodRef && p.cuerpo?.id !== cfg.prodRef) return { error: { codigo: 3, estado: 'CREDENCIAL_INVALIDA', detalle: 'La API devolvio un proyecto distinto del de produccion del perfil: se rechaza.' } };
  const limpio = (s) => String(s ?? '?').replace(/[^\w .-]/g, '').slice(0, 60);
  return { info: `${limpio(p.cuerpo?.name)} [ref ${cfg.prodRef.slice(0, 6)}...] (${limpio(p.cuerpo?.region)}, estado ${limpio(p.cuerpo?.status)})` };
}

const sqlControl = (T) => `create table if not exists ${T} (nombre text primary key, sha256 text not null, aplicada_en timestamptz not null default now()); alter table ${T} enable row level security; do $$ declare r text; begin foreach r in array array['anon','authenticated'] loop if exists (select 1 from pg_roles where rolname = r) then execute format('revoke all on ${T} from %I', r); end if; end loop; end $$;`;

// Lee la tabla de control (token de LECTURA). Devuelve { existe, filas: Map(nombre -> sha256) } o { error }.
async function leerControl(tokenL, cfg) {
  const t = await leer(tokenL, cfg, `select to_regclass('${cfg.tablaControl}')::text as t`);
  if (!t.ok) return { error: errorApi(t) };
  const existe = Array.isArray(t.cuerpo) && !!t.cuerpo[0]?.t;
  const filas = new Map();
  if (existe) {
    const r = await leer(tokenL, cfg, `select nombre, sha256 from ${cfg.tablaControl} order by nombre`);
    if (!r.ok) return { error: errorApi(r) };
    for (const f of Array.isArray(r.cuerpo) ? r.cuerpo : []) filas.set(String(f.nombre), String(f.sha256));
  }
  return { existe, filas };
}

export async function revisar(tokenL, cfg) {
  const v = await verificarProyecto(tokenL, cfg);
  if (v.error) return v.error;
  const c = await leerControl(tokenL, cfg);
  if (c.error) return c.error;
  return { codigo: 0, estado: 'CONEXION_OK', detalle: `Acceso a la API de Supabase del proyecto de PRODUCCION correcto: ${v.info}. ${c.existe ? `La tabla de control existe y tiene ${c.filas.size} migracion(es) registrada(s).` : 'La tabla de control aun no existe (se crea al aplicar o registrar la primera migracion; sin linea base).'} Solo se hicieron lecturas (endpoint de solo lectura).` };
}

// Validacion de --consultar y --verifica en produccion: la de dev (SELECT unico, sin funciones con efecto) mas los esquemas sensibles.
export function validarConsultaProd(sql) {
  if (String(sql ?? '').length > 20000) return 'la consulta pasa de 20000 caracteres';
  const m = validarConsulta(sql);
  if (m) return m;
  const t = String(sql).toLowerCase().replace(/\s+/g, ' ');
  const sens = t.match(/\b(auth|vault|pgsodium|supabase_vault)"?\s*\.|\bpg_(authid|shadow|user_mapping)\b|\bdecrypted_secrets\b/);
  return sens ? `la consulta toca datos sensibles (${sens[0].trim()}): no se consultan desde aqui` : null;
}

export async function consultar(tokenL, cfg, sql) {
  const motivo = validarConsultaProd(sql);
  if (motivo) return { codigo: 4, estado: 'CONSULTA_RECHAZADA', detalle: motivo };
  const v = await verificarProyecto(tokenL, cfg);
  if (v.error) return v.error;
  const r = await leer(tokenL, cfg, String(sql).trim().replace(/;+\s*$/, ''));
  if (!r.ok) return errorApi(r);
  const filas = Array.isArray(r.cuerpo) ? r.cuerpo : [];
  return { codigo: 0, estado: 'CONSULTA_OK', detalle: `${filas.length} fila(s)${filas.length > 50 ? ' (se muestran 50)' : ''}:\n${JSON.stringify(filas.slice(0, 50), null, 1).slice(0, 3000)}` };
}

// ---------- orden y estado ----------
export const numeroDe = (nombre) => Number.parseInt(String(nombre).slice(0, 3), 10);

// archivos: [{ nombre, sha }] de la carpeta; registradas: Map(nombre -> sha). Devuelve los anteriores a n (y > base) sin registrar igual.
export const enBase = (n, base, fuera = []) => n <= base && !fuera.includes(n);

export function anterioresSinRegistrar(archivos, registradas, n, base, fuera = []) {
  return archivos
    .filter((a) => !enBase(numeroDe(a.nombre), base, fuera) && numeroDe(a.nombre) < n)
    .filter((a) => registradas.get(a.nombre) !== a.sha)
    .map((a) => a.nombre)
    .sort();
}

export function clasificarEstado(archivos, registradas, base, fuera = []) {
  return archivos
    .filter((a) => !enBase(numeroDe(a.nombre), base, fuera))
    .map((a) => {
      const sha = registradas.get(a.nombre);
      return { nombre: a.nombre, estado: sha === undefined ? 'PENDIENTE' : sha === a.sha ? 'REGISTRADA' : 'CONTENIDO_DISTINTO' };
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre));
}

function hashDe(texto) {
  return createHash('sha256').update(texto).digest('hex');
}

// Codigo de confirmacion: depende del contenido exacto Y de las banderas de riesgo; agregar una bandera lo invalida.
export function tokenConfirmacion(hash, { allowDestructive = false, fueraDeOrden = false } = {}) {
  return hashDe(`${hash}|d${allowDestructive ? 1 : 0}|o${fueraDeOrden ? 1 : 0}`).slice(0, 16);
}

// El archivo debe ser el que esta versionado en la rama fuente del perfil (por defecto origin/dev): no vale cualquier SQL suelto.
// Devuelve null si coincide, o un texto con el motivo. No hace fetch: el operador actualiza la referencia antes.
export function verificarFuente(repo, nombre, hash, cfg, ejecutar = execFileSync) {
  const ref = cfg.ramaFuente;
  if (!ref) return null;
  const rel = `${cfg.carpetaMigraciones}/${nombre}`;
  let contenido;
  try {
    contenido = ejecutar('git', ['-C', repo, 'show', `${ref}:${rel}`], { encoding: 'utf8', timeout: 20000, maxBuffer: 4 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return `${nombre} no existe en ${ref} (actualiza con git fetch, o la migracion aun no esta mergeada a esa rama).`;
  }
  return hashDe(normalizarTexto(contenido)) === hash ? null : `${nombre} difiere de la version de ${ref}: el archivo local no es el que se mergeo (cambios sin commitear o rama distinta).`;
}

function carpetaDe(repo) {
  const carpeta = resolve(repo, CFG.carpetaMigraciones);
  if (!existsSync(carpeta)) fin(4, 'USO', `No existe ${carpeta}.`);
  return carpeta;
}

function listarArchivos(repo) {
  const carpeta = carpetaDe(repo);
  const real = realpathSync(carpeta);
  return readdirSync(carpeta)
    .filter((f) => NOMBRE_RE.test(f))
    .filter((f) => !lstatSync(join(carpeta, f)).isSymbolicLink() && lstatSync(join(carpeta, f)).isFile() && realpathSync(join(carpeta, f)).startsWith(real + sep))
    .map((f) => ({ nombre: f, sha: hashDe(normalizarTexto(readFileSync(join(carpeta, f), 'utf8'))) }));
}

function rutaDeMigracion(repo, archivo) {
  const carpeta = carpetaDe(repo);
  if (!existsSync(archivo)) fin(4, 'ARCHIVO_NO_EXISTE', archivo);
  if (lstatSync(archivo).isSymbolicLink()) fin(4, 'ARCHIVO_INVALIDO', 'No se aplican enlaces simbolicos.');
  const real = realpathSync(archivo);
  if (!real.startsWith(realpathSync(carpeta) + sep)) fin(4, 'ARCHIVO_FUERA_DE_CARPETA', `El archivo debe estar dentro de ${CFG.carpetaMigraciones} de --repo.`);
  const nombre = basename(real);
  if (!NOMBRE_RE.test(nombre)) fin(4, 'NOMBRE_INVALIDO', `${nombre} no cumple NNN_nombre.sql`);
  return { real, nombre };
}

// ---------- auditoria local (sin secretos) ----------
export function auditar(registro, dir = join(homedir(), '.cache', 'orquestar')) {
  try {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    appendFileSync(join(dir, 'prod-migraciones.log'), `${JSON.stringify({ ts: new Date().toISOString(), ...registro })}\n`, { mode: 0o600 });
    return true;
  } catch {
    return false;
  }
}

// ---------- escritura ----------
export function condicionesDeEscritura({ confirmo, esperado, respaldoOk, exigirRespaldo, autonomo }) {
  if (autonomo) return { codigo: 2, estado: 'MODO_AUTONOMO', detalle: 'En modo autonomo no se escribe en produccion: la ejecuta una persona.' };
  if (!confirmo || confirmo !== esperado) return { codigo: 2, estado: 'SIN_CONFIRMACION', detalle: 'Falta --confirmo <codigo> o no corresponde a ESTE archivo con ESTAS banderas: corre el --dry-run con las mismas banderas y usa su CONFIRMACION, pero solo despues de que el usuario confirme esa lista y esas banderas en el selector.' };
  if (exigirRespaldo && !respaldoOk) return { codigo: 2, estado: 'SIN_RESPALDO', detalle: 'Falta --respaldo-ok: el usuario debe declarar que hay un respaldo restaurable de produccion antes de escribir.' };
  return null;
}

export async function aplicar(tokenE, cfg, nombre, hash, sqlFinal) {
  const T = cfg.tablaControl;
  const v = await verificarProyecto(tokenE, cfg);
  if (v.error) return v.error;
  let r = await consultaApi(tokenE, cfg.prodRef, sqlControl(T), RUTA_ESCRITURA);
  if (!r.ok) return errorApi(r);
  const leerPrevia = async () => {
    const q = await consultaApi(tokenE, cfg.prodRef, `select sha256 from ${T} where nombre = '${nombre}'`, RUTA_ESCRITURA);
    return q.ok ? { ok: true, previa: Array.isArray(q.cuerpo) ? q.cuerpo[0] ?? null : null } : { ok: false, r: q };
  };
  const decidir = (previa) => (previa.sha256 === hash
    ? { codigo: 0, estado: 'YA_APLICADA', detalle: `${nombre} ya estaba registrada en produccion con el mismo contenido.` }
    : { codigo: 3, estado: 'CONTENIDO_CAMBIO', detalle: `${nombre} ya se aplico en produccion con otro contenido: no se edita, se crea otra migracion con el delta.` });
  const a = await leerPrevia();
  if (!a.ok) return errorApi(a.r);
  if (a.previa) return decidir(a.previa);
  r = await consultaApi(tokenE, cfg.prodRef, `set local lock_timeout = '10s'; set local statement_timeout = '${cfg.statementTimeout}s'; select pg_advisory_xact_lock(hashtext('${T}')); insert into ${T} (nombre, sha256) values ('${nombre}', '${hash}'); ${sqlFinal}`, RUTA_ESCRITURA);
  if (!r.ok) {
    if (/duplicate key|23505/i.test(r.mensaje ?? '')) {
      const b = await leerPrevia();
      if (b.ok && b.previa) return decidir(b.previa);
    }
    if (r.estado === 401 || r.estado === 403) return errorApi(r);
    if (r.red || r.estado >= 500) {
      const b = await leerPrevia();
      if (b.ok && b.previa?.sha256 === hash) return { codigo: 0, estado: 'APLICADA', detalle: `${nombre} aplicada en PRODUCCION (sha256=${hash.slice(0, 12)}); la peticion se corto pero la tabla de control confirma que quedo registrada.` };
      return { codigo: 3, estado: 'ESTADO_INCIERTO', detalle: `La peticion se corto (${r.red ? r.mensaje : `HTTP ${r.estado}`}) y NO se sabe si ${nombre} quedo aplicada: el servidor puede seguir ejecutandola. NO reintentes. Espera unos minutos y revisa con --estado y --consultar antes de decidir.` };
    }
    return { codigo: 3, estado: 'ERROR_SQL', detalle: `Fallo al aplicar ${nombre} en PRODUCCION (la API ejecuta todo en una sola transaccion, queda revertida): ${r.mensaje}` };
  }
  const post = await leerPrevia();
  const verif = post.ok && post.previa?.sha256 === hash ? 'fila de control verificada' : 'NO se pudo verificar la fila de control: revisa a mano';
  return { codigo: 0, estado: 'APLICADA', detalle: `${nombre} aplicada en PRODUCCION (sha256=${hash.slice(0, 12)}) por la API de gestion, en una sola transaccion; ${verif}.` };
}

// Registra la fila de control SIN ejecutar el SQL: para migraciones ya aplicadas a mano. Exige una verificacion de solo lectura.
export async function registrar(tokenE, tokenL, cfg, nombre, hash, verificaSql) {
  const ver = await consultar(tokenL, cfg, verificaSql);
  if (ver.codigo !== 0) return ver;
  const filas = JSON.parse(ver.detalle.slice(ver.detalle.indexOf('\n') + 1) || '[]');
  const primera = filas[0] ? Object.values(filas[0])[0] : undefined;
  if (primera !== true) return { codigo: 2, estado: 'NO_VERIFICADA', detalle: `La verificacion de solo lectura no devolvio true en su primera columna (devolvio ${JSON.stringify(primera)}): no se registra ${nombre}.` };
  const v = await verificarProyecto(tokenE, cfg);
  if (v.error) return v.error;
  let r = await consultaApi(tokenE, cfg.prodRef, sqlControl(cfg.tablaControl), RUTA_ESCRITURA);
  if (!r.ok) return errorApi(r);
  const q = await consultaApi(tokenE, cfg.prodRef, `select sha256 from ${cfg.tablaControl} where nombre = '${nombre}'`, RUTA_ESCRITURA);
  if (!q.ok) return errorApi(q);
  const previa = Array.isArray(q.cuerpo) ? q.cuerpo[0] ?? null : null;
  if (previa) return previa.sha256 === hash ? { codigo: 0, estado: 'YA_REGISTRADA', detalle: `${nombre} ya estaba registrada con el mismo contenido.` } : { codigo: 3, estado: 'CONTENIDO_CAMBIO', detalle: `${nombre} esta registrada con otro contenido.` };
  r = await consultaApi(tokenE, cfg.prodRef, `insert into ${cfg.tablaControl} (nombre, sha256) values ('${nombre}', '${hash}')`, RUTA_ESCRITURA);
  if (!r.ok) return errorApi(r);
  return { codigo: 0, estado: 'REGISTRADA', detalle: `${nombre} registrada en la tabla de control de PRODUCCION (sha256=${hash.slice(0, 12)}); la verificacion de solo lectura dio true. No se ejecuto ningun SQL de la migracion.` };
}

async function main() {
  if (flag('--selftest')) return await autoprueba();
  CFG = cargarPerfil(val('--perfil'));
  const consulta = val('--consultar');
  const repo = val('--repo');

  if (flag('--check')) {
    const res = await revisar(leerToken('lectura'), CFG);
    fin(res.codigo, res.estado, res.detalle);
  }
  if (consulta !== undefined) {
    const res = await consultar(leerToken('lectura'), CFG, consulta);
    fin(res.codigo, res.estado, res.detalle);
  }
  if (flag('--estado')) {
    if (!repo) fin(4, 'USO', '--estado necesita --repo <backend>.');
    const archivos = listarArchivos(repo);
    const tokenL = leerToken('lectura');
    const v = await verificarProyecto(tokenL, CFG);
    if (v.error) fin(v.error.codigo, v.error.estado, v.error.detalle);
    const c = await leerControl(tokenL, CFG);
    if (c.error) fin(c.error.codigo, c.error.estado, c.error.detalle);
    const lista = clasificarEstado(archivos, c.filas, CFG.lineaBaseHasta, CFG.fueraDeBase);
    const lineas = lista.map((x) => `  ${x.nombre}: ${x.estado}`).join('\n');
    fin(0, 'ESTADO_OK', `Proyecto: ${v.info}. Tabla de control: ${c.existe ? 'existe' : 'NO existe (sin linea base)'}. Migraciones con numero > ${CFG.lineaBaseHasta}:\n${lineas || '  (ninguna)'}`);
  }

  const registrarArchivo = val('--registrar');
  const archivo = val('--file') ?? registrarArchivo;
  if (!repo || !archivo) fin(4, 'USO', 'Uso: ver la cabecera del script (--check, --estado, --consultar, --file ... --dry-run, --file ... --confirmo ..., --registrar ...).');
  const r = rutaDeMigracion(repo, archivo);
  const nombre = r.nombre;
  if (statSync(r.real).size > 2 * 1024 * 1024) fin(4, 'ARCHIVO_GRANDE', `${nombre} pasa de 2 MB: no es una migracion normal.`);
  const texto = normalizarTexto(readFileSync(r.real, 'utf8'));
  if (!texto.trim()) fin(4, 'ARCHIVO_VACIO', nombre);
  const hash = hashDe(texto);
  const fuente = verificarFuente(repo, nombre, hash, CFG);
  if (fuente) fin(2, 'ARCHIVO_NO_ES_LA_FUENTE', fuente);
  if (enBase(numeroDe(nombre), CFG.lineaBaseHasta, CFG.fueraDeBase)) fin(4, 'EN_LINEA_BASE', `${nombre} esta en la linea base (<= ${CFG.lineaBaseHasta}): se aplico a mano y no se reaplica ni se registra desde aqui.`);
  const autonomo = process.env.ORQUESTAR_MODO_AUTONOMO !== undefined;
  const banderas = { allowDestructive: flag('--allow-destructive'), fueraDeOrden: flag('--fuera-de-orden') };
  const esperado = tokenConfirmacion(hash, banderas);

  if (registrarArchivo !== undefined) {
    const verifica = val('--verifica');
    if (!verifica) fin(4, 'USO', '--registrar exige --verifica "<SELECT ... as ok>" (de solo lectura, con true en la primera columna): no se registra nada sin verificarlo.');
    const bloqueo = condicionesDeEscritura({ confirmo: val('--confirmo'), esperado: tokenConfirmacion(hash), respaldoOk: true, exigirRespaldo: false, autonomo });
    if (bloqueo) fin(bloqueo.codigo, bloqueo.estado, bloqueo.detalle);
    const tokenL = leerToken('lectura');
    const tokenE = leerToken('escritura');
    if (!auditar({ accion: 'registrar_intento', nombre, sha12: hash.slice(0, 12), prodRef: CFG.prodRef })) fin(3, 'SIN_REGISTRO_AUDITORIA', 'No se pudo escribir ~/.cache/orquestar/prod-migraciones.log: no se escribe en produccion sin dejar registro.');
    const res = await registrar(tokenE, tokenL, CFG, nombre, hash, verifica);
    auditar({ accion: 'registrar_resultado', nombre, sha12: hash.slice(0, 12), resultado: res.estado });
    fin(res.codigo, res.estado, res.detalle);
  }

  const analisis = analizar(texto);
  const resumenA = `${nombre} sha256=${hash.slice(0, 12)} sentencias=${analisis.sentencias} bloqueantes=${analisis.bloqueantes.length} informativas=${analisis.informativas.length}`;
  if (analisis.informativas.length) console.log(`INFORMATIVAS (no bloquean):\n  - ${[...new Set(analisis.informativas)].join('\n  - ')}`);
  if (analisis.controlPropio.length) fin(2, 'TRANSACCION_PROPIA', `El archivo trae control de transaccion propio mas alla de un begin/commit exterior:\n  - ${analisis.controlPropio.join('\n  - ')}\nSe aplica a mano o se corrige el archivo.`);
  if (analisis.noTransaccional.length) fin(2, 'SQL_NO_TRANSACCIONAL', `Sentencias que no admiten transaccion (CONCURRENTLY, VACUUM...):\n  - ${analisis.noTransaccional.join('\n  - ')}\nSe aplica a mano.`);
  if (analisis.bloqueantes.length) {
    console.log(`BLOQUEANTES (${analisis.bloqueantes.length}):\n  - ${[...new Set(analisis.bloqueantes)].join('\n  - ')}`);
    if (!banderas.allowDestructive) fin(2, 'DESTRUCTIVA_SIN_PERMISO', 'No se aplica sin --allow-destructive (OK explicito del usuario sobre ESTA migracion).');
  }

  const dry = flag('--dry-run');
  const textoBanderas = `--allow-destructive=${banderas.allowDestructive ? 'si' : 'no'} --fuera-de-orden=${banderas.fueraDeOrden ? 'si' : 'no'}`;
  if (dry && flag('--sin-red')) fin(0, 'DRY_RUN_OK', `${resumenA}\nSolo analisis: no se consulto produccion.\nCONFIRMACION: ${esperado} (${textoBanderas})`);

  const tokenL = leerToken('lectura');
  const v = await verificarProyecto(tokenL, CFG);
  if (v.error) fin(v.error.codigo, v.error.estado, v.error.detalle);
  const c = await leerControl(tokenL, CFG);
  if (c.error) fin(c.error.codigo, c.error.estado, c.error.detalle);
  const previa = c.filas.get(nombre);
  if (previa !== undefined && previa !== hash) fin(3, 'CONTENIDO_CAMBIO', `${nombre} ya se aplico en produccion con otro contenido: no se edita, se crea otra migracion con el delta.`);
  if (previa === hash) fin(0, 'YA_APLICADA', `${nombre} ya estaba registrada en produccion con el mismo contenido.`);
  const faltan = anterioresSinRegistrar(listarArchivos(repo), c.filas, numeroDe(nombre), CFG.lineaBaseHasta, CFG.fueraDeBase);
  if (faltan.length && !banderas.fueraDeOrden) fin(2, 'FUERA_DE_ORDEN', `Hay migraciones anteriores sin registrar en produccion (aplicalas o registralas antes, o usa --fuera-de-orden con OK del usuario):\n  - ${faltan.join('\n  - ')}`);

  if (dry) fin(0, 'DRY_RUN_OK', `${resumenA}\nProyecto: ${v.info}.${c.existe ? '' : ' La tabla de control no existe: se crea al aplicar.'}\nLista para aplicar en PRODUCCION; falta la confirmacion del usuario.\nCONFIRMACION: ${esperado} (${textoBanderas})`);

  const bloqueo = condicionesDeEscritura({ confirmo: val('--confirmo'), esperado, respaldoOk: flag('--respaldo-ok'), exigirRespaldo: CFG.exigirRespaldo, autonomo });
  if (bloqueo) fin(bloqueo.codigo, bloqueo.estado, bloqueo.detalle);
  const tokenE = leerToken('escritura');
  if (!auditar({ accion: 'aplicar_intento', nombre, sha12: hash.slice(0, 12), banderas: textoBanderas, respaldoOk: flag('--respaldo-ok'), prodRef: CFG.prodRef })) fin(3, 'SIN_REGISTRO_AUDITORIA', 'No se pudo escribir ~/.cache/orquestar/prod-migraciones.log: no se escribe en produccion sin dejar registro.');
  const res = await aplicar(tokenE, CFG, nombre, hash, analisis.sqlFinal);
  auditar({ accion: 'aplicar_resultado', nombre, sha12: hash.slice(0, 12), resultado: res.estado });
  fin(res.codigo, res.estado, res.detalle);
}

// ---------- autoprueba (sin base de datos) ----------
async function autoprueba() {
  const fallos = [];
  let total = 0;
  const ok = (cond, msg) => { total++; if (process.env.ORQ_DEBUG) console.error(`${cond ? 'ok ' : 'FALLA'} ${msg}`); if (!cond) fallos.push(msg); };
  const dev = 'a'.repeat(20);
  const prod = 'b'.repeat(20);
  const base = join(homedir(), '.config', 'orquestar');
  const perfil = (extra = {}) => ({ devRef: dev, prodRef: prod, carpetaMigraciones: 'supabase/migrations', credFile: `${base}/x-dev.env`, produccion: { credFile: `${base}/x-prod.env`, credVar: 'SUPABASE_PROD_ACCESS_TOKEN', credFileLectura: `${base}/x-prod-ro.env`, credVarLectura: 'SUPABASE_PROD_RO_ACCESS_TOKEN', tablaControl: 'public.orquestar_migraciones', lineaBaseHasta: 125, ...extra } });
  ok(validarPerfil(perfil()).cfg?.prodRef === prod, 'perfil valido');
  ok(validarPerfil({ ...perfil(), prodRef: dev }).error, 'prodRef igual a devRef');
  ok(validarPerfil({ ...perfil(), produccion: undefined }).error, 'sin objeto produccion');
  ok(validarPerfil(perfil({ credFile: '/tmp/x-prod.env' })).error, 'credFile fuera de ~/.config/orquestar');
  ok(validarPerfil(perfil({ credFileLectura: '/tmp/x-ro.env' })).error, 'credFileLectura fuera de ~/.config/orquestar');
  ok(validarPerfil(perfil({ credFile: `${base}/x-dev.env` })).error, 'credFile igual al de dev');
  ok(validarPerfil(perfil({ credFileLectura: `${base}/x-dev.env` })).error, 'credFileLectura igual al de dev');
  ok(validarPerfil(perfil({ credFileLectura: `${base}/x-prod.env` })).error, 'lectura y escritura en el mismo archivo');
  ok(validarPerfil(perfil({ credVarLectura: 'SUPABASE_PROD_ACCESS_TOKEN' })).error, 'credVar repetida');
  ok(validarPerfil(perfil({ credFileLectura: undefined })).error, 'credFileLectura sin credVarLectura es un error');
  const sinLectura = validarPerfil(perfil({ credFileLectura: undefined, credVarLectura: undefined }));
  ok(sinLectura.cfg && sinLectura.cfg.credFileLectura === undefined && sinLectura.cfg.credFile.endsWith('x-prod.env'), 'un solo token: el perfil sin campos de lectura es valido');
  ok(validarPerfil(perfil({ credFileLectura: undefined, credVarLectura: undefined, credFile: `${base}/x-dev.env` })).error, 'un solo token: no puede ser el archivo de dev');
  ok(validarPerfil(perfil({ credVar: 'minusculas' })).error, 'credVar invalida');
  ok(validarPerfil(perfil({ tablaControl: 'tabla;drop' })).error, 'tablaControl invalida');
  ok(validarPerfil(perfil({ lineaBaseHasta: -1 })).error, 'lineaBaseHasta negativa');
  ok(validarPerfil(perfil({ statementTimeoutSegundos: 9999 })).error, 'timeout fuera de rango');
  ok(validarPerfil({ ...perfil(), carpetaMigraciones: '../x' }).error, 'carpeta con ..');
  ok(validarPerfil(perfil({ exigirRespaldo: false })).cfg?.exigirRespaldo === false, 'exigirRespaldo se puede apagar solo con false explicito');
  ok(validarPerfil(perfil()).cfg?.exigirRespaldo === true, 'exigirRespaldo por defecto');

  const cfg = validarPerfil(perfil()).cfg;
  const H = 'c'.repeat(64);
  const T0 = tokenConfirmacion(H);
  ok(tokenConfirmacion(H) === T0 && T0.length === 16, 'codigo de confirmacion estable y de 16 caracteres');
  ok(validarPerfil(perfil({ ramaFuente: 'origin/dev' })).cfg?.ramaFuente === 'origin/dev' && validarPerfil(perfil({ ramaFuente: '--upload-pack=x' })).error && validarPerfil(perfil({ ramaFuente: 'a/../b' })).error && validarPerfil(perfil({ ramaFuente: 'a b' })).error, 'ramaFuente: solo referencias simples');
  const cfgF = { ...validarPerfil(perfil({ ramaFuente: 'origin/dev' })).cfg };
  const textoF = 'create table t(a int);\n';
  const hF = hashDe(normalizarTexto(textoF));
  ok(verificarFuente('/r', '126_x.sql', hF, cfgF, () => textoF) === null, 'fuente: coincide con la rama');
  ok(/difiere/.test(verificarFuente('/r', '126_x.sql', hF, cfgF, () => 'otra cosa;')), 'fuente: contenido distinto se rechaza');
  ok(/no existe/.test(verificarFuente('/r', '126_x.sql', hF, cfgF, () => { throw new Error('x'); })), 'fuente: archivo ausente de la rama se rechaza');
  ok(verificarFuente('/r', '126_x.sql', hF, { ...cfgF, ramaFuente: undefined }, () => { throw new Error('no debe llamarse'); }) === null, 'fuente: sin ramaFuente en el perfil no se comprueba');
  let argvGit = null;
  verificarFuente('/r', '126_x.sql', hF, cfgF, (cmd, a) => { argvGit = [cmd, ...a]; return textoF; });
  ok(argvGit[0] === 'git' && argvGit.includes('origin/dev:supabase/migrations/126_x.sql'), 'fuente: usa git con argumentos, sin shell');
  ok(validarConsultaProd(`select ${'x'.repeat(20001)}`) !== null, 'consulta prod: tope de largo');
  ok(tokenConfirmacion(H, { allowDestructive: true }) !== T0 && tokenConfirmacion(H, { fueraDeOrden: true }) !== T0 && tokenConfirmacion(H, { allowDestructive: true }) !== tokenConfirmacion(H, { fueraDeOrden: true }), 'cada bandera de riesgo cambia el codigo');
  ok(tokenConfirmacion('d'.repeat(64)) !== T0, 'otro contenido, otro codigo');
  const cw = (o) => condicionesDeEscritura({ confirmo: T0, esperado: T0, respaldoOk: true, exigirRespaldo: true, autonomo: false, ...o });
  ok(cw({ confirmo: undefined })?.estado === 'SIN_CONFIRMACION', 'sin --confirmo no escribe');
  ok(cw({ confirmo: tokenConfirmacion(H, { allowDestructive: true }) })?.estado === 'SIN_CONFIRMACION', 'agregar --allow-destructive sin nueva confirmacion no escribe');
  ok(cw({ respaldoOk: false })?.estado === 'SIN_RESPALDO', 'sin --respaldo-ok no escribe');
  ok(cw({ autonomo: true })?.estado === 'MODO_AUTONOMO', 'modo autonomo no escribe');
  ok(cw({}) === null, 'con todo en regla se permite');
  ok(cw({ respaldoOk: false, exigirRespaldo: false }) === null, 'respaldo apagado por el perfil');

  const arch = [{ nombre: '126_a.sql', sha: '1' }, { nombre: '127_b.sql', sha: '2' }, { nombre: '128_c.sql', sha: '3' }, { nombre: '100_vieja.sql', sha: '9' }];
  const reg = new Map([['126_a.sql', '1']]);
  ok(anterioresSinRegistrar(arch, reg, 128, 125).join() === '127_b.sql', 'detecta la anterior sin registrar');
  ok(anterioresSinRegistrar(arch, reg, 127, 125).length === 0, 'sin anteriores pendientes');
  ok(anterioresSinRegistrar(arch, new Map([['126_a.sql', 'otro']]), 127, 125).join() === '126_a.sql', 'contenido distinto cuenta como pendiente');
  ok(!anterioresSinRegistrar(arch, reg, 128, 125).includes('100_vieja.sql'), 'la linea base no cuenta');
  const est = clasificarEstado(arch, new Map([['126_a.sql', '1'], ['127_b.sql', 'x']]), 125);
  ok(est.map((e) => e.estado).join() === 'REGISTRADA,CONTENIDO_DISTINTO,PENDIENTE', 'clasificarEstado');
  ok(validarPerfil(perfil({ fueraDeBase: [65] })).cfg?.fueraDeBase.join() === '65' && validarPerfil(perfil()).cfg?.fueraDeBase.length === 0, 'fueraDeBase: lista opcional');
  ok(validarPerfil(perfil({ fueraDeBase: [200] })).error && validarPerfil(perfil({ fueraDeBase: ['a'] })).error && validarPerfil(perfil({ fueraDeBase: 65 })).error, 'fueraDeBase: solo enteros dentro de la linea base');
  ok(enBase(100, 125) && !enBase(100, 125, [100]) && !enBase(126, 125), 'enBase respeta las excepciones');
  const archX = [{ nombre: '065_x.sql', sha: '1' }, { nombre: '100_y.sql', sha: '2' }, { nombre: '126_z.sql', sha: '3' }];
  ok(anterioresSinRegistrar(archX, new Map(), 126, 125, [65]).join() === '065_x.sql', 'una excepcion sin registrar bloquea a las siguientes');
  ok(anterioresSinRegistrar(archX, new Map([['065_x.sql', '1']]), 126, 125, [65]).length === 0, 'la excepcion registrada ya no bloquea');
  ok(clasificarEstado(archX, new Map(), 125, [65]).map((e) => e.nombre).join() === '065_x.sql,126_z.sql', 'clasificarEstado incluye las excepciones');

  ok(validarConsultaProd('select 1') === null && validarConsultaProd("select indexname from pg_indexes where indexname = 'x'") === null, 'consulta prod: SELECT de catalogo pasa');
  for (const q of ['select * from auth.users', 'select * from "auth"."users"', 'select * from vault.decrypted_secrets', 'select usename, passwd from pg_shadow', 'select * from pgsodium.key', 'delete from t']) {
    ok(validarConsultaProd(q) !== null, `consulta prod: se rechaza ${q.slice(0, 32)}`);
  }

  // modo API con fetch simulado: URL siempre de produccion; lecturas por /read-only con el token de lectura; escrituras con el de escritura
  const tokE = `sbp_${'e'.repeat(40)}`;
  const tokL = `sbp_${'l'.repeat(40)}`;
  const visto = [];
  const original = globalThis.fetch;
  const falso = (respuestas) => async (url, opts) => {
    visto.push({ url, metodo: opts?.method, auth: opts?.headers?.Authorization, cuerpo: opts?.body ?? null });
    const r = respuestas.shift() ?? { status: 200, json: [] };
    if (r.lanza) throw Object.assign(new Error('corte'), { name: 'TimeoutError' });
    return { ok: r.status < 400, status: r.status, statusText: 'x', json: async () => r.json };
  };
  const proy = { status: 200, json: { ref: prod, name: 'proyecto-prod', region: 'eu-central-1', status: 'ACTIVE_HEALTHY' } };
  const esLectura = (v) => v.url.endsWith('/database/query/read-only');
  const esEscritura = (v) => v.url.endsWith('/database/query');
  globalThis.fetch = falso([proy, { status: 200, json: [] }, { status: 200, json: [] }, { status: 200, json: [] }, { status: 200, json: [{ sha256: H }] }]);
  let res = await aplicar(tokE, cfg, '126_x.sql', H, 'create table z(a int);');
  ok(res.estado === 'APLICADA' && res.codigo === 0 && /fila de control verificada/.test(res.detalle), 'aplica en la API y verifica la fila');
  ok(visto.every((v) => v.url.startsWith(`https://api.supabase.com/v1/projects/${prod}`) && v.auth === `Bearer ${tokE}`), 'solo la URL de produccion y el token de escritura por encabezado');
  ok(visto.filter((v) => v.metodo === 'POST').every(esEscritura) && !visto.some(esLectura), 'la escritura nunca usa el endpoint de lectura');
  ok(!visto.some((v) => v.url.includes(dev)), 'nunca se toca la URL de dev');
  ok(!JSON.stringify(res).includes(tokE), 'el token no aparece en el resultado');
  const cuerpoAplicar = visto[3].cuerpo;
  ok(/insert into public\.orquestar_migraciones/.test(cuerpoAplicar) && cuerpoAplicar.indexOf('insert into') < cuerpoAplicar.indexOf('create table z') && /statement_timeout = '120s'/.test(cuerpoAplicar), 'fila de control antes del SQL y con timeouts');
  visto.length = 0;
  globalThis.fetch = falso([{ status: 200, json: { ref: dev } }]);
  res = await aplicar(tokE, cfg, '126_x.sql', H, 'select 1;');
  ok(res.estado === 'CREDENCIAL_INVALIDA' && visto.length === 1, 'si la API devuelve el proyecto de dev, no escribe nada');
  globalThis.fetch = falso([proy, { status: 200, json: [] }, { status: 200, json: [{ sha256: 'otro' }] }]);
  res = await aplicar(tokE, cfg, '126_x.sql', H, 'select 1;');
  ok(res.estado === 'CONTENIDO_CAMBIO' && res.codigo === 3, 'contenido cambiado');
  globalThis.fetch = falso([proy, { status: 200, json: [] }, { status: 200, json: [] }, { status: 400, json: { message: 'syntax error at or near "x"\nLINE 1' } }]);
  res = await aplicar(tokE, cfg, '126_x.sql', H, 'x;');
  ok(res.estado === 'ERROR_SQL' && !res.detalle.includes('\n') && /PRODUCCION/.test(res.detalle), 'error SQL, revertido');
  globalThis.fetch = falso([{ status: 401, json: { message: 'Unauthorized' } }]);
  res = await aplicar(tokE, cfg, '126_x.sql', H, 'select 1;');
  ok(res.estado === 'CREDENCIAL_INVALIDA', 'token rechazado');
  // corte durante la escritura: ni se asume exito ni fracaso
  globalThis.fetch = falso([proy, { status: 200, json: [] }, { status: 200, json: [] }, { lanza: true }, { status: 200, json: [] }]);
  res = await aplicar(tokE, cfg, '126_x.sql', H, 'create table z(a int);');
  ok(res.estado === 'ESTADO_INCIERTO' && res.codigo === 3 && /NO reintentes/.test(res.detalle), 'corte de red: ESTADO_INCIERTO, sin reintento');
  globalThis.fetch = falso([proy, { status: 200, json: [] }, { status: 200, json: [] }, { status: 504, json: { message: 'gateway timeout' } }, { status: 200, json: [{ sha256: H }] }]);
  res = await aplicar(tokE, cfg, '126_x.sql', H, 'create table z(a int);');
  ok(res.estado === 'APLICADA' && /confirma/.test(res.detalle), 'corte pero la tabla de control confirma: APLICADA');
  visto.length = 0;
  globalThis.fetch = falso([proy, { status: 200, json: [{ t: null }] }]);
  res = await revisar(tokL, cfg);
  ok(res.estado === 'CONEXION_OK' && /sin linea base/.test(res.detalle) && /proyecto-prod/.test(res.detalle), 'check sin tabla de control');
  ok(visto.filter((v) => v.metodo === 'POST').every(esLectura) && visto.every((v) => v.auth === `Bearer ${tokL}`), 'las lecturas usan solo el endpoint /read-only y el token de lectura');
  globalThis.fetch = falso([proy, { status: 404, json: { message: 'Not Found' } }]);
  res = await revisar(tokL, cfg);
  ok(res.estado === 'ENDPOINT_LECTURA_NO_DISPONIBLE' && !visto.slice(-1)[0].url.endsWith('/database/query'), 'si no hay endpoint de lectura, falla sin retroceder al de escritura');
  // registrar: exige verificacion
  visto.length = 0;
  globalThis.fetch = falso([proy, { status: 200, json: [{ ok: true }] }, proy, { status: 200, json: [] }, { status: 200, json: [] }, { status: 200, json: [] }]);
  res = await registrar(tokE, tokL, cfg, '126_x.sql', H, "select to_regclass('public.z') is not null as ok");
  ok(res.estado === 'REGISTRADA' && esLectura(visto[1]) && esEscritura(visto[visto.length - 1]) && /^insert into/.test(JSON.parse(visto[visto.length - 1].cuerpo).query), 'registrar: verifica en lectura y solo inserta la fila de control');
  globalThis.fetch = falso([proy, { status: 200, json: [{ ok: false }] }]);
  res = await registrar(tokE, tokL, cfg, '126_x.sql', H, "select false as ok");
  ok(res.estado === 'NO_VERIFICADA' && res.codigo === 2, 'registrar: sin true en la verificacion no registra');
  globalThis.fetch = falso([proy]);
  res = await registrar(tokE, tokL, cfg, '126_x.sql', H, "select * from auth.users");
  ok(res.estado === 'CONSULTA_RECHAZADA', 'registrar: la verificacion no puede tocar esquemas sensibles');
  globalThis.fetch = falso([proy]);
  res = await consultar(tokL, cfg, 'delete from t');
  ok(res.estado === 'CONSULTA_RECHAZADA', 'consulta: DELETE se rechaza antes de llamar a la red');
  globalThis.fetch = falso([proy, { status: 200, json: [{ a: 1 }] }]);
  res = await consultar(tokL, cfg, 'select 1 as a');
  ok(res.estado === 'CONSULTA_OK', 'consulta: SELECT pasa');
  globalThis.fetch = original;
  // auditoria local
  const tmp = join(homedir(), '.cache', 'orquestar-selftest');
  ok(auditar({ accion: 'prueba', nombre: 'x', token: undefined }, tmp) === true && existsSync(join(tmp, 'prod-migraciones.log')) && !readFileSync(join(tmp, 'prod-migraciones.log'), 'utf8').includes('sbp_'), 'auditoria: registra sin secretos');
  ok(auditar({ accion: 'prueba' }, join(tmp, 'prod-migraciones.log', 'no-es-carpeta')) === false, 'auditoria: si no se puede registrar, lo dice');
  rmSync(tmp, { recursive: true, force: true });
  fin(fallos.length ? 4 : 0, fallos.length ? 'AUTOPRUEBA_FALLO' : 'AUTOPRUEBA_OK', fallos.length ? `Fallos: ${fallos.join('; ')}` : `${total} comprobaciones correctas.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  main().catch((e) => fin(3, 'ERROR_INESPERADO', String(e?.message ?? e).split('\n')[0].slice(0, 160)));
}
