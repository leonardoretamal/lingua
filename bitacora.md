# Bitacora

Una entrada por issue resuelto: que pedia, que se hizo, cuando y quien lo soluciono. Las entradas nuevas van al final. No escribas aqui nombres de variables de entorno, secretos, URLs de produccion ni umbrales exactos de seguridad.

## #7: [bug] Voz: usar solo la voz del navegador (retirar Gemini TTS)

- **Fecha:** 2026-10-01
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:**
- **Que pedia:** que la reproduccion de audio use solo la voz del navegador en lecciones, modo audio y alfabeto, que no suenen dos voces a la vez, que el badge refleje el motor realmente usado y que Gemini quede retirado del cliente de forma consistente.
- **Que se hizo:** se quito del cliente la eleccion de motor y el consumo de la ruta de voz de Gemini. El boton de audio y el lector del modo audio hablan solo con la voz del navegador y cancelan cualquier locucion previa antes de empezar, con lo que desaparece el doble audio. El badge del motor de voz indica siempre "Voz del navegador". La ruta del servidor queda en el codigo pero la interfaz ya no la consume.

## #6: [bug] Pronunciacion: el reconocimiento de voz confunde la palabra

- **Fecha:** 2026-10-01
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:**
- **Que pedia:** que repetir bien una palabra no se marque como incorrecta, que la comparacion tolere variantes razonables de la pronunciacion correcta y que se documenten casos de prueba con la palabra objetivo y las transcripciones esperadas, sin cambiar el proveedor de reconocimiento.
- **Que se hizo:** se reemplazo la comparacion literal por una comparacion fonetica que descompone el Hangul en jamo y agrupa los sonidos que se confunden (consonantes aspiradas o tensas, vocales que se fusionaron y neutralizacion del batchim), con una tolerancia razonable para aprobar. Cuando la persona graba varias veces se conserva la mejor transcripcion de todos los intentos, para no perder una pronunciacion valida por una toma confusa. Se documentaron los casos con palabra objetivo y transcripcion esperada, y se agrego un verificador que se ejecuta con Node sin dependencias nuevas.
