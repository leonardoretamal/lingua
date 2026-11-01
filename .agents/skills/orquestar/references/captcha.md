# Captcha y pasos que solo el usuario puede hacer

Regla del usuario (reforzada el 24-sep-2026): cuando un líder se encuentra
con un captcha (Maildrop u otro), el usuario debe enterarse al instante para
resolverlo él en la ventana del navegador.

## El líder

Se detiene en el acto, no reintenta, no toca esa pestaña, no lo rodea (otro
buzón, Admin API, otra vía) ni lo resuelve él. Termina su turno con
`ESCALACION` en ese mismo momento: nada de seguir con otra cosa y avisar
después. La `ESCALACION` indica la página que muestra el captcha (URL o buzón
de Maildrop exacto), el paso del flujo en que estaba y qué hará cuando esté
resuelto. Sigue solo cuando el orquestador manda «captcha resuelto» (plantilla
del líder, sección 6, párrafo «Captcha (Maildrop, Yopmail u otro)»).

## El orquestador

1. **Aviso automático al conceder `GO_PLAYWRIGHT`.** Arma un `Monitor`
   (sin LLM, solo shell) sobre la carpeta de salida del navegador
   (la de tu servidor, por ejemplo `~/.cache/playwright-mcp/`) que emita una línea cada
   vez que un `page-*.yml` nuevo contenga "captcha", con el buzón de
   Maildrop si aparece. Así te enteras aunque el líder no escale. Un
   monitor dura como máximo 30 minutos: rearma mientras haya un turno de
   navegador en curso y detenlo (`TaskStop`) cuando termine la prueba.

   Con un servidor de navegador por líder hay una carpeta de salida por
   servidor (`~/.cache/playwright-mcp`, `-2`, `-3`, ...): el monitor las vigila
   todas y la línea dice de cuál vino, para saber qué ventana y qué líder
   tienen el captcha.

   ```bash
   seen=""
   for f in $HOME/.cache/playwright-mcp*/page-*.yml; do [ -e "$f" ] && seen="$seen $f"; done
   while true; do
     for f in $(ls -t $HOME/.cache/playwright-mcp*/page-*.yml 2>/dev/null | head -8); do
       case " $seen " in *" $f "*) continue;; esac; seen="$seen $f"
       if grep -qi "captcha" "$f" 2>/dev/null; then
         buzon=$(grep -o -m1 "[A-Za-z0-9._-]*@maildrop.cc" "$f")
         echo "CAPTCHA detectado en $f ${buzon:+(buzon $buzon)}"
       fi
     done; sleep 2
   done
   ```

2. **Cuando lo detectas (por el monitor o por la `ESCALACION`)**, en el
   mismo turno:
   - avísale al usuario en el chat, arriba de todo, qué resolver y dónde:
     "Hay un captcha en la ventana de Playwright, en el buzón
     `<buzón>@maildrop.cc`. Resuélvelo ahí y avísame". Suma
     `PushNotification` si está disponible;
   - mándale al líder que se detenga y no toque esa pestaña;
   - abre un selector con `AskUserQuestion`: pregunta "¿Ya resolviste el
     captcha del buzón `<buzón>` (líder `<nombre>`)?" con las opciones
     "Sí, ya lo resolví" y "Todavía no". No sigas hasta que responda. No
     asumas que ya está resuelto.
3. **Con "Sí, ya lo resolví"**, manda al líder «captcha resuelto, sigue desde
   el correo real» y apaga el aviso del monitor para ese captcha. Con
   "Todavía no", no insistas ni repitas el selector en bucle: deja al líder
   detenido, atiende lo demás de la corrida y vuelve a preguntar cuando el
   usuario escriba o cuando no quede otro trabajo por hacer. Si tras "Sí" el
   líder vuelve a ver el captcha, es uno nuevo: repite el ciclo.

Lo mismo aplica a cualquier paso que solo el usuario puede hacer (login
interactivo, verificación por SMS, aprobación en otra cuenta): aviso arriba de
todo y selector de confirmación antes de reanudar.

## Modo autónomo (solo si el usuario lo pidió explícito)

Si el usuario dijo "toma tú todas las decisiones por <motivo>", NO se abre el
selector: el orquestador decide solo y lo registra en el informe final
(`references/modo-autonomo.md`). El líder igual se detiene en el acto y
escala; lo que cambia es quién responde. Orden de decisiones del orquestador:

1. Si el repo tiene un buzón de prueba propio sin captcha (Mailpit, consola,
   sandbox), cambia el líder a ese camino y sigue.
2. Si no, espera un momento razonable (un solo reintento manual de recarga
   por el líder, nunca un bucle) por si el captcha era pasajero.
3. Si persiste, esa verificación queda declarada como "no verificada por
   captcha" en el informe (paso, buzón, líder y qué falta probar a mano) y el
   líder continúa con todo lo que no dependa de ese correo. El ticket no se
   bloquea por esto.

Límite firme, también en modo autónomo: el captcha es un control de seguridad
del sitio. Nadie (ni el líder ni el orquestador) lo resuelve con
herramientas, servicios de terceros o scripts, ni lo esquiva con la API del
proveedor de correo, otro buzón "para saltarlo" o cualquier otro atajo. Tomar
la iniciativa significa elegir el camino legítimo alternativo o dejarlo
declarado como pendiente, no vencer el captcha.
