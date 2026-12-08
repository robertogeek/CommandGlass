# Widget de iCUE en el Elgato Marketplace

Estado: **enviado el 2026-12-07** desde la Maker Console (https://maker.elgato.com), categoría Widgets, versión 0.1.11, «Pending review». La Maker Console ya admite widgets de iCUE: no hace falta el correo. Además, el widget se reparte en cada release de GitHub (`commandglass_cabina_v.….icuewidget`) desde la 0.1.11.

Decisión: el widget es **gratis**. Sirve de escaparate de CommandGlass, que también es gratis. Si algún día se cobrara, antes habría que confirmar con CIG que el acuerdo cubre vender algo con sus marcas.

## Cómo funciona el Marketplace

- Revisión de cada producto y de cada versión: de 4 a 10 días laborables. Las respuestas llegan por correo.
- Ficha en inglés.
- Si el producto depende de otro programa (nuestro caso: CommandGlass en el PC), piden un **vídeo de demostración**.
- Hay que crear una organización en la Maker Console (https://maker.elgato.com; lo pide la primera vez que entras) y firmar el «Maker Agreement» antes de enviar nada. Luego se puede consultar en Settings → Manage Organization.
- Al crear el producto piden: nombre, descripción (hasta 1.500 caracteres), precio, el `.icuewidget`, una miniatura (PNG o JPG de hasta 5 MB, 1920×960) y al menos 3 imágenes o vídeos de galería (PNG o JPG de hasta 10 MB a 1920×960, o MP4 de hasta 50 MB a 1920×1080). Las imágenes están en `docs/store/icue/`: `thumbnail.png` y `1-…` a `4-…`.
- Cada versión nueva del widget pasa otra vez por la revisión.
- Pago: 70 % para el creador y 30 % para Elgato, por Stripe Connect (España está admitida). Para un widget gratis no hace falta Stripe.

## Ficha (texto en inglés)

**Name:** CommandGlass Cockpit

**Short description:** The CommandGlass Star Citizen cockpit on your XENEON EDGE: situation, telemetry, helmet and controls in one touch screen.

**Description:**

> CommandGlass Cockpit puts the CommandGlass cockpit for Star Citizen on your XENEON EDGE, next to your other iCUE widgets.
>
> - Your situation at a glance: where you are, jurisdiction, ship and whether you're on foot, landed, flying, in combat or on a turret, updated by itself.
> - Ship readouts from the game's telemetry (power, landing, fuel) beside the buttons that go with them.
> - Helmet warning: it tells you in red when the air isn't breathable and your helmet isn't on.
> - Contracts, logbook, map and the rest of CommandGlass one touch away from the screen edges.
>
> Requirements: the free CommandGlass app running on the same PC (Windows, Microsoft Store or github.com/robertogeek/CommandGlass). The widget shows the cockpit the app serves on this PC; nothing leaves your computer. Use the Extra Large size.
>
> This is an unofficial Star Citizen fan project, not affiliated with the Cloud Imperium group of companies. Star Citizen®, Roberts Space Industries® and Cloud Imperium® are registered trademarks of Cloud Imperium Rights LLC.

**Size:** Extra Large (2536×696) only.

**Permissions it asks for:** `localhost:8777`, to show the CommandGlass app running on this PC.

## Pendiente

Comprobado en la Edge real (2026-12-07): tocar los pads del widget no le quita el foco a Star Citizen y las teclas llegan al juego.

- Esperar la revisión (4–10 días laborables; las respuestas llegan por correo).
- Si piden vídeo de demostración: abrir la app, poner el widget y que la cabina cambie al despegar.
- Las imágenes 1 y 2 y la miniatura muestran «Game not focused» (se capturaron con otra ventana delante); para la próxima versión, recapturarlas con Star Citizen en primer plano.
