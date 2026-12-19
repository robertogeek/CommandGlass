# Telemetría oficial de Star Citizen 5.0: informe para decidir

19 de diciembre de 2026. Informe de trabajo: no está en ningún commit.

**Fuentes:**
- el [anuncio de RSI](https://robertsspaceindustries.com/en/comm-link/transmission/21500-Introducing-Telemetry-StarDeck);
- las 74 páginas de [developers.robertsspaceindustries.com](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/);
- el [SDK oficial](https://github.com/cig-oss/starcitizen-sdk) (versiones sc-5.0.0 a sc-5.0.4);
- el código completo de [StarDeck](https://github.com/cig-oss/sc-stardeck-plugin) (v1.0.1, unas 100.000 líneas, leído entero);
- una prueba en vivo de solo lectura en tu PC con la LIVE 5.0.205. En ella no se pulsó ninguna acción.

---

## Resumen

1. **La 5.0 ya está en LIVE y la telemetría es oficial.** CIG ha publicado la documentación, los `.proto`, un visor de ejemplo y un plugin para Stream Deck hecho con Elgato y Corsair. El esquema de tu ejecutable coincide con los `.proto` publicados en los 276 campos y valores. Lo he probado en tu PC a pie, pilotando una M60 y en tres saltos cuánticos: llega lo prometido, con unas cuantas trampas que explico en el apartado 2. Además, StarDeck leía a la vez que nosotros.
2. **CommandGlass hoy no se conecta a la 5.0.** Falta la clave (`authorization: Bearer …`): el juego responde `UNAUTHENTICATED`. Además, nuestras instrucciones de activación son las de la 4.10 (variable de entorno) y ya no valen.
3. **La 5.0 trae justo lo que nos faltaba**, entre otras cosas:
   - el modo del puesto (minería, escáner, salvamento…);
   - la ubicación con su jurisdicción y si es zona de armisticio;
   - el salto cuántico con tiempo y distancia;
   - escudos por cara, casco y modo maestro;
   - el contrato seguido con su objetivo actual;
   - el CrimeStat, el estado del juego (menú, carga, pausa) y los eventos de muerte y reaparición.
4. **Las acciones funcionan sin teclas.** El juego acepta 191 acciones por nombre, sean cuales sean las teclas del jugador. Ya decidiste usarlas en Mandos. Unos 34 de nuestros botones están en esa lista. Los demás, unos 44, quedan fuera, entre ellos contramedidas, fijar blancos, disparar el láser y torretas: seguirán yendo por teclas.
5. **La licencia de CIG nos obliga** si nos conectamos, aunque no copiemos su código. Lo que más importa: cada acción la tiene que lanzar el jugador; la telemetría no sale de sus dispositivos; hay que explicar antes de instalar qué hace la app y cómo usa los datos, con un contacto de soporte y de privacidad. Cumplimos casi todo, pero hay que revisar dos cosas: el envío al tablet y el aviso de proyecto no oficial.

---

## 1. Qué ha publicado CIG

| Pieza | Qué es | Notas |
|---|---|---|
| Anuncio | «Introducing Telemetry & StarDeck» | «Runs on your PC», «Several apps can connect at once», «Combat actions are excluded». |
| Documentación | Guía, descargas, referencia de la API y StarDeck | La referencia se genera de los `.proto`. |
| SDK | `.proto`, visor (Tauri), crates de Rust (cliente, servidor falso, catálogo de campos) | Las versiones sc-5.0.0 a sc-5.0.4 tienen **los mismos `.proto`**; cambian herramientas y documentación. El SDK solo trae ejemplos en Rust: «no samples for other languages». |
| StarDeck | Plugin de Stream Deck en Rust, gratuito, de código visible | Perfiles para 9 modelos, aunque solo el Stream Deck + está probado en hardware. Su web pone v0.1.0; el repositorio, v1.0.1. |

CIG avisa: «The Telemetry API is subject to change. There is currently no guarantee of backward compatibility between game releases.» Dentro de `v1` pueden añadir campos o retirarlos; un `v2` rompería los clientes.

---

## 2. Lo comprobado en tu PC (LIVE 5.0.205.33738, instalada hoy)

- **Servicio:** escucha en `127.0.0.1:2942`. Sin clave responde `16 UNAUTHENTICATED «Missing or wrong telemetry passphrase»`.
- **Clave:** el juego la generó y la guardó en `LIVE\user\client\0\Profiles\default\attributes.xml`, atributo `GameTelemetryPassphrase`. Tiene 16 caracteres; no la he mostrado en ningún sitio. Ahí mismo están `GameTelemetryEnabled = 1` y `GameTelemetryDebugInfo = 1`.
- **Lista de acciones:** `ListTriggerableActions` devolvió **191 acciones** aunque «Game Telemetry Actions» esté apagado. Para *listarlas* no hace falta ese ajuste; se supone que para *pulsarlas* sí, pero eso no lo he probado.
- **En el menú principal llegan datos:** unos 20 fotogramas por segundo (16.442 en 14 minutos), solo con `header` y `game`:
  - estado `FRONT_END` y modo `SC_Frontend`;
  - FPS, tiempos de CPU y GPU, y VRAM (7,8 de 23,4 GB);
  - `shard_id = local_shard`.

  Otras pruebas daban a entender que en el menú podía no llegar nada.
- **Detalles del fotograma:**
  - `header.sequence` avanza de 3 en 3, porque el juego numera sus propios fotogramas (60 por segundo) y manda uno cada 50 ms.
  - En el menú, `header.game_time_unix_ms` no es una hora UTC: vale unos 241.000 ms, el tiempo de juego.
- **Esquema:** el del ejecutable LIVE (47 mensajes, 14 enumeraciones) es idéntico a los `.proto` publicados.

### Dentro del universo (sesión de unos 15 minutos: a pie, una Origin M60, tres saltos cuánticos)

- **Partes que llegan:**
  - a pie: `header`, `actor` y `game`;
  - en el asiento del piloto, además: `vehicle` y `weapons`.
- **A pie:**
  - la ruta con nombre e identificador (`Nyx System › Nyx › People's Service Station Theta`);
  - la jurisdicción (`Ungoverned`, `People's Alliance`) y el armisticio en la estación;
  - las constantes, la temperatura exterior y si el aire es respirable;
  - el saldo de aUEC (no lo he mostrado) y el nombre del jugador.
- **Al sentarte a pilotar:**
  - papel de piloto, con el asiento como nombre interno (`ORIG_m60_Seat_Pilot_…`);
  - modo del puesto: combate en SCM, y **pasa solo a «navegación cuántica» al cambiar a NAV**;
  - nombre, clase y fabricante de la nave;
  - puertas, las 10 luces de aviso, los 12 ajustes de IFCS y la energía;
  - escudo de una sola cara (burbuja), casco, modo maestro y contramedidas (24 señuelos y 2 de ruido).
- **Tren:** fuera → recogiendo (5 s) → recogido.
- **Salto cuántico:**
  - apagado → en reposo → alinear → viajar → en reposo durante 100 ms → enfriamiento (de 1 a 12 s) → en reposo;
  - carga y calibración de 0 a 1, y destino con nombre e identificador;
  - tiempo y distancia restantes hasta 0,02 s y unos 2 km; después desaparecen.
- **El tiempo restante es el plan del salto, no el real.** El primer salto anunciaba 192 s y 46,5 millones de km, y duró 8 s. Para saber cuándo termina hay que fiarse del cambio de estado.
- **Varias apps a la vez:** tenías StarDeck enseñando la llegada en el Stream Deck mientras la sonda leía. Pueden convivir.
- **Valores con trampa:**
  - En el espacio, `radar_altitude` llega como `3.4e38` (el máximo de un float) en vez de faltar, y `altitude` no llega.
  - **Los valores a 0 no se envían** (proto3). Por ejemplo, con el escudo a 0 en NAV, falta `shields.level`. Hay que entender «falta» como 0 cuando la parte existe.
  - **Las armas llegan con su nombre interno** (`AMRS_LaserCannon_S2_1001705743634`), no con el visible que promete el `.proto`. Habría que traducirlo con los datos del juego, como hacemos con las naves.
- **No llegó nunca:**
  - `events`, **ni siquiera al sentarte**: puede que solo lleguen al aparecer, morir o reaparecer;
  - `force_feedback` y `turret`;
  - el contrato seguido (no seguías ninguno) y el CrimeStat (0, que no se envía);
  - el nombre del grupo de armas, la intoxicación, la radiación, `shard_name` (sí llega `shard_id`) y la pérdida de paquetes.
- **Sin probar:**
  - los modos minería, escáner y salvamento;
  - un contrato seguido;
  - morir o quedar incapacitado;
  - `TriggerGameAction`, porque no se ha pulsado nada.

---

## 3. La API en detalle

### Activación

En el juego: **Opciones › Comms, FOIP, VR & Head Tracking**, al final de la lista. Cada opción corresponde a una variable:

| Opción | Variable | Por defecto | Qué hace |
|---|---|---|---|
| Game Telemetry | `server.game.telemetry.enabled` | 0 | Arranca el servicio. |
| Game Telemetry Actions | `server.game.telemetry.trigger.actions.enabled` | 0 | Permite `TriggerGameAction`. |
| Game Telemetry Debug Info | `server.game.telemetry.debug.displayinfo` | 0 | Añade FPS, red, servidor y shard; se actualiza una vez por segundo. |
| Game Telemetry Passphrase | `server.game.telemetry.passphrase` | vacía | Hasta 128 caracteres ASCII imprimibles. Si está vacía, el juego crea una y la guarda en el perfil. |
| New Game Telemetry Passphrase | — | — | «Regenerate» crea otra y cierra las conexiones abiertas. |
| Local Services Access | `grpc.client.server.external` | 0 (Local Only) | Con «External» escucha en `0.0.0.0`, sin cifrar. |
| — | `server.game.telemetry.stream.interval.ms` | 50 | Un fotograma cada 50 ms, unos 20 por segundo. |
| — | `grpc.client.server.port` | 2942 | Entre 1024 y 65535. |

También se pueden poner en `user.cfg`, que nosotros no tocamos, o escribirlas en la consola del juego.

### Los tres métodos

| Método | Tipo | Notas |
|---|---|---|
| `TelemetryStream` | Flujo de fotogramas | Unos 20 por segundo. |
| `ListTriggerableActions` | Una petición | Nombre, categoría y si la acción se puede mantener (`holdable`). |
| `TriggerGameAction(action_name, hold_ms?)` | Una petición | Mantener una acción dura como mucho 10 s. Repetir la misma acción antes de 200 ms da `RATE_LIMITED`. |

**Respuestas de `TriggerGameAction`:**
- `OK`;
- `UNKNOWN_ACTION`;
- `MAP_INACTIVE`: no se puede en tu situación, por ejemplo una acción de nave yendo a pie;
- `RATE_LIMITED`;
- `FAILED`;
- `HOLD_NOT_ALLOWED`;
- `FILTERED`: el juego la bloquea ahora (cinemática, menú o piloto incapacitado).

**Errores de la clave:**
- `UNAUTHENTICATED`: falta la clave o es incorrecta.
- `RESOURCE_EXHAUSTED`: tras 5 claves incorrectas en un segundo, todo falla durante ese segundo, incluso con la buena.
- `UNAVAILABLE`: el juego aún no tiene clave.

CIG insiste en que las acciones tienen un límite de frecuencia muy estricto: hay que pulsarlas porque el jugador lo pide, nunca en bucle ni con un temporizador.

### Qué trae cada fotograma

| Parte | Cuándo llega | Contenido |
|---|---|---|
| `header` | Siempre | `sequence` (si se repite, el flujo está congelado) y hora del juego. |
| `game` | Siempre, también en menús | Estado (`FRONT_END`, `LOADING`, `IN_GAME`), `menu_open` (pausa), modo de juego; `debug` si está activado: FPS, tiempos, VRAM, ping, pérdida, ancho de banda, FPS del servidor, shard y hora del universo. |
| `actor` | Si hay jugador | **Constantes:** salud, oxígeno, hambre, sed, temperatura corporal, pulso, gravedad, presión, intoxicación. **Situación:** a pie, EVA o sentado; papel (piloto, artillero, tripulante); asiento; **modo del puesto**; saldo de aUEC; **ubicación** (de sistema a lugar) con **jurisdicción** y **armisticio**; **contrato seguido** (título, quién lo da, objetivo actual, hechos/total, fin); **CrimeStat**; nombre del jugador. **Entorno:** temperatura exterior, radiación, aire respirable. |
| `vehicle` | En los mandos de un vehículo | Nombre, clase, **fabricante**, tipo, luces, puertas y cierres, las 10 luces de aviso, tren, VTOL y **transformación**, ajustes de vuelo (IFCS), instrumentos (velocidad, combustibles, G, boost con **aviso crítico**, altitudes, velocidad vertical, densidad, rumbo), energía de 9 sistemas, **escudos (nivel y 1, 2 o 4 caras)**, **casco**, **modo maestro y si está listo**, **salto cuántico** (estado, carga, calibración, destino, ETA y distancia). |
| `weapons` | Con armas disponibles | Ajustes (gimbal, retícula…), **grupo activo** (índice y nombre), cada arma (con energía, lista, en el grupo) y contramedidas. |
| `turret` | En una torreta | Solo la amplificación de luz. |
| `events` | Cuando pasa algo | Aparición, muerte, incapacitado, reaparición, sentarse y levantarse. |
| `force_feedback` | **Todavía no se rellena** | Resistencia por eje, retroceso y vibración de aviso. |

En **negrita**, lo que CommandGlass no lee hoy.

**Lo que la API no da:**
- escaneos de minería ni composición de rocas;
- carga ni inventario;
- blancos fijados, contactos de radar ni misiles;
- munición;
- vida de los componentes;
- reparto de energía (triángulo de ingeniería);
- datos de otros jugadores;
- tripulación ni grupo.

Todo lo que ya sacamos del Game.log se sigue sacando de ahí: combate, historial de contratos, naves reclamadas…

### Las 191 acciones

| Categoría | Cuántas | Ejemplos |
|---|---|---|
| Movimiento de la nave | 51 | Tren (alternar, sacar, recoger), VTOL, transformar; todo el IFCS (acoplado, G-Safe, estabilidad, proximidad, viento, gravedad, superficies, núcleo, limitador ↑↓ que se puede mantener, crucero/acelerador, ESP); HUD avanzado; modo maestro (alternar, NAV, SCM); ATC y zona de carga; poner a cero el G máximo. |
| Puesto y modos | 26 | Modos del puesto (vuelo, armas, escáner, minería, cuántico, repostaje, salvamento; ciclo adelante y atrás); puertas y cierres; amplificación de luz; **expulsar y salida de emergencia**; torretas remotas 1-3. |
| Armas (solo ajustes) | 21 | Gimbal fijo/libre, retícula (lead/lag, combinada, desvanecida), líneas de precisión, disparo escalonado, escala de la interfaz. **No incluye disparar.** |
| Salvamento | 16 | Gimbal, separación del haz, enfoque de cabezales, modificadores, distancia del haz tractor. **No incluye disparar el haz.** |
| Energía | 12 | Todo, escudos, propulsores y armas: alternar, encender y apagar. |
| Minería | 6 | Consumibles 1-3, modificador permanente, tipo de láser, **soltar carga volátil**. **No incluye disparar el láser ni su potencia.** |
| Escáner | 3 | Escanear (se puede mantener), enfoque ↑↓. |
| Emotes | 34 | Los del juego. |
| Jugador | 6 | mobiGlas, casco, linterna, mapa estelar, limpiar visor, inventario. |
| Seguimiento de cabeza y VR | 7 | Recentrar, activar, modo teatro… |
| Otras | 9 | Luces (3), «Flight Ready», **autodestrucción**, solicitar atraque, saludar al objetivo, cuántico (`v_toggle_qdrive_engagement`), ping (se puede mantener). |

Se pueden mantener 5: `v_invoke_ping`, `v_scanning_trigger_scan`, `v_ifcs_speed_limiter_up/down` y `foip_viewownplayer`.

StarDeck trae una lista de 193 acciones. Las dos que el juego ya no acepta son **pulsar para hablar** (`foip_pushtotalk` y `foip_pushtotalk_proximity`).

---

## 4. La licencia de CIG y lo que nos exige

El SDK y StarDeck tienen la misma licencia, «Star Citizen Developer Terms and Licence». **Sus apartados 4 y 5 obligan a cualquier herramienta que se conecte al juego**, copie o no su código.

| Obligación | CommandGlass hoy | Qué hacer |
|---|---|---|
| Gratis: sin cuotas, anuncios, patrocinios ni muros de pago. Se admiten donaciones voluntarias, sin ventajas para quien dona. | Gratis, sin donaciones. | Nada. |
| Nombre y marca propios. Dejar claro que es independiente y que RSI/CIG no lo respalda. | Solo lo dice el pie de la ventana del PC («unofficial … fan project»). El README no lo dice. | Añadirlo al README, a la web, a la ficha de la Store y al instalador. |
| **El jugador controla cada acción.** Solo comandos documentados que el jugador lance a propósito. La pantalla puede cambiar sola con la telemetría, pero eso nunca puede lanzar una acción. | Coincide con nuestra regla de no hacer macros. | Mantenerlo. Escribirlo en el código, como hace StarDeck. |
| No automatizar, ni usar bots o macros, ni cambiar archivos o el estado del juego, ni datos ocultos u otros jugadores. | No tocamos archivos del juego. | Leer `attributes.xml` es leer, no cambiar. |
| **Antes de instalar, explicar qué hace, sus límites y cómo usa los datos, con un contacto de soporte y de privacidad.** | No hay un texto así. | Escribirlo en la web, la Store y el README, con contacto. |
| **La telemetría se queda en el dispositivo del jugador y en sus periféricos locales**, salvo que la documentación permita otra cosa y el jugador la active. No juntar datos de varios jugadores. | La pasamos al tablet por la red de casa. | **Decisión D7.** |
| Explicar para qué se usan los datos, quién los recibe, cuánto se guardan y cómo se borran. | La grabadora de desarrollo (`CG_RECORD=1`) guarda la telemetría en disco; los usuarios no la tienen activada. | Explicarlo en el texto de privacidad. |
| Proteger los secretos y avisar de un incidente en menos de 24 h. | La clave nunca se guarda en registros. | Tratar la clave como el token de UEX: solo en local y nunca en el diagnóstico. |
| Tener 18 años y aceptar los términos antes de integrar. | Lo cumple quien desarrolla. | Lo aceptas tú al integrarla. |
| Si incorporamos sus materiales (`.proto`, código), incluir su licencia y marcar los cambios, sin poner restricciones que choquen. | Hoy no copiamos nada. | **Decisión D4.** Nuestra licencia PolyForm Strict choca con la suya, así que esos ficheros tendrían que ir aparte, con la licencia de CIG. |
| No usar sus iconos ni su arte; solo los instala el StarDeck oficial. | No los usamos. | No copiar los iconos de StarDeck. |

CIG puede retirar campos o acciones y suspender el acceso de quien abuse.

---

## 5. Qué hace StarDeck y qué nos sirve

### Cómo funciona por dentro

- **Clave:** la lee sola del perfil del juego (`USER\Client\*\Profiles\default\attributes.xml` → `GameTelemetryPassphrase`). Busca en la carpeta del juego que esté abierto o, si no hay ninguno, en LIVE, PTU y EPTU, por este orden. Si el juego la rechaza, vuelve a leer el fichero cada 2 s hasta que cambie. También se puede escribir a mano.
- **Conexión:**
  - gRPC sin cifrar, con 5 s para conectar y para cada petición, y mensajes de hasta 1 MB;
  - reintenta tras 1 s, doblando la espera hasta 30 s, ±20 %;
  - si el juego rechaza la clave, **deja de intentarlo** hasta tener otra, para no activar el bloqueo de 1 s;
  - para comprobar que responde el juego, primero pide `ListTriggerableActions` y después abre el flujo.
- **Datos congelados:** se dan por congelados cuando `sequence` lleva 5 s igual, solo dentro del universo y sin pausa. Las teclas mantienen el último valor en gris con la palabra STALE. Si se pierde la conexión, borran los valores (OFFLINE).
- **Muerte:** con el evento `ACTOR_DEAD`, o cuando la salud pasa de más de 0 a 0. Acaba con aparición o reaparición, al volver la salud, o a los 30 s. Mientras dura, las teclas se tiñen de rojo y no cambia de página.
- **Contrato:** guarda los detalles hasta que cambia `revision`. Si llega una revisión nueva sin detalles, enseña «UPDATING».
- **Páginas automáticas** (activadas por defecto):
  - piloto → Flight; tripulante → Ship; artillero → Ship Weapons; a pie o en EVA → On Foot;
  - si el modo del puesto es minería, salvamento o escáner, enseña esa página antes que la del asiento;
  - espera 1 s antes de cambiar, y 3 s entre atmósfera y espacio;
  - no cambia muerto, cargando, en el menú o sin conexión;
  - si cambias tú de página, se queda donde la dejaste.

  Es lo mismo que nuestra escena automática, pero con datos oficiales.
- **Acciones:**
  - nunca se envía una sin que el jugador pulse algo;
  - agrupa las pulsaciones de la misma acción en 200 ms y, si el juego responde `RATE_LIMITED`, amplía esa ventana;
  - **las 4 acciones destructivas (expulsar, salida de emergencia, autodestrucción y soltar carga volátil) piden mantener 1,5 s**;
  - las que se pueden mantener envían el tiempo que se ha tenido pulsado el botón.
- **Botones que siguen el estado de la nave:** cada uno lee un campo y pulsa una acción. Por ejemplo:
  - tren → `v_toggle_landing_system`;
  - puertas → `v_toggle_all_doors`;
  - desacoplado → `v_ifcs_vector_decoupling_toggle` (con la lógica invertida);
  - energía de armas → `v_power_toggle_weapons`.

  Si el estado es desconocido o está cambiando, no envía nada. Son 30 campos con acción; el resto solo se leen.
- **Rarezas que han encontrado:**
  - el juego manda el modo maestro SMP como `UNSPECIFIED`;
  - `Availability.enabled` es el interruptor del piloto, no «instalado» como dice el `.proto`;
  - la acción de energía dice «thrusters» y el campo, «engines»;
  - `fields.toml` ya avisa de que, en proto3, no se distingue un 0 de un campo ausente.

### Teclas y diales

| Pieza | Qué enseña o hace | ¿Nos sirve? |
|---|---|---|
| Salto cuántico | Fases: sin motor, apagado, «NAV MODE TO ENABLE» en SCM, cargando %, calibrando %, «READY TO JUMP», en vuelo (ETA, distancia, progreso y velocidad deducida), «APPROACHING» y «ARRIVING» parpadeando al llegar, enfriamiento. | **Sí**, en la cabina y en Ahora. |
| Nave | Escudos por cara (bajo < 25 %), casco (50/25 %), combustibles (20/10 %), contramedidas (≤ 2 / 0), si los escudos se recargan, tendencia del casco en 60 s, logotipo de 17 fabricantes. | Sí, ya tenemos parte. |
| Misión | Hechos/total, tiempo restante con «HURRY» por debajo de 2 min, avisos de «OBJECTIVE COMPLETE», «NEW OBJECTIVE», «CONTRACT COMPLETE» y «CONTRACT ENDED» (deducidos: la API no dice si se completó o falló). | **Sí**. Encaja con Contratos y los avisos. |
| Piloto | CrimeStat 0-5 con colores, cambio («RAISED», «CLEARED»), jurisdicción, armisticio. | Sí. |
| Navegación | Ruta del lugar con avisos de «ENTERED», «LEFT» y «ARRIVED». | Sí. Complementa el Game.log. |
| Instrumentos de vuelo | Rumbo, velocidad, altitud y altitud radar, velocidad vertical, densidad, G, y aviso de **TERRENO** (800/500/100 m bajando) con «GND IN n S». | Sí, en la cabina. |
| Modo maestro y modo del puesto | Estado y botón: ciclo, NAV o SCM; los 9 modos del puesto. | **Sí**, en Mandos. |
| Juego | Conexión, menú, carga, pausa, FPS con alerta de FPS bajos, servidor, red. | Opcional. |
| Gauge, Boost, Annunciator | Cualquier campo con barra, anillo o gráfica; las fases del boost; las luces de aviso. | Ya tenemos luces de aviso y boost. |

---

## 6. Cruce con CommandGlass hoy

- **Conexión** (`server/src/game/telemetry.ts`):
  - no manda la clave, así que en la 5.0 no conecta;
  - prueba los puertos 2942 y 33740, pero 33740 ya no hace falta;
  - solo se conecta mientras una pantalla mira la telemetría y se desconecta a los 45 s sin peticiones.
- **Lectura:** lee por número de campo y casi todo coincide con el `.proto` oficial. Fallo encontrado: **la intoxicación ahora es el campo 10**; nosotros leemos el 6, que en la 5.0 está reservado.
- **No leemos** nada de lo que sale en negrita en el apartado 3: `header`, `game`, `events`, escudos, casco, modo maestro, cuántico, modo del puesto, ubicación, contrato, CrimeStat, nombre, fabricante, transformación, boost crítico, grupo de armas y depuración.
- **Activación:**
  - la pestaña Telemetría y la ventana del PC explican el método de la 4.10 (`setx GRPC_CLIENT_SERVER_ENABLED true`, o «Activarla siempre»);
  - `desktop/telemetryEnv.ts` y `desktop/launcher.ts` ponen esa variable;
  - en la 5.0 se activa desde las opciones del juego, así que hay que cambiarlo.
- **Mandos y cabina:** de unos 76 nombres de acción, **34 están en la lista del juego** (IFCS, VTOL, tren, ATC, energía, minería, salvamento, emotes, amplificación de luz, salida de emergencia…). **44 no**: piloto automático de aterrizaje, mirar adelante y atrás, triángulo de energía, fijar y marcar blancos, contramedidas, disparar el láser y su potencia, disparar el salvamento, torretas, emotes de señas y alguno más.
- **Avisos de peligro:** las luces de aviso ya usan los mismos valores (5 y 6 = aviso grave). Se pueden añadir casco, escudos caídos, combustible y terreno.

---

## 7. Decisiones

**Aprobadas el 19 de diciembre de 2026:** todas, tal como se recomiendan abajo (D1 a D10, con sus sub-decisiones).

### D1. Acciones por la telemetría en Mandos (decidido)

Sub-decisiones, con mi recomendación:

- **a) Botones fuera de la lista:** seguir con teclas como ahora, y marcarlos en el editor de «Mis botones» como «por teclado». *Recomendado.*
- **b) Si el jugador no tiene activado «Game Telemetry Actions»:** avisar una vez con los pasos y, entretanto, mandar teclas cuando haya tecla asignada. *Recomendado.*
- **c) Confirmación de las 4 acciones destructivas:** mantener pulsado 1,5 s, como StarDeck. *Recomendado.*
- **d) Respuestas:**
  - `OK`: no enseñar nada;
  - `FILTERED`, `MAP_INACTIVE` y `FAILED`: un aviso breve con el motivo;
  - `RATE_LIMITED`: no enseñar nada;
  - además, agrupar las pulsaciones de la misma acción en 200 ms.
- **e) Acciones que se pueden mantener:** enviar el tiempo pulsado, hasta 10 s (ping y escáner cargados, limitador de velocidad).

### D2. Clave

Leerla sola de `attributes.xml` de la versión del juego abierta, como StarDeck, con un campo manual de respaldo en la ventana del PC.
- Guardarla solo en local y nunca mostrarla ni escribirla en registros.
- Si el juego la rechaza, no reintentar hasta que cambie. *Recomendado.*

### D3. Conexión siempre o solo cuando alguien mira

Ahora solo se conecta si una pantalla mira la telemetría. Con la escena automática, los avisos y Mandos por telemetría, conviene **conectar siempre que el juego esté abierto y el servicio activo**. El coste es pequeño: 20 fotogramas por segundo en local. *Recomendado.*

### D4. Cómo leer los datos

1. **Generar el lector a partir de los `.proto` oficiales** y copiarlos al repositorio, en una carpeta aparte con la licencia de CIG (`LICENSE` y `NOTICE`) y marcando los cambios.
2. **Seguir con nuestro lector por número de campo**, completado a mano según la referencia pública, sin copiar sus ficheros.

*Recomiendo la 2*: no mezcla licencias en el repositorio ni añade dependencias. Una prueba comprobaría en cada parche que el ejecutable sigue teniendo los mismos números de campo, como la comparación de hoy. La 1 es más cómoda si el esquema cambia mucho.

### D5. Qué enseñar y dónde

| Dato | Dónde |
|---|---|
| Salto cuántico (fases, ETA, «READY TO JUMP», llegada; el final, por el cambio de estado) | Cabina y Ahora |
| Armas con su nombre visible (traducido de la clase interna) y contramedidas | Cabina y Combate |
| Escudos por cara, casco, modo maestro, boost crítico | Cabina, panel de la nave |
| Contrato seguido y objetivo actual, con avisos de objetivo completo o nuevo | Contratos, Ahora y cabina |
| CrimeStat, jurisdicción y armisticio | Ahora y la barra de estado |
| Ubicación detallada (hasta el lugar) | Ahora y Mapa |
| Muerte, incapacitado y reaparición | Bitácora y avisos |
| Menú, carga y pausa | Barra de estado; la cabina pasa a reposo |
| FPS, ping y servidor (con Debug Info activado) | Telemetría y quizá un módulo de la cabina |

### D6. Escena automática con el modo del puesto

Usar `operator_mode` para abrir Minería (escáner), Salvamento o Escáner, y el asiento para elegir Vuelo, Tripulante, Artillero o A pie, con los mismos retrasos que StarDeck (1 s y 3 s) y respetando la página que elija el jugador. Solo cambia lo que se ve, nunca pulsa nada. *Recomendado.*

### D7. Telemetría hacia el tablet por la red de casa

La licencia pide mantenerla en el dispositivo del jugador y sus periféricos locales.
- **a)** Considerar que el tablet del jugador, en su red y emparejado con su clave, es un periférico local; decirlo en el texto de privacidad y no mandar nunca nada fuera de la red local. *Recomendado.*
- **b)** Preguntar a CIG por soporte antes de publicarlo.

### D8. Textos que pide la licencia

Antes de publicar la integración, preparar:
- el aviso «proyecto no oficial e independiente» en el README, la web, la Store y el instalador;
- un texto de qué hace, sus límites y qué datos usa, con contacto de soporte y de privacidad.

*Recomendado.* Va en la misma versión.

### D9. Activación de la 4.10

Retirar la variable de entorno y «Activarla siempre», y explicar las opciones del juego en Telemetría y en la ventana del PC. Antes hay que confirmar que en la 5.0 la variable ya no hace nada; en tu PC sigue puesta. *Recomendado.*

### D10. Corregir ya la intoxicación

Leerla del campo 10. Es un cambio de una línea y puede ir en la primera entrega. *Recomendado.*

---

## 8. Lo que queda por comprobar en el juego

1. Otra sesión con la sonda escuchando para lo que falta:
   - minería, escáner y salvamento;
   - un contrato seguido;
   - morir o quedar incapacitado (¿llegan los `events`?);
   - tripulante y artillero.

   A pie, pilotando, modo maestro y salto cuántico ya están vistos. La sonda solo lee; se lanza con `scratchpad/ptuschema/probe-live.mjs`.
2. `TriggerGameAction` con «Game Telemetry Actions» activado, con una acción inofensiva como las luces. **Solo si tú lo pides y pulsando tú**: es una acción en el juego.
3. Si con «Game Telemetry Actions» apagado, `TriggerGameAction` responde con un error concreto, para poder explicárselo al jugador.
4. Si la variable `GRPC_CLIENT_SERVER_ENABLED` sigue haciendo algo en la 5.0.
