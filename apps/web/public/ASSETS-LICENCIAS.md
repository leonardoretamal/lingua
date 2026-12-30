# Licencias de assets

Registro de los recursos gráficos dentro de `apps/web/public/`. Todo asset incorporado debe quedar listado aquí con su fuente, licencia y URL.

## Assets propios (obra original del proyecto)

Estos archivos fueron creados para Lingua. No provienen de bancos externos y no requieren atribución de terceros. Se pueden usar libremente dentro del proyecto.

| Archivo                        | Descripción                                                       | Autoría  | Licencia        |
| ------------------------------ | ----------------------------------------------------------------- | -------- | --------------- |
| `ilustraciones/estudio.svg`    | Escena de estudio con libro abierto, taza y la mascota de Lingua. | Proyecto | Propia, interna |
| `ilustraciones/bienvenida.svg` | Dos burbujas de conversación con destellos.                       | Proyecto | Propia, interna |
| `ilustraciones/logro.svg`      | Medalla de logro con estrella y confeti.                          | Proyecto | Propia, interna |
| `icons/lingua-icon.svg`        | Mark de marca (burbuja con ㄴ) para el PWA.                       | Proyecto | Propia, interna |
| `icons/lingua-maskable.svg`    | Mark de marca con zona de seguridad para icono maskable.          | Proyecto | Propia, interna |

Los PNG del PWA (`icons/icon-192.png`, `icons/icon-512.png`, `icons/maskable-512.png`, `icons/apple-touch-icon.png`) y el `app/favicon.ico` se generan a partir de los SVG propios de arriba.

## Bancos externos

No se descargaron recursos de terceros en esta fase. Las carpetas `3d/`, `lottie/` y `fotos/` no se crearon porque no se incorporó ningún archivo real de esos formatos; si en el futuro se agrega contenido de un banco libre (unDraw, Storyset, 3dicons, LottieFiles, Unsplash o Pexels), cada archivo debe registrarse aquí con su fuente, licencia y URL antes de usarlo.

## Motor de reconocimiento de voz (TinyASR)

| Archivo                        | Descripción                                             | Fuente                                                                                  | Licencia           |
| ------------------------------ | ------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------ |
| `tinyasr/tinyasr-relaxed.wasm` | Motor WebAssembly de TinyASR con SIMD relajado, un hilo | https://github.com/dkaraush/tinyasr (commit `c2e03f26442ab2e4b9e14c3919a85eede2f86d84`) | Apache License 2.0 |
| `tinyasr/tinyasr.wasm`         | Motor WebAssembly de TinyASR con SIMD, un hilo          | https://github.com/dkaraush/tinyasr (commit `c2e03f26442ab2e4b9e14c3919a85eede2f86d84`) | Apache License 2.0 |
| `tinyasr/tinyasr-worker.js`    | Worker adaptado del glue oficial para un hilo y coreano | https://github.com/dkaraush/tinyasr `web/index.html`                                    | Apache License 2.0 |
| `tinyasr/LICENSE.txt`          | Texto de la licencia Apache 2.0 de TinyASR              | https://github.com/dkaraush/tinyasr                                                     | Apache License 2.0 |
| `tinyasr/NOTICE.txt`           | Nota de atribución de TinyASR                           | Proyecto                                                                                | Propia, interna    |

Hashes SHA-256 de los binarios vendidos: `tinyasr-relaxed.wasm` `02f5b68c069a71596817992adfdfeb1657e979b39fdb9463c48ecbef7acf1e1d` y `tinyasr.wasm` `feaf674f85b66ff80243397f3c10f103d5eef92ffae277490601ea45af2eb0e7`.

Modelos descargados en tiempo de ejecución (no versionados en el repositorio): `ko.tzf.gz` desde https://huggingface.co/TelegramMessenger/TinyASR (commit `0b8ad96c026b90e3d47e20fa2b3d7b0c87a68239`), con YODAS v3 (CC BY 3.0) como fuente de entrenamiento, y `silero_vad.onnx.gz` de Silero VAD (MIT) desde el mismo repositorio.
