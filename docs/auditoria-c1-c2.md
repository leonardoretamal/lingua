# Auditoría de contenido de C1 y C2

Fecha: 2026-11-30, con una segunda tanda de cierre el 2026-12-01
Rama: `feat/auditoria-c1-c2`
Alcance: niveles C1 (TOPIK 5, línea del Instituto Rey Sejong 5A y 5B) y C2 (TOPIK 6, línea avanzada de Sejong 6A y 6B) de Lingua, más los pendientes que quedaron decididos en la auditoría de B1 y B2: dos unidades nuevas de B2, la regla de `-을 텐데` y los menores de B1 y B2. La segunda tanda cerró además las reglas que duplicaban otro nivel, los 문형 de 5B que seguían como P2, los cuatro patrones de TOPIK 6 que solo se veían en la pestaña de gramática y la prueba de nivel de B1.

Límites del alcance:

- A0, A1 y A2 no se reauditaron. De los niveles anteriores solo se leyó su lista de reglas para comprobar prerrequisitos.
- De B1 y B2 no se repitió la auditoría. Se cerraron los pendientes que `docs/auditoria-b1-b2.md` dejó abiertos y que ya tenían decisión de producto.
- No se auditó la interfaz, el audio, el modo chat, el modo llamada, el diario ni el reto semanal. Los archivos de chat y llamada solo se editaron para corregir su `orden` y las aperturas con gramática no enseñada.
- No se ejecutó el seed ni se escribió en ninguna base de datos. Los conteos son de los JSON versionados.
- La prueba final de todo el curso, de A0 a C2, sigue pendiente: esta corrida cierra los niveles y los pendientes, no la verificación integral del curso completo.

## 0. Segunda tanda de cierre (2026-12-01)

La primera tanda cerró los niveles y los pendientes que ya tenían decisión. La segunda, sobre la misma rama, cerró lo que quedaba abierto: las reglas que duplicaban otro nivel, los 문형 de 5B que estaban documentados como P2, los patrones de TOPIK 6 que se veían en `/gramatica` sin ejercicios propios, la prueba de nivel de B1, el campo `apertura` del roleplay y la regla de A0 que no tenía lección.

Cifras finales, contadas el 01/12/2026 sobre los JSON versionados con un script de inventario y confirmadas con `validar:contenido`:

| Nivel | Archivos | Lecciones | Ejercicios | Reglas | Huérfanas |
| ----- | -------- | --------- | ---------- | ------ | --------- |
| A0    | 9        | 34        | 253        | 10     | 0         |
| A1    | 35       | 62        | 378        | 27     | 0         |
| A2    | 37       | 62        | 384        | 25     | 0         |
| B1    | 37       | 63        | 414        | 26     | 0         |
| B2    | 43       | 76        | 542        | 33     | 0         |
| C1    | 37       | 73        | 582        | 33     | 0         |
| C2    | 37       | 70        | 536        | 33     | 0         |
| Total | 235      | 440       | 3.089      | 187    | 0         |

Cómo se movió cada nivel respecto del cierre de la primera tanda:

- A0 no cambia sus cifras. La lección `a0-vocales-1-basicas` pasó de la regla `vocales-hangul` a `sistema-hangul`, que era la única sin lección enlazada, y A0 queda sin huérfanas.
- B1 no cambia sus 63 lecciones ni sus 26 reglas. Suma un ejercicio en la prueba de nivel, que pasa de 8 a 9 ejercicios y de 22 a 27 ítems, y de 413 a 414 ejercicios.
- B2 suma una lección estándar de 14 ejercicios en la unidad 11, retira tres reglas que duplicaban B1 y agrega una: 35 a 33 reglas, 75 a 76 lecciones y 528 a 542 ejercicios.
- C1 suma cinco lecciones estándar de 15 ejercicios, retira `c1-concesion-neundedo` y agrega cuatro reglas de 5B: 30 a 33 reglas, 68 a 73 lecciones y 507 a 582 ejercicios. Los 33 órdenes quedan contiguos de 0 a 32.
- C2 agrega cuatro reglas con su lección y ejercicios propios para ocho patrones que solo estaban en la pestaña: 29 a 33 reglas, 66 a 70 lecciones y 473 a 536 ejercicios. Los 33 órdenes quedan contiguos de 0 a 32.

### 0.1 Reglas retiradas por duplicar otro nivel

Criterio: una fórmula vive en el nivel más bajo que la enseña. B1 y B2 comparten TOPIK 3 y 4, y C1 y C2 comparten TOPIK 5 y 6, así que repetirla más arriba solo infla la pestaña de gramática y obliga a practicar dos veces lo mismo.

| Regla retirada           | Nivel | Duplicaba                   | Lección que la usaba                  | Qué quedó en su lugar                               |
| ------------------------ | ----- | --------------------------- | ------------------------------------- | --------------------------------------------------- |
| `c1-concesion-neundedo`  | C1    | `b2-concesion-neundedo`     | `c1-economia-3-a-pesar-de-las-cifras` | `c1-concesion-eum-edo` (-음에도 불구하고, orden 18) |
| `b2-intencion-lkkahada`  | B2    | `b1-intencion-eulkkahada`   | `b2-invitaciones-1-pienso-invitar`    | `b2-llegar-a-ge-doeda` (-게 되다, orden 4)          |
| `b2-proposito-gi-wihae`  | B2    | `b1-proposito-gi-wihaeseo`  | `b2-decisiones-1-para-lograrlo`       | `b2-simultaneidad-myeonseo` (-(으)면서, orden 0)    |
| `b2-suposicion-temnikka` | B2    | `b1-compromiso-eul-tenikka` | `b2-invitaciones-2-yo-lo-preparo`     | `b2-modo-ge` (-게, orden 1)                         |

Las tres reglas de B2 son de TOPIK 3 y B1 ya las enseñaba con su propia lección. La de C1 es de TOPIK 4 y B2 ya la enseñaba. En los cuatro casos se reescribieron los ejercicios de la lección afectada para que practique la regla que la sustituye, sin cambiar el tema ni el objetivo comunicativo. Ninguna lección se perdió: B2 conserva sus 76 y C1 sus 73. La prueba de nivel de B2 quitó los tres ítems de las reglas retiradas y pasa de 43 a 40 ítems evaluables.

### 0.2 Reglas nuevas de C1

Cuatro 문형 de Sejong 5B que la sección 6 había dejado como P2 y que ahora entran con lección propia:

| Orden | Slug                           | Forma          | Lección                         | Unidad |
| ----- | ------------------------------ | -------------- | ------------------------------- | ------ |
| 2     | `c1-inclusion-gikkaji`         | -기까지 하다   | `c1-ocio-3-hasta-el-extremo`    | 1      |
| 8     | `c1-circunstancia-ganeunde`    | -는 가운데     | `c1-vivir-3-en-medio-del-ruido` | 3      |
| 11    | `c1-fama-giro-yumyeonghada`    | -기로 유명하다 | `c1-ciudad-3-famosa-por`        | 4      |
| 26    | `c1-excepcion-eumyeon-mollado` | -(으)면 몰라도 | `c1-objetos-3-solo-si-fuera`    | 9      |

Cada lección tiene 15 ejercicios con las seis fases cubiertas por los tipos existentes y una pregunta nueva en la prueba de la unidad. La prueba de nivel cambió `u11c` (que evaluaba la regla retirada) por `u1c`, `u3c`, `u4c` y `u9c`, y pasa de 36 a 39 ítems.

### 0.3 Reglas nuevas de C2 y ejercicios de los patrones

Cuatro reglas de TOPIK 6, cada una con su lección de 14 ejercicios:

| Orden | Slug                        | Forma               | Lección                                | Unidad |
| ----- | --------------------------- | ------------------- | -------------------------------------- | ------ |
| 2     | `c2-preferencia-neuni`      | -느니               | `c2-periodistico-3-antes-que-publicar` | 1      |
| 7     | `c2-concesion-eulmangjeong` | -(으)ㄹ망정         | `c2-politica-3-aunque-sea`             | 3      |
| 21    | `c2-actitud-a-medias`       | -는 둥 마는 둥      | `c2-medios-3-a-medias`                 | 8      |
| 26    | `c2-suficiencia-nawi`       | -(으)ㄹ 나위가 없다 | `c2-traduccion-3-sin-necesidad`        | 10     |

Los ocho patrones que la sección 7 había ampliado dentro de reglas existentes ya tienen ejercicios propios, repartidos en las unidades donde se enseñan: `-기 십상이다` y `-기 나름이다` en la unidad 2, `-(으)ㄹ 대로` en la 4, `-(으)련만` y 하게체 y 하오체 en la 7, `-(으)ㄴ/는 격이다` en la 10, `-조차` y `-마저` en la 11 y `-(으)ㄹ 따름이다` en la 12. Son siete ejercicios y un ítem de la prueba de nivel, que pasa de 38 a 42 ítems.

### 0.4 `-았/었더니` en B2 y la prueba de nivel de B1

`-았/었더니` entra como `b2-resultado-asseotdeoni`, orden 25, con la lección `b2-experiencias-3-resulto-que` en la unidad 11 y 14 ejercicios. Presenta una acción pasada seguida del resultado que se descubre después y no existía en ningún nivel; su lección cierra la unidad de experiencias, que antes tenía dos lecciones estándar.

La prueba de nivel de B1 sumó el bloque 6, con cinco preguntas de las unidades 1, 6, 7, 8 y 11 (`이/가 아니다`, `말고`, `-(으)ㄴ`, `-(으)면 안 되다` y `-기 때문에`). La duración pasa de 6 a 7 minutos y la prueba queda con 9 ejercicios y 27 ítems. B1 no cambia su inventario de reglas: 26.

### 0.5 El campo `apertura` del roleplay

`apertura` salió de `packages/db/seeds/roleplay.json` y de la interfaz `EscenarioRoleplay` en `packages/db/src/roleplay.ts`. El dato no se leía en runtime: la frase de apertura que usa la app vive en el `payload` del ejercicio de chat o de llamada, y `apps/web/lib/chat-leccion.ts` y `apps/web/lib/llamada-leccion.ts` la leen de ahí. Era un duplicado que había que mantener en dos lugares y que ya no coincidía con el ejercicio. El contenido de las lecciones no cambió.

### 0.6 La regla de A0 y el hangul

`sistema-hangul` era la única regla de A0 sin lección enlazada. `a0-vocales-1-basicas` ahora la enlaza en lugar de `vocales-hangul`, que sigue enseñándose en `a0-vocales-2-verticales-horizontales` y `a0-vocales-3-leer-con-vocales`. A0 queda con sus 10 reglas y sin huérfanas, y el curso completo queda con cero reglas sin uso de A0 a C2.

## 1. Alcance y método

Se revisaron los 37 archivos de `packages/db/seeds/lecciones/c1/`, los 37 de `packages/db/seeds/lecciones/c2/`, las 30 reglas de `packages/db/seeds/gramatica/c1/`, las 29 de `packages/db/seeds/gramatica/c2/` y los cursos `packages/db/seeds/cursos/coreano-c1.json` y `coreano-c2.json`. En B1 y B2 se tocaron solo los archivos de las unidades afectadas por los pendientes decididos. La segunda tanda llevó C1 a 33 reglas y C2 a 33, y sumó las cinco lecciones de C1 y las cuatro de C2 que se detallan en la sección 0.

| Nivel | Momento | Archivos | Lecciones | Ejercicios | Reglas | Reglas huérfanas          |
| ----- | ------- | -------- | --------- | ---------- | ------ | ------------------------- |
| B1    | Inicial | 37       | 63        | 407        | 26     | 0                         |
| B1    | Final   | 37       | 63        | 413        | 26     | 0                         |
| B2    | Inicial | 37       | 65        | 439        | 29     | 0                         |
| B2    | Final   | 43       | 75        | 528        | 35     | 0                         |
| C1    | Inicial | 37       | 61        | 402        | 27     | 4                         |
| C1    | Final   | 37       | 68        | 507        | 30     | 0                         |
| C2    | Inicial | 37       | 61        | 399        | 29     | 4 visibles y 1 encubierta |
| C2    | Final   | 37       | 66        | 473        | 29     | 0                         |

Los conteos iniciales salen de `git show HEAD` sobre los seeds, antes de los cambios de la rama. Los finales salen de los JSON del árbol de trabajo y coinciden con los informes de cada unidad.

Cómo se movió cada nivel:

- B1 suma 6 ejercicios y ninguna lección: 2 en la unidad 5, 2 en la unidad 9, 1 en la unidad 11 y 1 en la prueba de nivel. La unidad 4 solo sumó una pregunta dentro de su test. Sigue sin huérfanas.
- B2 suma 10 lecciones (5 por cada unidad nueva) y 89 ejercicios: 84 de las seis lecciones estándar, 2 de chat, 2 de llamada y 1 de la prueba de nivel. Suma 6 reglas y pasa de 12 a 14 unidades.
- C1 suma 7 lecciones estándar de 15 ejercicios y 105 ejercicios, retira una regla y agrega cuatro. Los órdenes de regla quedaron contiguos de 0 a 29.
- C2 suma 5 lecciones estándar de 14 ejercicios y 74 ejercicios (70 de las lecciones y 4 de la prueba de nivel), no retira ninguna regla y renumera las 29 en orden de enseñanza.

Método:

- Inventario con Node de lecciones, órdenes, tipos de ejercicio, `reglaSlug`, ejercicios por unidad y reglas sin lección enlazada, antes y después.
- Barrido de más de sesenta patrones sobre todos los valores en coreano de C1 y lectura manual de cada hallazgo en su frase, porque los patrones también capturan palabras comunes (보고서 contiene 고서, 세대 contiene 대, 다시 contiene 시).
- Comparación de fórmulas de regla entre niveles para detectar duplicados y para comprobar que ningún nivel pida algo que el anterior no haya enseñado.
- Contraste con el índice completo de Sejong 5B y con las listas de gramática de TOPIK 5 y 6.
- Verificación con `pnpm --filter @lingua/db validar:contenido -- --nivel C1`, la misma para C2 y para B1,B2, más `pnpm --filter @lingua/db typecheck` y el esquema Zod de reglas aplicado a cada archivo de gramática.

Criterio de prioridad, igual que en `docs/auditoria-b1-b2.md`:

- P0: rompe la progresión. La persona tiene que producir o leer algo que nunca se le enseñó, o el nivel no alcanza el currículo que declara.
- P1: hueco importante de nivel o de una destreza, pero la progresión no se rompe de inmediato.
- P2: mejora de cobertura, consistencia o calidad, sin bloquear el avance.

## 2. Fuentes consultadas

| Fuente                                                                       | URL                                                                                                                           | Licencia                                                                   | Estado                                                                                  | Qué aporta                                                                                                                                                                                                                                                           |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sejong Korean 5B, edición 2022 (바로 배워 바로 쓰는 세종학당 한국어 5B), PDF | https://koreancentersf.org/wp-content/uploads/2025/03/%EC%84%B8%EC%A2%85%ED%95%99%EB%8B%B9-%ED%95%9C%EA%B5%AD%EC%96%B4_5B.pdf | Obra con derechos, sin reutilización                                       | Verificada: 145 páginas con capa de texto, índice y tabla de 문형 extraídos con PyMuPDF | Confirma que las unidades 1 a 10 de C1 corresponden a las 10 unidades de 5B y fija el 문형 de cada una: 이라든가, -을뿐더러, 에 비해 -다는 장점이 있다, -기로 유명하다, -지 않고서는, -는데도 y -는 척하다, -는 데다가 y -기까지, -다가는, -는 가운데 y -으면 몰라도 |
| Sejong Korean 5A, edición 2022, PDF                                          | https://koreancentersf.org/wp-content/uploads/2024/11/%EC%84%B8%EC%A2%85%ED%95%99%EB%8B%B9-%ED%95%9C%EA%B5%AD%EC%96%B4_5A.pdf | Obra con derechos, sin reutilización                                       | Parcial: es un escaneo sin capa de texto                                                | Solo confirma que 5A existe como tomo de nivel avanzado; los temas de economía y cultura de las unidades 11 y 12 de Lingua vienen de esa línea                                                                                                                       |
| Resumen del índice de 5A (Scribd)                                            | https://www.scribd.com/document/1015262350/%EC%84%B8%EC%A2%85%ED%95%99%EB%8B%B9-%ED%95%9C%EA%B5%AD%EC%96%B4-5A-1              | Contenido de terceros, sin licencia declarada                              | Verificada como resumen, no como fuente primaria                                        | Temas de 5A: vida y trabajo, educación, hábitos y salud, música y arte, felicidad y economía, en 10 unidades                                                                                                                                                         |
| 누리 세종학당, 세종학당 한국어 5A                                            | https://nuri.iksi.or.kr/front/cms/contents/layout2/learningcyber/detail.do?menuSn=647&csCmsMastrSeq=16098                     | Oficial del NIKL, KOGL tipo 4 (atribución, sin uso comercial)              | Verificada                                                                              | Confirma 5A como tomo para aprendices avanzados dentro del currículo estándar                                                                                                                                                                                        |
| Korean Grammar Map, TOPIK 5                                                  | https://koreangrammarmap.com/topik-5/                                                                                         | Licencia no visible                                                        | Verificada                                                                              | Lista de gramática de TOPIK 5 en el orden en que la introducen los manuales: -을세라, -느니만 못하다, -을 불문하고, -ㄴ들, -을지언정, -건만, -고 보니, -다 못해, -ㄴ 이래 y otros. Sirve de alcance y secuencia, no de texto                                         |
| Korean Grammar Map, ficha de -(으)ㄴ/는데도 불구하고                         | https://koreangrammarmap.com/grammar/eun-neundedo-bulguhago/                                                                  | Licencia no visible                                                        | Verificada                                                                              | Confirma que -는데도 es la forma breve y que 불구하고 solo agrega énfasis; se usó para no duplicar -음에도 불구하고, que C1 ya enseña                                                                                                                                |
| TOPIK GUIDE, Advanced Grammar Frequency List                                 | https://www.topikguide.com/topik-advanced-grammar-frequency-list                                                              | Sin licencia indicada; el sitio lo atribuye a un trabajo académico de 2012 | Verificada                                                                              | Frecuencias de gramática avanzada en los exámenes 16 a 25: -기 나름이다, -을/를 불문하고, -(으)로 말미암아, -을 판이다 y -기 이를 데 없다                                                                                                                            |
| Korean Grammar Map, TOPIK 6                                                  | https://koreangrammarmap.com/topik-6                                                                                          | Licencia no visible                                                        | Verificada                                                                              | 40 patrones de TOPIK 6 en el orden de los manuales: -(으)ㄹ 대로, -(으)련만, -(으)ㄴ/는 격이다, -(으)로 말미암아, -(으)ㄹ망정, -고서는, -(으)ㄴ/는 바이다, -(으)ㄹ지어다 y -거늘, entre otros. Base de alcance de C2                                                 |
| Korean Grammar Map, TOPIK 4                                                  | https://koreangrammarmap.com/topik-4/                                                                                         | Licencia no visible                                                        | Verificada en la auditoría de B1 y B2                                                   | Confirma que -을 텐데, -다시피 y -는 통에 son de TOPIK 4 y no de C2                                                                                                                                                                                                  |
| Sejong Korean 6, PDF espejo                                                  | https://cdnfa.com/helloketab/560f/uploads/sejong-korean-6.pdf                                                                 | Obra con derechos, sin reutilización                                       | Parcial: el PDF no se pudo extraer como texto                                           | Confirma 623 vocablos y nivel avanzado; el índice completo de 6A y 6B no se pudo abrir                                                                                                                                                                               |
| KSIF, catálogo de materiales                                                 | https://ksif.or.kr/com/cmm/EgovContentView.do?menuNo=20102100                                                                 | Oficial, solo lectura                                                      | Verificada                                                                              | Confirma la línea 5A, 5B, 6A y 6B como nivel avanzado del currículo estándar                                                                                                                                                                                         |
| NIKL, currículo estándar internacional                                       | https://klp.korean.go.kr/kcenter/attach/download.do?attachSeq=63085                                                           | Oficial, dominio público con atribución                                    | Parcial: el buscador resume 56 ítems gramaticales del nivel 6                           | Referencia de alcance del nivel 6; el PDF no se abrió completo                                                                                                                                                                                                       |
| NIKL, 온라인가나다: por qué se escribe 유월 y 시월                           | https://www.korean.go.kr/front/mcfaq/mcfaqView.do?mcfaq_seq=6341                                                              | 공공누리, uso con atribución                                               | Verificada                                                                              | Formas estándar de meses y números usadas en las lecturas de C2                                                                                                                                                                                                      |
| julienshim/combined_korean_vocabulary_list                                   | https://github.com/julienshim/combined_korean_vocabulary_list                                                                 | MIT                                                                        | Verificada: 30 estrellas, último push 2026-08-31                                        | Une el léxico del NIKL (2003) con el de TOPIK (2015) con nivel por fila; se usó para graduar que el vocabulario nuevo sea de nivel alto y no repita A2                                                                                                               |
| Amulopapa67/open-yonsei-korean-vocabulary                                    | https://github.com/Amulopapa67/open-yonsei-korean-vocabulary                                                                  | NOASSERTION, no verificable                                                | Verificada: 279 estrellas, último push 2026-07-28                                       | Vocabulario de Yonsei 1 a 6 por lección; solo referencia de amplitud léxica                                                                                                                                                                                          |
| hyungyunlim/obsidian-korean-grammar-assistant                                | https://github.com/hyungyunlim/obsidian-korean-grammar-assistant                                                              | MIT                                                                        | Verificada y descartada: 10 estrellas, último push 2026-11-05                           | Es un corrector ortográfico para Obsidian, no un currículo                                                                                                                                                                                                           |

Fuentes que no se pudieron verificar:

- `sejonghakdang.org` sigue ocupado por contenido de apuestas. No se usó.
- `topik.go.kr` no respondió. No se pudo confirmar el listado oficial de vocabulario de TOPIK 5 y 6.
- El índice completo de 5A no se pudo extraer: el PDF no tiene capa de texto y las páginas de 누리 devuelven sobre todo el marco de la página. La comparación con 5A es parcial y así se declara en la matriz.
- El índice completo de 6A y 6B tampoco se pudo abrir. La comparación con Sejong es de línea y de temas, no de unidad cerrada.
- La licencia de reutilización del material del NIKL no se pudo confirmar más allá de su uso como referencia de alcance.

Ninguna fuente se copió al producto. La comparación fue de alcance, secuencia y formas, y el contenido se escribió desde cero. La decisión de producto vigente autoriza reutilizar contenido de repositorios con licencia MIT, Apache, BSD o CC BY-SA con atribución; el material de Sejong y TOPIK solo se usa como referencia de alcance y secuencia.

## 3. Matriz de C1 por unidad y destreza

Convenciones de `docs/auditoria-b1-b2.md`: Sí (presente y con base enseñada), Parcial (presente con límites), Usa (aparece sin haberse enseñado antes), No (ausente). Escucha cuenta escuchar-elegir y dictado; lectura cuenta lectura y leer-elegir; escritura cuenta escribir-coreano, construir-oración y completar-hueco; habla cuenta pronunciar, conversación y llamada; evaluación cuenta test-mixto y pruebas. Los números entre paréntesis son los ejercicios de esa destreza en la unidad.

| Unidad                      | Gramática                                      | Vocabulario               | Números, fechas y horas       | Dinero y contadores    | Escucha | Lectura             | Escritura | Habla  | Evaluación                                 |
| --------------------------- | ---------------------------------------------- | ------------------------- | ----------------------------- | ---------------------- | ------- | ------------------- | --------- | ------ | ------------------------------------------ |
| 1 Cambios en el ocio        | Sí (2 reglas; antes usaba -(으)며 sin enseñar) | Sí (ocio, lectura)        | No                            | No                     | Sí (4)  | Sí (4)              | Sí (6)    | Sí (4) | Sí (3)                                     |
| 2 Población y hogares       | Sí (3 reglas)                                  | Sí (demografía, hogar)    | Parcial (십 년, 두 곳, 두 개) | Parcial (한 번, 한 곳) | Sí (6)  | Sí (6)              | Sí (9)    | Sí (5) | Sí (4)                                     |
| 3 Dónde vivir               | Sí (2 reglas)                                  | Sí (vivienda, barrio)     | Parcial (삼 년)               | No                     | Sí (4)  | Sí (4)              | Sí (6)    | Sí (4) | Sí (3)                                     |
| 4 Arquitectura urbana       | Sí (2 reglas)                                  | Sí (ciudad, edificios)    | Parcial (십 년)               | No                     | Sí (4)  | Sí (4)              | Sí (6)    | Sí (4) | Sí (3)                                     |
| 5 Ritos de paso             | Sí (3 reglas)                                  | Sí (ceremonias, trámites) | Sí (십오일 오후 세 시)        | Parcial (한 번)        | Sí (6)  | Sí (6)              | Sí (9)    | Sí (5) | Sí (4)                                     |
| 6 Vida sin arrepentimientos | Sí (3 reglas)                                  | Sí (decisiones, hábitos)  | Parcial (한 가지, 두 시)      | Parcial (한 번)        | Sí (6)  | Sí (6)              | Sí (9)    | Sí (5) | Sí (4)                                     |
| 7 El ensayo coreano         | Sí (3 reglas)                                  | Sí (argumentación)        | Parcial (일 년, 두 번)        | No                     | Sí (6)  | Sí (6)              | Sí (9)    | Sí (5) | Sí (4)                                     |
| 8 Palabras que cambian      | Sí (3 reglas)                                  | Sí (lengua, generaciones) | Parcial (십 년, 1990년대)     | No                     | Sí (6)  | Sí (6)              | Sí (9)    | Sí (5) | Sí (4)                                     |
| 9 Objetos prácticos         | Sí (2 reglas)                                  | Sí (inventos, objetos)    | Parcial (무렵)                | No                     | Sí (4)  | Sí (4)              | Sí (6)    | Sí (4) | Sí (3)                                     |
| 10 Ciencia cotidiana        | Sí (2 reglas)                                  | Sí (ciencia, datos)       | Parcial (한 번)               | No                     | Sí (4)  | Sí (4)              | Sí (6)    | Sí (4) | Sí (3)                                     |
| 11 Economía y sociedad      | Sí (3 reglas)                                  | Sí (economía, trabajo)    | Sí (이 퍼센트, 삼 년)         | Sí (삼십만 원)         | Sí (6)  | Sí (6)              | Sí (9)    | Sí (5) | Sí (4)                                     |
| 12 Cultura y patrimonio     | Sí (3 reglas, una se practica dos veces)       | Sí (patrimonio, informes) | Sí (십구 세기, 백 년)         | No                     | Sí (6)  | Sí (6)              | Sí (9)    | Sí (5) | Sí (4)                                     |
| Prueba de nivel C1          | Sí (evalúa las 33 reglas del nivel)            | Parcial                   | Parcial (십 년)               | No                     | No      | Sí (1, con 4 ítems) | No        | No     | Sí (4 de test mixto y 1 de detectar error) |

Lectura de la matriz:

- Gramática: las 12 unidades tienen tres reglas propias y ninguna usa una forma de un nivel posterior. Las siete unidades ampliadas en la primera tanda y las cinco de la segunda comparten esa base de tres reglas.
- Escucha: todas las unidades tienen escuchar-elegir y dictado. La prueba de nivel no evalúa escucha, igual que en B2 (pendiente heredado).
- Lectura: todas las unidades tienen lectura larga con tres preguntas y leer-elegir.
- Escritura: todas las unidades tienen escribir-coreano, construir-oración y completar-hueco; el dictado cubre la ortografía.
- Habla: pronunciar en cada lección estándar, más conversación y llamada en cada unidad.
- Números: el nivel sigue siendo débil. Antes de esta corrida no había una sola fecha, hora ni precio con cifra en C1; el barrido solo encontró años sueltos (십 년, 삼 년, 백 년) y el 1990년대 de la unidad 8. Se agregaron 십오일 오후 세 시 en la unidad 5, 이 퍼센트 y 삼십만 원 en la unidad 11 y 십구 세기 en la unidad 12, con notas a `/numeros#fechas`, `/numeros#la-hora` y `/numeros#numeros-grandes`. Sigue en Parcial y queda como P2.
- Dinero y contadores: solo la unidad 11 tiene un precio. Los contadores aparecen de forma incidental (곳, 개, 번, 가지) y no se enseñan como contenido en C1.

Densidad de tipos al cierre: presentacion 108, test-mixto 52, escuchar-elegir 37, detectar-error 37, lectura 37, leer-elegir 36, emparejar 36, completar-hueco 36, escribir-coreano 36, construir-oracion 36, pronunciar 36, ordenar-palabras 36, dictado 35, conversacion 12 y llamada 12. Los 15 tipos permitidos están en uso.

## 4. Matriz de C2 por unidad y destreza

| Unidad                          | Gramática                                      | Vocabulario                   | Números, fechas y horas                 | Dinero y contadores                       | Escucha | Lectura | Escritura                  | Habla  | Evaluación               |
| ------------------------------- | ---------------------------------------------- | ----------------------------- | --------------------------------------- | ----------------------------------------- | ------- | ------- | -------------------------- | ------ | ------------------------ |
| 1 Registro periodístico         | Sí (cambio de registro, evidencial)            | Sí (prensa, fuentes)          | Parcial (절반, 두 달, 작년, 다음 달)    | No                                        | Sí (2)  | Sí (2)  | Sí (4)                     | Sí (2) | Sí (2)                   |
| 2 Ciencia, tecnología y ética   | Sí (마련이다, 지경이다, 대로)                  | Sí (sesgo, automatización)    | Sí (삼백 개, 다섯 시간, 십 분)          | No                                        | Sí (2)  | Sí (2)  | Sí (4)                     | Sí (2) | Sí (2)                   |
| 3 Política y sociedad           | Sí (pasiva impersonal, matizar)                | Sí (norma, evidencia)         | Sí (열한 시, 두 배, 600명, porcentajes) | Parcial (예산, solo léxico)               | Sí (2)  | Sí (2)  | Sí (4)                     | Sí (2) | Sí (2)                   |
| 4 Literatura y estilo           | Sí (리라, 도치, estilo literario)              | Sí (화자, 문체, 시점)         | Parcial (십 년, 열두 살, 한 달)         | No                                        | Sí (2)  | Sí (2)  | Sí (4)                     | Sí (2) | Sí (2)                   |
| 5 Idiomas y expresiones         | Sí (사자성어, 속담)                            | Sí (refranes y modismos)      | Parcial (세 잔, 한 달, 1년)             | Parcial (값, 돈, solo léxico)             | Sí (2)  | Sí (2)  | Sí (4)                     | Sí (2) | Sí (2)                   |
| 6 Discurso académico            | Sí (subordinación, sinónimos, cadena temática) | Sí (tesis, evidencia)         | Sí (600명, 6개월)                       | Parcial (비용, 예산)                      | Sí (2)  | Sí (2)  | Sí (4)                     | Sí (2) | Sí (2)                   |
| 7 Registro formal y honoríficos | Sí (옵-, traducción, 하여, 하게 y 하오)        | Sí (cortesía, niveles)        | Parcial (세 번, 6개월, 삼십 년)         | No                                        | Sí (2)  | Sí (2)  | Sí (4)                     | Sí (2) | Sí (2)                   |
| 8 Medios y comunicación         | Sí (ironía, homófonos)                         | Sí (결재 y 결제, 보증 y 보상) | Parcial (하루)                          | Parcial (보상, 결제, solo léxico)         | Sí (2)  | Sí (2)  | Sí (4)                     | Sí (2) | Sí (2)                   |
| 9 Historia y tradición          | Sí (clásico, 한문)                             | Sí (옛글, 주석)               | No                                      | No                                        | Sí (2)  | Sí (2)  | Sí (4)                     | Sí (2) | Sí (2)                   |
| 10 Traducción y registro        | Sí (negociación, 셈이다, 격이다)               | Sí (contrato, matiz)          | Sí (15%, 8%, 세 시간)                   | Parcial (원가, 운송비, sin cifras en won) | Sí (2)  | Sí (2)  | Sí (4)                     | Sí (2) | Sí (2)                   |
| 11 Ironía y matices             | Sí (énfasis, 척하다, 고 말다)                  | Sí (ironía, pretexto)         | Parcial (하루, 한 번)                   | No                                        | Sí (2)  | Sí (2)  | Sí (4)                     | Sí (2) | Sí (2)                   |
| 12 Cultura profunda             | Sí (actos de habla, 뿐이다, ceremonial)        | Sí (valores, ceremonia)       | Parcial (세 가지, 1년, 세 배)           | No                                        | Sí (2)  | Sí (2)  | Sí (4)                     | Sí (2) | Sí (2)                   |
| Prueba de nivel C2              | Sí (33 reglas en esta convocatoria)            | Sí                            | Parcial (6개월, 세 시간)                | No                                        | Sí (1)  | Sí (1)  | Sí (10 ítems de escritura) | Sí (1) | Sí (4 bloques, 42 ítems) |

Lectura de la matriz:

- Las 12 unidades tienen las cinco destrezas y una evaluación propia. Ninguna queda en No salvo dinero, que C2 no declara como objetivo y solo aparece como léxico.
- Los números, las horas y los contadores están presentes en 8 de 12 unidades. Las fechas completas no se practican en C2: se enseñaron en A2 y B2 y aquí solo se reciclan como 지난해, 다음 달 o 6개월.
- El dinero no tiene precios explícitos en C2. No es un hueco de nivel, porque TOPIK 6 no agrega gramática de dinero, pero deja la destreza sin refuerzo.

## 5. Unidades nuevas de B2 y la regla de `-을 텐데`

La auditoría de B1 y B2 dejó abiertos los temas de consumo y de medio ambiente, la regla de `-을 텐데` y varios menores. Todos tenían decisión de producto, así que se cerraron en esta corrida solo dentro de los seeds de B1 y B2.

Decisiones aplicadas:

1. "Consumo y compras" es la unidad 9 y "Sociedad y medio ambiente" es la unidad 10. Las antiguas unidades 9 a 12 pasaron a 11 a 14, los títulos se alinearon con su `orden` y la prueba de nivel conserva el orden final.
2. El alcance de la unidad 9 es consumo adulto y reclamaciones: comparar precios, cambios, garantías, reembolsos y presupuesto. No repite la unidad 6 de B1 "Compras y objetos", que trabaja ropa, objetos y exclusión con `말고`.
3. Las reglas nuevas se eligieron entre gramática de TOPIK 4 que no existía en ningún nivel. No se crearon `-는 반면(에)`, `-(으)ㄹ수록` ni `-에 따르면` porque C1 ya las tiene (`c1-contraste-banmyeon`, `c1-cuanto-mas-lsurok`, `c1-segun-ddamyeon`), ni `-기 마련이다`, que vive en C2 (`c2-inevitabilidad-maryeon`).
4. `-(으)ㄹ 텐데` quedó en la tercera lección de la unidad 9, donde su uso es natural: suposición sobre el precio, el envase o la talla, seguida de un consejo.
5. `께서` no tiene unidad propia de honoríficos en B2; se enseña en la unidad 10 porque el tema de vecinos y personas mayores lo usa de forma natural, y delimita su alcance frente a la regla de A1 que cubre `-시-`.
6. No hay prueba por unidad en las unidades nuevas: la evaluación de cada nivel vive solo en la prueba de nivel del curso.

Unidad 9, "Consumo y compras" (`consumo-y-compras`), línea Sejong 4A y 4B, TOPIK 4:

| Orden | Lección                            | Tipo     | Regla                       | Ejercicios |
| ----- | ---------------------------------- | -------- | --------------------------- | ---------- |
| 1     | `b2-consumo-1-comparar-precios`    | estándar | `b2-comparacion-e-bihaeseo` | 14         |
| 2     | `b2-consumo-2-cambios-y-garantias` | estándar | `b2-concesion-neundedo`     | 14         |
| 3     | `b2-consumo-3-presupuesto`         | estándar | `b2-suposicion-eul-tende`   | 14         |
| 4     | `consumo-y-compras-chat`           | chat     | sin regla                   | 1          |
| 5     | `consumo-y-compras-llamada`        | llamada  | sin regla                   | 1          |

Unidad 10, "Sociedad y medio ambiente" (`sociedad-y-medio-ambiente`), línea Sejong 4B, TOPIK 4:

| Orden | Lección                             | Tipo     | Regla                          | Ejercicios |
| ----- | ----------------------------------- | -------- | ------------------------------ | ---------- |
| 1     | `b2-sociedad-1-reciclar`            | estándar | `b2-tendencia-pyeonida`        | 14         |
| 2     | `b2-sociedad-2-problemas`           | estándar | `b2-pregunta-indirecta-neunji` | 14         |
| 3     | `b2-sociedad-3-vecinos`             | estándar | `b2-honorifico-kkeseo`         | 14         |
| 4     | `sociedad-y-medio-ambiente-chat`    | chat     | sin regla                      | 1          |
| 5     | `sociedad-y-medio-ambiente-llamada` | llamada  | sin regla                      | 1          |

Reglas nuevas de B2, con su orden final:

| Orden | Slug                           | Nombre                                       | Lección que la enseña              |
| ----- | ------------------------------ | -------------------------------------------- | ---------------------------------- |
| 20    | `b2-comparacion-e-bihaeseo`    | Comparar con una referencia: -에 비해서      | `b2-consumo-1-comparar-precios`    |
| 21    | `b2-concesion-neundedo`        | Aunque, a pesar de: -는데도                  | `b2-consumo-2-cambios-y-garantias` |
| 22    | `b2-suposicion-eul-tende`      | Suposición con matiz: -(으)ㄹ 텐데           | `b2-consumo-3-presupuesto`         |
| 23    | `b2-tendencia-pyeonida`        | Tendencia: -는 편이다                        | `b2-sociedad-1-reciclar`           |
| 24    | `b2-pregunta-indirecta-neunji` | Pregunta indirecta: -는지                    | `b2-sociedad-2-problemas`          |
| 25    | `b2-honorifico-kkeseo`         | Sujeto y destinatario honoríficos: 께서 y 께 | `b2-sociedad-3-vecinos`            |

Las reglas 0 a 19 y 26 a 34 son las que ya existían. En la primera tanda las 35 quedaron con `orden` contiguo de 0 a 34 y con el prefijo numérico del archivo igual a su `orden`. Tras la segunda tanda quedan 33 reglas con `orden` de 0 a 32, porque salieron las tres que duplicaban B1 (sección 0.1).

La regla de `-을 텐데` cierra el pendiente B2-P1-9: ya no queda como forma sin regla en ningún nivel. Se eligió la unidad 9 porque el matiz de suposición más consejo encaja con presupuesto, talla y envase, y porque la unidad 10 puede reutilizarla como repaso. La prueba de nivel B2 sumó un sexto bloque de 6 preguntas con las reglas nuevas, entre ellas `-을 텐데`, y queda con 7 ejercicios y 43 ítems evaluables.

Progresión comprobada en las unidades nuevas: en la unidad 9 no aparecen `-는 편이다`, `-는지` ni `께서` antes de su lección; `-는데도` solo desde la lección 2 y `-(으)ㄹ 텐데` solo desde la 3. En la unidad 10, `-는지` aparece desde la lección 2 y `께서` desde la 3. No se usaron `-는 반면`, `-(으)ㄹ수록`, `-기 마련이다`, `-고 나서`, `-다면서`, `-기는커녕` ni `-ㄹ 만큼`.

Menores de B1 y B2 que se cerraron:

| Pendiente                                   | Dónde quedó                                                                                                                                                                                     |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contadores de duración (시간, 개월, 년, 주) | `b1/unidad-5-planes-de-vacaciones.json`, lección `b1-vacaciones-1-durante-cuanto`: presentación con 두 시간 e 일주일, completar-hueco con 삼 개월 y nota con los cuatro contadores y su sistema |
| Contador `그루` (árboles)                   | `b1/unidad-11-casa-y-suenos.json`, lección `b1-casa-1-como-quisiera`: presentación con 한 그루 y pregunta de lectura nueva                                                                      |
| Ordinales 첫째, 둘째, 셋째                  | `b1/unidad-9-habitos-y-salud.json`, lección `b1-habitos-1-todos-los-dias`: presentación, completar-hueco y nota                                                                                 |
| `-기는`                                     | `b1/unidad-4-tareas-de-casa.json`: pregunta de test sobre el matiz de contraste; la variante ya estaba en `b1-dificultad-gi`                                                                    |
| `께서`                                      | Regla `b2-honorifico-kkeseo` y lección `b2-sociedad-3-vecinos`                                                                                                                                  |
| Renumeración de las reglas de B2            | 35 reglas con `orden` de 0 a 34 y archivo alineado en la primera tanda; 33 de 0 a 32 tras retirar los tres duplicados                                                                           |

## 6. Huecos priorizados de C1

### P0, progresión rota

| ID       | Hueco                                                                                                    | Evidencia                                                                                                                                                                                              | Corrección aplicada                                                                                                         |
| -------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| C1-P0-1  | Cuatro reglas huérfanas: existían en `gramatica/c1` sin ninguna lección que las enlazara                 | `gramatica/c1/11-formal-neun-ba.json`, `21-habito-gon-hada.json`, `26-conector-myeo.json`, `27-comparacion-mankeum.json`                                                                               | Tres se enseñan con lección nueva y `c1-conector-myeo` se retira por duplicar `c1-registro-formal`                          |
| C1-P0-2  | `-(으)며` se usaba en la unidad 1 y se enseña en la unidad 12                                            | `unidad-1-cambios-en-el-ocio.json:467`, `:493` y `:503`                                                                                                                                                | Sustituido por `-면서` (A2) en la lectura, la explicación, el audio y la romanización                                       |
| C1-P0-3  | `-더니` en la lectura de la unidad 9; no se enseña en A0 a C1                                            | `unidad-9-objetos-practicos.json:467`                                                                                                                                                                  | Sustituido por `-는데` (B2): 도착했는데 사람들이 천천히 돌아가고 있었습니다                                                 |
| C1-P0-4  | `-자` en la lectura de la unidad 10; pertenece a C2                                                      | `unidad-10-ciencia-cotidiana.json:463`                                                                                                                                                                 | Sustituido por `-고 보니` (B2): 자료를 정리하고 보니 다른 사실이 보였습니다                                                 |
| C1-P0-5  | `N뿐` en la lectura de la unidad 2; no se enseña en A0 a C1                                              | `unidad-2-poblacion-y-hogares.json:467` (방이 하나뿐이어서) y `:495` (선택지가 하나뿐인 것처럼)                                                                                                        | Sustituido por 방이 하나여서 y 고를 것이 없어 보여도                                                                        |
| C1-P0-6  | `-던`, modificador de recuerdo, en cuatro unidades; no existe como regla en ningún nivel                 | `unidad-2-poblacion-y-hogares.json:172` (일하던), `unidad-4-arquitectura-urbana.json:172` (살던), `unidad-8-palabras-que-cambian.json:181` (있던) y `unidad-12-cultura-y-patrimonio.json:181` (오가던) | Sustituido por formas enseñadas: 일하는, 오래 산, 있는 y 오가는                                                             |
| C1-P0-7  | `-는지`, interrogativa indirecta, en cuatro unidades; no se enseña en ningún nivel                       | `unidad-4-arquitectura-urbana.json:467`, `unidad-8-palabras-que-cambian.json:181` y `:772`, `unidad-11-economia-y-sociedad.json:172` y `unidad-12-cultura-y-patrimonio.json:181`                       | Sustituido por paráfrasis: 이익을 얻는 사람과 상처를 받는 사람, 생겨난 이유, 상황에 맞게 쓰는 일, 생활 변화도 y 만들어진 때 |
| C1-P0-8  | `-(으)ㄹ까 봐` en la llamada de la unidad 5, cuando se enseña en la unidad 6                             | `unidad-5-ritos-de-paso-llamada.json:22`                                                                                                                                                               | Sustituido por `-ㄹ 것 같아서` (A2): 실수할 것 같아서 너무 떨려                                                             |
| C1-P0-9  | `-려니까` y `-(으)ㄹ래` en dos aperturas; no se enseñan en ningún nivel                                  | `unidad-6-vida-sin-arrepentimientos-llamada.json:22` y `unidad-9-objetos-practicos-llamada.json:22`                                                                                                    | Sustituidos por `-려고 하니까` (A2 y A1) y `-ㄹ까` (A1)                                                                     |
| C1-P0-10 | Tres de las huérfanas tenían usos reales sin enseñarse: `-는 만큼` en las lecturas de las unidades 5 y 6 | `unidad-5-ritos-de-paso.json` (오늘만큼은) y `unidad-6-vida-sin-arrepentimientos.json` (미룬 시간만큼)                                                                                                 | Se enseñó `-는 만큼` en la unidad 2, antes de los dos usos                                                                  |

### P1, huecos de nivel

| ID      | Hueco                                                                                                                                                   | Evidencia                                               | Corrección aplicada                                                                                                                                                                                                                                              |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1-P1-1 | Las unidades 1 a 10 siguen los temas de Sejong 5B, pero el nivel no enseñaba ninguno de sus 문형 objetivo                                               | Índice de 5B frente a `packages/db/seeds/gramatica/c1/` | Se integraron cuatro: `-는데도` en la unidad 11, `-다가는` en la 8, `-는 데다가` en la 7 y `-지 않고서는` en la 5. En la segunda tanda `-는데도` se retiró por duplicar B2 y entraron `-기까지`, `-는 가운데`, `-기로 유명하다` y `-(으)면 몰라도` (sección 0.2) |
| C1-P1-2 | Cada unidad tenía 2 lecciones estándar y 5 en total, y el rango de 6 a 8 de `docs/producto/contenido.md` es una referencia de planificación, no un tope | Inventario inicial por unidad                           | Siete unidades pasan a 6 lecciones (2, 5, 6, 7, 8, 11 y 12) porque la lección extra cubre formas de Sejong 5B y práctica real, no por el conteo. Las cinco restantes siguen en 5, igual que el promedio real de B1 y B2                                          |
| C1-P1-3 | La prueba de nivel no evaluaba ninguna de las reglas nuevas                                                                                             | `unidad-13-prueba-nivel-c1.json`                        | Se agregaron 7 ítems: u2c, u5c, u6c, u7c, u8c, u11c y u12c. La prueba queda con 6 ejercicios y 36 ítems evaluables                                                                                                                                               |
| C1-P1-4 | `-는 만큼` se usaba en dos lecturas antes de existir como contenido enseñado                                                                            | Ver C1-P0-10                                            | Resuelto con la lección de la unidad 2                                                                                                                                                                                                                           |
| C1-P1-5 | La prueba de nivel cubría 23 de las 27 reglas y repetía `c1-registro-formal` en dos ítems                                                               | `unidad-13-prueba-nivel-c1.json`                        | Se amplió con las cuatro reglas nuevas y las tres huérfanas enseñadas. Queda con 6 ejercicios y las reglas evaluadas en una sola convocatoria; tras la segunda tanda son 39 ítems y 33 reglas                                                                    |

### P2, integrados en esta corrida

| ID      | Hueco                                                                                                    | Evidencia                                | Corrección aplicada                                                                           |
| ------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------- |
| C1-P2-1 | La unidad 12 tenía dos lecciones que practicaban la misma regla y la segunda no enlazaba contenido nuevo | `unidad-12-cultura-y-patrimonio.json`    | Se agregó `-는 바` como tercera lección, que aporta una regla propia del registro de informes |
| C1-P2-2 | Cero fechas, horas y precios con cifra en todo el nivel                                                  | Barrido de numerales en los 37 archivos  | Tres frases con fecha, hora, porcentaje y precio, con notas a `/numeros`                      |
| C1-P2-3 | La nota de la unidad 8 recomendaba dos formas que el curso no enseña (`-다고 하더라` y `-래요`)          | `unidad-8-palabras-que-cambian.json:181` | La nota pasó a `-다고 했어요` y `-대요`, que se apoyan en `b1-estilo-indirecto`               |

### P2, documentados y no integrados

| Pendiente                                                                | Motivo                                                                       | Propuesta                                                                  |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `-는 척하다`, 문형 de 5B unidad 6                                        | Ya existe en C2 como `c2-pretexto-cheok`; moverlo rompería C2                | Dejarlo en C2 y usarlo como repaso en C1 cuando se revise el nivel         |
| `-을뿐더러` (5B unidad 2)                                                | Duplica `b2-no-solo-ppunman-anira` (-을 뿐만 아니라), ya enseñado            | No duplicar: tratar la variante como repaso dentro de B2                   |
| `이라든가` (5B unidad 1)                                                 | Es una enumeración abierta, cercana a vocabulario y a `-든지`, ya enseñado   | Nota de uso en la lección de `-든지` de la unidad 11                       |
| `-기로 유명하다` (5B unidad 4) y 에 비해 -다는 장점이 있다 (5B unidad 3) | Son composiciones de formas ya enseñadas (`-기로 하다`, `-다는`, `-는 반면`) | Enseñarlas como composición en una lección de la unidad 4, sin regla nueva |
| `-는 가운데` (5B unidad 9) y `-으면 몰라도` (5B unidad 10)               | Requieren lección propia y no hay hueco de progresión que los exija          | Agregar en una corrida de ampliación de C1                                 |
| `-기까지` (5B unidad 7)                                                  | Aparece junto a `-는 데다가` en el mismo 문형 de 5B                          | Incluir en la lección de `-는 데다가` cuando se amplíe                     |
| `-던` y `-는지` como contenido                                           | Son anteriores a C1; el hueco real está en B1 o B2                           | Enseñarlos en B2 y reintroducir los usos originales en C1                  |
| `-기만 하다` y `해내다` de la unidad 5                                   | Composiciones léxicas o de formas ya vistas                                  | Documentar como vocabulario; no requieren regla                            |
| `N뿐만 아니라` de la unidad 3                                            | Variante nominal de `-을 뿐만 아니라`, que es de B2                          | Aceptado como composición tras la corrección aplicada                      |
| La prueba de nivel no evalúa escucha ni habla                            | Mismo pendiente que B2-P2-5; el contrato actual de la prueba es escrito      | Añadir un ítem oral o declarar la prueba como escrita                      |
| Las unidades 11 y 12 son propias de Lingua, no de 5B                     | 5B tiene 10 unidades; economía y cultura vienen de la línea de 5A            | Mantenerlas y declararlo en la descripción del curso                       |

## 7. Huecos priorizados de C2

### P0

| ID      | Hueco                                                                                                                       | Evidencia                                                                                                                                                               | Corrección aplicada                                                                                                                                                                              |
| ------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| C2-P0-1 | `c2-terminar-go-malda` se evaluaba en la prueba de nivel sin una lección que la enseñara. Era una huérfana encubierta       | `gramatica/c2/28-terminar-go-malda.json:2`; `lecciones/c2/unidad-13-prueba-nivel-c2.json:13` y pregunta `b2q8`                                                          | Lección nueva `c2-matices-3-termino-pasando` en la unidad 11, orden 3, 14 ejercicios                                                                                                             |
| C2-P0-2 | Cuatro reglas sin lección: `c2-literario-hayeo`, `c2-referencia-tematica`, `c2-estilo-literario` y `c2-discurso-ceremonial` | `gramatica/c2/01-literario-hayeo.json`, `07-referencia-tematica.json`, `14-estilo-literario.json` y `16-discurso-ceremonial.json`, ninguna con `reglaSlug` en lecciones | Cuatro lecciones nuevas: `c2-honorificos-3-haye` en la unidad 7, `c2-academico-3-hilo-tematico` en la 6, `c2-literatura-3-voz-sostenida` en la 4 y `c2-cultura-3-palabras-de-ceremonia` en la 12 |
| C2-P0-3 | La prueba de nivel preguntaba por una lectura de la unidad 3 que no incluía, y no tenía lectura, escucha ni habla propias   | `unidad-13-prueba-nivel-c2.json:83` en HEAD, pregunta `b1q8` sobre la lectura del patinete                                                                              | Se reemplazó `b1q8` por un ítem autocontenido de matizar; se agregaron lectura con texto propio, escucha y pronunciación                                                                         |

### P1

| ID       | Hueco                                                                                                                                                | Evidencia                                                                                                                                               | Corrección aplicada                                                                                                                                                                                                                            |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C2-P1-1  | `-(으)ㄹ 뿐이다` se usaba en la lectura de la unidad 1 antes de enseñarse en la unidad 12                                                            | `unidad-1-registro-periodistico.json:489` en HEAD: 부동산 중개인일 뿐이라고                                                                             | Sustituido por 부동산 중개인이라고, sin cambiar el sentido                                                                                                                                                                                     |
| C2-P1-2  | `-자마자` se usaba en la lectura de la unidad 2 y no se enseña en ningún nivel                                                                       | `unidad-2-ciencia-tecnologia-etica.json:495` en HEAD: 눈을 뜨자마자                                                                                     | Sustituido por 눈을 뜨고 바로                                                                                                                                                                                                                  |
| C2-P1-3  | `-는데도` se usaba en la lectura de la unidad 12 y no se enseñaba en ningún nivel                                                                    | `unidad-12-cultura-profunda.json:200` en HEAD: 같은 내용인데도                                                                                          | Sustituido por 같은 내용이지만                                                                                                                                                                                                                 |
| C2-P1-4  | `대신(에)` se usaba en seis lugares de las unidades 1, 8, 9, 10 y 12 y no tiene regla en A0 a C1                                                     | Lecturas de `c2-periodistico-1-registro`, `c2-medios-2-homofonos`, `c2-historia-1-clasico`, `c2-traduccion-1-negociar` y `c2-cultura-1-pedir-con-tacto` | Sustituido por nexos ya enseñados: oración coordinada, 먼저, 그러나, 그리고 y 늘                                                                                                                                                               |
| C2-P1-5  | `-(으)ㄹ 겨를이 없다` se usaba en la lectura de la unidad 2 y no se enseña                                                                           | `unidad-2-ciencia-tecnologia-etica.json:495` en HEAD: 커피를 마실 겨를도 없이                                                                           | Sustituido por 커피를 마실 시간도 없이                                                                                                                                                                                                         |
| C2-P1-6  | `-잖아요` aparecía en el diálogo citado de la lectura de la unidad 5 y no se enseña                                                                  | `unidad-5-idiomas-y-expresiones.json:499` en HEAD: 고치면 되잖아요                                                                                      | Sustituido por 고치면 되지요                                                                                                                                                                                                                   |
| C2-P1-7  | El `orden` de las 29 reglas no seguía el orden de enseñanza: la unidad 1 enseñaba las reglas con orden 11 y 2, y la unidad 9 empezaba con la regla 0 | `gramatica/c2/` completo                                                                                                                                | Renumeradas de 0 a 28 en orden de unidad y de lección, sin huecos                                                                                                                                                                              |
| C2-P1-8  | Las unidades 4, 6, 7, 11 y 12 tenían una regla propia sin lección, y la 11 además tenía la regla de la prueba sin enseñanza                          | Ver C2-P0-1 y C2-P0-2                                                                                                                                   | Cinco lecciones nuevas y renumeración de chat (4), llamada (5) y prueba (6) en esas unidades                                                                                                                                                   |
| C2-P1-9  | Cobertura parcial de TOPIK 6: faltaban patrones del nivel que no estaban en ninguna regla                                                            | Lista de TOPIK 6 y cruce con `gramatica/a0` a `c1`                                                                                                      | Se integraron 8 patrones en reglas existentes: -조차 y -마저 en la regla 08, -기 십상이다 y -기 나름이다 en la 25, -(으)ㄹ 따름이다 en la 27, -(으)ㄴ/는 격이다 en la 23, -(으)ㄹ 대로 en la 03, -(으)련만 en la 04 y 하게체 y 하오체 en la 13 |
| C2-P1-10 | La prueba de nivel no cubría todas las reglas ni las cuatro destrezas                                                                                | `unidad-13-prueba-nivel-c2.json` en HEAD                                                                                                                | Quedó con 7 ejercicios: lectura propia, escucha, cuatro bloques escritos y pronunciación. Tras la segunda tanda son 42 ítems y las 33 reglas                                                                                                   |

### P2

| ID      | Hueco                                                                                                                                                                                                                                                                       | Evidencia                                               | Propuesta                                                                                                                                                                       |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C2-P2-1 | Los nombres de archivo de `gramatica/c2` no coinciden con el `orden` nuevo: por ejemplo, `11-cambio-registro.json` tiene orden 0                                                                                                                                            | `gramatica/c2/11-cambio-registro.json:6`                | Renombrar los 33 archivos en una tarea aparte, sin cambiar slugs ni contenido                                                                                                   |
| C2-P2-2 | Hay léxico que aparece antes de la unidad que lo presenta como regla: 정작 en las unidades 1 y 5 (regla en la 11), 유보 y 접점 en la unidad 3 (regla en la 10) y 여지 en la unidad 3                                                                                        | Lecturas de las unidades 1, 3, 5 y 10                   | Es vocabulario, no gramática; se deja como input rico y se revisa al reescribir esas unidades                                                                                   |
| C2-P2-3 | Tres unidades siguen con 5 lecciones (2 estándar, chat, llamada y prueba); el rango de 6 a 8 de `docs/producto/contenido.md` es una referencia de planificación y no un tope, así que no hay nada roto: ciencia y tecnología, idiomas y expresiones, e historia y tradición | `cursos/coreano-c2.json`                                | Agregar una tercera lección estándar solo cuando cubra formas o práctica que falten, nunca para alcanzar un conteo                                                              |
| C2-P2-4 | Los ocho patrones que solo se veían en la pestaña (조차 y 마저, 십상, 나름, 따름, 격, 대로, 련만, 하게 y 하오) ya tienen ejercicios propios desde el 01/12/2026, repartidos en las unidades 2, 4, 7, 10, 11 y 12                                                            | Reglas 03, 04, 08, 13, 23, 25 y 27                      | Cerrado en la segunda tanda                                                                                                                                                     |
| C2-P2-5 | Falta cobertura de varios patrones de TOPIK 6: -을지언정, -기로서니, -기 무섭게, -을/를 불사하고, -에 즈음하여, -을 요량이다, -는 터이다, -을 법도 하다, -기에 다름 아니다, -(으)ㅁ을 금치 못하다, -을/를 뒤로하고 y -을 것도 없이                                          | `koreangrammarmap.com/topik-6` frente a `gramatica/c2/` | Tres lecciones futuras: concesión y límite, causa y consecuencia formal, y niveles de habla y registro solemne. `-을망정`, `-느니`, `-나위 없다` y `-는 둥 마는 둥` ya entraron |
| C2-P2-6 | C2 no tiene `ordenar-palabras` y usa 14 de los 15 tipos permitidos                                                                                                                                                                                                          | Los 22 archivos de lecciones estándar                   | Agregar ordenar-palabras en la próxima lección nueva de cada unidad                                                                                                             |
| C2-P2-7 | C2 no practica fechas completas ni precios con cifras; solo recicla 6개월, 지난해 y 다음 달                                                                                                                                                                                 | Matriz de la sección 4                                  | No es hueco de TOPIK 6; si se quiere reforzar, una nota a `/numeros#fechas` y un ejercicio de reserva                                                                           |
| C2-P2-8 | Las romanizaciones nuevas no se revisaron con un hablante nativo ni con un diccionario palabra por palabra                                                                                                                                                                  | Lecciones nuevas y reglas ampliadas                     | Revisión de pronunciación en una tarea de audio                                                                                                                                 |
| C2-P2-9 | No se verificó en navegador: la pestaña de gramática, el orden nuevo y las lecciones nuevas quedan para el probador                                                                                                                                                         | Esta unidad es de contenido y no abrió la app           | Verificación visual y de audio en la siguiente ronda                                                                                                                            |

## 8. Decisiones sobre las reglas huérfanas

Criterio de B1: si la regla es propia del nivel, se enseña con una lección que la enlace; si duplica una regla de un nivel anterior o del mismo nivel, se retira.

C1:

| Regla                               | Decisión  | Motivo                                                                                                                                                                 |
| ----------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `c1-formal-neun-ba` (-는 바)        | Se enseña | Nominalización formal de informes y discursos que no existe en otro nivel. Lección `c1-cultura-3-segun-lo-investigado`, unidad 12, orden 29                            |
| `c1-habito-gon-hada` (-곤 하다)     | Se enseña | Hábito repetido en pasado, sin regla equivalente en A0 a B2. Lección `c1-vida-3-lo-que-solia-hacer`, unidad 6, orden 14                                                |
| `c1-comparacion-mankeum` (-는 만큼) | Se enseña | Proporción y correspondencia; no existe en otro nivel y ya se usaba en dos lecturas. Lección `c1-poblacion-3-en-la-medida`, unidad 2, orden 4                          |
| `c1-conector-myeo` (-(으)며)        | Se retira | Su fórmula ya está dentro de `c1-registro-formal`, que se enseña en la unidad 12, y C2 la amplía en `c2-subordinacion-encadenada`. Duplicaba una regla del mismo nivel |

C2:

| Regla                    | Decisión                | Motivo                                                                                                                                               | Lección que la enlaza                                    |
| ------------------------ | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `c2-literario-hayeo`     | Se conserva y se enseña | Registro escrito con 하여, 의하여, 위하여 y 하였다, propio de documentos legales y académicos de C2. C1 enseña registro formal, pero no estas formas | `c2-honorificos-3-haye`, unidad 7, orden 3               |
| `c2-referencia-tematica` | Se conserva y se enseña | Cadena temática con 은 y 는 y conectores en prosa argumentativa extensa. No es una partícula nueva ni duplica `c1-formal-neun-ba`                    | `c2-academico-3-hilo-tematico`, unidad 6, orden 3        |
| `c2-estilo-literario`    | Se conserva y se enseña | Tiempo y persona narrativa, punto de vista y coherencia de 문체. La unidad 4 solo tenía 리라 y 도치                                                  | `c2-literatura-3-voz-sostenida`, unidad 4, orden 3       |
| `c2-discurso-ceremonial` | Se conserva y se enseña | Géneros 축사, 송사 y 추모사 con fórmulas fijas. No existe nada equivalente en C1                                                                     | `c2-cultura-3-palabras-de-ceremonia`, unidad 12, orden 3 |
| `c2-terminar-go-malda`   | Se conserva y se enseña | Es TOPIK 6 y la prueba de nivel ya la evaluaba. Solo estaba enlazada a la prueba, no a una lección                                                   | `c2-matices-3-termino-pasando`, unidad 11, orden 3       |

Consecuencia: C1 y C2 quedan sin reglas sin uso. En C1 los 30 órdenes quedaron contiguos de 0 a 29 y en C2 de 0 a 28, ambos en orden de enseñanza. Al cerrar, el cruce de `reglaSlug` contra los archivos de `gramatica` devuelve cero huérfanas en B1, B2, C1 y C2.

Segunda tanda: el mismo criterio se aplicó a las reglas que duplicaban otro nivel. `c1-concesion-neundedo` se retiró porque `b2-concesion-neundedo` ya la enseñaba en B2, que es su nivel por TOPIK 4, y `b2-intencion-lkkahada`, `b2-proposito-gi-wihae` y `b2-suposicion-temnikka` se retiraron porque B1 ya enseña `-(으)ㄹ까 하다`, `-기 위해서` y `-(으)ㄹ 테니까`. El detalle de las sustituciones está en la sección 0.1. Con eso, C1 queda con 33 reglas y órdenes contiguos de 0 a 32, y B2 con 33 y órdenes de 0 a 32; C2 sumó cuatro reglas y también queda de 0 a 32. El cruce vuelve a dar cero huérfanas en los siete niveles.

## 9. Cadena de prerrequisitos

C1:

- Después de las sustituciones, C1 no usa ninguna forma de un nivel posterior ni una forma que no se haya enseñado antes. Las nueve correcciones de la sección 6 son la prueba: `-(으)며`, `-더니`, `-자`, `N뿐`, `-던`, `-는지`, `-(으)ㄹ까 봐`, `-려니까` y `-(으)ㄹ래` salieron de las lecturas, las explicaciones y las aperturas, y en su lugar quedaron formas de A2, B1 o B2.
- La regla de `-는 만큼` se adelantó a la unidad 2 porque las lecturas de las unidades 5 y 6 ya la usaban.
- C1 toma de B2 la pasiva (`b2-pasiva-doeada`, unidad 7 de B2) y el estilo indirecto (`b1-estilo-indirecto`), y lo declara como repaso en las reglas que los necesitan. No los reenseña.

C2:

- C2 no pide nada que C1 no haya enseñado, salvo los seis usos corregidos en C2-P1-1 a C2-P1-6. Todos se sustituyeron por formas ya vistas.
- Se comprobó que `-는 바`, `-므로` y `-기는커녕` son de C1. Por eso no se agregaron a las reglas de C2: se evitó duplicar C1. `-는 바` y `-므로` aparecen en C2 como uso legítimo de un prerrequisito, no como contenido nuevo.
- Se comprobó que `-더라도` es de B2, que `-(으)ㅁ에도 불구하고` y `-ㄹ수록` son de C1 y que `-는지` es de B2 desde esta corrida. Su uso en C2 es correcto.
- Se comprobó que `-자마자`, `-는데도`, `-ㄹ 겨를이 없다`, `대신(에)` y `-잖아요` no estaban en ningún nivel. Se sustituyeron en lugar de crear una regla tardía, salvo `-는데도`, que entró en B2 como `b2-concesion-neundedo` y por eso C2 lo conserva como repaso.
- La lectura final de la prueba de nivel de C2 usa 한다체, `-고 말다` (unidad 11), `-기 마련이다` (unidad 2), `-(으)ㄹ수록` (C1) y 하였다 (unidad 7), todas enseñadas antes.

## 10. Qué se integró en esta corrida

C1:

- Cuatro reglas nuevas, con 3 ejemplos, 3 ejemplos avanzados, excepciones, comparación con español, inglés y chino, y etimología, con el mismo esquema que las existentes: `c1-requisito-ji-ankoseoneun` (-지 않고서는, orden 11), `c1-adicion-deodaga` (-는 데다가, orden 17), `c1-condicional-daganeun` (-다가는, orden 20) y `c1-concesion-neundedo` (-는데도, orden 27).
- Siete lecciones estándar nuevas, con las seis fases cubiertas por los tipos existentes (tres presentaciones, escuchar-elegir, leer-elegir, emparejar, completar-hueco, escribir-coreano, construir-oración, detectar-error, lectura con tres preguntas, pronunciar, dictado, ordenar-palabras y test mixto de cinco preguntas): `c1-poblacion-3-en-la-medida` (unidad 2, orden 3), `c1-ritos-3-sin-cumplir-el-requisito` (unidad 5), `c1-vida-3-lo-que-solia-hacer` (unidad 6), `c1-ensayo-3-dos-razones` (unidad 7), `c1-palabras-3-si-sigues-asi` (unidad 8), `c1-economia-3-a-pesar-de-las-cifras` (unidad 11) y `c1-cultura-3-segun-lo-investigado` (unidad 12).
- Renumeración de chat (4), llamada (5) y prueba de unidad (6) en esas siete unidades, y una pregunta nueva en cada una de las siete pruebas de unidad, que quedan con 6 preguntas.
- Siete ítems nuevos en la prueba de nivel, que queda con 6 ejercicios y 36 ítems evaluables.
- Las nueve correcciones de progresión de los P0 y las tres de los P2 integrados.
- Descripciones de las siete unidades ampliadas en `coreano-c1.json`.
- Renumeración de 22 reglas para que el prefijo del archivo coincida con el orden de enseñanza y ajuste del campo `orden` en cada una.
- Borrado de `gramatica/c1/26-conector-myeo.json`.

C2:

- Cinco lecciones estándar nuevas de 14 ejercicios: `c2-literatura-3-voz-sostenida` (unidad 4), `c2-academico-3-hilo-tematico` (unidad 6), `c2-honorificos-3-haye` (unidad 7), `c2-matices-3-termino-pasando` (unidad 11) y `c2-cultura-3-palabras-de-ceremonia` (unidad 12), con la renumeración de chat, llamada y prueba de unidad en cada una.
- Renumeración de las 29 reglas de 0 a 28 y ajuste del `orden` de chat, llamada y prueba en las unidades tocadas.
- Seis formas no enseñadas sustituidas en las lecturas: 뿐이다, `-자마자`, `-는데도`, `대신(에)`, `-ㄹ 겨를이 없다` y `-잖아요`.
- Prueba de nivel rehecha con lectura propia, escucha, cuatro bloques escritos y pronunciación: 38 ítems y las 29 reglas evaluadas en la primera tanda; 42 ítems y las 33 reglas tras la segunda.
- Ocho patrones de TOPIK 6 ampliados dentro de reglas existentes: `-조차` y `-마저`, `-기 십상이다`, `-기 나름이다`, `-(으)ㄹ 따름이다`, `-(으)ㄴ/는 격이다`, `-(으)ㄹ 대로`, `-(으)련만` y 하게체 y 하오체.

B1 y B2:

- Unidades 9 y 10 de B2 con tres lecciones estándar cada una, más chat y llamada, sin prueba de unidad.
- Seis reglas nuevas de B2 y reorden de sus 35 reglas, que en la segunda tanda quedaron en 33.
- Regla de `-을 텐데` con su lección y su ítem en la prueba de nivel.
- Contadores de duración, `그루`, ordinales y refuerzo de `-기는` en B1, y `께서` como regla de B2.
- Bloques nuevos en las pruebas de nivel de B1 (5 preguntas) y B2 (6 preguntas).

Segunda tanda:

- Cinco lecciones estándar de C1 en las unidades 1, 3, 4, 9 y 10, con sus cuatro reglas de 5B y la pregunta nueva en la prueba de cada unidad. La prueba de nivel cambió un ítem y sumó cuatro.
- Retiro de `c1-concesion-neundedo` y de las tres reglas de B2 que duplicaban B1, con la lección de cada una reescrita y el ítem correspondiente fuera de la prueba de nivel de B2.
- Cuatro lecciones estándar de C2 en las unidades 1, 3, 8 y 10 con sus cuatro reglas de TOPIK 6, más ejercicios propios para los ocho patrones que solo estaban en la pestaña de gramática, y la prueba de nivel de C2 de 38 a 42 ítems.
- `-았/었더니` como `b2-resultado-asseotdeoni` con su lección en la unidad 11 de B2.
- Bloque 6 de la prueba de nivel de B1, con cinco preguntas, y la duración de 6 a 7 minutos.
- `a0-vocales-1-basicas` enlaza `sistema-hangul`, que era la única regla sin lección de A0.
- El campo `apertura` fuera de `roleplay.json` y de `EscenarioRoleplay`, porque la apertura vive en el `payload` del ejercicio.
- Reordenadas las 33 reglas de C1, las 33 de B2 y las 33 de C2 en orden de enseñanza, con el prefijo numérico del archivo alineado.

## 11. Verificación real al cerrar

Salida real de los comandos de la primera tanda, por unidad:

```
$ pnpm --filter @lingua/db validar:contenido -- --nivel C1
Validación correcta: 1 nivel(es), 37 archivo(s), 68 lección(es) y 507 ejercicio(s) revisados.

$ pnpm --filter @lingua/db validar:contenido -- --nivel C2
Validación correcta: 1 nivel(es), 37 archivo(s), 66 lección(es) y 473 ejercicio(s) revisados.

$ pnpm --filter @lingua/db validar:contenido -- --nivel B1,B2
Validación correcta: 2 nivel(es), 80 archivo(s), 138 lección(es) y 941 ejercicio(s) revisados.
```

Reparto por nivel al cerrar la primera tanda, contado sobre los JSON versionados: A0 con 34 lecciones 253 ejercicios y 10 reglas, A1 con 62 y 378 y 27, A2 con 62 y 384 y 25, B1 con 63 y 413 y 26, B2 con 75 y 528 y 35, C1 con 68 y 507 y 30 y C2 con 66 y 473 y 29. En total, 182 reglas y 235 archivos de contenido.

Salida real de la segunda tanda:

```
$ pnpm --filter @lingua/db validar:contenido -- --nivel C1
Validación correcta: 1 nivel(es), 37 archivo(s), 73 lección(es) y 582 ejercicio(s) revisados.

$ pnpm --filter @lingua/db validar:contenido -- --nivel C2
Validación correcta: 1 nivel(es), 37 archivo(s), 70 lección(es) y 536 ejercicio(s) revisados.

$ pnpm --filter @lingua/db validar:contenido -- --nivel B1,B2
Validación correcta: 2 nivel(es), 80 archivo(s), 139 lección(es) y 956 ejercicio(s) revisados.

$ pnpm --filter @lingua/db validar:contenido
Validación correcta: 7 nivel(es), 235 archivo(s), 440 lección(es) y 3089 ejercicio(s) revisados.
```

Reparto final por nivel: A0 con 34 lecciones, 253 ejercicios y 10 reglas; A1 con 62, 378 y 27; A2 con 62, 384 y 25; B1 con 63, 414 y 26; B2 con 76, 542 y 33; C1 con 73, 582 y 33; y C2 con 70, 536 y 33. En total, 440 lecciones, 3.089 ejercicios y 187 reglas, sin huérfanas en ningún nivel.

Otras comprobaciones reales:

- `pnpm --filter @lingua/web test:unitario` queda en 433 comprobaciones, incluidas las cinco de la cascada de conversación que fijan el orden de proveedores y el margen de 12 segundos de NVIDIA.
- `pnpm --filter @lingua/web typecheck` termina sin errores.
- `pnpm --filter @lingua/db typecheck` en 0 en cada unidad.
- Las reglas de C1, C2, B1 y B2 pasan `esquemaReglaContenido` con el validador de contenido.
- `prettier --check` sobre los archivos de lecciones, gramática y cursos tocados: "All matched files use Prettier code style!".
- Órdenes de regla contiguos de 0 a 32 en B2, C1 y C2; órdenes de lección de 1 a n, sin huecos ni repetidos, en cada unidad tocada.
- Cero reglas sin uso en los siete niveles al cruzar `reglaSlug` con los archivos de `gramatica`.

## 12. Pendientes y lo que quedó fuera de alcance

| Pendiente                                                         | Motivo                                                                                                                                                    | Propuesta                                                                                                                                                                              |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Limpieza en la base compartida de las cinco reglas retiradas      | El seed hace upsert y no borra; las reglas retiradas seguirán visibles en `/gramatica` hasta marcarlas con `deleted_at`                                   | `UPDATE grammar_rules SET deleted_at = now() WHERE slug IN ('c1-conector-myeo', 'c1-concesion-neundedo', 'b2-intencion-lkkahada', 'b2-proposito-gi-wihae', 'b2-suposicion-temnikka');` |
| 문형 de 5B que no entró y la decisión sobre `-는 척하다`          | Necesita lección propia y una decisión de producto sobre si vive en C1 o C2; `-을뿐더러` e `이라든가` duplican o componen formas ya enseñadas             | Decidir con la persona y luego integrar                                                                                                                                                |
| Números, fechas, horas, dinero y contadores en C1 y C2            | Una pestaña de consulta no sustituye una lección                                                                                                          | Lección de datos y cifras en la unidad 11 de C1, y nota a `/numeros#fechas` en C2                                                                                                      |
| La prueba de nivel de C1 no evalúa escucha ni habla               | El contrato actual de la prueba es escrito                                                                                                                | Añadir un ítem oral o declarar la prueba como escrita                                                                                                                                  |
| Tercera lección estándar en las 3 unidades de C2 que siguen con 5 | Excede el alcance de una auditoría de corrección y contenido; quedan ciencia y tecnología, idiomas y expresiones, e historia y tradición                  | Corrida de contenido por unidad                                                                                                                                                        |
| Cobertura restante de TOPIK 6                                     | Entraron `-느니`, `-(으)ㄹ망정`, `-는 둥 마는 둥` y `-(으)ㄹ 나위가 없다`; los patrones que faltan son periféricos o arcaicos y cada uno exige su lección | Tres lecciones: concesión y límite, causa y consecuencia formal, y niveles de habla y registro solemne                                                                                 |
| Nombres de archivo de las reglas de C2                            | Los 33 archivos siguen sin coincidir con su `orden`: por ejemplo, `11-cambio-registro.json` tiene orden 0                                                 | Tarea aparte, solo renombrado, sin tocar slugs                                                                                                                                         |
| `그루` en la pestaña `/numeros`                                   | Se enseñó en la lección de B1, pero la pestaña sigue sin el contador                                                                                      | Agregarlo al bloque de duraciones y frecuencia o al de contadores                                                                                                                      |
| Números por encima de 99 dentro del curso                         | La pestaña los muestra, pero ninguna lección los enseña; los ordinales ya entraron en B1                                                                  | Lección de números grandes en B1                                                                                                                                                       |
| Pendientes menores de B1 y B2 que no eran de esta corrida         | `-든지` y compañía como vocabulario, dictado de la unidad 1 de B1, posición de `-다고 해`, `-때마다`, `-았/었던`, `-게 하다` y `삼십 분이나`              | Atenderlos al reescribir las unidades o al revisar el nivel                                                                                                                            |
| Prueba final de todo el curso, de A0 a C2                         | Esta corrida cierra los niveles y sus pendientes, no la verificación integral                                                                             | Corrida aparte con `validar:contenido`, las pruebas de cada nivel, la cadena completa de prerrequisitos y la reverificación de A0 a B2                                                 |

## 13. Riesgos y lo que no se pudo verificar

- El seed hace upsert y nunca borra. Las cinco reglas retiradas (`c1-conector-myeo`, `c1-concesion-neundedo`, `b2-intencion-lkkahada`, `b2-proposito-gi-wihae` y `b2-suposicion-temnikka`) seguirán existiendo en la base compartida si ya estaban sembradas, y la app las mostrará en `/gramatica` hasta aplicar el soft delete. No se ejecutó ninguna sentencia.
- B2 perdió tres reglas que ya no se enseñan en el nivel, pero sus lecciones siguen existiendo con otro contenido. Quien tenga progreso en ellas conserva la lección; lo que cambia es la regla que enlazan.
- Las 22 reglas renumeradas de C1, las 33 de B2 y las 33 de C2 cambian su `orden` en la base en el próximo seed, pero no su slug ni su contenido. Ninguna asociación con lecciones depende del orden.
- La regla `c1-formal-neun-ba` y su lección están en la unidad 12, la última del nivel. Es el lugar correcto por registro, pero deja `-는 바` disponible solo al final.
- El validador Zod revisa esquema, órdenes, duración y reciclaje de vocabulario, no la secuencia gramatical. El barrido de formas no enseñadas fue manual y puede quedar algún uso no marcado, sobre todo en composiciones poco frecuentes.
- Las sustituciones en las lecturas reducen la riqueza del input, aunque cumplen la regla de no usar gramática no enseñada. Cuando se impartan esas reglas, conviene reintroducir las formas originales.
- La comparación con Sejong 5A, 6A y 6B es parcial: los PDF no tienen capa de texto y las páginas oficiales no publican el índice completo en HTML. La de 5B sí es completa.
- Las romanizaciones nuevas siguen el sistema del repositorio y no se revisaron con un hablante nativo ni con un diccionario palabra por palabra.
- No se verificó nada en el navegador: `/gramatica` con el orden nuevo, las lecciones nuevas y el audio quedan para el probador. Esta corrida es de contenido y no abrió la app.
- No se ejecutó el seed ni se comprobó el estado de siembra de la base compartida. Los conteos son de los JSON versionados, no de las tablas.
- En B1 el `orden` de las reglas va de 0 a 39 con 26 reglas, porque las 14 reglas retiradas en la cobertura dejaron huecos. No afecta la progresión ni el enlace con lecciones, pero `/gramatica` muestra el nivel con números salteados si algún día se ordena por ese campo sin compactarlo.
- El margen de 12 segundos de NVIDIA en la conversación se fijó con las mediciones del informe de la corrida (1,6 s con razonamiento apagado, 2,9 s con JSON y 22,7 s con razonamiento encendido, más picos por encima de 8 s con la máquina cargada). No se midió en un dispositivo de la persona con la app en producción.
- La prueba de nivel de C2 declara 15 minutos para 42 ítems de nivel avanzado; es un valor declarado y no se midió con una persona real.
