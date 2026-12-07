# Widget de iCUE en el Elgato Marketplace

Estado (diciembre de 2026): el portal de creadores para widgets de iCUE todavía no está abierto. Corsair dice que «está en camino» y que admitirá widgets gratis y de pago. Mientras tanto, el widget se reparte en cada release de GitHub (`commandglass_cabina_v.….icuewidget`) y los productos que la Maker Console no admite aún se envían por correo a maker@elgato.com con el asunto «New Product Submission».

Decisión: el widget es **gratis**. Sirve de escaparate de CommandGlass, que también es gratis. Si algún día se cobrara, antes habría que confirmar con CIG que el acuerdo cubre vender algo con sus marcas.

## Cómo funciona el Marketplace

- Revisión de cada producto y de cada versión: de 4 a 10 días laborables. Las respuestas llegan por correo.
- Ficha en inglés.
- Si el producto depende de otro programa (nuestro caso: CommandGlass en el PC), piden un **vídeo de demostración**.
- Hay que crear una organización en la Maker Console (https://maker.elgato.com; lo pide la primera vez que entras) y firmar el «Maker Agreement» antes de enviar nada. Luego se puede consultar en Settings → Manage Organization.
- La Maker Console aún no tiene los widgets de iCUE entre sus tipos de producto. Se envían por correo a maker@elgato.com, asunto «New Product Submission», con: nombre, descripción (hasta 1.500 caracteres), precio («free»), 1 miniatura y al menos 3 imágenes de galería, y el `.icuewidget`. El vídeo es opcional en el correo: MP4 de 1920×1080, 50 MB como máximo, con una miniatura de 1920×960 en PNG o JPEG.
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

## Pendiente antes de enviarlo

Comprobado en la Edge real (2026-12-07): tocar los pads del widget no le quita el foco a Star Citizen y las teclas llegan al juego.

- Capturas de la Edge a 2536×696: en vuelo, en tierra y la pantalla de «Open CommandGlass».
- Vídeo corto: abrir la app, poner el widget y que la cabina cambie al despegar.
- Revisar la ficha de GameGlass, que usa el mismo modelo (widget gratis más su programa del PC), para ver cómo presentan el requisito.
