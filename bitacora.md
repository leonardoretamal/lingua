# Bitacora

Una entrada por issue resuelto: que pedia, que se hizo, cuando y quien lo soluciono. Las entradas nuevas van al final. No escribas aqui nombres de variables de entorno, secretos, URLs de produccion ni umbrales exactos de seguridad.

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
