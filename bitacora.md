# Bitacora

Una entrada por issue resuelto: que pedia, que se hizo, cuando y quien lo soluciono. Las entradas nuevas van al final. No escribas aqui nombres de variables de entorno, secretos, URLs de produccion ni umbrales exactos de seguridad.

## #6: [bug] Pronunciacion: el reconocimiento de voz confunde la palabra

- **Fecha:** 2026-10-01
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:**
- **Que pedia:** que repetir bien una palabra no se marque como incorrecta, que la comparacion tolere variantes razonables de la pronunciacion correcta y que se documenten casos de prueba con la palabra objetivo y las transcripciones esperadas, sin cambiar el proveedor de reconocimiento.
- **Que se hizo:** se reemplazo la comparacion literal por una comparacion fonetica que descompone el Hangul en jamo y agrupa los sonidos que se confunden (consonantes aspiradas o tensas, vocales que se fusionaron y neutralizacion del batchim), con una tolerancia razonable para aprobar. Cuando la persona graba varias veces se conserva la mejor transcripcion de todos los intentos, para no perder una pronunciacion valida por una toma confusa. Se documentaron los casos con palabra objetivo y transcripcion esperada, y se agrego un verificador que se ejecuta con Node sin dependencias nuevas.

## #7: [bug] Voz: usar solo la voz del navegador (retirar Gemini TTS)

- **Fecha:** 2026-10-01
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:**
- **Que pedia:** que la reproduccion de audio use solo la voz del navegador en lecciones, modo audio y alfabeto, que no suenen dos voces a la vez, que el badge refleje el motor realmente usado y que Gemini quede retirado del cliente de forma consistente.
- **Que se hizo:** se quito del cliente la eleccion de motor y el consumo de la ruta de voz de Gemini. El boton de audio y el lector del modo audio hablan solo con la voz del navegador y cancelan cualquier locucion previa antes de empezar, con lo que desaparece el doble audio. El badge del motor de voz indica siempre "Voz del navegador". La ruta del servidor queda en el codigo pero la interfaz ya no la consume.

## #8: [bug] Diario: mostrar la traduccion al espanol de lo que se quiso decir

- **Fecha:** 2026-10-01
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:**
- **Que pedia:** que la correccion del diario incluyera y mostrara en la interfaz la traduccion al espanol de lo que la persona quiso decir, sin romper la validacion, el flujo de una entrada por dia ni el chat de aclaracion.
- **Que se hizo:** se agrego el campo traduccion a la respuesta de la IA del diario y al prompt de correccion, con su validacion con Zod y el tipo compartido. Como la tabla del diario no tiene columna propia y no se crean migraciones en este cambio, la traduccion se guarda como primer parrafo del texto de retroalimentacion con un prefijo fijo y se vuelve a separar al leer la entrada, de modo que las entradas viejas siguen funcionando. La interfaz muestra la traduccion bajo la etiqueta "Lo que quisiste decir" tanto en la entrada del dia como en el historial.

## #9: [bug] Gramatica: completar el modo profundo en las reglas de A0 y A2

- **Fecha:** 2026-10-01
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:**
- **Que pedia:** completar en las reglas de gramatica de A0 y A2 los campos del modo profundo (comparacion con ingles, comparacion con chino y ejemplos avanzados), sin repetir los ejemplos base, y correr el sembrador.
- **Que se hizo:** se completaron las 6 reglas de A0 y las 22 reglas de A2 que faltaban, con los nombres exactos del esquema de contenido. Cada regla quedo con los tres campos, con al menos tres ejemplos avanzados distintos de los base. Se corrio el sembrador de contenido para actualizar la base compartida.

## #11: [chore] Desalineaciones del emparejar de A0, del modo audio y de la documentacion

- **Fecha:** 2026-10-01
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:**
- **Que pedia:** cerrar ocho desalineaciones detectadas en las rondas de cierre de los tickets #3 y #4: la consigna del emparejar en repaso, el campo de audio nuevo que el modo solo escuchar no usaba, la lista de tipos del mismo modo que no contemplaba la gramatica, documentar la excepcion de romanizacion del alfabeto, los em dashes del lanzador, cobertura de los dos ejercicios nuevos, sacar la logica de emparejar a un modulo puro, cerrar la guarda de indice fuera de rango en la correccion local y aclarar el nombre del campo de audio. Ademas, un comentario posterior pedia aligerar el calculo del nivel alcanzado para la pantalla de gramatica.
- **Que se hizo:** la consigna del repaso distingue el modo audio ("Une cada letra coreana con su audio") del modo traduccion. El modo solo escuchar lee el texto pronunciable de cada par y arma frases tambien con los ejemplos de la ensenanza de gramatica. Se documento en la guia que el emparejar en modo audio de A0 no muestra romanizacion y que el unico caso en modo traduccion es la leccion de las vocales que no se distinguen de oido. Se quitaron los em dashes del lanzador. Se extrajo la construccion de cartas del emparejar a un modulo puro, sin depender de la representacion en pantalla, y la guarda de indice fuera de rango trata como fallo cualquier indice invalido. Se documento que el campo de audio del emparejar es texto para leer y el esquema rechaza valores con esquema de URL. Por ultimo, el nivel alcanzado y el bloqueo por nivel se resuelven ahora con lecturas agregadas en lugar de reconstruir todo el mapa de niveles, sin cambiar el comportamiento visible. La cobertura automatizada de los dos ejercicios nuevos quedo pendiente y se anoto en el reporte, porque el repositorio no tiene pruebas unitarias ni entorno de DOM y agregarlos habria implicado infraestructura no pedida.

## #12: [security] El servidor confia en el puntaje que envia el cliente

- **Fecha:** 2026-10-01
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:**
- **Que pedia:** endurecer el servidor sin inteligencia artificial para que no confie en el puntaje ni en el resultado que manda el cliente, y cerrar ademas el vector de abrir por URL una leccion de un nivel lejano para desbloquear la progresion.
- **Que se hizo:** el cliente adjunta la respuesta cruda de los ejercicios cuya correccion ya es local (opcion multiple, ordenar palabras, emparejar, lectura y gramatica) y el servidor la valida con Zod y recalcula el puntaje con los mismos correctores locales, en lugar de aceptar el numero recibido. Los ejercicios corregidos con inteligencia artificial o voz, que el servidor no puede recomputar, siguen informando su puntaje. La pagina de la leccion comprueba el bloqueo por nivel antes de abrir y redirige al panel si el nivel todavia no esta desbloqueado, y el servidor vuelve a validar ese bloqueo al registrar el progreso, con lo que tampoco sirve enviar el progreso directamente al endpoint.
