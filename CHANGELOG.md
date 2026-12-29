# Cambios de CommandGlass

Cada versión sale por dos sitios:

- **GitHub Releases**: instalador de Windows (`commandglass_v.X.Y.Z_b.exe`, sin firmar: Windows avisa la primera vez).
- **Microsoft Store**: la misma versión firmada por Microsoft, cuando pasa la certificación.

Este archivo es la fuente de las notas de las dos. Cada versión lleva su parte en español y en inglés; el
flujo `Instalador de Windows` copia la sección de la etiqueta (`v0.1.3-beta` → `## 0.1.3-beta`) en la release.
Lo que se vaya haciendo se apunta en la versión «en desarrollo» de arriba.

Si un cambio viene de un colaborador, su punto acaba con el enlace a su perfil y a su pull request
(`[@usuario](https://github.com/usuario) ([#N](…/pull/N))`): la ventana de Novedades de la app le da las gracias
y sale en la lista de colaboradores del README.

## 0.2.4-beta — 2026-12-29

- **Guarda cualquier sitio de un planeta o una luna y vuelve a él:** una cueva, un yacimiento, un pecio o un buen lugar para aterrizar. En el Mapa, toca «Guardar donde estoy» y escribe `/showlocation` en el chat del juego. Para volver, CommandGlass te da la distancia y el rumbo, y te dice si vas bien. Los yacimientos y los puntos de reunión pasan al archivo a los 7 días, salvo que los fijes; nada se borra solo.
- **Compártelo con tu party:** cada sitio tiene un código de 12 letras y números. Lo dictas o lo escribes en el chat, y tus amigos lo ven en su mapa con el mineral que hay. Sin cuentas y sin pasar por ningún servidor.
- **Buscar en la Xeneon Edge, sin teclado:** tocas las letras, y solo salen las que pueden seguir. «A», «L», «U» y ya está: Aluminum. En español vale tanto el nombre español del juego como el inglés. Funciona en Comercio, Minería, Contratos, Contactos, Bitácora y Mandos. Los SCU de tu nave se ponen con el teclado numérico.
- **Mandos completos en la Xeneon Edge** vuelve a verse en su sitio: los botones salían amontonados.
- **Mapa de la Xeneon Edge:** la ficha de las ciudades y las estaciones se cortaba por abajo. Ahora cabe entera, repartida en páginas.
- **Tu nave, y no otra:** cada nave y vehículo enseña su propia silueta en la cabina, vista desde arriba. Antes, a muchas les salía la de una Hornet. La vista por detrás del aterrizaje y el holograma de la ventana del PC también están todas.
- **Nombres de los botones, más legibles:** con el texto grande crecen también en tablets pequeños, donde antes salían más pequeños que con el normal. Los botones dobles y las etiquetas de estado también crecen.
- **Hora de 12 h:** elige 24 h o 12 h (AM/PM) en la ventana del PC, en Ajustes. Vale para todas tus pantallas.
- **La X, como tú quieras:** la primera vez que cierres la ventana del PC te pregunta si quieres cerrar CommandGlass o dejarla en la bandeja. Después se cambia en Ajustes.
- **Más datos de tu propio juego:** la carga y el tipo de cada nave, y los métodos de refinado, salen ahora de los ficheros de tu juego y no de UEX. De UEX quedan los precios, las terminales y el rendimiento de cada refinería.
- **Clave de telemetría:** si pegaste una a mano y luego la cambias en el juego, CommandGlass prueba sola la del juego en vez de quedarse en «Clave rechazada».
- **Informe de errores más claro:** dice de dónde instalaste la app y cómo fue la última actualización.

**English**

- **Save any spot on a planet or moon and get back to it:** a cave, a deposit, a wreck or a good landing spot. On the Map, tap "Save where I am" and type `/showlocation` in the in-game chat. To return, CommandGlass gives you the distance and heading, and tells you whether you're on track. Deposits and meeting points move to the archive after 7 days unless you pin them; nothing is ever deleted on its own.
- **Share it with your party:** each place has a 12-character code. Read it out or type it in chat, and your friends see it on their own map, mineral included. No accounts, and it doesn't go through any server.
- **Search on the Xeneon Edge, no keyboard needed:** tap letters, and only the ones that can come next are shown. "A", "L", "U" and you're there: Aluminum. It works in Trade, Mining, Contracts, Contacts, Logbook and Controls. Your ship's SCU is entered on the number pad.
- **Full controls on the Xeneon Edge** are laid out properly again: the buttons were bunched up.
- **Xeneon Edge map:** the details of cities and stations were cut off at the bottom. They now fit, split into pages.
- **Your ship, not someone else's:** every ship and vehicle now shows its own silhouette in the cockpit, seen from above. Many used to show a Hornet. The rear view for landing and the hologram in the PC window are complete too.
- **Easier-to-read button names:** larger text now makes them grow on small tablets too, where they used to come out smaller than at the normal size. Double buttons and status tags grow as well.
- **12-hour clock:** pick 24 h or 12 h (AM/PM) in the PC window, under Settings. It applies to all your screens.
- **Closing, your way:** the first time you close the PC window, it asks whether to close CommandGlass or keep it in the tray. You can change it later in Settings.
- **More data from your own game:** each ship's cargo and type, and the refining methods, now come from your game files instead of UEX. UEX still provides prices, terminals and each refinery's yield.
- **Telemetry passphrase:** if you pasted one by hand and later change it in the game, CommandGlass now tries the game's own passphrase instead of staying on "Passphrase rejected".
- **Clearer error report:** it says where you installed the app from and how the last update went.

## 0.2.3-beta — 2026-12-28

- **Ahora, rediseñada:** cabe entera, sin deslizar, y sus tarjetas son las de la cabina: salud con los medidores del juego, jurisdicción con armisticio y CrimeStat, y los escudos, el casco y el combustible de tu nave.
- **Sin deslizar en ninguna pantalla:** Contratos, Comercio, Combate, Minería, Contactos, Bitácora, Archivo y los datos de telemetría caben enteros. Lo largo va en pestañas y páginas, con botones grandes para pasar de una a otra.
- **Texto a tu gusto en todo el tablet:** todas las secciones crecen con el tamaño que eliges en la ventana del PC. La letra más pequeña es ahora mayor.
- **Un mismo estilo en toda la app:** las fichas de la cabina, en todas las pantallas. Y cada color significa siempre lo mismo: azul se toca, cian es un dato, y verde, ámbar y rojo dicen si algo va bien, avisa o falla.
- **Teclado numérico normal en el escáner:** 1-2-3, 4-5-6, 7-8-9, en el tablet y en la Xeneon Edge.
- **La hora local, en Ahora:** la tarjeta Ubicación enseña en grande la hora del sitio donde estás, si es de día o de noche y cuánto falta para que cambie. Sale sola; si el juego solo dice el planeta, eliges el sitio en el mapa.
- **Salvamento en la Reclaimer:** al sentarte en el puesto de fracturar se abre Salvamento, no la página de la nave.
- **Botones de salvamento:** nuevo «Modo salvamento», que dice si está activo, y los haces de fractura y de desintegrar, también en la página del piloto. Esos dos van con tu tecla, con el juego delante. Los de la tarjeta, que solo eligen la herramienta, están ahora bajo «Seleccionar».
- **Minería:** nuevo botón «Modo minería», que dice si está activo, en la página del piloto y en la de las torretas. Si la potencia del láser va con el ratón, el botón lo dice en vez de parecer disponible.
- **Naves de minería y salvamento, reconocidas:** la Prospector, la Golem, la MOLE, la Vulture, la Fortune y la Salvation abren su página al sentarte, también en el puesto de láser del copiloto de la MOLE. En modo NAV vuelve la de vuelo.
- **Arreglado:** a veces Minería se quedaba en «Leyendo los datos» aunque ya los tuviera.

**English**

- **Now, redesigned:** it fits on one screen with no scrolling, and its cards match the cockpit: health with the game's gauges, jurisdiction with armistice and CrimeStat, and your ship's shields, hull and fuel.
- **No scrolling on any screen:** Contracts, Trade, Combat, Mining, Contacts, Logbook, Archive and the telemetry data all fit. Long content goes into tabs and pages, with large buttons to move between them.
- **Text your way across the tablet:** every section grows with the size you pick in the PC window, and the smallest text is now bigger.
- **One look across the app:** the cockpit's cards on every screen. And each colour always means the same thing: blue can be tapped, cyan is a reading, and green, amber and red say whether something is fine, needs attention or has failed.
- **A normal number pad in the scanner:** 1-2-3, 4-5-6, 7-8-9, on the tablet and the Xeneon Edge.
- **Local time on the Now screen:** the Location card shows the time where you are in large type, whether it's day or night and how long until it changes. It's automatic; if the game only says which planet you're on, you pick the place on the map.
- **Salvage in the Reclaimer:** taking the fracture seat now opens Salvage instead of the ship page.
- **Salvage buttons:** a new "Salvage mode" button that shows whether it's on, and the fracture and disintegrate beams, now on the pilot page too. Those two use your key bind, with the game in front. The ones on the card, which only select the tool, are now under "Select".
- **Mining:** a new "Mining mode" button that shows whether it's on, on the pilot page and the turret page. If laser power is on your mouse, the button now says so instead of looking available.
- **Mining and salvage ships recognised:** the Prospector, Golem, MOLE, Vulture, Fortune and Salvation open their own page when you sit down, including the copilot's laser seat in the MOLE. In NAV mode the flight page comes back.
- **Fixed:** Mining sometimes stayed on "Reading the game's mining data" even though it already had it.

## 0.2.2-beta — 2026-12-28

- **Ya no hace falta la clave de UEX:** los precios, las rutas y las refinerías salen desde el primer momento, sin crear ninguna cuenta. Si tenías una clave guardada, CommandGlass la borra de tu PC.
- **Se acabó la configuración inicial:** la primera vez abre directamente con el tutorial, donde también eliges el idioma. Si no encuentra Star Citizen, te lleva a elegir su carpeta.
- Si UEX no responde, Comercio y Minería lo dicen claro, usan los últimos precios guardados y lo vuelven a intentar solos.

**English**

- **No more UEX key:** prices, routes and refineries work from the start, with no account to create. If you had a key saved, CommandGlass deletes it from your PC.
- **No more initial setup:** the first time, it opens straight into the tutorial, where you can also pick your language. If it can't find Star Citizen, it takes you to choose its folder.
- If UEX doesn't respond, Trade and Mining say so clearly, use the last saved prices and try again on their own.

## 0.2.1-beta — 2026-12-28

- **Hora local en todos los planetas y lunas:** si es de día o de noche en cada sitio y cuánto falta para que amanezca o anochezca, con la hora también en tu reloj. Contrastado con herramientas de la comunidad.
- **La noche se ve en el mapa 3D:** media esfera en sombra, y en la lista de cada planeta, qué sitios tienen sol ahora.
- **Tu viaje te dice si llegarás de día o de noche** cuando vas hacia un sitio en tierra.
- **En la cabina, a pie o en un vehículo,** la tarjeta de Navegación enseña cuánto queda de luz. En sitios donde el juego solo dice el planeta, como Nyx I, elige dónde estás en el mapa.
- Si un parche grande puede haber cambiado los giros, pone «sin comprobar» en vez de darte una hora que quizá no sea.
- **Vista de aterrizaje:** al bajar con el tren fuera, la tarjeta de vuelo enseña tu nave por detrás acercándose al suelo, la altura, los segundos que quedan, si bajas suave, rápido o tienes que frenar, y cuánto te vas de lado. Vuelve sola al posarte, si subes o si te disparan, y se quita con un toque. Se puede apagar en Ajustes, en la ventana del PC.
- **El aviso de proximidad es más claro:** ámbar si hay algo en tu camino y rojo, con «Frena», si vas a chocar. Dice si está abajo, arriba o hacia donde vas, según cómo te mueves; el juego no da qué es ni a qué distancia.
- **«Saca el tren»** si vas a posarte con él recogido.
- La etiqueta «Armisticio» de los botones ya cambia de idioma al momento.

**English**

- **Local time on every planet and moon:** whether it's day or night at each place and how long until sunrise or sunset, also shown in your own time. Cross-checked with community tools.
- **See the night on the 3D map:** half the globe in shadow, and each planet's list shows which places have sunlight right now.
- **Your trip tells you if you'll arrive in daylight or at night** when you're heading to a place on the ground.
- **In the cockpit, on foot or in a vehicle,** the Navigation card shows how much daylight is left. Where the game only gives the planet, as on Nyx I, pick where you are on the map.
- If a major patch may have changed how planets turn, it says "not checked" instead of showing a time that could be wrong.
- **Landing view:** as you descend with the gear down, the flight card shows your ship from behind closing in on the ground, your height, the seconds left, whether you're coming down smoothly, fast or need to slow down, and how much you're drifting sideways. It goes back by itself once you touch down, climb or get shot at, and one tap dismisses it. You can turn it off in Settings, in the PC window.
- **A clearer proximity warning:** amber when something is in your path, and red with "Brake" when you're about to hit it. It says whether it's below, above or in your path, based on how you're moving; the game doesn't tell us what it is or how far.
- **"Lower gear"** if you're about to land with it up.
- The "Armistice" tag on buttons now switches language right away.

## 0.2.0-beta — 2026-12-27

- **Mapa nuevo en 3D**, con los planetas, las lunas y los puestos del juego en su sitio exacto. En el tablet, gíralo con un dedo y acércalo con dos. En la Xeneon Edge ocupa toda la pantalla y lo enseña todo a la vez, sin pestañas ni scroll.
- **Tu viaje en directo:** cuánto falta y qué te espera al llegar: si cabe tu nave, qué servicios hay y quién manda. Sin salto, lo más cercano para reparar, curarte, vender o refinar.
- **La ficha de cada sitio:** servicios, qué comprar allí y dónde venderlo, y cuántas veces has estado. En planetas y lunas, qué se mina. Puedes seguir un sitio para tenerlo siempre a mano.
- **Marcadores orbitales (OM-1 a OM-6)** en cada planeta y luna, y los tres más cercanos a cada puesto. Nyx I sale con sus 25 centros.
- **Busca por nombre o por servicio**, lo más cercano primero. En la Xeneon hay 14 filtros de un toque y un teclado en pantalla.
- **Mapa, contratos y reclamos salen de los archivos de tu juego** y se ponen al día solos con cada parche. Más contratos tienen ficha: reputación con cada facción, naves que esperar, objetos que te da y blueprints posibles.
- **La ventana del PC es nueva**, con el estilo de la cabina y cuatro pestañas: Conectar, Juego, Ajustes y Ayuda. Enseña tu nave en holograma y el fondo cambia con el sistema.
- **Aviso de impactos:** un marco rojo alrededor del juego cuando te dan, más fuerte si el daño llega al casco. Viene apagado: enciéndelo en Ajustes. El juego tiene que estar en ventana o sin bordes.
- **Tutorial de un minuto** la primera vez que abres CommandGlass. Puedes repetirlo desde Ayuda.
- **Las torretas de minería y salvamento tienen su propia página**, con las teclas del láser o de los rayos primero y más grandes, y una tarjeta nueva de Salvamento.
- **Texto de los botones más grande:** Normal, Grande o Extra grande, aparte para la Xeneon y para los tablets.
- **El idioma, el sonido de los avisos y tu token de UEX** se cambian en la ventana del PC, y las pantallas se actualizan al momento.
- **Más ligera mientras juegas:** la primera vez tras cada parche ya no se queda congelada unos segundos, y el tablet gasta menos batería.
- En el tablet, todas las secciones tienen los mismos márgenes, y Minería, Salvamento y Escáner abren con sus propias teclas. En pantallas bajas, como la Galaxy Tab A8, el HUD de vuelo sale entero.
- **Si el navegador del tablet es antiguo, te lo dice** y te explica cómo actualizarlo, en vez de quedarse en negro. Y si falla una sección, las demás siguen funcionando.
- En Ahora, el saldo de la sesión ya no se parte en dos líneas y el contrato que sigues no sale repetido.

**English**

- **New 3D map**, with the game's planets, moons and outposts exactly where they are. On the tablet, turn it with one finger and zoom with two. On the Xeneon Edge it fills the whole screen and shows everything at once, with no tabs or scrolling.
- **Your trip, live:** how long is left and what's waiting when you arrive: whether your ship fits, the services and who's in charge. Not jumping? See the closest place to repair, heal, sell or refine.
- **A card for every place:** services, what to buy there and where to sell it, and how many times you've been. For planets and moons, what you can mine. Follow a place to keep it close at hand.
- **Orbital markers (OM-1 to OM-6)** on every planet and moon, and the three closest to each outpost. Nyx I shows its 25 hubs.
- **Search by name or by service**, nearest first. The Xeneon has 14 one-tap filters and an on-screen keyboard.
- **Map, contracts and claims come from your own game files** and update themselves with every patch. More contracts have a card: reputation with each faction, ships to expect, items you get and possible blueprints.
- **The PC window is new**, with the cockpit's look and four tabs: Connect, Game, Settings and Help. It shows your ship as a hologram, and the background changes with the system.
- **Hit warning:** a red frame around the game when you take damage, stronger if it reaches the hull. It's off by default: turn it on in Settings. The game has to run windowed or borderless.
- **One-minute tutorial** the first time you open CommandGlass. You can replay it from Help.
- **Mining and salvage turrets have their own page**, with the laser or beam keys first and larger, and a new Salvage card.
- **Larger button text:** Normal, Large or Extra large, set separately for the Xeneon and for tablets.
- **Language, alert sound and your UEX token** are now set in the PC window, and your screens update right away.
- **Lighter while you play:** the first start after each patch no longer freezes for a few seconds, and the tablet uses less battery.
- On the tablet, every section has the same margins, and Mining, Salvage and Scanning open with their own keys. On short screens, like the Galaxy Tab A8, the flight HUD is no longer cut off.
- **If your tablet's browser is too old, CommandGlass tells you** and explains how to update it, instead of showing a black screen. And if one section fails, the others keep working.
- In Now, the session balance no longer breaks into two lines and the contract you're tracking isn't listed twice.

## 0.1.17-beta — 2026-12-22

- **La telemetría manda en todo.** Sitio, ley, nave y saldo salen de la telemetría oficial del juego; el registro solo se usa para lo que ella no da. Si juegas sin ella, CommandGlass te dice dónde encenderla: Opciones › Comms, FOIP, VR & Head Tracking › «Game Telemetry».
- **Comercio, Mapa y Minería te siguen al momento.** Comercio ya no se queda en una estación donde no estás ni dice que el juego está cerrado mientras juegas.
- **La cabina ya no tiene pestañas en las tarjetas:** lo enseñan todo a la vez, para no soltar los mandos, con el aspecto del mobiGlas. El salto sale con su destino y su cuenta atrás, y los avisos ya no tapan datos.
- **A pie, el estado del cuerpo es como la app de salud del mobiGlas:** sus medidores y sus iconos, más grandes y nítidos en la Xeneon, con el esqueleto en el centro. La presión ya sale bien.
- **De torretero, la tarjeta Tiro** agrupa las armas iguales y dice cuál falla, enseña los escudos de la nave por cada lado y si el piloto está cargando un salto.
- **Sin señal del juego, la cabina se queda sin corriente:** instrumentos apagados y una alarma que dice qué pasa y cómo arreglarlo. Al abrir el juego, conecta en segundos.
- **Perfil de teclas desde la ventana del PC.** Si algún botón no tiene tecla y la telemetría no lo acepta, crea un perfil con una para cada uno, sin perder las tuyas. Lo copias a la carpeta de controles, lo cargas en el juego y CommandGlass comprueba que están todas. Solo usa teclas que se llaman igual en cualquier teclado, guarda antes una copia de tu configuración y no escribe nada en la carpeta del juego.
- **Tu saldo real en Comercio**, que también es el presupuesto de las rutas de Mercado, y cuánto has ganado o perdido en la sesión: en Ahora, Comercio y Archivo.
- **Mejores rutas recuerda tu nave,** o la que elijas por defecto, con su carga y los filtros. Reconoce más naves, como la Constellation Mk V Centaurus.
- **Contratos marca el que sigues en el juego**, con quién lo da y cuánto queda, y avisa a los 2 minutos del final. Si cambias de servidor y no se ha perdido, vuelve enseguida a la lista.
- **Avisos de CrimeStat:** cuando sube y cuando se borra.
- En la barra de la cabina, «Nave perdida · reclamar» ya no se parte en dos líneas.

**English**

- **Telemetry comes first everywhere.** Place, law, ship and balance come from the game's official telemetry; the log is only used for what it doesn't give. If you play without it, CommandGlass tells you where to turn it on: Options › Comms, FOIP, VR & Head Tracking › "Game Telemetry".
- **Trade, Map and Mining follow you right away.** Trade no longer gets stuck on a station you've left or says the game isn't running while you play.
- **No more tabs in the cockpit cards:** they show everything at once, so your hands stay on the controls, with the mobiGlas look. The jump shows its destination and countdown, and alerts no longer cover data.
- **On foot, your body status looks like the mobiGlas health app:** its gauges and icons, larger and sharp on the Xeneon, with the skeleton in the middle. Pressure is right now.
- **As a gunner, the Gunnery card** groups identical weapons and says which one is failing, shows the ship's shields on each side and whether the pilot is spooling a jump.
- **With no signal from the game, the cockpit loses power:** dark instruments and an alarm that says what's wrong and how to fix it. When the game starts, it connects within seconds.
- **Key profile from the PC window.** If a button has no key and telemetry doesn't accept it, it makes a profile with a key for each one, keeping yours. You copy it to the controls folder, load it in the game, and CommandGlass checks they're all there. It only uses keys with the same name on any keyboard, saves a backup of your settings first and writes nothing in the game folder.
- **Your actual balance in Trade**, which is also the budget for Market routes, and how much you've earned or lost this session: in Now, Trade and Archive.
- **Best routes remembers your ship,** or the default one you pick, with its cargo and the filters. It recognises more ships, such as the Constellation Mk V Centaurus.
- **Contracts marks the one you're tracking in game**, with who offers it and how long is left, and alerts you 2 minutes before the end. If you change servers and it wasn't lost, it comes back to the list right away.
- **CrimeStat alerts:** when it goes up and when it's cleared.
- In the cockpit bar, "Ship lost · claim" no longer wraps onto two lines.

## 0.1.16-beta.2 — 2026-12-20

<!-- silenciosa: corrección sin aviso en Discord -->

- **Los botones encendidos se iluminan enteros** (borde, brillo e icono), no solo su etiqueta: tren, luces, energía, escudos, motores, armas, IFCS… Las luces de la nave dicen también cuándo están apagadas.
- **El botón del casco dice si lo llevas puesto o quitado**, con lo que registra el juego. La linterna no puede: el juego no dice si está encendida.
- **Naves perdidas, con el reclamo actual:** se reclaman al momento en una terminal ASOP, con el equipamiento asegurado (el coste lo da el juego) o con el de serie, gratis. Fuera la cuenta atrás y la tasa de urgencia, que eran del sistema anterior.
- En la cabina, los avisos salen solo en su barra; antes salía además una tarjeta flotante con el mismo aviso.
- En el tablet, el adorno de arriba salía repetido en la cabina.
- En el anillo de escudos, la nave ya no pisa los porcentajes ni el casco.

**English**

- **Buttons that are on now light up entirely** (border, glow and icon), not just their tag: landing gear, lights, power, shields, engines, weapons, IFCS… Ship lights also say when they're off.
- **The helmet button says whether you're wearing it**, from what the game logs. The flashlight can't: the game doesn't say whether it's on.
- **Lost ships, with the current claim system:** you claim them right away at an ASOP terminal, with your insured loadout (the game shows the cost) or the default one, free. The countdown and expedite fee from the old system are gone.
- In the cockpit, alerts only show in its bar; before, a floating card repeated the same alert.
- On the tablet, the top ornament showed twice in the cockpit.
- In the shield ring, the ship no longer overlaps the percentages or the hull.

## 0.1.16-beta — 2026-12-20

- **En la tableta, Mandos y Telemetría son ahora una sola sección: Cabina**, con la misma lógica que la de la Xeneon:
  - los mismos grupos y páginas, que cambian solas según tu puesto;
  - la tarjeta principal a todo lo ancho (HUD de vuelo, tablero, minería, ingeniería, tiro o cuerpo);
  - las teclas con icono, color y estado, una fila cada vez, con pestañas;
  - abajo, dónde estás, la ley, el contrato, el salto y Emergencia.

  En vertical, Navegación y Contrato van debajo de la principal. La telemetría completa (todos los datos, la depuración y cómo activarla) está en el botón Datos. Los mandos completos y su búsqueda, en la lupa. Los enlaces a Mandos y a Telemetría llevan a la cabina.

- **Cabina nueva para la Xeneon Edge, organizada por estados como el Stream Deck oficial.**
  - A la izquierda, cinco grupos: Piloto (Vuelo, Minería, Salvamento y Escáner), Tripulación (Nave, Armas e IFCS), Personaje, Social y tus botones.
  - La página sigue tu puesto y el modo del puesto. Si eliges otra, se queda hasta que te levantes o cambies de asiento.
  - Arriba, seis tarjetas de instrumentos. Algunas se adelantan solas: el salto cuántico, el CrimeStat, los escudos o el casco bajos y un objetivo nuevo.
  - Abajo, 36 teclas con su estado. En las cuatro páginas de Piloto, las dos primeras filas no se mueven; solo cambia la del trabajo.
  - **Cada situación empieza por su tarjeta principal**, grande y con el aspecto del HUD del juego. Vehículo de tierra: cuadro de coche con velocímetro, el objetivo del contrato y dónde estás en el centro, escudos y casco, combustible y armas; si el juego no manda los datos del vehículo (el Ursa no los manda), los relojes salen apagados y se dice. Minería y escáner: teclado de la firma, la roca y las rocas de aquí. Tripulante: ingeniería (escudos, casco, sistemas, combustibles y luces de aviso). Artillero: tiro (armas, señuelos y ruido, cardán, escudos). A pie: estado del cuerpo (heridas en la silueta, salud, oxígeno, temperatura, hambre, sed y casco). Las teclas son algo más bajas para dejarles sitio.
  - **Nueva página Vehículo:** al volante de un rover o un ROC la cabina lo reconoce y enseña sus teclas: arrancar, claxon, freno, turbo, luces…
  - **Pilotando, un HUD de vuelo grande va primero**, con el aspecto del HUD del juego y sus cifras: velocidad, altitud, fuerza G, velocidad vertical y rumbo, la nave con un arco de escudo por cara y el casco, modo maestro, tren, boost y combustibles, todo a la vez. Un misil entrante o un impacto se ven en rojo y en grande.
  - Cada tecla lleva el icono del juego de su función (los que CIG publicó con StarDeck) y el color de su familia: vuelo, energía, nave, comunicación, trabajo, combate, personaje y social. El estado sale en una etiqueta de color.
  - Las teclas llevan un nombre corto; mantenlas pulsadas para ver el nombre oficial. En Editar se cambia cualquier tecla o las tarjetas de una página.
  - Ya no hay huecos vacíos ni scroll.
  - Los módulos que tenías guardados no encajan en la cuadrícula nueva y se quitan, con un aviso. «Mis botones» sigue igual.
- **Gráficos oficiales del juego:**
  - el logo del fabricante de tu nave en el HUD, la tarjeta Piloto, Ahora y la barra de abajo de la tableta;
  - la silueta de tu nave dentro del anillo de escudos (unas 80 naves y vehículos);
  - los iconos de los minerales en Minería y en el escáner, y los de las mercancías en Comercio;
  - en Combate, los iconos del registro de muertes del juego y el logo de cada nave;
  - el menú de la tableta con los iconos de las apps del mobiGlas;
  - a pie, el estado del cuerpo se parece a la pantalla de salud del mobiGlas: constantes en fichas con los iconos del juego a los lados del esqueleto holográfico de sus pantallas médicas, con la zona herida en ámbar o rojo, y traje y entorno a la derecha.
- **Velocímetro digital del vehículo:** la cifra en grande, una barra de segmentos que cambia de color, los m/s, la máxima de la sesión y si aceleras o frenas.
- **Las pantallas que siguen abiertas se ponen al día solas** (el widget de iCUE de la Xeneon, la pestaña del tablet): cuando CommandGlass se actualiza o se reinicia, se recargan con la versión nueva en vez de seguir con la anterior.
- **Si el juego no hace una acción, el botón la manda por tu tecla.** Arregla botones como pedir aterrizaje o el mapa estelar, que daban «El juego no ha hecho la acción». Si fallan varias acciones seguidas, CommandGlass entiende que en el juego tienes apagado «Game Telemetry Actions» y te dice cómo activarlo.
- **Con «Game Telemetry Actions» apagado en el juego, los botones que solo funcionan por la telemetría (la mayoría de los gestos, por ejemplo) ya no parecen disponibles:** dicen «Activar en el juego» y explican dónde. La barra de la cabina lo recuerda mientras siga apagado.
- **A pie, fuera los botones que se manejan con el ratón** (modo interacción, menú radial de consumibles y de granadas, vista libre, personalizar arma), que desde una pantalla no sirven. Entran recargar, combinar munición y el accesorio del arma. El «Menú de fuero interno (MFI)» del juego pasa a llamarse «Menú radial».
- Nuevos estados en los botones: motor cuántico, modo maestro, modo del puesto, crucero, limitador e interruptores de IFCS, puertas, ajustes de armas, repostaje y HUD avanzado.
- Los botones que van por tu tecla (el juego no los ofrece por la telemetría) llevan una muesca ámbar en la esquina en vez de la etiqueta «Tecla». Al mantenerlos pulsados lo explica.
- Al cambiar de servidor, los contratos que el juego pierde ya no se quedan como activos (el juego no lo registra). Si el juego los vuelve a mostrar, vuelven.

**English**

- **On the tablet, Controls and Telemetry are now one section: Cockpit**, with the same logic as the Xeneon's:
  - the same groups and pages, switching by themselves with your seat;
  - the main card full width (flight HUD, dashboard, mining, engineering, gunnery or body);
  - keys with icon, colour and state, one row at a time with tabs;
  - at the bottom, where you are, the law, the contract, the jump and Emergency.

  In portrait, Navigation and Contract sit under the main card. Full telemetry (all the data, debugging and how to turn it on) is behind the Data button. Full controls and their search are behind the magnifier. Links to Controls and Telemetry lead to the cockpit.

- **New Xeneon Edge cockpit, organised by situation like the official Stream Deck plugin.**
  - On the left, five groups: Pilot (Flight, Mining, Salvage and Scanning), Crew (Ship, Weapons and IFCS), Character, Social and your own buttons.
  - The page follows your seat and seat mode. If you pick another one, it stays until you stand up or change seats.
  - At the top, six instrument cards. Some take over by themselves: quantum travel, CrimeStat, low shields or hull, and a new objective.
  - Below, 36 keys showing their state. On the four Pilot pages the first two rows never move; only the work row changes.
  - **Every situation starts with its main card**, large and styled like the game's HUD. Ground vehicle: a car-style cluster with speedometer, the contract objective and where you are in the middle, shields and hull, fuel and weapons; when the game sends no vehicle data (the Ursa doesn't), the gauges stay dark and say so. Mining and scanning: signature keypad, the rock and the rocks here. Crew: engineering (shields, hull, systems, fuel and warning lights). Gunner: gunnery (weapons, decoys and noise, gimbals, shields). On foot: body status (injuries on a silhouette, health, oxygen, temperature, hunger, thirst and helmet). Keys are a little shorter to make room.
  - **New Vehicle page:** at the wheel of a rover or ROC the cockpit recognises it and shows its keys: start up, horn, brake, boost, lights…
  - **When flying, a large flight HUD comes first**, styled like the game's HUD with its digits: speed, altitude, G-force, vertical speed and heading, the ship with a shield arc per face and the hull, master mode, gear, boost and fuel, all at once. An incoming missile or a hit shows big and red.
  - Each key shows the game's icon for its function (the ones CIG released with StarDeck) and the colour of its family: flight, power, ship, comms, work, combat, character and social. Its state shows on a coloured tag.
  - Keys have a short name; hold one to see its official name. Edit lets you change any key or a page's cards.
  - No more empty gaps or scrolling.
  - Your saved modules don't fit the new grid and are removed, with a notice. "My buttons" is unchanged.
- **Official game graphics:** your ship maker's logo in the HUD, the Pilot card, Now and the tablet's bottom bar; your ship's silhouette inside the shield ring (about 80 ships and vehicles); mineral icons in Mining and the scanner and commodity icons in Trade; the game's kill-feed icons and each ship's logo in Combat;, the tablet menu with the mobiGlas app icons; and on foot, body status that looks like the mobiGlas health screen, with the holographic skeleton from the game's medical screens marking injuries in amber or red.
- **Digital vehicle speedometer:** big digits, a segmented bar that changes colour, m/s, the session's top speed and whether you're speeding up or slowing down.
- **Screens that stay open update themselves** (the Xeneon's iCUE widget, the tablet tab): when CommandGlass updates or restarts, they reload with the new version instead of keeping the old one.
- **If the game doesn't do an action, the button sends it with your key.** Fixes buttons such as request landing or the starmap, which said "The game didn't do the action". If several actions fail in a row, CommandGlass assumes "Game Telemetry Actions" is off in the game and tells you how to turn it on.
- **With "Game Telemetry Actions" off in the game, buttons that only work through telemetry (most emotes, for example) no longer look available:** they say "Enable in game" and explain where. The cockpit bar keeps reminding you while it's off.
- **On foot, mouse-driven buttons are gone** (interaction mode, consumable and grenade radial menus, free look, weapon customisation): they're no use from a screen. Reload, combine ammo and the weapon attachment come in. The game's "Personal Inner Thought" is now called "Radial menu".
- New button states: quantum drive, master mode, seat mode, cruise, speed limiter and IFCS switches, doors, weapon settings, refuel mode and advanced HUD.
- Buttons that go through your key (the game doesn't offer them through telemetry) now have an amber notch in the corner instead of the "Key" tag. Long-press explains it.
- After changing servers, contracts the game drops no longer stay active (the game doesn't log it). If the game shows them again, they come back.

## 0.1.15-beta — 2026-12-19

- **Telemetría oficial de la 5.0.** CommandGlass se conecta a la telemetría que CIG ha publicado con la 5.0. Se enciende en el juego: Opciones › Comms, FOIP, VR & Head Tracking › «Game Telemetry» y «Game Telemetry Actions» en Yes. La clave la lee sola de tu perfil del juego; si no la encuentra, se pega en la ventana del PC.
- **Los botones de Mandos y de la cabina funcionan sin teclas.** Si el juego acepta la acción (luces, tren, IFCS, energía, modos del puesto, minería, salvamento, emotes…), el botón se la pide por su nombre: da igual que no tengas tecla asignada o que la tengas en el ratón, y el juego no tiene que estar delante. Lo demás sigue yendo con tu tecla.
- **Más datos en directo:** salto cuántico (carga, calibración, destino y tiempo de llegada), escudos, casco, modo maestro, lugar exacto, jurisdicción, armisticio, CrimeStat y el contrato que sigues con su objetivo. Salen en Ahora, en la cabina y en la pestaña Telemetría, y la cabina pasa sola a Minería o Salvamento con el modo del puesto.
- **Avisos nuevos:** casco crítico, escudos a cero en SCM y poco hidrógeno.
- **Soltar la carga volátil y pedir rescate piden mantener pulsado 1,5 s** también al buscarlos en la chuleta.
- La activación de la 4.10 (la variable `GRPC_CLIENT_SERVER_ENABLED` y «Abrir Star Citizen con telemetría») ya no hace falta: la ventana del PC ofrece quitar la variable.
- El README explica qué datos usa CommandGlass y adónde van, y que es un proyecto no oficial.
- **Minería y el menú caben mejor en tablets Android** como la Galaxy Tab A8: el resultado del escáner sale al lado del teclado y las once secciones se ven sin deslizar, con el zoom de pantalla que trae de fábrica.

**English**

- **Official 5.0 telemetry.** CommandGlass connects to the telemetry CIG released with 5.0. Turn it on in the game: Options › Comms, FOIP, VR & Head Tracking › set "Game Telemetry" and "Game Telemetry Actions" to Yes. It reads the passphrase from your game profile by itself; if it can't find it, paste it in the PC window.
- **Controls and cockpit buttons work without keys.** If the game accepts the action (lights, landing gear, IFCS, power, seat modes, mining, salvage, emotes…), the button asks for it by name: it doesn't matter if it has no key bound or it's on your mouse, and the game doesn't need to be in front. Everything else still uses your key.
- **More live data:** quantum travel (spool, calibration, destination and arrival time), shields, hull, master mode, exact place, jurisdiction, armistice, CrimeStat and the contract you track with its objective. They show in Now, in the cockpit and in the Telemetry tab, and the cockpit switches to Mining or Salvage by itself with your seat mode.
- **New alerts:** hull critical, shields at zero in SCM and low hydrogen.
- **Jettisoning volatile cargo and calling for rescue need a 1.5 s hold** when you find them in the cheat sheet too.
- The 4.10 activation (the `GRPC_CLIENT_SERVER_ENABLED` variable and "Open Star Citizen with telemetry") is no longer needed: the PC window offers to remove the variable.
- The README explains what data CommandGlass uses and where it goes, and that it's an unofficial project.
- **Mining and the menu fit better on Android tablets** such as the Galaxy Tab A8: the scanner result shows next to the keypad and all eleven sections are visible without scrolling, at the tablet's default screen zoom.

## 0.1.14-beta — 2026-12-12

- **Empareja el tablet con un código de 6 dígitos**, si no puedes escanear el QR. Abre en el navegador del tablet la dirección que sale en la ventana del PC y escribe el código. Cambia cada 5 minutos, vale una sola vez y se anula si alguien falla 5 veces.
- **El tablet ya no se desempareja al pasar de LIVE a PTU.** Cada versión del juego guardaba su propia clave; ahora hay una para todas. No tienes que volver a emparejar nada.
- **Pantalla completa en Android.** Un botón arriba, junto al idioma, quita las barras del navegador. Si recargas o sales sin querer, vuelve con el siguiente toque. Gracias a [@kp1304](https://github.com/kp1304) ([#7](https://github.com/robertogeek/CommandGlass/pull/7)).
- **El QR de emparejar ya no se guarda en los registros del PC.** Al abrir esta versión se borran los que hubiera.

**English**

- **Pair your tablet with a 6-digit code** if you can't scan the QR code. Open the address shown in the PC window in your tablet's browser and type the code. It changes every 5 minutes, works only once and is cancelled after 5 wrong tries.
- **Your tablet no longer gets unpaired when you switch from LIVE to PTU.** Each game version kept its own key; now there's one for all of them. You don't need to pair anything again.
- **Full screen on Android.** A button at the top, next to the language, hides the browser bars. If you reload or leave by accident, it comes back with your next tap. Thanks to [@kp1304](https://github.com/kp1304) ([#7](https://github.com/robertogeek/CommandGlass/pull/7)).
- **The pairing QR code is no longer saved in the PC's logs.** Any saved ones are deleted when you open this version.

## 0.1.13-beta — 2026-12-12

- **Telemetría siempre encendida.** Enciende **Telemetría → Activarla siempre** en la ventana del PC una sola vez y abre el RSI Launcher como siempre. Una luz te dice si la habrá: verde, sí; roja, no; ámbar, este juego se abrió sin ella. No toca el juego: guarda una variable en tu usuario de Windows y se quita desde el mismo sitio. En la versión de la Microsoft Store se activa con un comando que copias desde esa misma ventana.
- **Arena Commander ya no se mezcla con el universo.** Hasta ahora sus muertes y naves destruidas contaban como si fueran de tus partidas normales. Ahora van aparte, en su propio panel de **Combate**, con las partidas por modo. Tu historial se vuelve a leer solo al actualizar, así que tus números pueden cambiar.
- **Por qué te estrellaste.** Combate enseña tus últimos choques: con qué nave, a qué velocidad y contra qué (una nave, restos, una roca, una plataforma…), cuando el juego lo dice. También aparecen naves perdidas que antes no salían, porque durante meses el juego solo apuntaba el choque.
- **Nave perdida: cuánto tarda en volver.** Al perder una nave tuya, **Ahora** y la cabina te dicen los minutos de la reclamación normal y de la urgente, con su coste. Tócalo cuando la reclames en el terminal: empieza la cuenta atrás y te avisa cuando está lista.
- **Los botones de Mandos enseñan su estado**, con la telemetría encendida: tren, VTOL, escudos, armas, vuelo acoplado, gimbals, contramedidas que quedan…
- **Mis botones.** Un séptimo modo en **Mandos** con las acciones que tú elijas, hasta 24, con el nombre y el color que quieras. Sale igual en todas tus pantallas y tiene su módulo en la cabina de la Xeneon Edge.
- **Avisos de peligro**, en cualquier pantalla: misil, impactos, escudos o propulsores en rojo, poco oxígeno y salud baja. Funcionan con la telemetría encendida y alguna pantalla usándola (Mandos, Telemetría o la cabina).
- **Cabina:** los avisos salen grandes en la columna de la izquierda, y en Energía hay un botón nuevo para encender y apagar los motores y los nombres ya se leen enteros.

**English**

- **Telemetry always on.** Switch on **Telemetry → Always turn it on** in the PC window just once and open the RSI Launcher as usual. A light tells you if you'll have it: green, yes; red, no; amber, this game was opened without it. It doesn't touch the game: it saves a variable in your Windows user, and you turn it off in the same place. In the Microsoft Store version you turn it on with a command you copy from that same window.
- **Arena Commander no longer mixes with the universe.** Until now its deaths and destroyed ships counted as if they were from your normal sessions. Now they're separate, in their own **Combat** panel, with matches by mode. Your history is read again by itself when you update, so your numbers may change.
- **Why you crashed.** Combat shows your latest crashes: which ship, how fast and into what (a ship, wreckage, a rock, a landing pad…), when the game says so. Lost ships that were missing before show up too, because for months the game only logged the crash.
- **Ship lost: how long until you get it back.** When you lose a ship of yours, **Now** and the cockpit tell you the minutes for a normal and an expedited claim, with its cost. Tap it when you file the claim at the terminal: the countdown starts and you get an alert when it's ready.
- **Controls buttons show their state**, with telemetry on: gear, VTOL, shields, weapons, coupled flight, gimbals, countermeasures left…
- **My buttons.** A seventh mode in **Controls** with the actions you pick, up to 24, with the name and colour you want. It looks the same on all your screens and has its own module in the Xeneon Edge cockpit.
- **Danger alerts**, on any screen: missile, hits, shields or thrusters in red, low oxygen and low health. They work with telemetry on and some screen using it (Controls, Telemetry or the cockpit).
- **Cockpit:** alerts show up large in the left column, and Power has a new button to switch the engines on and off, with names you can read in full.

## 0.1.12-beta — 2026-12-08

- **Cabina de la Xeneon Edge: el escáner de firmas, rehecho para la pantalla.** En la 0.1.11 se veía muy pequeño: el teclado ocupaba solo la mitad de arriba del módulo y el texto era diminuto. Ahora el teclado llena todo el alto, con teclas grandes para tocar con el brazo estirado, y el resultado va con letra de cabina. Sin nada tecleado salen tus últimos escaneos, y con un toque vuelves a ver qué eran.
- **Rocas de aquí**, en la cabina, también se lee mejor: letra más grande, el selector del sitio del tamaño de un botón y las firmas de 1 a 3 rocas en una sola línea.

**English**

- **Xeneon Edge cockpit: the signature scanner, rebuilt for the screen.** In 0.1.11 it looked tiny: the keypad only filled the top half of the module and the text was very small. Now the keypad fills the whole height, with big keys you can tap at arm's length, and the result uses cockpit-size text. With nothing typed it shows your latest scans, and one tap brings back what they were.
- **Rocks here**, on the cockpit, is easier to read too: bigger text, a button-sized place picker and the signatures for 1 to 3 rocks on a single line.

## 0.1.11-beta — 2026-12-08

- **Nuevo: la cabina como widget de iCUE para la Xeneon Edge.** Si usas iCUE con la Xeneon Edge, instálalo con un clic desde la ventana del PC (**O en tu Xeneon Edge, como widget de iCUE → Instalar en iCUE**) o desde el icono de la bandeja, acepta en iCUE y ponlo en tamaño **Extra Large**. La ventana te dice si ya lo tienes y te deja actualizarlo cuando la app trae uno más nuevo. También está suelto en la release (`commandglass_cabina_v.….icuewidget`). Sale la misma cabina que abre la app, así que puedes tenerla en la Edge sin quitar tus otros widgets de iCUE. Necesita CommandGlass abierto en el PC: si está cerrado, el widget te lo dice y la cabina aparece sola en cuanto lo abres.
- **Nuevo: Minería.**
  - **Escáner de firmas:** haz ping, teclea la cifra que sale junto a la roca y te dice qué es y cuántas hay (por ejemplo, 6340 son 2 rocas de Cuantanio). Si hay varias posibilidades, primero las que salen donde estás. Debajo aparecen:
    - la composición de la roca;
    - la inestabilidad y la resistencia;
    - la calidad;
    - si es volátil;
    - la mejor venta;
    - las refinerías con bonificación.
  - **Minerales:** la ficha de cada uno, con sus firmas de 1 a 10 rocas, dónde sale y dónde refinarlo.
  - **Dónde minar:** qué rocas hay en cada planeta, luna, cinturón y punto de Lagrange, y con qué probabilidad.
  - **Refinar:** el rendimiento de cada refinería con cada mineral.
  - **Origen de los datos:** salen de los ficheros del propio juego y se actualizan solos en cada parche. Incluyen los asteroides de tipo C, E, I, M, P, Q y S de las bases mineras. Los precios y las refinerías vienen de UEX, con tu token.
  - **Por qué hay que teclear la firma:** el juego no apunta el escaneo en el registro ni en la telemetría.
- **En la cabina de la Xeneon Edge,** la situación Minería trae el escáner y las rocas del sitio donde estás. Además, se pone sola cuando vas en una nave de minería (y Chatarreo en una de chatarreo), salvo en modo NAV. La sección Minería también sale en el cajón de la izquierda.
- Para colaborar: `npm run widget` empaqueta el widget con la herramienta oficial de Corsair (`icuewidget-cli`).
- Para colaborar: `node scripts/validar-mineria.mjs` compara los datos de minería con los de SCMINER.

**English**

- **New: the cockpit as an iCUE widget for the Xeneon Edge.** If you use iCUE with the Xeneon Edge, install it with one click from the PC window (**Or on your Xeneon Edge, as an iCUE widget → Install in iCUE**) or from the tray icon, accept in iCUE and set it to **Extra Large**. The window tells you whether you already have it and lets you update it when the app brings a newer one. It is also in the release on its own (`commandglass_cabina_v.….icuewidget`). It's the same cockpit the app opens, so you can have it on the Edge alongside your other iCUE widgets. It needs CommandGlass running on the PC: if it's closed, the widget says so and the cockpit shows up by itself as soon as you open it.
- For contributors: `npm run widget` packages the widget with Corsair's official tool (`icuewidget-cli`).
- **New: Mining.**
  - **Signature scanner:** ping, type the number shown next to the rock and it tells you what it is and how many there are (for example, 6340 is 2 Quantainium rocks). If there are several possibilities, the ones found where you are come first. Below it shows:
    - the rock's composition;
    - its instability and resistance;
    - its quality;
    - whether it's volatile;
    - the best sale price;
    - the refineries with a bonus.
  - **Minerals:** a sheet for each one, with its signatures for 1 to 10 rocks, where it spawns and where to refine it.
  - **Where to mine:** which rocks you find on each planet, moon, belt and Lagrange point, and how likely each one is.
  - **Refine:** how much each refinery yields for each mineral.
  - **Where the data comes from:** it's read from the game's own files and updates itself with each patch. It includes the C, E, I, M, P, Q and S-type asteroids from the mining bases. Prices and refineries come from UEX, with your token.
  - **Why you type the signature:** the game doesn't record scans in its log or in the telemetry.
- **On the Xeneon Edge cockpit,** the Mining situation brings the scanner and the rocks where you are. It also switches on by itself when you're in a mining ship (and Salvage in a salvage ship), except in NAV mode. The Mining section is also in the left-hand drawer.
- For contributors: `node scripts/validar-mineria.mjs` compares the mining data with SCMINER's.

## 0.1.10-beta — 2026-12-04

- **Experimental: una cabina para la Corsair Xeneon Edge.** Si tienes la Xeneon Edge (la pantalla táctil alargada de 2560×720) y abres CommandGlass en ella desde la ventana del PC (**O en una pantalla táctil de este PC**), sale una interfaz hecha para ella: sin pestañas arriba, a la izquierda la situación y en el centro módulos que juntan los datos de la telemetría con los botones de Mandos. Solo sale en la Xeneon Edge (se reconoce por el nombre del monitor): en cualquier otra pantalla, aunque sea muy alargada, sigue la de siempre. Se ve igual con Windows al 100, 125 o 150 %.
- **La cabina cambia según lo que haces**: a pie, en tierra, en vuelo, combate (cuando se encienden las luces de impacto o de misil), torreta (también la remota que se maneja desde el asiento del piloto) y tripulante. Lo sabe por la telemetría; sin ella, por el Game.log. Puedes fijar una situación a mano, y en cada una eliges qué módulos salen y en qué orden con **Editar módulos**. Solo cambia lo que ves: nunca pulsa nada por ti.
- En la cabina, las secciones (Contratos, Mapa, Combate…) salen tocando el borde izquierdo y la bitácora tocando el derecho. Mandos completo y la emergencia (tras la tapa, se mantiene 1,5 s) siguen a mano.
- **Casco**: la cabina sabe si llevas el casco puesto, colgado del cinturón o en la mano (el Game.log lo apunta cada vez que lo mueves) y avisa en rojo si la atmósfera no es respirable y no lo llevas puesto.
- **Mandos coge al momento los atajos que cambias en el juego.** Antes, si cambiabas una tecla en las opciones de Star Citizen, había que cerrar y volver a abrir Mandos para que la usara; ahora la usa en unos segundos, en el tablet y en las pantallas del PC.
- Para colaborar: `npm run setup` instala exactamente lo que dice `package-lock.json` (con `npm ci`) y ya no lo reescribe.

**English**

- **Experimental: a cockpit for the Corsair Xeneon Edge.** If you have the Xeneon Edge (the long 2560×720 touchscreen) and open CommandGlass on it from the PC window (**Or on a touchscreen of this PC**), you get an interface made for it: no tabs at the top, your situation on the left and, in the middle, modules that combine telemetry readouts with Controls buttons. It only shows up on the Xeneon Edge (recognised by the monitor's name): any other screen, however wide, keeps the usual one. It looks the same with Windows at 100, 125 or 150 %.
- **The cockpit changes with what you're doing**: on foot, landed, flying, combat (when the hit or missile warning lights come on), turret (including a remote turret operated from the pilot seat) and crew. It knows from the telemetry; without it, from the Game.log. You can pin a situation by hand, and for each one choose which modules show and in what order with **Edit modules**. It only changes what you see: it never presses anything for you.
- In the cockpit, the sections (Contracts, Map, Combat…) slide out from the left edge and the logbook from the right. Full Controls and the emergency actions (behind the cover, hold 1.5 s) are still at hand.
- **Helmet**: the cockpit knows whether your helmet is on, hanging on your belt or in your hand (the Game.log notes it every time you move it), and warns in red if the atmosphere isn't breathable and you're not wearing it.
- **Controls picks up the bindings you change in the game right away.** Before, if you changed a key in Star Citizen's options, you had to close and reopen Controls for it to use it; now it does within a few seconds, on the tablet and on the PC's displays.
- For contributors: `npm run setup` installs exactly what `package-lock.json` says (with `npm ci`) and no longer rewrites it.

## 0.1.9-beta — 2026-11-28

- **El QR va a la red buena.** Si tu PC tiene varias redes (wifi y cable, o una VPN como ZeroTier o Tailscale), el QR ya no sale con la que no toca: usa la tarjeta del PC por la que sale internet. Si hay más de una, debajo del QR eliges otra con un toque y el QR cambia al momento. Si el cortafuegos de Windows no deja entrar al tablet (por ejemplo, porque la red está como pública), lo avisa y te lleva a los ajustes. Idea y primera versión de [@kp1304](https://github.com/kp1304) ([#1](https://github.com/robertogeek/CommandGlass/pull/1)).
- **Novedades**: la primera vez que abres una versión nueva, la ventana del PC te cuenta qué ha cambiado y quién ha colaborado.

**English**

- **The QR uses the right network.** If your PC has several networks (Wi-Fi and cable, or a VPN like ZeroTier or Tailscale), the QR no longer picks the wrong one: it uses the PC's adapter that has internet. If there's more than one, you can pick another one under the QR with a tap and the QR changes right away. If Windows Firewall won't let the tablet in (for example, because the network is set as public), it tells you and takes you to the settings. Idea and first version by [@kp1304](https://github.com/kp1304) ([#1](https://github.com/robertogeek/CommandGlass/pull/1)).
- **What's new**: the first time you open a new version, the PC window tells you what changed and who contributed.

## 0.1.8-beta — 2026-11-23

- **Juego en otro idioma: ahora sí se ve cuándo subes a una nave.** El arreglo de la 0.1.7 no llegaba a quien ya tenía la app instalada: los textos del juego se quedaban guardados de la versión anterior, sin los nuevos. Ahora se vuelven a leer y el historial se procesa de nuevo.
- **Experimental: CommandGlass en una pantalla táctil de este PC.** Sin tablet, ábrelo a pantalla completa en otro monitor (hasta dos a la vez), desde la ventana del PC o desde el icono de la bandeja. Esas ventanas no le quitan el foco al juego al tocarlas, así que **Mandos funciona si la pantalla es táctil**. Con el ratón no: para llegar al otro monitor el juego deja de estar en primer plano. El resto de secciones se pueden usar igual. Cada ventana recuerda su pantalla y su sección.
- Botón **Abrir Star Citizen con telemetría**: avisa de que el RSI Launcher puede seguir abierto en la bandeja aunque no se vea su ventana, y si Windows no deja abrirlo o cerrarlo (por ejemplo, porque está puesto para ejecutarse como administrador) explica qué hacer. Lo que pasa al pulsarlo queda en el informe de diagnóstico.
- **Mandos**: si una tecla no llega a enviarse, el informe de diagnóstico apunta el motivo y qué programa estaba delante. Y si el ayudante de teclado se cierra de golpe, ahora se avisa en vez de dar la tecla por enviada.

**English**

- **Game in another language: boarding a ship now really shows up.** The 0.1.7 fix didn't reach people who already had the app installed: the game texts stayed cached from the previous version, without the new ones. They're now read again and the history is reprocessed.
- **Experimental: CommandGlass on a touchscreen of this PC.** No tablet needed, open it full screen on another monitor (up to two at a time), from the PC window or the tray icon. Those windows don't take focus from the game when you touch them, so **Controls work if the screen is a touchscreen**. Not with the mouse: reaching the other monitor takes the game out of the foreground. The other sections work either way. Each window remembers its display and its section.
- **Open Star Citizen with telemetry** button: it tells you the RSI Launcher may still be running in the tray even if you can't see its window, and if Windows won't let it open or close it (for example, because it's set to run as administrator) it explains what to do. What happens when you press it is now in the diagnostic report.
- **Controls**: if a key can't be sent, the diagnostic report notes why and which program was in front. And if the keyboard helper suddenly closes, you're now told instead of the key being reported as sent.

## 0.1.7-beta — 2026-11-23

- Con el juego en español (u otro idioma), CommandGlass no veía cuándo subías a una nave y te marcaba siempre **a pie**: el aviso «Te has unido al canal 'Nave : Dueño'» lleva un texto dentro de otro y solo se traducía el de fuera. Ahora se entiende (con los packs de zalaca y de 0zzyt0), igual que quién sube y baja de tu nave, y al abrir la app se repasa el historial para que también cuenten las naves de antes.
- **Abrir el Discord** abre la invitación en la app de Discord si la tienes instalada, en vez de en el navegador.
- Arriba en la ventana del PC se ve si estás **al día**, con un botón **Buscar ahora** para comprobar si hay versión nueva sin esperar.

**English**

- With the game in Spanish (or another language), CommandGlass didn't notice when you boarded a ship and always showed you **on foot**: the "You have joined channel 'Ship : Owner'" notification has one text inside another, and only the outer one was translated. It's understood now (with both the zalaca and 0zzyt0 packs), as is who boards and leaves your ship, and when you open the app your history is reprocessed so earlier ships count too.
- **Open Discord** opens the invite in the Discord app if you have it installed, instead of in the browser.
- The top of the PC window shows whether you're **up to date**, with a **Check now** button to look for a new version without waiting.

## 0.1.6-beta — 2026-11-23

- **El token de UEX se pide una sola vez**: ahora es uno para toda la app. Antes se guardaba con el historial de cada versión del juego, y al cambiar a PTU (o volver a LIVE) había que ponerlo otra vez.
- Instrucciones de UEX más claras, con enlace directo: el token es el **Bearer Token** de uexcorp.space/api/apps. No hace falta crear ninguna aplicación y no cambia.
- **Discord de la comunidad**: en la ventana del PC, **Abrir el Discord** te lleva al chat y al foro de CommandGlass para contarnos ideas, fallos y dudas. Cada versión nueva se anuncia allí.

**English**

- **The UEX token is asked only once**: it's now one for the whole app. It used to be stored with each game version's history, so switching to PTU (or back to LIVE) meant entering it again.
- Clearer UEX instructions with a direct link: the token is the **Bearer Token** at uexcorp.space/api/apps. You don't need to create an app, and it never changes.
- **Community Discord**: in the PC window, **Open Discord** takes you to the CommandGlass chat and forum to share ideas, bugs and questions. Every new version is announced there.

## 0.1.5-beta — 2026-11-23

- **Se actualiza sola** (versión de GitHub): al abrirla, CommandGlass mira si hay una versión nueva, la descarga y la instala, y vuelve a abrirse. Si estás jugando no te interrumpe: espera y se instala al salir de la app, o cuando pulses **Instalar y reiniciar** en la ventana del PC. Windows pide permiso para instalarla. La versión de la Microsoft Store la sigue actualizando la Store. Esta 0.1.5 hay que instalarla a mano una última vez.

- Mandos renovado: ocupa toda la pantalla del tablet y tiene seis modos (Nave, Combate, A pie, Minería, Chatarreo y Social), cada uno con un control central (anillo del salto cuántico, panal de objetivos, rueda de armas, láser de minería, cabezales de chatarreo e invitaciones), una fila de conmutadores rápidos y los grupos de botones a los lados. Los botones dicen qué hacen, sin la tecla.
- Abajo, siempre a mano: aceptar y rechazar, mobiGlas, mapa, chat y la emergencia tras una tapa (se mantiene 1,5 s para confirmar).
- Cambia solo entre Nave y A pie según lo que haces en el juego (botón **Auto**), y cada tablet recuerda su modo: puedes tener uno con Combate y otro con Nave.
- Avisa de las funciones que no tienen tecla de teclado en tu perfil del juego (por ejemplo, el láser de minería va con el ratón) y las lista en **Buscar › Sin tecla en Mandos** para que las asignes.
- Nueva pestaña **Telemetría** (experimental), en el sitio de Hangar: si abres el RSI Launcher con la telemetría del juego activada, ves en directo tu salud, oxígeno, hambre, sed, pulso, entorno y saldo, y en la nave las luces de aviso, velocidad, rumbo, hidrógeno, boost, energía de cada sistema, armas y contramedidas. Solo lee datos: no actúa en el juego. Para activarla, la ventana del PC tiene el botón **Abrir Star Citizen con telemetría**, que abre el RSI Launcher con ella encendida (en la versión de la Microsoft Store se hace a mano; la pestaña explica cómo).
- Ventana del PC rediseñada para 1080p o más: se abre a 1920×1080 (maximizada en una pantalla de 1080p) y se ve entera sin scroll. A la izquierda el tablet (QR grande, pasos y tablets conectados); en el centro el juego y la telemetría; a la derecha ajustes, informe de diagnóstico y café.
- Con la app en inglés ya no queda nada en español: las naves de la IA salían como «(IA criminal)» en Combate y en la bitácora, y el instalador solo estaba en español. Ahora el instalador sale en el idioma de Windows (inglés o español).

**English**

- **It updates itself** (GitHub version): when you open it, CommandGlass checks for a new version, downloads and installs it, and opens again. If you're playing it won't interrupt you: it waits and installs when you quit the app, or when you click **Install and restart** in the PC window. Windows asks for permission to install it. The Microsoft Store version is still updated by the Store. This 0.1.5 has to be installed by hand one last time.
- Controls redesigned: it fills the whole tablet screen and has six modes (Ship, Combat, On foot, Mining, Salvage and Social), each with a central control (quantum jump ring, target honeycomb, weapon wheel, mining laser, salvage heads and invitations), a row of quick toggles and button groups on both sides. Buttons say what they do, without the key.
- Always at hand at the bottom: accept and decline, mobiGlas, map, chat and the emergency actions behind a cover (hold 1.5 s to confirm).
- It switches between Ship and On foot by itself depending on what you're doing in the game (**Auto** button), and each tablet remembers its mode: you can have one on Combat and another on Ship.
- It flags the functions that have no keyboard key in your game profile (for example, the mining laser is on the mouse) and lists them under **Search › Unbound in Controls** so you can bind them.
- New **Telemetry** tab (experimental), where Hangar used to be: if you open the RSI Launcher with the game's telemetry turned on, you see your health, oxygen, hunger, thirst, heart rate, environment and balance live, and in a ship the warning lights, speed, heading, hydrogen, boost, power to each system, weapons and countermeasures. It only reads data: it never acts in the game. To turn it on, the PC window has an **Open Star Citizen with telemetry** button that opens the RSI Launcher with it on (in the Microsoft Store version it's done by hand; the tab explains how).
- PC window redesigned for 1080p and up: it opens at 1920×1080 (maximized on a 1080p screen) and shows everything without scrolling. The tablet on the left (big QR code, steps and connected tablets); the game and telemetry in the middle; settings, diagnostic report and coffee on the right.
- With the app in English, nothing is left in Spanish: AI ships showed up as "(IA criminal)" in Combat and the logbook, and the installer was only in Spanish. The installer now follows your Windows language (English or Spanish).

## 0.1.4-beta — 2026-11-22

- UEX vuelve a funcionar cuando tu operadora bloquea parte de Cloudflare (pasa en España durante el fútbol): si su dirección principal no responde, CommandGlass usa la otra.

**English**

- UEX works again when your internet provider blocks part of Cloudflare (it happens in Spain during football matches): if its main address doesn't respond, CommandGlass uses the other one.

## 0.1.3-beta — 2026-11-21

- Los avisos del juego se entienden en cualquier idioma, también con traducciones de la comunidad (como la de Ozzyto): contratos, zonas, heridas, delitos, recompensas…
- Ya arranca con logs enormes: había jugadores con un Game.log archivado de 600 MB y la app se quedaba sin abrir. Ahora se leen por partes y con poca memoria.
- Si algo impide arrancar, la ventana dice el motivo real (puerto ocupado, puerto reservado por Windows, error al leer el historial) y tiene **Reintentar** y **Abrir carpeta del registro**.

**English**

- Game notifications are understood in any language, including community translations: contracts, zones, injuries, crimes, rewards…
- It now starts with huge logs: some players had a 600 MB archived Game.log and the app never opened. Logs are now read in parts, using little memory.
- If something stops it from starting, the window shows the real reason (port in use, port reserved by Windows, error reading the history) with **Retry** and **Open log folder**.

## 0.1.2-beta — 2026-11-19

- Toda la interfaz en español y en inglés, con selector de idioma.
- El mapa usa el starmap del propio juego en cada parche (Stanton, Pyro y Nyx, con sus estaciones, puestos y saltos).
- Informe de diagnóstico para mandarnos si algo falla, y registro de la app.

**English**

- The whole interface in English and Spanish, with a language switch.
- The map uses the game's own starmap for each patch (Stanton, Pyro and Nyx, with their stations, outposts and jumps).
- A diagnostic report you can send us if something goes wrong, and an app log.

## 0.1.1-beta — 2026-11-19

- Ventana de Windows: logo «Made by the Community» y avisos de CIG.
- Botón para invitarnos a un café por PayPal (solo en la ventana del PC).

**English**

- Windows window: "Made by the Community" logo and CIG notices.
- A button to buy us a coffee through PayPal (PC window only).

## 0.1.0-beta — 2026-11-19

Primera versión: un mobiGlas en la tablet que lee el Game.log del juego (sin tocar nada del juego).

- **Ahora**: nave, zona, contratos en curso y salud de un vistazo.
- **Bitácora** y **Archivo**: todo lo que pasa en cada partida, con tu historial desde los logs antiguos y resumen anual.
- **Contratos**: historial, estadísticas por tipo y briefing con reputación, cooldown, oleadas y blueprints.
- **Hangar**: naves usadas, equipo personal, flota y fichas con mejoras de componentes.
- **Mapa**, **Contactos**, **Combate**, **Comercio** (cartera estimada y mercado de UEX), refinería y blueprints.
- **Mandos**: botonera táctil y chuleta con tus controles.
- Nombres oficiales del juego, LIVE y PTU, y emparejar la tablet con un QR.

**English**

First release: a mobiGlas on your tablet that reads the game's Game.log (without touching the game).

- **Now**: ship, zone, active contracts and health at a glance.
- **Logbook** and **Archive**: everything that happens in each session, with your history from old logs and a yearly summary.
- **Contracts**: history, stats by type and briefing with reputation, cooldown, waves and blueprints.
- **Hangar**: ships used, personal gear, fleet and spec sheets with component upgrades.
- **Map**, **Contacts**, **Combat**, **Trade** (estimated wallet and UEX market), refinery and blueprints.
- **Controls**: touch button pad and a cheat sheet with your bindings.
- Official game names, LIVE and PTU, and tablet pairing with a QR code.
