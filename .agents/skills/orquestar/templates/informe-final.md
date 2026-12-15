# Plantilla del informe final de /orquestar (Fase 7)

El informe final se escribe SIEMPRE desde esta plantilla, en un archivo (scratchpad de la corrida o `out://informe-final.md`), se comprueba con `scripts/verificar-informe-final.sh <archivo>` y SOLO se entrega cuando da `RESULTADO: INFORME_OK`. Lo que se entrega al usuario es ese archivo tal cual, completo y en el mismo turno. Si el verificador falla, se corrige el archivo y se repite; nunca se entrega un informe «más corto» ni con otra forma. Este bloque de instrucciones NO va en el informe.

Formato: TEXTO PLANO. Sin tablas, sin encabezados `#`, sin negritas ni cursivas, sin backticks ni `>` fuera de los bloques de código. Títulos en MAYÚSCULAS en su propia línea; listas con `-` o `1.`; cada párrafo en una sola línea. URL completas y sueltas. Bloques de código (triple backtick) solo para lo que el usuario copia tal cual (mensaje para pegar, SQL, comandos). Español neutro, sin voseo, sin emojis, sin raya larga ni media. Separador de 40 guiones SOLO entre dos bloques de ticket consecutivos.

Estructura, en este orden (las marcadas «si aplica» se omiten sin dejar título):

ESTADO DE CI POR PR
Una línea por PR: verde, pendiente o rojo con causa, o «sin CI» con el motivo y quién decidió. Va arriba de todo.

PRs DE ESTA CORRIDA
Una línea por PR: <repo>#<n> (<estado real verificado con la API>): <URL completa>. Más: issues cerrados y labels de reclamo retirados (modo tablero).

LISTA FINAL
Una línea por ticket: ticket, PR, estado, orden de merge, choques resueltos, decisiones del usuario, qué queda por probar a mano.

DECISIONES TOMADAS EN MODO AUTÓNOMO (si aplica)

DESVÍOS DE LA CORRIDA (si aplica)
Una línea por desvío con lo que dijo la skill, lo que se hizo y por qué. Obligatorio cuando no hubo issues y el orquestador ejecutó trabajo por su cuenta, cuando la prueba en pantalla la hizo el orquestador o cuando se saltó una ronda o un checkpoint.

TIEMPO Y MÁQUINA
Reloj total y etapas por unidad (de `hitos.sh etapas`), las tres transiciones más lentas, cuello de botella, máquina medida, medición de rendimiento de los ganchos y la cuota de GitHub (GraphQL y REST) al inicio y al final.

PROPUESTA PARA EL DUEÑO DEL REPO (si aplica)
Una línea con el número medido y la propuesta.

RESUMEN GENERAL
Qué se entregó, en lenguaje llano, en pocas líneas.

Después, UN bloque por unidad de trabajo, en el orden de la lista, separados por la línea de 40 guiones:

ISSUE #<n>: <título> (PR <m>, CI: <estado>)      (grupo: ISSUES #a + #b + #c: <título del PR> (PR <m>, CI: <estado>))
PR: <URL completa> (<estado real>)
PASO A PASO PARA PROBARLO
1. ... (impersonal, numerado, con lo que debe verse o responder; solo pasos que se ejecutaron y qué NO es verificable)
QUÉ SE SOLUCIONÓ Y QUÉ SE ESPERA DE ESTE TICKET
... (una sola sección, en lenguaje de negocio, con lo que queda fuera y por qué)
ARCHIVOS CAMBIADOS
Una línea por archivo tocado: ruta y qué cambió, en lenguaje llano.
MIGRACIONES
... (siempre; sin nada: «Sin migraciones nuevas.»)
VARIABLES DE ENTORNO
... (siempre; sin nada: «Sin variables de entorno nuevas.»)

Después de los bloques de ticket:

MIGRACIONES
Resumen global con su línea de estado.

VARIABLES DE ENTORNO
Resumen global (mensaje para quien administra producción solo si hubo variables nuevas).

BLOQUE MODO TABLERO (si aplica)
Columna final de cada tarjeta; reclamo (saltadas y devueltas a Ready); correcciones por tarjeta y causa; merges (PR, commit, hora); SENSIBLE de cada merge; reviews pendientes del revisor; worktrees limpiados y conservados con motivo.

COBERTURA DE LO TOCADO
Por PR, con lo que no se mide y por qué.

LO QUE NO SE PROBÓ EN PANTALLA
Honesto y específico.

PENDIENTES Y RIESGOS
Una línea por pendiente o riesgo, con lo que dice la decisión del usuario en el selector previo al PR (arreglado en este PR, issue creado con su número, documentado con motivo, descartado con motivo) y, en modo autónomo, la decisión que tomó el orquestador. Sin pendientes: «Ninguno.»

INCIDENTES
Lo que salió mal, el efecto y qué se hizo.

MODELOS Y VARIANTES
Por rol: modelo y variante pedidos y reales (o «no verificado»); costo si se midió.

CAMBIOS QUE HICE A LA SKILL (si aplica)

MENSAJE PARA <persona del perfil> (si hay algo que decirle al revisor o dueño del repo)
Bloque de código con texto plano para pegar, un párrafo por línea.

ISSUES CREADOS EN ESTA CORRIDA
Siempre la ÚLTIMA sección, con cada issue verificado con la API: URL y título. Sin issues: «Ninguno.»
