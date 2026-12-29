# CommandGlass

Tu mobiGlas inteligente para Star Citizen. Lee el `Game.log` del juego en tiempo real y, desde la 5.0, su telemetría oficial (solo lectura: no toca la memoria ni los ficheros del juego). Guarda tu historial en tu PC y lo muestra en el tablet, en la Corsair Xeneon Edge y en la ventana del PC.

*Your smart mobiGlas for Star Citizen. It reads the game's `Game.log` live and, since 5.0, its official telemetry (read-only: it never touches the game's memory or files). It keeps your history on your PC and shows it on your tablet, on the Corsair Xeneon Edge and in the PC window.*

> **Proyecto no oficial / Unofficial project.** CommandGlass es un proyecto de fans, independiente, y no está respaldado ni apoyado por Roberts Space Industries ni por Cloud Imperium Games. *This project is unofficial and independent. It is neither endorsed nor supported by Roberts Space Industries or Cloud Imperium Games.* Star Citizen es una marca de Cloud Imperium Games.

Este repositorio es el sitio público de CommandGlass: las versiones para descargar, las novedades y el soporte. El código fuente no es público. *This repository is CommandGlass's public home: downloads, release notes and support. The source code is not public.*

## Descargar / Download

- **Microsoft Store** (recomendado: firmado y con actualizaciones automáticas): [apps.microsoft.com/detail/9MX5DG0F5P0T](https://apps.microsoft.com/detail/9MX5DG0F5P0T)
- **Instalador de Windows:** [última versión](https://github.com/robertogeek/CommandGlass/releases/latest) · [latest release](https://github.com/robertogeek/CommandGlass/releases/latest). Se actualiza solo.
- **Web:** [robertogeek.com/CommandGlass](https://robertogeek.com/CommandGlass)
- **Novedades / What's new:** [CHANGELOG.md](CHANGELOG.md)

## Instalarlo / Install

1. Descarga `commandglass_v.X.Y.Z_b.exe` y ábrelo. Si Windows muestra «Windows protegió su PC», pulsa **Más información → Ejecutar de todas formas** (el instalador aún no está firmado; la versión de la Store sí).
2. El instalador busca dónde está Star Citizen; si no lo encuentra, te pide la carpeta.
3. Al terminar se abre CommandGlass con un tutorial corto. No hay cuentas ni claves que crear. Si no encuentra Star Citizen, te pide su carpeta en **Juego**.
4. En **Conectar**, escanea el **QR** con la cámara del tablet o, sin cámara, abre en su navegador la dirección que sale debajo y escribe el **código de 6 dígitos**.

Cerrar la ventana no apaga CommandGlass: sigue en la bandeja del sistema mientras juegas. El tablet tiene que estar en la misma red que el PC, y esa red tiene que ser **privada** en Windows.

*Download and run the installer (or get it from the Microsoft Store), confirm your Star Citizen folder and scan the QR with your tablet (or type the 6-digit code). The tablet must be on the same network as the PC, and that network must be set to **private** in Windows.*

## Telemetría del juego (5.0) / Game telemetry

En el juego: **Opciones › Comms, FOIP, VR & Head Tracking**, al final de la lista:

1. **Game Telemetry**: Yes. CommandGlass encuentra sola la clave que crea el juego.
2. **Game Telemetry Actions**: Yes, para que los botones funcionen sin teclas asignadas.
3. Si quieres, **Game Telemetry Debug Info**: Yes (FPS, ping y servidor).

*In game: **Options › Comms, FOIP, VR & Head Tracking**, at the bottom: set **Game Telemetry** and **Game Telemetry Actions** to Yes (and, if you like, **Debug Info**).*

## Qué hace / What it does

- **Cabina** en el tablet y en la Xeneon Edge: HUD de vuelo, salto cuántico, escudos y casco, minería, ingeniería, tiro, estado del cuerpo y botones del juego con iconos, que cambian solos según tu puesto.
- **Botones sin teclas:** con la telemetría, cada botón pide la acción al juego por su nombre (191 acciones), aunque no la tengas asignada o esté en el ratón. Para las que el juego no acepta así, la ventana del PC te crea un perfil de teclas.
- **Ahora, Bitácora, Contactos, Hangar, Contratos, Combate, Comercio** (precios de UEX), **Minería, Mapa y Archivo**, con todo tu historial de sesiones.
- **Mapa 3D** con los planetas, lunas y puestos del juego en su sitio, leído de tus archivos en cada parche: tu viaje en directo, los servicios de cada sitio, qué se mina y los marcadores orbitales.
- **Tus sitios:** guarda cualquier punto de un planeta o una luna (una cueva, un yacimiento, un pecio…), vuelve con la distancia y el rumbo, y compártelo con tu party con un código de 12 letras y números. Sin cuentas y sin pasar por ningún servidor.
- **Hora local** en todos los planetas y lunas: si es de día o de noche en cada sitio, cuánto falta para que cambie y si llegarás con luz.
- **Vista de aterrizaje** en la cabina: tu nave por detrás, la altura, la velocidad de bajada, la deriva y un aviso si tienes que frenar.
- **Ventana del PC** con cuatro pestañas, tu nave en holograma, tutorial de un minuto y, si quieres, un marco rojo alrededor del juego cuando te dan.
- **Avisos:** espacio sin ley, heridas, misiles, casco crítico, refinería lista, contratos fallidos, jugadores hostiles…
- Un toque es una acción: no hay macros, y la telemetría nunca pulsa nada por su cuenta.

*Cockpit on your tablet and Xeneon Edge (flight HUD, quantum, shields and hull, mining, engineering, gunnery, body status and game buttons with icons that follow your seat), keyless buttons through the official telemetry (and a key profile for the rest), a 3D map read from your own game files, saved places (store any spot on a planet or moon, get distance and heading back to it, and share it with your party using a 12-character code), local time on every planet and moon, a landing view with a brake warning, a new PC window with your ship as a hologram, your full session history, UEX prices and alerts. One tap is one action: no macros.*

## Privacidad y datos / Privacy

- **Qué lee:** el `Game.log` y sus copias, la telemetría local del juego y los ficheros del juego que necesita (textos, controles, mapa, minería, naves y contratos), siempre en solo lectura. Los precios se consultan a UEX.
- **Adónde va:** a tu PC y a los tablets y pantallas que emparejas en tu red de casa. Se tratan como periféricos tuyos: nada sale de tu red local salvo las consultas de precios a UEX, que no llevan tu nombre ni tu historial. No hay cuentas, servidores propios ni anuncios.
- **Qué guarda:** tu historial (sesiones, contratos, combate, contactos…) en una base de datos en tu PC. De la telemetría solo se guarda lo último que dijo (sitio, nave pilotada y saldo) y tu saldo al empezar y acabar cada partida. El perfil de teclas y las copias de tu configuración de controles, si lo creas, van a `Documentos\CommandGlass`. Para borrarlo todo, borra la carpeta de datos (la abre la ventana del PC) y esa carpeta de Documentos.
- **El portapapeles:** solo cuando tocas «Guardar donde estoy» o «Medir» en el Mapa, y como mucho un minuto. CommandGlass usa solo la línea de coordenadas que copia el juego con `/showlocation`; lo demás no lo guarda ni lo envía. Tus sitios guardados se quedan en tu PC.
- **La clave de la telemetría** no sale de tu PC, no se escribe en los registros y no va en el informe de diagnóstico.
- **Soporte y privacidad:** [Issues de GitHub](https://github.com/robertogeek/CommandGlass/issues) o el [Discord de CommandGlass](https://robertogeek.com/CommandGlass/discord).

*In English:* CommandGlass reads the game's `Game.log` and its official local telemetry (read-only). Data stays on your PC and the tablets and screens you pair on your home network, which are treated as your own peripherals; nothing leaves your local network except price lookups to UEX, which never include your name or history. Your history is stored in a local database; from telemetry, only the last place, ship flown and balance, plus your balance at the start and end of each session, are kept. If you create a key profile, it and the backups of your control settings go to `Documents\CommandGlass`. The clipboard is only checked when you tap "Save where I am" or "Measure" on the Map, for up to a minute, and only the coordinates line the game copies with `/showlocation` is used; your saved places stay on your PC. The telemetry passphrase never leaves your PC and isn't logged. Support and privacy: [GitHub Issues](https://github.com/robertogeek/CommandGlass/issues) or the [CommandGlass Discord](https://robertogeek.com/CommandGlass/discord).

## Soporte / Support

- **¿Un fallo o una idea?** Abre una [Issue](https://github.com/robertogeek/CommandGlass/issues). Si es un fallo, adjunta el informe de diagnóstico (ventana del PC → «¿Algo no funciona?» → Informe de diagnóstico).
- **Comunidad:** [Discord de CommandGlass](https://robertogeek.com/CommandGlass/discord).

*Bug or idea? Open an [Issue](https://github.com/robertogeek/CommandGlass/issues) (attach the diagnostic report for bugs) or join the [CommandGlass Discord](https://robertogeek.com/CommandGlass/discord).*

## Colaboradores / Contributors

Gracias a quienes han mejorado CommandGlass con su código. Cada aportación sale también en las notas de su versión y en la ventana de Novedades de la app.

Thanks to everyone who has improved CommandGlass with their code. Each contribution is also credited in its version's release notes and in the app's What's new window.

¿Quieres colaborar? Pídelo en el [Discord de CommandGlass](https://robertogeek.com/CommandGlass/discord). *Want to contribute? Ask on the [CommandGlass Discord](https://robertogeek.com/CommandGlass/discord).* ([CONTRIBUTING.md](CONTRIBUTING.md))

| Colaborador · Contributor | Aportación · Contribution | Versión · Version |
| --- | --- | --- |
| [@kp1304](https://github.com/kp1304) | Elegir la red del QR del tablet y avisar si el cortafuegos no le deja entrar · Choosing the tablet QR's network and warning when the firewall blocks it | 0.1.9 |
| [@kp1304](https://github.com/kp1304) | Pantalla completa en los tablets Android · Full screen on Android tablets | 0.1.14 |
| [@kp1304](https://github.com/kp1304) | Explicar en el README cómo abrir la ventana del PC sin instalar · Explaining in the README how to open the PC window without installing | 0.1.14 |

## Licencia / License

Copyright © 2026 Roberto Romero Pérez. Con la licencia [PolyForm Strict 1.0.0](LICENSE.md): puedes usar CommandGlass gratis y sin fines comerciales, pero no venderlo, redistribuirlo ni publicar versiones modificadas. El código fuente no es público, y ninguna copia o fork del código antiguo, de cuando el repositorio era público, se puede usar ni distribuir. El nombre CommandGlass y su logo son de Roberto Romero Pérez y no se pueden usar en otros programas. Los iconos y las imágenes del juego que usa la app son de Cloud Imperium Games y se usan con su licencia: no están cubiertos por la licencia de CommandGlass ni se pueden sacar para usarlos aparte.

Copyright © 2026 Roberto Romero Pérez. Licensed under [PolyForm Strict 1.0.0](LICENSE.md): you may use CommandGlass for free for noncommercial purposes, but you may not sell it, redistribute it or publish modified versions. The source code is not public, and no copy or fork of the earlier code, from when the repository was public, may be used or distributed. The CommandGlass name and logo belong to Roberto Romero Pérez and may not be used for other software. The game icons and artwork used by the app belong to Cloud Imperium Games and are used under their licence: they are not covered by the CommandGlass licence and may not be extracted for use elsewhere.
