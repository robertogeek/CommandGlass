# Temas de fabricante / Manufacturer themes

En la ventana de escritorio, **Tema** permite elegir CommandGlass (apariencia original),
RSI, Anvil, Grey's Market, Drake o **Auto**. La elección se guarda en el servidor y se aplica
al escritorio y a todos los dashboards conectados, incluidos los tablets emparejados.
Los clientes comprueban los cambios cada segundo; no necesitan recargarse.

Auto sigue el fabricante de la nave por telemetría. Solo cambia con un bloque de
vehículo reciente (hasta 1,5 segundos) y conexión activa. A pie o sin telemetría,
conserva el último tema resuelto durante esa ejecución del servidor. Al arrancar,
usa RSI como base; las naves sin tema específico también usan RSI.
Elegir un fabricante manualmente no activa la telemetría para los temas.

Los temas cambian colores y los logos de fabricante en los espacios existentes.
Se conservan las fuentes, medidas, distribución, formas y colores semánticos de
alertas de upstream. CommandGlass es la opción inicial y permite volver a la
apariencia original. Las marcas de los fabricantes pertenecen a sus respectivos
titulares; los SVG incluyen sus fuentes.

## English

The desktop **Theme** selector offers CommandGlass (original appearance), RSI,
Anvil, Grey's Market, Drake and **Auto**. The server stores the preference and shares it
with the desktop and all connected dashboards, including paired tablets.
Clients check for changes every second without reloading.

Auto follows the ship manufacturer using live telemetry with a vehicle block no
older than 1.5 seconds. On foot or without telemetry, it retains the last resolved
theme for that server run. RSI is the startup fallback and the fallback for ships
without a dedicated theme. Manual themes do not activate telemetry for theming.

Themes change colors and manufacturer logos in the existing slots. Upstream
fonts, dimensions, layout, shapes and semantic alert colors are preserved.
CommandGlass is the initial option and restores the original appearance.
Manufacturer marks belong to their respective owners; SVG files include sources.

## Verification

```sh
npm test
npm run typecheck
npm run desktop:build
npx --prefix client playwright install chromium
npm --prefix client run test:themes
```

The HTTP tests cover persistence, invalid writes and Auto's freshness rules.
Browser tests use independent desktop/dashboard contexts, exercise synchronization
and failed saves, and compare dashboard geometry against the original theme at
1280×800, 2560×720 and 800×1100.
