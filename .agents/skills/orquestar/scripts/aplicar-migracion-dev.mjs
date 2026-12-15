#!/usr/bin/env node
// aplicar-migracion-dev.mjs: aplica UNA migracion SQL a la base de DESARROLLO de un proyecto (Postgres/Supabase).
// Es GENERICO: nada de un proyecto va escrito aqui. Los datos de cada proyecto viven en su perfil:
// ~/.claude/skills/orquestar/profiles/<perfil>.migraciones.json. Lo ejecuta SOLO el orquestador (nunca un lider ni
// un agente de cierre), tras la revision del SQL. La deteccion de sentencias peligrosas es una AYUDA, no reemplaza
// la revision humana ni la de security-auditor (ni la de reviewer, si el usuario lo pidio).
//
//   aplicar-migracion-dev.mjs --perfil <p> --repo <backend> --check
//   aplicar-migracion-dev.mjs --perfil <p> --repo <backend> --file <ruta.sql> [--dry-run] [--allow-destructive]
//   aplicar-migracion-dev.mjs --perfil <p> --consultar "<SELECT ...>"   (solo lectura, UNA sentencia SELECT, solo dev)
//   aplicar-migracion-dev.mjs --selftest
//
// Garantias (por codigo):
//   - Solo DEV: la cadena se PARSEA; el host y el usuario deben ser exactamente los del proyecto de dev (directo
//     db.<devRef>.supabase.co, o pooler con usuario postgres.<devRef>); cualquier mencion de prodRef, parametros
//     extra, host con % o sslmode=disable se rechaza; se pasan a pg campos explicitos y se limpian las PG* del entorno.
//   - La credencial vive en el archivo del perfil (regular, propio, permisos 600, absoluto bajo ~/.config/orquestar);
//     nunca se imprime. Los mensajes de error se truncan y no incluyen la cadena.
//   - --file debe estar (realpath, sin enlaces simbolicos) dentro de <repo>/<carpetaMigraciones>.
//   - Una transaccion con candado por tabla de control; la fila de control se inserta ANTES del SQL (una segunda
//     ejecucion simultanea no ejecuta nada); el begin/commit exterior del archivo se quita; SQL no transaccional
//     (CREATE INDEX CONCURRENTLY, VACUUM...) o con control de transaccion propio se rechaza (codigo 2).
//   - Sentencias que pierden o cambian datos (BLOQUEANTES) no se aplican sin --allow-destructive. Las INFORMATIVAS
//     (DROP POLICY/TRIGGER/CONSTRAINT..., ALTER COLUMN DROP NOT NULL) se imprimen pero no bloquean.
// Salida: una linea final `RESULTADO: <estado>`. Codigos: 0 aplicada/ya aplicada/ok, 2 requiere decision, 3 error de
// entorno o de la base, 4 error de uso o de perfil.
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { basename, isAbsolute, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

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

// ---------- lector de SQL ----------
// Recorre el SQL respetando 'textos' (con '' y E'\\'), "identificadores", $tag$ cuerpos $tag$ y comentarios (los de
// bloque anidan, como en Postgres). Devuelve las sentencias de nivel superior con su texto original y su texto sin
// comentarios. Los textos y cuerpos $$ NO se vacian: lo que haya dentro de un DO o de un format() cuenta para el analisis.
export function tokenizar(sql) {
  const sentencias = [];
  let ini = 0;
  let limpio = '';
  let i = 0;
  const n = sql.length;
  const cierra = () => {
    const original = sql.slice(ini, i);
    if (limpio.trim()) sentencias.push({ original: original.trim(), limpio: limpio.trim() });
    limpio = '';
  };
  while (i < n) {
    const c = sql[i];
    const c2 = sql[i + 1];
    if (c === '-' && c2 === '-') {
      // Como el lexer de Postgres: el comentario `--` termina en \n O en \r.
      while (i < n && sql[i] !== '\n' && sql[i] !== '\r') i++;
      limpio += ' ';
    } else if (c === '/' && c2 === '*') {
      let prof = 1;
      i += 2;
      while (i < n && prof > 0) {
        if (sql[i] === '/' && sql[i + 1] === '*') { prof++; i += 2; }
        else if (sql[i] === '*' && sql[i + 1] === '/') { prof--; i += 2; }
        else i++;
      }
      limpio += ' ';
    } else if (c === "'") {
      const esc = /[eE]/.test(sql[i - 1] ?? '') && !/[A-Za-z0-9_]/.test(sql[i - 2] ?? '');
      let j = i + 1;
      while (j < n) {
        if (esc && sql[j] === '\\') { j += 2; continue; }
        if (sql[j] === "'") { if (sql[j + 1] === "'") { j += 2; continue; } break; }
        j++;
      }
      limpio += sql.slice(i, j + 1);
      i = j + 1;
    } else if (c === '"') {
      let j = i + 1;
      while (j < n) {
        if (sql[j] === '"') { if (sql[j + 1] === '"') { j += 2; continue; } break; }
        j++;
      }
      limpio += sql.slice(i, j + 1);
      i = j + 1;
    } else if (c === '$') {
      // Etiqueta como en Postgres: letras Unicode o _ al inicio, luego letras, digitos o _; sin tope de largo.
      const re = /\$([\p{L}_][\p{L}\p{N}_]*)?\$/uy;
      re.lastIndex = i;
      const m = re.exec(sql);
      if (m && !/[\p{L}\p{N}_$]/u.test(sql[i - 1] ?? '')) {
        const fincuerpo = sql.indexOf(m[0], i + m[0].length);
        const hasta = fincuerpo < 0 ? n : fincuerpo + m[0].length;
        limpio += sql.slice(i, hasta);
        i = hasta;
      } else {
        limpio += c;
        i++;
      }
    } else if (c === ';') {
      cierra();
      i++;
      ini = i;
    } else {
      limpio += c;
      i++;
    }
  }
  cierra();
  return sentencias;
}

const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ');
const resumen = (m) => m.trim().replace(/\s+/g, ' ').slice(0, 90);

// Clasifica una sentencia. Devuelve { bloqueantes: [...], informativas: [...] }.
export function clasificar(limpio) {
  const t = norm(limpio);
  const bloq = [];
  const info = [];
  const B = (re, nombre) => { for (const m of t.matchAll(re)) bloq.push(`${nombre}: ${resumen(m[0])}`); };
  const I = (re, nombre) => { for (const m of t.matchAll(re)) info.push(`${nombre}: ${resumen(m[0])}`); };
  B(/\bdrop (table|column|schema|database|extension|sequence|owned|role|user|group|publication|subscription|foreign (table|data wrapper)|materialized view|domain|aggregate|type)\b[^;]*/g, 'DROP de datos o de objeto compartido');
  B(/\bdrop\b[^;]*\bcascade\b/g, 'DROP ... CASCADE');
  // En una sentencia GRANT o REVOKE, `truncate` es el nombre de un privilegio, no un vaciado de tabla
  // (regla de Leonardo, 11-nov-2026: el falso positivo dejaba sin aplicar migraciones de permisos en modo autónomo).
  // Un TRUNCATE dentro de un bloque DO sigue bloqueando: la sentencia empieza por `do`, no por grant/revoke.
  if (!/^(grant|revoke)\b/.test(t.trim())) B(/\btruncate\b[^;]*/g, 'TRUNCATE');
  B(/\bdelete from\b[^;]*/g, 'DELETE');
  B(/\bwhen matched then delete\b/g, 'MERGE ... DELETE');
  B(/\balter (role|user)\b[^;]*/g, 'ALTER ROLE');
  B(/\balter table\b[^;]*?\balter (column )?"?[\w]+"? (set data )?type\b[^;]*/g, 'ALTER COLUMN TYPE');
  B(/\bcopy\b[^;]*\bprogram\b[^;]*/g, 'COPY ... PROGRAM');
  B(/\b(dblink|pg_net|postgres_fdw)\b|\bcreate server\b|\bforeign data wrapper\b/g, 'acceso a otra base o a la red');
  for (const m of t.matchAll(/\bupdate (only )?[\w."]+( as \w+| \w+)? set\b[^;]*/g)) {
    if (!/\bwhere\b/.test(m[0])) bloq.push(`UPDATE sin WHERE: ${resumen(m[0])}`);
  }
  I(/\bdrop (policy|trigger|function|procedure|routine|view|index|constraint|rule)\b[^;]*/g, 'DROP de reemplazo');
  I(/\balter column\b[^;]*\bdrop (not null|default|identity)\b/g, 'ALTER COLUMN DROP');
  I(/\balter table\b[^;]*\brename\b[^;]*/g, 'RENAME');
  I(/\b(revoke|grant)\b[^;]*/g, 'GRANT/REVOKE');
  return { bloqueantes: bloq, informativas: info };
}

const TX_RE = /^(begin|start transaction|commit|end|rollback|abort|savepoint|release|prepare transaction|commit prepared|rollback prepared)\b/;

// Analiza el archivo completo: devuelve el SQL final a ejecutar y los avisos.
export function analizar(sqlOriginal) {
  let sentencias = tokenizar(sqlOriginal);
  const abre = sentencias[0] && /^(begin|start transaction)\b/.test(norm(sentencias[0].limpio));
  const cierraTx = sentencias.length > 1 && /^(commit|end)\b/.test(norm(sentencias[sentencias.length - 1].limpio));
  if (abre && cierraTx) sentencias = sentencias.slice(1, -1);
  const noTransaccional = [];
  const controlPropio = [];
  const bloqueantes = [];
  const informativas = [];
  for (const s of sentencias) {
    const t = norm(s.limpio);
    if (TX_RE.test(t)) controlPropio.push(resumen(t));
    if (/\b(create|drop|reindex)\b[^;]*\bindex\b[^;]*\bconcurrently\b|\breindex\b[^;]*\bconcurrently\b/.test(t) || /^(vacuum|alter system|create database|drop database|create tablespace)\b/.test(t)) noTransaccional.push(resumen(t));
    const c = clasificar(s.limpio);
    bloqueantes.push(...c.bloqueantes);
    informativas.push(...c.informativas);
  }
  return {
    // El ';' va en su propia linea: una sentencia que termina en un comentario `-- ...` no se lo traga.
    sqlFinal: `${sentencias.map((s) => s.original).join('\n;\n')}\n;\n`,
    sentencias: sentencias.length,
    noTransaccional,
    controlPropio,
    bloqueantes,
    informativas,
  };
}

export function normalizarTexto(sql) {
  return sql.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
}

// ---------- perfil y credencial ----------
const REF_RE = /^[a-z0-9]{20}$/;
let CFG = null;

function cargarPerfil(nombre) {
  if (!/^[a-z0-9_-]+$/i.test(nombre ?? '')) fin(4, 'USO', 'Falta --perfil <nombre> (por ejemplo buybolivia).');
  const ruta = join(homedir(), '.claude', 'skills', 'orquestar', 'profiles', `${nombre}.migraciones.json`);
  if (!existsSync(ruta)) fin(4, 'SIN_PERFIL', `No existe ${ruta}: el proyecto no tiene migraciones semiautomaticas configuradas.`);
  let c;
  try {
    c = JSON.parse(readFileSync(ruta, 'utf8'));
  } catch {
    fin(4, 'PERFIL_INVALIDO', `${ruta} no es un JSON valido.`);
  }
  if (!c || typeof c !== 'object' || Array.isArray(c)) fin(4, 'PERFIL_INVALIDO', `${ruta} debe ser un objeto JSON.`);
  for (const k of ['credFile', 'credVar', 'devRef', 'prodRef', 'tablaControl', 'carpetaMigraciones']) {
    if (typeof c[k] !== 'string' || !c[k]) fin(4, 'PERFIL_INVALIDO', `Falta ${k} (texto) en ${ruta}.`);
  }
  if (!REF_RE.test(c.devRef) || !REF_RE.test(c.prodRef)) fin(4, 'PERFIL_INVALIDO', 'devRef y prodRef deben ser referencias de proyecto (20 caracteres a-z 0-9).');
  if (c.devRef === c.prodRef) fin(4, 'PERFIL_INVALIDO', 'devRef y prodRef no pueden ser iguales.');
  if (!/^[A-Z_][A-Z0-9_]*$/.test(c.credVar)) fin(4, 'PERFIL_INVALIDO', 'credVar debe ser un nombre de variable en mayusculas.');
  if (!/^[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*$/.test(c.tablaControl)) fin(4, 'PERFIL_INVALIDO', 'tablaControl debe ser esquema.tabla en minusculas.');
  c.credFile = c.credFile.replace(/^~(?=\/)/, homedir());
  const base = join(homedir(), '.config', 'orquestar') + sep;
  if (!isAbsolute(c.credFile) || !resolve(c.credFile).startsWith(base)) fin(4, 'PERFIL_INVALIDO', `credFile debe estar bajo ${base}`);
  c.driver = c.driver ?? 'pg';
  if (!['pg', 'management-api'].includes(c.driver)) fin(4, 'PERFIL_INVALIDO', 'driver debe ser pg o management-api.');
  c.pgDesde = c.pgDesde ?? 'api';
  for (const k of ['pgDesde', 'carpetaMigraciones']) {
    if (isAbsolute(c[k]) || c[k].split(/[\\/]/).includes('..')) fin(4, 'PERFIL_INVALIDO', `${k} debe ser una ruta relativa sin "..".`);
  }
  if (c.caFile) c.caFile = c.caFile.replace(/^~(?=\/)/, homedir());
  return c;
}

// Valida y desarma la cadena de conexion. Devuelve { error } o { conexion }.
export function validarUrl(raw, cfg) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    return { error: 'la credencial no es una URL valida' };
  }
  if (!/^postgres(ql)?:$/.test(u.protocol)) return { error: 'la credencial no es una cadena postgresql://' };
  const host = u.hostname.toLowerCase();
  let usuario;
  try {
    usuario = decodeURIComponent(u.username).toLowerCase();
  } catch {
    return { error: 'usuario con codificacion invalida' };
  }
  if (!host || host.includes('%')) return { error: 'host vacio o con codificacion: se rechaza' };
  const dev = cfg.devRef.toLowerCase();
  const prod = cfg.prodRef.toLowerCase();
  if (raw.toLowerCase().includes(prod)) return { error: 'la cadena menciona el proyecto de PRODUCCION: se rechaza' };
  for (const [k, v] of u.searchParams) {
    if (k !== 'sslmode') return { error: `parametro de conexion no permitido (${k}): se rechaza` };
    if (!['require', 'verify-ca', 'verify-full'].includes(v)) return { error: 'sslmode no permitido (debe ser require, verify-ca o verify-full)' };
  }
  const directa = host === `db.${dev}.supabase.co` && usuario === 'postgres';
  const pooler = host.endsWith('.pooler.supabase.com') && usuario === `postgres.${dev}`;
  if (!directa && !pooler) return { error: 'el host y el usuario no son exactamente los del proyecto de desarrollo del perfil: se rechaza' };
  if (u.port && u.port !== '5432') return { error: 'puerto no permitido (usa el de sesion, 5432)' };
  const database = decodeURIComponent(u.pathname.replace(/^\//, '')) || 'postgres';
  if (!/^[\w-]+$/.test(database)) return { error: 'nombre de base no permitido' };
  return { conexion: { host, port: 5432, user: decodeURIComponent(u.username), password: decodeURIComponent(u.password), database } };
}

function leerValorCredencial() {
  const { credFile, credVar } = CFG;
  if (!existsSync(credFile)) fin(3, 'SIN_CREDENCIAL', `Falta ${credFile} (una linea ${credVar}=..., permisos 600).`);
  const st = lstatSync(credFile);
  if (!st.isFile()) fin(3, 'CREDENCIAL_INVALIDA', `${credFile} debe ser un archivo regular (no un enlace).`);
  if (typeof process.getuid === 'function' && st.uid !== process.getuid()) fin(3, 'PERMISOS_INSEGUROS', `${credFile} no es de tu usuario.`);
  const modo = st.mode & 0o777;
  if (modo & 0o077) fin(3, 'PERMISOS_INSEGUROS', `${credFile} tiene permisos ${modo.toString(8)}; debe ser 600 (chmod 600).`);
  const lineas = readFileSync(credFile, 'utf8').split(/\r?\n/);
  const av = avisoVencimiento(lineas.find((l) => /^#\s*expira:\s*\d{4}-\d{2}-\d{2}\s*$/.test(l)));
  if (av) console.log(av);
  const linea = lineas.find((l) => l.startsWith(`${credVar}=`));
  return linea ? linea.slice(credVar.length + 1).trim().replace(/^["']|["']$/g, '') : '';
}

// Aviso de vencimiento: una linea de comentario `# expira: AAAA-MM-DD` en el archivo de credencial. Avisa 21 dias antes y despues.
export function avisoVencimiento(linea, hoy = new Date()) {
  const m = /(\d{4}-\d{2}-\d{2})/.exec(linea ?? '');
  if (!m) return null;
  const dias = Math.ceil((new Date(`${m[1]}T23:59:59`) - hoy) / 86400000);
  const msg = dias < 0 ? `AVISO: la credencial VENCIO el ${m[1]} (hace ${-dias} dias): genera una nueva con configurar-credencial-dev.sh.`
    : dias <= 21 ? `AVISO: la credencial vence el ${m[1]} (en ${dias} dias): renueva el token pronto con configurar-credencial-dev.sh.` : null;
  return msg;
}

function leerCredencial() {
  const r = validarUrl(leerValorCredencial(), CFG);
  if (r.error) fin(3, 'CREDENCIAL_INVALIDA', r.error);
  return r.conexion;
}

// ---------- modo API de gestion de Supabase (token personal; solo el proyecto de dev) ----------
// El token de una cuenta alcanza TODOS sus proyectos, incluido produccion. Por eso aqui la URL se arma SIEMPRE con la
// referencia de dev del perfil (nunca con otra), no se lista ni se consulta ningun otro proyecto y el token jamas se imprime.
const API_BASE = 'https://api.supabase.com/v1/projects';

export function validarToken(t) {
  return /^sbp_[A-Za-z0-9]{30,}$/.test(t ?? '') ? null : 'el token no tiene el formato de un token personal de Supabase (sbp_...)';
}

async function consultaApi(token, devRef, query, ruta = 'database/query', metodo = 'POST') {
  const url = ruta ? `${API_BASE}/${devRef}/${ruta}` : `${API_BASE}/${devRef}`;
  const opts = { method: metodo, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(90000) };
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

function errorApi(r) {
  if (r.red) return { codigo: 3, estado: 'SIN_CONEXION', detalle: `No se pudo llegar a la API de Supabase (${r.mensaje}).` };
  if (r.estado === 401 || r.estado === 403) return { codigo: 3, estado: 'CREDENCIAL_INVALIDA', detalle: `La API rechazo el token (HTTP ${r.estado}): revocalo y crea otro.` };
  if (r.estado === 404) return { codigo: 3, estado: 'SIN_CONEXION', detalle: 'La API no encontro el proyecto de dev (HTTP 404): revisa devRef del perfil y que el token sea de la cuenta correcta.' };
  return { codigo: 3, estado: 'ERROR_SQL', detalle: `Fallo (HTTP ${r.estado}): ${r.mensaje}` };
}

const sqlControl = (T) => `create table if not exists ${T} (nombre text primary key, sha256 text not null, aplicada_en timestamptz not null default now()); alter table ${T} enable row level security; do $$ declare r text; begin foreach r in array array['anon','authenticated'] loop if exists (select 1 from pg_roles where rolname = r) then execute format('revoke all on ${T} from %I', r); end if; end loop; end $$;`;

export async function revisarApi(token, cfg) {
  const p = await consultaApi(token, cfg.devRef, null, '', 'GET');
  if (!p.ok) return errorApi(p);
  if (p.cuerpo?.ref !== cfg.devRef && p.cuerpo?.id !== cfg.devRef) return { codigo: 3, estado: 'CREDENCIAL_INVALIDA', detalle: 'La API devolvio un proyecto distinto del de dev del perfil: se rechaza.' };
  const r = await consultaApi(token, cfg.devRef, `select to_regclass('${cfg.tablaControl}')::text as t`);
  if (!r.ok) return errorApi(r);
  const existe = Array.isArray(r.cuerpo) && r.cuerpo[0]?.t;
  let n = '';
  if (existe) {
    const c = await consultaApi(token, cfg.devRef, `select count(*)::int as n from ${cfg.tablaControl}`);
    if (c.ok && Array.isArray(c.cuerpo)) n = ` Migraciones registradas por el ejecutor: ${c.cuerpo[0]?.n ?? '?'}.`;
  }
  return { codigo: 0, estado: 'CONEXION_OK', detalle: `Acceso a la API de Supabase del proyecto de DEV correcto. ${existe ? `La tabla de control ya existe.${n}` : 'La tabla de control aun no existe (se crea al aplicar la primera migracion).'}` };
}

// Modo de SOLO LECTURA (8-oct-2026, pedido del usuario: comprobar el estado de dev sin aplicar nada). Acepta UNA
// sentencia SELECT, rechaza todo lo que escriba, cambie esquema o llame a funciones de efecto, y usa las mismas
// protecciones que --check (solo la referencia de dev del perfil, el proyecto devuelto debe ser el de dev, el token
// nunca se imprime). Imprime como mucho 50 filas.
export function validarConsulta(sql) {
  const sentencias = tokenizar(String(sql ?? ''));
  if (sentencias.length !== 1) return 'se acepta UNA sola sentencia';
  const t = norm(sentencias[0].limpio);
  if (!/^select\b/.test(t)) return 'solo se aceptan sentencias SELECT';
  // Lista negra de DEFENSA EN PROFUNDIDAD (la barrera real en produccion es el endpoint y el token de solo lectura del servidor).
  // Los prefijos con \w* cubren variantes (pg_sleep_for, dblink_exec, lo_create, pg_advisory_lock...) que un \b exacto dejaba pasar.
  const prohibido = t.match(/\b(insert|update|delete|drop|alter|create|grant|revoke|truncate|copy|call|do|set|reset|into|merge|vacuum|analyze|listen|notify|lock|nextval|setval|set_config)\b|\bfor\s+(update|share|no key update|key share)\b|\bdblink\w*|\blo_\w+|\bpg_(notify|sleep\w*|advisory\w*|reload_conf|stat_reset\w*|terminate\w*|cancel\w*|read\w*|ls_\w+|stat_file|logical\w*|create\w*|drop\w*|switch\w*|promote|rotate\w*|replication\w*|backup\w*|start_backup|stop_backup|wal_replay\w*)\b/);
  if (prohibido) return `la consulta contiene algo que no es de solo lectura (${prohibido[0]})`;
  return null;
}

export async function consultarApi(token, cfg, sql) {
  const motivo = validarConsulta(sql);
  if (motivo) return { codigo: 4, estado: 'CONSULTA_RECHAZADA', detalle: motivo };
  const p = await consultaApi(token, cfg.devRef, null, '', 'GET');
  if (!p.ok) return errorApi(p);
  if (p.cuerpo?.ref !== cfg.devRef && p.cuerpo?.id !== cfg.devRef) return { codigo: 3, estado: 'CREDENCIAL_INVALIDA', detalle: 'La API devolvio un proyecto distinto del de dev del perfil: se rechaza.' };
  const r = await consultaApi(token, cfg.devRef, `${sentenciaLimpia(sql)}`);
  if (!r.ok) return errorApi(r);
  const filas = Array.isArray(r.cuerpo) ? r.cuerpo : [];
  const mostradas = filas.slice(0, 50);
  const texto = JSON.stringify(mostradas, null, 1).slice(0, 6000);
  return { codigo: 0, estado: 'CONSULTA_OK', detalle: `${filas.length} fila(s)${filas.length > 50 ? ' (se muestran 50)' : ''}:\n${texto}` };
}

function sentenciaLimpia(sql) {
  return String(sql).trim().replace(/;+\s*$/, '');
}

export async function aplicarApi(token, cfg, nombre, hash, sqlFinal) {
  const T = cfg.tablaControl;
  let r = await consultaApi(token, cfg.devRef, sqlControl(T));
  if (!r.ok) return errorApi(r);
  const leerPrevia = async () => {
    const q = await consultaApi(token, cfg.devRef, `select sha256 from ${T} where nombre = '${nombre}'`);
    return q.ok ? { ok: true, previa: Array.isArray(q.cuerpo) ? q.cuerpo[0] ?? null : null } : { ok: false, r: q };
  };
  const decidir = (previa) => (previa.sha256 === hash
    ? { codigo: 0, estado: 'YA_APLICADA', detalle: `${nombre} ya estaba registrada con el mismo contenido.` }
    : { codigo: 3, estado: 'CONTENIDO_CAMBIO', detalle: `${nombre} ya se aplico con otro contenido: no se edita, se crea otra migracion con el delta.` });
  const a = await leerPrevia();
  if (!a.ok) return errorApi(a.r);
  if (a.previa) return decidir(a.previa);
  r = await consultaApi(token, cfg.devRef, `set local lock_timeout = '10s'; set local statement_timeout = '120s'; select pg_advisory_xact_lock(hashtext('${T}')); insert into ${T} (nombre, sha256) values ('${nombre}', '${hash}'); ${sqlFinal}`);
  if (!r.ok) {
    if (/duplicate key|23505/i.test(r.mensaje ?? '')) {
      const b = await leerPrevia();
      if (b.ok && b.previa) return decidir(b.previa);
    }
    if (r.red || r.estado === 401 || r.estado === 403) return errorApi(r);
    return { codigo: 3, estado: 'ERROR_SQL', detalle: `Fallo al aplicar ${nombre} (la API ejecuta todo en una sola transaccion, queda revertida): ${r.mensaje}` };
  }
  return { codigo: 0, estado: 'APLICADA', detalle: `${nombre} aplicada en DEV (sha256=${hash.slice(0, 12)}) por la API de gestion, en una sola transaccion.` };
}

function rutaDeMigracion(repo, archivo) {
  const carpeta = resolve(repo, CFG.carpetaMigraciones);
  if (!existsSync(carpeta)) fin(4, 'USO', `No existe ${carpeta}.`);
  if (!existsSync(archivo)) fin(4, 'ARCHIVO_NO_EXISTE', archivo);
  if (lstatSync(archivo).isSymbolicLink()) fin(4, 'ARCHIVO_INVALIDO', 'No se aplican enlaces simbolicos.');
  const real = realpathSync(archivo);
  if (!real.startsWith(realpathSync(carpeta) + sep)) fin(4, 'ARCHIVO_FUERA_DE_CARPETA', `El archivo debe estar dentro de ${CFG.carpetaMigraciones} de --repo.`);
  const nombre = basename(real);
  if (!/^\d{3}_[a-z0-9_]+\.sql$/i.test(nombre)) fin(4, 'NOMBRE_INVALIDO', `${nombre} no cumple NNN_nombre.sql`);
  return { real, nombre };
}

function cargarPg(repo) {
  const base = resolve(repo, CFG.pgDesde);
  try {
    const req = createRequire(join(base, 'package.json'));
    const ruta = req.resolve('pg');
    if (!ruta.startsWith(join(base, 'node_modules') + sep)) fin(3, 'SIN_PG', 'El paquete pg no esta en node_modules de la carpeta del servicio.');
    return req('pg');
  } catch {
    return fin(3, 'SIN_PG', 'No se pudo cargar el paquete pg de la carpeta del servicio (corre npm ci ahi).');
  }
}

async function conectar(pg, conexion) {
  for (const k of ['PGHOST', 'PGPORT', 'PGUSER', 'PGPASSWORD', 'PGDATABASE', 'PGOPTIONS', 'PGSERVICE', 'PGSSLMODE', 'PGPASSFILE', 'PGSSLROOTCERT']) delete process.env[k];
  let ssl = { rejectUnauthorized: false };
  if (CFG.caFile && existsSync(CFG.caFile)) ssl = { ca: readFileSync(CFG.caFile, 'utf8'), rejectUnauthorized: true };
  else console.log('AVISO: TLS sin verificar el certificado del servidor (agrega caFile con el certificado raiz de Supabase al perfil para verificarlo).');
  const cliente = new pg.Client({ ...conexion, ssl, connectionTimeoutMillis: 15000 });
  try {
    await cliente.connect();
  } catch (e) {
    fin(3, 'SIN_CONEXION', `No se pudo conectar (${String(e.code ?? e.message ?? 'error').split('\n')[0].slice(0, 80)}). Revisa la cadena de conexion (pooler de sesion, puerto 5432) y la red.`);
  }
  return cliente;
}

async function main() {
  if (flag('--selftest')) return await autoprueba();
  CFG = cargarPerfil(val('--perfil'));
  const modoCheck = flag('--check');
  const consulta = val('--consultar');
  if (consulta !== undefined) {
    if (CFG.driver !== 'management-api') fin(4, 'USO', '--consultar solo esta disponible con driver management-api.');
    const token = leerValorCredencial();
    const e = validarToken(token);
    if (e) fin(3, 'CREDENCIAL_INVALIDA', e);
    const res = await consultarApi(token, CFG, consulta);
    fin(res.codigo, res.estado, res.detalle);
  }
  const repo = val('--repo');
  const archivo = val('--file');
  if (!repo || (!modoCheck && !archivo)) fin(4, 'USO', 'Uso: --perfil <p> --repo <backend> --check | --perfil <p> --repo <backend> --file <ruta.sql> [--dry-run] [--allow-destructive]');

  let nombre = '';
  let hash = '';
  let analisis = null;
  if (!modoCheck) {
    const r = rutaDeMigracion(repo, archivo);
    nombre = r.nombre;
    const texto = normalizarTexto(readFileSync(r.real, 'utf8'));
    if (!texto.trim()) fin(4, 'ARCHIVO_VACIO', nombre);
    hash = createHash('sha256').update(texto).digest('hex');
    analisis = analizar(texto);
    const resumenA = `${nombre} sha256=${hash.slice(0, 12)} sentencias=${analisis.sentencias} bloqueantes=${analisis.bloqueantes.length} informativas=${analisis.informativas.length}`;
    if (analisis.informativas.length) console.log(`INFORMATIVAS (no bloquean):\n  - ${[...new Set(analisis.informativas)].join('\n  - ')}`);
    if (analisis.controlPropio.length) fin(2, 'TRANSACCION_PROPIA', `El archivo trae control de transaccion propio mas alla de un begin/commit exterior:\n  - ${analisis.controlPropio.join('\n  - ')}\nSe aplica a mano o se corrige el archivo.`);
    if (analisis.noTransaccional.length) fin(2, 'SQL_NO_TRANSACCIONAL', `Sentencias que no admiten transaccion (CONCURRENTLY, VACUUM...):\n  - ${analisis.noTransaccional.join('\n  - ')}\nSe aplica a mano.`);
    if (analisis.bloqueantes.length) {
      console.log(`BLOQUEANTES (${analisis.bloqueantes.length}):\n  - ${[...new Set(analisis.bloqueantes)].join('\n  - ')}`);
      if (!flag('--allow-destructive')) fin(2, 'DESTRUCTIVA_SIN_PERMISO', 'No se aplica sin --allow-destructive (OK explicito del usuario).');
    }
    if (flag('--dry-run')) fin(0, 'DRY_RUN_OK', resumenA);
  }

  if (CFG.driver === 'management-api') {
    const token = leerValorCredencial();
    const e = validarToken(token);
    if (e) fin(3, 'CREDENCIAL_INVALIDA', e);
    const res = modoCheck ? await revisarApi(token, CFG) : await aplicarApi(token, CFG, nombre, hash, analisis.sqlFinal);
    fin(res.codigo, res.estado, res.detalle);
  }
  const conexion = leerCredencial();
  const pg = cargarPg(repo);
  const cliente = await conectar(pg, conexion);
  const T = CFG.tablaControl;
  try {
    if (modoCheck) {
      const { rows } = await cliente.query('select to_regclass($1)::text as t', [T]);
      if (!rows[0].t) fin(0, 'CONEXION_OK', 'Conexion a DEV correcta. La tabla de control aun no existe (se crea al aplicar la primera migracion).');
      const c = await cliente.query(`select count(*)::int as n from ${T}`);
      fin(0, 'CONEXION_OK', `Conexion a DEV correcta. Migraciones registradas por el ejecutor: ${c.rows[0].n}.`);
    }
    await cliente.query('begin');
    try {
      await cliente.query("set local lock_timeout = '10s'");
      await cliente.query("set local statement_timeout = '120s'");
      await cliente.query('select pg_advisory_xact_lock(hashtext($1))', [T]);
      await cliente.query(`create table if not exists ${T} (nombre text primary key, sha256 text not null, aplicada_en timestamptz not null default now())`);
      await cliente.query(`alter table ${T} enable row level security`);
      await cliente.query(`do $$ declare r text; begin foreach r in array array['anon','authenticated'] loop if exists (select 1 from pg_roles where rolname = r) then execute format('revoke all on ${T} from %I', r); end if; end loop; end $$`);
      const previa = await cliente.query(`select sha256 from ${T} where nombre = $1`, [nombre]);
      if (previa.rows.length) {
        await cliente.query('rollback');
        if (previa.rows[0].sha256 === hash) fin(0, 'YA_APLICADA', `${nombre} ya estaba registrada con el mismo contenido.`);
        fin(3, 'CONTENIDO_CAMBIO', `${nombre} ya se aplico con otro contenido: no se edita, se crea otra migracion con el delta.`);
      }
      await cliente.query(`insert into ${T} (nombre, sha256) values ($1, $2)`, [nombre, hash]);
      await cliente.query(analisis.sqlFinal);
      await cliente.query('commit');
    } catch (e) {
      await cliente.query('rollback').catch(() => {});
      fin(3, 'ERROR_SQL', `Fallo al aplicar ${nombre} (revertida): ${String(e.message ?? '').split('\n')[0].slice(0, 160)} [${e.code ?? 'sin codigo'}]`);
    }
    fin(0, 'APLICADA', `${nombre} aplicada en DEV (sha256=${hash.slice(0, 12)}) en una transaccion.`);
  } finally {
    await cliente.end().catch(() => {});
  }
}

// ---------- autoprueba (sin base de datos) ----------
async function autoprueba() {
  const cfg = { devRef: 'a'.repeat(20), prodRef: 'b'.repeat(20) };
  const fallos = [];
  let total = 0;
  const ok = (cond, msg) => { total++; if (!cond) fallos.push(msg); };
  const dev = cfg.devRef;
  const prod = cfg.prodRef;
  ok(!validarUrl(`postgresql://postgres.${dev}:pw@aws-0-x.pooler.supabase.com:5432/postgres`, cfg).error, 'pooler dev valido');
  ok(!validarUrl(`postgresql://postgres:pw@db.${dev}.supabase.co:5432/postgres`, cfg).error, 'directa dev valida');
  ok(validarUrl(`postgresql://postgres:pw@db.${prod.toUpperCase()}.supabase.co/postgres`, cfg).error, 'prod en mayusculas');
  ok(validarUrl(`postgresql://postgres.${dev}:${prod}@aws-0-x.pooler.supabase.com/postgres`, cfg).error, 'prodRef en la contrasena');
  ok(validarUrl(`postgresql://postgres.${dev}:pw@aws-0-x.pooler.supabase.com/postgres?host=db.${prod}.supabase.co`, cfg).error, 'parametro host');
  ok(validarUrl(`postgresql://postgres.${dev}:pw@aws-0-x.pooler.supabase.com/postgres?application_name=${dev}`, cfg).error, 'parametro extra');
  ok(validarUrl('postgresql://postgres.%62bbb:pw@aws-0-x.pooler.supabase.com/postgres', cfg).error, 'usuario con %');
  ok(validarUrl(`postgresql://postgres:pw@h/${dev}`, cfg).error, 'devRef solo en la ruta');
  ok(validarUrl(`postgresql://postgres:${dev}@otro.host.com/postgres`, cfg).error, 'devRef solo en la contrasena');
  ok(validarUrl(`postgresql://postgres.${dev}:pw@aws-0-x.pooler.supabase.com/postgres?sslmode=disable`, cfg).error, 'sslmode=disable');
  ok(validarUrl('no es una url', cfg).error, 'basura');
  const A = (sql) => analizar(sql);
  ok(A('create table t(a int); -- drop table x\n/* delete from y */ insert into t values (1);').bloqueantes.length === 0, 'comentarios no cuentan');
  ok(A("insert into t values ('a--b'); drop table t;").bloqueantes.length >= 1, '-- dentro de texto no oculta el DROP');
  ok(A("update storage.buckets set m = array['image/*']; /* nota */ drop table t;").bloqueantes.length >= 1, '/* dentro de texto no oculta el DROP');
  ok(A('update public.t set a = 1;').bloqueantes.length === 1, 'UPDATE sin WHERE');
  ok(A('update public.t set a = 1 where id = 2;').bloqueantes.length === 0, 'UPDATE con WHERE');
  ok(A('alter table t alter column c type text using c::text;').bloqueantes.length >= 1, 'ALTER COLUMN TYPE');
  ok(A('delete from t where a = 1;').bloqueantes.length >= 1, 'DELETE');
  ok(A('truncate t;').bloqueantes.length >= 1, 'TRUNCATE');
  ok(A('revoke insert, update, delete, truncate, references, trigger on public.t from anon, authenticated;').bloqueantes.length === 0, 'truncate como privilegio en REVOKE no bloquea');
  ok(A('grant truncate on public.t to service_role;').bloqueantes.length === 0, 'truncate como privilegio en GRANT no bloquea');
  ok(A('revoke truncate on public.t from anon; truncate public.t;').bloqueantes.length === 1, 'REVOKE no oculta un TRUNCATE real en otra sentencia');
  ok(A("do $$ begin revoke truncate on public.t from anon; truncate public.t; end $$;").bloqueantes.length >= 1, 'TRUNCATE dentro de DO sigue bloqueando');
  ok(A('drop table t cascade;').bloqueantes.length >= 1, 'DROP TABLE CASCADE');
  ok(A('drop domain d;').bloqueantes.length >= 1, 'DROP DOMAIN');
  ok(A("do $$ begin execute format('alter table %s drop column %I', 't', 'c'); end $$;").bloqueantes.length >= 1, 'DROP COLUMN dentro de DO');
  const idem = A('drop policy if exists p on t; create policy p on t for select using (true); alter table t alter column c drop not null;');
  ok(idem.bloqueantes.length === 0 && idem.informativas.length >= 2, 'reemplazos idempotentes son informativos');
  const conTx = A('begin;\ncreate table t(a int);\ncommit;');
  ok(conTx.controlPropio.length === 0 && !/begin|commit/i.test(conTx.sqlFinal), 'begin/commit exteriores se quitan');
  ok(A('create table t(a int); commit; create table u(a int);').controlPropio.length === 1, 'commit intermedio se rechaza');
  ok(A('create index concurrently i on t(a);').noTransaccional.length === 1, 'CONCURRENTLY');
  ok(A('vacuum t;').noTransaccional.length === 1, 'VACUUM');
  ok(A("select 'concurrently';").noTransaccional.length === 0, 'la palabra en un texto no cuenta');
  ok(normalizarTexto('﻿a\r\nb') === 'a\nb', 'normalizar BOM y CRLF');
  ok(avisoVencimiento('# expira: 2027-01-04', new Date('2026-10-06')) === null, 'vencimiento lejano: sin aviso');
  ok(/vence el 2027-01-04 \(en 1[01] dias\)/.test(avisoVencimiento('# expira: 2027-01-04', new Date('2026-12-25T12:00:00'))), 'aviso a pocos dias');
  ok(/VENCIO/.test(avisoVencimiento('# expira: 2027-01-04', new Date('2027-02-01'))), 'aviso de vencida');
  ok(avisoVencimiento('sin fecha') === null, 'sin comentario no hay aviso');
  // modo API con fetch simulado: la URL siempre es la de dev y el token nunca sale del encabezado
  const tok = 'sbp_' + 'a'.repeat(40);
  ok(!validarToken(tok) && validarToken('sbp_corto') && validarToken('xyz') && validarToken('') , 'validarToken');
  const cfgA = { devRef: dev, prodRef: prod, tablaControl: 'public.orquestar_migraciones' };
  const visto = [];
  const original = globalThis.fetch;
  const falso = (respuestas) => async (url, opts) => {
    visto.push({ url, auth: opts?.headers?.Authorization, cuerpo: opts?.body ?? null });
    const r = respuestas.shift() ?? { status: 200, json: [] };
    return { ok: r.status < 400, status: r.status, statusText: 'x', json: async () => r.json };
  };
  const H = 'a'.repeat(64);
  globalThis.fetch = falso([{ status: 200, json: [] }, { status: 200, json: [] }, { status: 200, json: [] }]);
  let res = await aplicarApi(tok, cfgA, '126_x.sql', H, 'create table z(a int);');
  ok(res.estado === 'APLICADA' && res.codigo === 0, 'aplica en la API');
  ok(visto.length === 3 && visto.every((v) => v.url.startsWith(`https://api.supabase.com/v1/projects/${dev}/`) && v.auth === `Bearer ${tok}`), 'solo la URL de dev y el token por encabezado');
  ok(!JSON.stringify(res).includes(tok), 'el token no aparece en el resultado');
  ok(/insert into public\.orquestar_migraciones/.test(visto[2].cuerpo) && /create table z/.test(visto[2].cuerpo) && visto[2].cuerpo.indexOf('insert into') < visto[2].cuerpo.indexOf('create table z'), 'la fila de control va antes del SQL');
  globalThis.fetch = falso([{ status: 200, json: [] }, { status: 200, json: [{ sha256: H }] }]);
  res = await aplicarApi(tok, cfgA, '126_x.sql', H, 'select 1;');
  ok(res.estado === 'YA_APLICADA', 'ya aplicada');
  globalThis.fetch = falso([{ status: 200, json: [] }, { status: 200, json: [{ sha256: 'otro' }] }]);
  res = await aplicarApi(tok, cfgA, '126_x.sql', H, 'select 1;');
  ok(res.estado === 'CONTENIDO_CAMBIO' && res.codigo === 3, 'contenido cambiado');
  globalThis.fetch = falso([{ status: 401, json: { message: 'Unauthorized' } }]);
  res = await aplicarApi(tok, cfgA, '126_x.sql', H, 'select 1;');
  ok(res.estado === 'CREDENCIAL_INVALIDA', 'token rechazado');
  globalThis.fetch = falso([{ status: 200, json: [] }, { status: 200, json: [] }, { status: 400, json: { message: 'syntax error at or near "x"\nLINE 1' } }]);
  res = await aplicarApi(tok, cfgA, '126_x.sql', H, 'x;');
  ok(res.estado === 'ERROR_SQL' && !res.detalle.includes('\n'), 'error SQL');
  globalThis.fetch = falso([{ status: 200, json: [] }, { status: 200, json: [] }, { status: 409, json: { message: 'duplicate key value violates unique constraint' } }, { status: 200, json: [{ sha256: H }] }]);
  res = await aplicarApi(tok, cfgA, '126_x.sql', H, 'select 1;');
  ok(res.estado === 'YA_APLICADA', 'carrera: otra ejecucion la aplico igual');
  globalThis.fetch = falso([{ status: 200, json: { ref: dev } }, { status: 200, json: [{ t: null }] }]);
  res = await revisarApi(tok, cfgA);
  ok(res.estado === 'CONEXION_OK', 'check ok');
  globalThis.fetch = falso([{ status: 200, json: { ref: prod } }]);
  res = await revisarApi(tok, cfgA);
  ok(res.estado === 'CREDENCIAL_INVALIDA', 'check rechaza un proyecto distinto');
  ok(validarConsulta('select 1') === null, 'consulta: un SELECT simple pasa');
  ok(validarConsulta("select indexname from pg_indexes where indexname = 'x'") === null, 'consulta: SELECT con where pasa');
  ok(validarConsulta('delete from t') !== null, 'consulta: DELETE se rechaza');
  ok(validarConsulta('select 1; drop table t') !== null, 'consulta: dos sentencias se rechazan');
  ok(validarConsulta('select pg_sleep(5)') !== null, 'consulta: funciones de efecto se rechazan');
  ok(validarConsulta('select * into nueva from t') !== null, 'consulta: SELECT INTO se rechaza');
  // regresiones de la auditoria del 29-oct-2026 (tag Unicode, \r en comentarios, lista negra con variantes)
  ok(A('select $é$ x -- $é$ ; delete from public.t;').bloqueantes.length >= 1, 'tag $é$ Unicode no oculta un DELETE');
  ok(A(`select $${'a'.repeat(100)}$ x -- $${'a'.repeat(100)}$ ; delete from public.t;`).bloqueantes.length >= 1, 'tag largo (>80) no oculta un DELETE');
  ok(A('select 1; -- nota\rdelete from public.t;').bloqueantes.length >= 1, 'comentario -- termina en \\r como en Postgres');
  ok(validarConsulta('select * -- x\r into t2 from t') !== null, 'consulta: -- terminado en \\r no oculta INTO');
  const conComentario = A('create table t2(a int) -- nota\n;\ncreate index i on t2(a);');
  ok(conComentario.sqlFinal.split('\n').some((l) => l.trim() === ';') && !/-- nota;/.test(conComentario.sqlFinal) && conComentario.sentencias === 2, 'sqlFinal: el ; no cae dentro de un comentario final');
  for (const q of ["select pg_notify('c','x')", "select pg_sleep_for('5 seconds')", "select dblink_exec('x','y')", "select lo_create(0)", "select pg_advisory_lock(1)", "select pg_reload_conf()", "select * from t for update", "select pg_stat_reset()"]) {
    ok(validarConsulta(q) !== null, `consulta: se rechaza ${q.slice(0, 30)}`);
  }
  ok(validarConsulta("select indexname from pg_indexes where schemaname = 'public'") === null && validarConsulta("select count(*) from information_schema.columns where table_name = 'x'") === null, 'consulta: los SELECT de catalogo siguen pasando');
  globalThis.fetch = falso([{ status: 200, json: { ref: prod } }]);
  res = await consultarApi(tok, cfgA, 'select 1');
  ok(res.estado === 'CREDENCIAL_INVALIDA', 'consulta: rechaza un proyecto distinto del de dev');
  globalThis.fetch = original;
  fin(fallos.length ? 4 : 0, fallos.length ? 'AUTOPRUEBA_FALLO' : 'AUTOPRUEBA_OK', fallos.length ? `Fallos: ${fallos.join('; ')}` : `${total} comprobaciones correctas.`);
}

// Solo se ejecuta como programa; aplicar-migracion-prod.mjs importa el analizador de SQL sin disparar este main.
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  main().catch((e) => fin(3, 'ERROR_INESPERADO', String(e?.message ?? e).split('\n')[0].slice(0, 160)));
}
