// Integración de la pestaña /numeros: ruta, navegación, registro y contrato de datos.

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  NUMEROS_NATIVOS,
  NUMEROS_SINO,
  SISTEMAS_NUMEROS,
  TOTAL_NUMEROS,
  TOTAL_PAGINAS_NUMEROS,
  rangoPaginaNumeros,
} from '../../../../../packages/config/src/numeros.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

const raiz = fileURLToPath(new URL('../../../../../', import.meta.url))
const rutaPagina = join(raiz, 'apps/web/app/(principal)/numeros/page.tsx')
const rutaNavegacion = join(raiz, 'apps/web/components/panel/nav-principal.tsx')
const rutaComponentes = join(raiz, 'apps/web/components/numeros')
const rutaAgentes = join(raiz, 'AGENTS.md')

describir('Ruta y navegación')

comprobar(existsSync(rutaPagina), 'la página /numeros existe en el grupo principal')

const pagina = readFileSync(rutaPagina, 'utf8')
comprobar(pagina.includes("title: 'Números'"), 'la página declara el título Números')
comprobar(
  pagina.includes('PaginaGramaticaUnificada') && pagina.includes('vista="numeros"'),
  'la página /numeros es un alias de la vista unificada de Gramática con la pestaña Números',
)
comprobar(!pagina.includes('redirect('), 'el alias /numeros no redirige para conservar las anclas')

const navegacion = readFileSync(rutaNavegacion, 'utf8')
comprobar(
  /href:\s*'\/gramatica',\s*etiqueta:\s*'Gramática'/.test(navegacion),
  'la navegación incluye el enlace único a Gramática',
)
comprobar(
  !/href:\s*'\/numeros'/.test(navegacion),
  'la navegación ya no incluye un enlace directo a Números',
)
comprobar(
  !/href:\s*'\/alfabeto'/.test(navegacion),
  'la navegación ya no incluye un enlace directo a Alfabeto',
)

const agentes = readFileSync(rutaAgentes, 'utf8')
comprobar(agentes.includes('`/numeros`'), 'AGENTS.md registra la ruta /numeros junto a /alfabeto')

describir('Componentes de la pantalla')

const archivos = readdirSync(rutaComponentes).filter((archivo) => archivo.endsWith('.tsx'))
comprobar(archivos.length >= 5, 'la carpeta numeros trae la lista, la tarjeta y los bloques')

const conColorLiteral = archivos.filter((archivo) => {
  const contenido = readFileSync(join(rutaComponentes, archivo), 'utf8')
  return /#[0-9a-fA-F]{3,8}\b/.test(contenido)
})
comprobarIgual(conColorLiteral, [], 'los componentes usan tokens y no colores HEX')

const lista = readFileSync(join(rutaComponentes, 'lista-numeros.tsx'), 'utf8')
comprobar(lista.includes('parseAsStringLiteral(SISTEMAS_NUMEROS)'), 'el sistema vive en la URL')
comprobar(lista.includes('parseAsInteger'), 'la página vive en la URL como entero')
comprobar(lista.includes('sm:grid-cols-2'), 'la cuadrícula pasa a dos columnas desde tablet')

describir('Contrato de datos y alcanzabilidad')

comprobarIgual(NUMEROS_NATIVOS.length, TOTAL_NUMEROS, 'los nativos cubren el total anunciado')
comprobarIgual(NUMEROS_SINO.length, TOTAL_NUMEROS, 'los sino-coreanos cubren el total anunciado')
comprobarIgual(SISTEMAS_NUMEROS, ['nativo', 'sino'], 'las dos pestañas son nativo y sino')
comprobarIgual(TOTAL_PAGINAS_NUMEROS, 10, 'cada sistema tiene diez páginas de diez números')

for (const [nombre, listaNumeros] of [
  ['nativos', NUMEROS_NATIVOS],
  ['sino-coreanos', NUMEROS_SINO],
]) {
  const alcanzados = new Set()

  for (let paginaActual = 1; paginaActual <= TOTAL_PAGINAS_NUMEROS; paginaActual += 1) {
    const rango = rangoPaginaNumeros(paginaActual)
    const visibles = listaNumeros.filter(
      (numero) => numero.valor >= rango.desde && numero.valor <= rango.hasta,
    )

    for (const numero of visibles) {
      alcanzados.add(numero.valor)
    }

    const esperados = rango.hasta - rango.desde + 1
    comprobarIgual(
      visibles.length,
      esperados,
      `la página ${paginaActual} de ${nombre} muestra ${esperados} números`,
    )
  }

  comprobarIgual(alcanzados.size, TOTAL_NUMEROS, `los números ${nombre} 1 a 99 son alcanzables`)
  comprobar(
    alcanzados.has(1) && alcanzados.has(99),
    `los extremos 1 y 99 de ${nombre} son alcanzables`,
  )
}
