# MCP REA para ingenieria inversa

Servidor MCP oficial `rea-agents` (fuente: `morluto/rea`, version pineada `6.5.0`).
Declarado en `opencode.json` junto al MCP `playwright` existente, sin tocarlo.

## Para que se usara

Ingenieria inversa del repo: inspeccionar aplicaciones y binarios relacionados
(JS y Electron, ensamblados .NET, APK, firmware, EVM, SQLite, trazas de red)
y traer evidencia (codigo, referencias, observaciones) para explicar como
funciona algo y reconstruirlo en el proyecto. El analisis estatico de
JavaScript no necesita motor nativo; la descompilacion nativa requiere
Hopper, Ghidra o IDA aportados por quien lo use (REA no los instala).

## Como verificar que arranca

Requisito: Node 22.19 o superior, 24.11 o superior, o 26 o superior, más npm.
Medido en frio (primera descarga, sin cache de npx): handshake `initialize`
en 39,4 s, dentro del limite de 60 s. El servidor responde
`serverInfo: { name: "rea", version: "6.5.0" }` y expone 207 herramientas.

Comando de arranque en frio con handshake (limite 120 s):

```
timeout 120 npx -y rea-agents@6.5.0 mcp <<'JSON'
{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"verificacion","version":"0"}}}
JSON
```

Tras reiniciar el agente, confirmar que las herramientas `rea__*` aparecen
disponibles. Sin reinicio no hay hot reload de la config de MCP.

## Notas

- Version pineada a `6.5.0`, no `@latest`: cada minor puede romper contratos.
- No se instalo ningun paquete global ni dependencia del proyecto
  (`pnpm-lock.yaml` intacto). Si alguna vez el arranque en frio supera los
  60 s, el camino es `npm install --global rea-agents` y declarar el binario
  por ruta absoluta, con autorizacion previa.
