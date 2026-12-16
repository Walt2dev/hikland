# HIKLAND_VISION.md — Documento Rector

> **Regla de Oro de HIKLAND:**
> *No desarrollar un juego que tenga muchas cosas que hacer. Desarrollar un mundo donde las cosas que haces cambian lo que puedes hacer después.*

---

## 1. Visión e Identidad Oficial

**HIKLAND** es un mundo abierto persistente donde los jugadores construyen su propia historia mediante exploración, profesiones, comercio, relaciones, descubrimientos y cooperación.

### Filosofía Dominante (A + B + C)
- **A · Mundo vivo y sociedad (Estructura):** Economía, profesiones, propiedades, comercio, barrios vivos y relaciones son la columna vertebral del mundo.
- **B · Aventuras y descubrimiento (Motivación):** Explorar territorios, misterios, constelaciones, ruinas, grutas y la trama de *«El tiempo que falta»* impulsa al jugador a salir del asentamiento.
- **C · Sandbox de posibilidades (Libertad):** Cada jugador elige su ritmo: conducir, volar, fotografiar, tocar música, construir rutas, rescatar mascotas, comerciar o investigar el misterio de las `06:55`.

### Principio Estratégico: Crecimiento Vertical sobre Horizontal
HIKLAND deja de acumular mecánicas aisladas. A partir de hoy, **cada sistema debe tener una relación funcional con al menos otro sistema**; si no la tiene, entra en pausa hasta justificar su lugar en el ciclo principal.

**Filtro obligatorio para toda propuesta nueva (3 preguntas):**
1. *¿Qué problema resuelve?*
2. *¿Con qué sistemas existentes se conecta?*
3. *¿Qué experiencia nueva y duradera aporta al jugador?*

Si una propuesta no responde con claridad las tres preguntas, **no entra en desarrollo**.

---

## 2. Los Cinco Pilares de HIKLAND

Todos los sistemas existentes y futuros se organizan bajo cinco dimensiones de una misma experiencia:

| Pilar | Pregunta que responde | Sistemas actuales que lo integran |
| :--- | :--- | :--- |
| **1. Exploración** | *¿Qué hay más allá?* | Terreno procedural (`terrain.js`, `regions.js`, `world.js`), montañas y grutas (`mountainRanges.js`), costa de Ensenarua (`ensenaruaCoast.js`), minerales por zona (`minerals.js`), flora (`flora.js`), fauna (`wildlife.js`, `rallyFaunaBridge.js`), vehículos (`vehicles.js`, `vehicleWorkshop.js`), exoesqueleto (`exoskeleton.js`), fotografía (`mediaStore.js`) |
| **2. Economía y Profesiones** | *¿Qué puedo aportar al mundo?* | 12 profesiones en 4 eras (`professionsCatalog.js`, `livingCommerce.js`), transporte circular (`circularEconomy.js`), talleres (`vehicleWorkshop.js`), tiendas especializadas (`clothingShops.js`, `musicShop.js`, `shopSystem.js`), catastro (`citizenMarket.js`) |
| **3. Construcción y Pertenencia** | *¿Qué estoy construyendo aquí?* | Casas y propiedades (`realEstate.js`, `houseInterior.js`, `houseAura.js`), huellas físicas en fachadas (faroles, placas, fotos en ventanas), carreteras de jugador (`playerRoads.js`), negocios en barrios vivos (`livingCommerce.js`) |
| **4. Narrativa y Descubrimiento** | *¿Qué historia estoy descubriendo?* | Alma v2 — *«El tiempo que falta»* (`soulEngine.js`), Miztli (`nahualGuide.js`), 12 Casas-Memoria, Sofía Almaraz (Luthier del Mar), constelaciones como archivo (`observatory.js`), nahuales (`nahual.js`), mascotas rescatadas (`pets.js`, `petFollower.js`), cinemáticas de diálogo (`crowd.js`, `sandbox.js`) |
| **5. Comunidad y Cooperación** | *¿Qué podemos lograr juntos?* | Base multijugador (`mpGame.js`, `mpBalloons.js`), Rally como evento comunitario (`rally/`), backend de cuentas/guardados (`api/`), futuros mercados compartidos y eventos de mundo |

---

## 3. El Ciclo de Vida Conectado (Corazón de Diseño)

Todas las actividades principales deben retroalimentar este ciclo único:

```text
EXPLORAR (regiones, montañas, cuevas, cielo, barrios)
   ↓
RECOLECTAR Y APRENDER (minerales exclusivos, flora, fotos, recetas, constelaciones)
   ↓
PRODUCIR (profesiones, forja, taller, transformación real de recursos)
   ↓
COMERCIAR Y COOPERAR (mercados con oferta/demanda, fletes, negocios, otros jugadores)
   ↓
DESARROLLAR EL MUNDO (casas, negocios vivos, infraestructura, huellas permanentes)
   ↓
DESCUBRIR NUEVAS POSIBILIDADES (vehículos especializados, regiones inaccesibles, Casas-Memoria, secretos)
   ↺ (el ciclo vuelve a empezar en una capa más profunda)
```

### Ejemplo Canónico del Primer Ciclo Vertical (Fase 1)
1. Un jugador explora los **Cerros Áridos** o **Riscos de la Cascada** y recolecta minerales exclusivos (`minerals.js`: *Pirita Dorada*, *Obsidiana Volcánica*, *Cuarzo Cristalino*).
2. Los transforma o comercia con la profesión **Herrero** (`livingCommerce.js` / núcleo económico) para forjar **componentes estructurales** (aleaciones, ejes reforzados, núcleos de tracción).
3. Con esos componentes, el **Mecánico** (`vehicleWorkshop.js`) construye o mejora un vehículo especializado (p. ej. **Pick Up 4×4**, **Moto 4×4 de Dunas** o **Tráiler de Carretera** con mayor capacidad/autonomía).
4. Ese vehículo permite escalar rutas remotas, transportar fletes de mayor valor (`circularEconomy.js`) y alcanzar una **Casa-Memoria** o **gruta oculta**, desbloqueando nuevas recetas y fragmentos de *«El tiempo que falta»*.

---

## 4. Auditoría Real de la Arquitectura Actual (Fase 0)

> Inventario técnico verificado sobre el repositorio real (`player/engine/`: **114 módulos JS**, `player/sandbox.js`: ~15.000 líneas, `api/`: 7 endpoints PHP).

### 4.1 Qué ya funciona de forma sólida
- **Motor visual, entorno y optimización:** mundo por chunks (`world.js`), nubes procedurales por estación y marea lunar (`proceduralClouds.js`), atardeceres iridiscentes (`sky.js`), vegetación/suelos (`trees.js`, `vegetation.js`, `groundMaterials.js`), modelos Dixar3D con cabello/ropa fluida (`dixarHumanoid.js`, `dixarHairCloth.js`), cinemáticas de diálogo de 3 planos con NPCs detenidos (`crowd.js`, `sandbox.js`).
- **Narrativa integrada (Alma v2):** prólogo de `06:55` (90s/150s/180s + fallo legible), Miztli con 3 estados de ánimo, memoria de 5 acciones, revelación en 3 capas y rescate sensorial con linterna `60°/30m` + audio WebAudio + zona difusa en minimapa; 12 Casas-Memoria que desbloquean Villa Hikland; huellas físicas 3D (faroles, placas de familia, fotos reales comprimidas en ventanas exteriores); diagrama visual de 5 nodos en Crónica Viva (`9`); NPC recurrente con memoria **Sofía Almaraz (Luthier del Mar)**.
- **Sistemas de mundo y movilidad:** 12 vehículos en taller (`vehicleWorkshop.js`), personalizador 3D previo (`playerCustomizer.js`), 5 tiendas de ropa (`clothingShops.js`), interior 3D reutilizable sin caída de FPS (`houseInterior.js`), mascotas seguidoras (`petFollower.js`), exoesqueleto con jet a gasolina (`exoskeleton.js`), 3 modos de cámara (`H`: 3.ª persona / 1.ª persona / Dron cenital + zoom con scroll).

### 4.2 Sistemas duplicados o solapados (deuda a consolidar)
1. **Tiendas y mercados (5 sistemas paralelos):** `shopSystem.js` + `shopUI.js`, `livingCommerce.js`, `citizenMarket.js`, `clothingShops.js` y `musicShop.js`. Deben converger hacia una sola economía con inventario y precios compartidos.
2. **Propiedades e inmobiliaria (4 capas parciales):** `realEstate.js` (casas con mascotas/espíritus), `playerRoads.js` (casas conectadas), `citizenMarket.js` (catastro) y `livingCommerce.js` (comercios). Necesitan un registro unificado de propiedad.
3. **Diarios y registro de objetivos (5 UIs distintas):** `tutorial.js`, `loreMissions.js`, `parallelLog.js` + `parallelLogUI.js`, `dialogue.js` y `soulEngine.js`. Deben organizarse alrededor de la Crónica Viva (Alma) + Tablero Económico.
4. **Avatares/apariencia (5 archivos):** `avatars.js`, `skinTemplate.js`, `outfits.js`, `playerCustomizer.js`, `clothingShops.js`. Consolidar sobre `playerCustomizer` + `dixarHumanoid`.

### 4.3 Sistemas que hoy siguen siendo simulación visual o colección pasiva
- **`minerals.js`:** recolecta 9 minerales exclusivos por zona y los guarda en colección, pero **aún no se consumen en recetas ni tienen demanda comercial**.
- **`flora.js`:** recoge especímenes de flora, sin conexión todavía a recetas de boticario/curandero.
- **`livingCommerce.js`:** las 12 profesiones en 4 eras y los negocios existen visualmente y abren modales, pero **aún no producen ítems reales ni alteran precios por oferta y demanda**.
- **`vehicleWorkshop.js`:** desbloquea vehículos solo con Draccoins planos, **aún no pide componentes forjados por el jugador o el mercado**.
- **`circularEconomy.js`:** ya tiene contratos de transporte en camión (2+ comercios, tiempo, combustible, horizonte de 10 años), listo para mover **bienes reales del núcleo económico** en lugar de cargas abstractas.

### 4.4 Estado real de persistencia y guardado
- **Snapshot unificado actual (`player/engine/saveGame.js`):** guarda `player`, `profile`, `time`, `waypoint`, `playerRoads`, `clues`, `exoskeleton`, `parallelLog`, `citizenMarket`, `minerals`, `wildAnimals`, `livingCommerce`, `circularEconomy` y `soul` (Alma v2 con fotos en base64 comprimidas).
- **Huecos detectados a cerrar al iniciar Fase 1/Fase 3:**
- **Autoridad de transacciones (Regla arquitectónica obligatoria para MMO):**
  - El guardado local `.hik` (`saveGame.js`) es válido para el modo individual y respaldos locales.
  - Al llegar a **Fase 4 (Multijugador persistente)**, **todas las transacciones económicas** (compras, ventas, fabricación, consumo de insumos, inventarios, propiedades y recompensas de fletes) **deberán ejecutarse bajo autoridad del servidor** (`api/` o backend autoritativo dedicado); el cliente nunca será fuente de verdad para saldos, precios ni inventarios compartidos.

---

## 5. Hoja de Ruta Oficial (6 Fases hacia *HIKLAND · Mundo Vivo 1.0*)

> **Métrica rectora de desarrollo:**
> *¿Un jugador tiene motivos para volver mañana porque lo que hizo hoy produjo consecuencias en el mundo?*

### Fase 0 · Congelar y comprender *(Completada)*
- [x] Alma v2 + cinemáticas de diálogo con NPCs verificadas y guardadas en GitHub.
- [x] Documento rector `HIKLAND_VISION.md` creado con auditoría real de arquitectura, duplicidades y persistencia.
- [x] Unificados `realEstate`, `vehicleWorkshop`, `observatory`, `playerAppearance` y `coreEconomy` dentro del snapshot `.hik` de `saveGame.js`.

### Fase 1 · Núcleo Económico Vertical *(Completada)*
- [x] **Minero → Herrero → Mecánico** implementado en `player/engine/coreEconomy.js` (tecla `7`, Taller Hikland, Pausa, `/forja` / `/mercado`).
- [x] Recursos con procedencia territorial (`minerals.js` → inventario real + XP de Minero).
- [x] Forja del Herrero (`lingote_ferropirita`, `placa_obsidiana`, `nucleo_solar`, `aleacion_hikland`) y Banco del Mecánico (`suspension_4x4`, `eje_carga`, `turbina_altura`, `kit_eficiencia`).
- [x] Taller Hikland (`vehicleWorkshop.js`) y fletes circulares (`circularEconomy.js`) conectados al ciclo real.

### Fase 1.1 · Balance y Validación (*HIKLAND · Economía 1.1*) *(Completada — pendiente aprobación en juego)*
- [x] **Mercado con valoración unitaria simétrica:** compras (`Math.ceil`) y ventas (`Math.floor` sobre stock posterior) valuadas unidad por unidad; cero exploits en `buy→sell`, lotes, *pump & dump*, redondeos y bonos de profesión.
- [x] **Bono del Herrero Niv. 2+ sin arbitraje gratuito:** forja en serie (probabilidad de `+1` unidad consumiendo obligatoriamente los materiales correspondientes + `+50%` XP).
- [x] **Progresión equilibrada + beneficios reales del Mecánico:** curvas XP armonizadas (`~5–7` acciones a Niv. 2) y bonos funcionales del Mecánico Niv. 2+ (`-10%` a `-20%` extra de ensamblaje en Taller + mejora progresiva del `Kit de Eficiencia`).
- [x] **Fletes vinculados a geografía real:** distancia mínima (`>= 220 m`), recurso regional según origen/destino y ajuste `±1` con piso `>= 1` (sin desabasto artificial).
- [x] **Higiene de guardado `.hik`:** partidas antiguas sin subsistemas nuevos inicializan valores limpios sin contaminación entre sesiones.
- [x] **UX guiada:** chip discreto `⛏️→⚒️→🔧 [7]` en HUD, botón **📍 Marcar zona** por región minera y aviso de recetas listas al recolectar minerales.
- [x] **Suite de pruebas reproducible:** `player/tests/verify_economy_1_1.mjs`.

### Fase 2 · Territorio Vivo *(Completada — pendiente prueba en juego)*
- [x] **4 territorios con identidad geográfica y económica** en `player/engine/livingTerritory.js`: **Valle Central**, **Costa de Ensenarua**, **Sierra del Rocío** y **Cerros Áridos**.
- [x] **4 NPCs físicos con nombre y memoria** en el mundo 3D: **Sofía Almaraz** (Valle Central), **Capitán Mateo Ibarra** (Muelle de Ensenarua), **Maestra Elena Quiroz** (Sierra del Rocío) y **Don Tomás Beltrán** (Cerros Áridos), todos conectados a las cinemáticas de diálogo de 3 planos y conscientes de tus profesiones, vehículos construidos y acciones de días anteriores.
- [x] **Reputación regional (`Forastero → Conocido → Aliado → Ciudadano de Honor`)**, lugares secretos desbloqueables, reliquias territoriales, **Acontecimientos Regionales diarios** y **Encargos Regionales finitos (1/día/región)** integrados en la pestaña `🗺️ Territorios Vivos` (`[7]`) y persistidos en `.hik` sin alterar los `0` exploits del Mercado Vivo.
- [x] **Suite de pruebas reproducible:** `player/tests/verify_territory_fase2.mjs`.

### Fase 3 · Sociedad y Propiedades *(Completada — pendiente prueba en juego)*
- [x] **Especialización Gremial del Jugador** (`Gremio de Mineros`, `Gremio de Herreros`, `Gremio de Mecánicos y Transportistas`) en `player/engine/societyNetwork.js` con cambio acotado a 1/día y bonos reales (`+15%` XP + ventajas vecinales).
- [x] **Propiedades y Negocios Vivos con Producción Real:** abastece un negocio hoy consumiendo insumos reales → recoge al amanecer siguiente (`readyDay = day + 1`) el producto fabricado + dividendo vecinal + prosperidad de barrio (máx. 1 ciclo/día/negocio, cero producción gratuita).
- [x] **4 Proyectos Cooperativos de Barrio y Evolución de Prosperidad** (`Asentamiento Inicial → Barrio Próspero → Comunidad Floreciente`): aportes discretos de materiales reales que levantan un monumento/baliza 3D permanente en el barrio (estructura lista para aportes multi-jugador en Fase 4).
- [x] **Acuerdos Comerciales entre Comercios (Trueque 1:1 diario):** intercambio directo de recursos entre regiones desbloqueado por cantidad de comercios activos sin imprimir dinero.
- [x] Integrado como pestaña **`🏘️ Sociedad y Barrios`** dentro de `[7]` (`/sociedad`, `/barrios`, `/gremio`) y persistido en `.hik` con higiene para partidas antiguas.
- [x] **Suite de pruebas reproducible:** `player/tests/verify_society_fase3.mjs`.

### Fase 4 · Multijugador Persistente (Servidor Autoritativo) *(Completada — listo para pruebas en servidor)*
- [x] **Backend autoritativo PHP** en `api/world_economy.php` con bloqueo atómico `flock(LOCK_EX)`, tokens de sesión firmados por jugador (`api/data/.htaccess` protege los archivos de estado) y ledger auditable de transacciones.
- [x] **Mercado Global Compartido (AMM `0` exploits)**, forja autoritativa, rate-limit en extracciones, **Proyectos Cooperativos Globales multi-jugador** y **Mercado P2P con custodia (`escrow`) + tasa 5%** (prohíbe auto-compra, duplicación o inyección de precios/saldos desde cliente).
- [x] **Cliente autoritativo con degradación limpia** en `player/engine/worldSync.js` integrado como pestaña **`🌐 Mundo Compartido`** dentro de `[7]` (`/mmo`, `/servidor`, `/p2p`), manteniendo el Modo Local `.hik` intacto cuando no hay servidor PHP activo.
- [x] **Suite de pruebas autoritativa y anti-cheat reproducible:** `player/tests/verify_server_fase4.php`.

### Fase 5 · Mundo Vivo y Narrativa Integrada *(Completada — HIKLAND · Mundo Vivo 1.0 cerrado)*
- [x] **Pulso del Tiempo (`06:55 → 06:56 → 06:57 → 06:58 → 06:59 → 07:00 · Nuevo Amanecer`)** en `player/engine/soulEngine.js`: cada avance real en Economía 1.1 (oficios/vehículos), Territorio Vivo (reputación/reliquias), Sociedad (proyectos cooperativos) y Alma v2 (Casas-Memoria/constelaciones/Miztli) devuelve 1 minuto real al reloj del mundo.
- [x] **Consecuencia ambiental y narrativa compartida:** al alcanzar las `07:00`, el reloj de pared de `houseInterior.js` y el núcleo central de la Crónica Viva (`[9]`) pasan de `06:55` a `07:00` en dorado; Miztli reacciona a encargos regionales, obras comunitarias (con Eco Diferido a 2 días) y negocios; y los 4 NPCs nombrados (Sofía, Mateo, Elena y Don Tomás) comentan tus obras, tus constelaciones y el avance del reloj.
- [x] **Suite de integración total reproducible:** `player/tests/verify_world_fase5.mjs` (validada junto a las suites de Fase 1.1, Fase 2, Fase 3 y Fase 4).

---

## 6. Coordinación de Equipo y Roles

Para evitar trabajo fragmentado o rediseños contradictorios, todo cambio se divide en tres responsabilidades claras:

- **Dirección del Proyecto (Usuario):** define prioridades, aprueba cambios de arquitectura, evita duplicaciones, valida el tono narrativo y evalúa la experiencia en pruebas reales.
- **Agente A · Arquitecto y Desarrollador (Sistemas):** arquitectura y dependencias, núcleo económico y progresión, lógica de simulación, persistencia (`saveGame.js` / `api/`), sincronización e integración entre módulos.
- **Agente B · Experiencia y Pulido (Calidad):** dirección visual, animaciones, cinemáticas, interfaces y UX, legibilidad emocional, rendimiento gráfico y coherencia audiovisual.

> **Regla de colaboración:** Agente B no altera una mecánica sin respetar el contrato de Agente A; Agente A no introduce pantallas ni flujos sin considerar legibilidad, ritmo y rendimiento visual. Ambos consultan y respetan este `HIKLAND_VISION.md`.
