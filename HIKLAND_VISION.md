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
  - `realEstate.js`, `vehicleWorkshop.js`, `observatory.js` y `playerCustomizer.js` persisten en claves `localStorage` separadas y **todavía no se incluyen dentro del archivo `.hik` de `saveGame.js`**.
  - `api/` ya dispone de `save.php`, `garage.php`, `avatars.php` y `quests.php` en PHP — base real para evolucionar hacia perfiles y persistencia compartida en Fase 3.

---

## 5. Hoja de Ruta hacia *HIKLAND · Mundo Vivo 1.0*

### Fase 0 · Congelar y comprender *(Completada)*
- [x] Alma v2 + cinemáticas de diálogo con NPCs verificadas y guardadas en GitHub.
- [x] Documento rector `HIKLAND_VISION.md` creado con auditoría real de arquitectura, duplicidades y persistencia.
- [ ] **Pendiente inmediato al cerrar Fase 0 / abrir Fase 1:** unificar `realEstate`, `vehicleWorkshop`, `observatory` y `playerCustomizer` dentro del snapshot `.hik` de `saveGame.js`.

### Fase 1 · Construir el Núcleo Económico Vertical *(Próxima prioridad máxima)*
Probar el ciclo completo de principio a fin con **3 profesiones conectadas** antes de expandir al resto de las 12:
1. **Minero** (`minerals.js` → extracción con procedencia territorial y stock real).
2. **Herrero** (`livingCommerce.js` / nuevo `coreEconomy.js` → transforma minerales en lingotes, aleaciones y componentes con receta).
3. **Mecánico** (`vehicleWorkshop.js` → fabrica mejoras/piezas y desbloquea vehículos especializados usando componentes reales + Draccoins).

**Criterios de aceptación de Fase 1:**
- Existe un inventario de recursos/componentes con procedencia regional y persistencia real en `saveGame.js`.
- Los negocios y el mercado ajustan precios según oferta y demanda real (escasez/excedente).
- Los contratos de camión (`circularEconomy.js`) transportan stock real entre comercios y mueven precios locales.
- Al menos 3 vehículos/mejoras del taller requieren componentes producidos por la cadena Minero → Herrero → Mecánico.

### Fase 2 · Un Territorio con Identidad Profunda (*Mundo Vivo 1.0*)
Concentrar densidad y consecuencias en un territorio acotado y memorable (Plaza Central → Cerros Áridos / Cascada → Costa de Ensenarua → Borde del Valle de la Muerte):
- Cada subregión con recursos exclusivos, NPCs con nombre y memoria (ampliando el patrón de Sofía Almaraz a 4–5 figuras clave), rutas comerciales rentables y lugares ocultos.
- La geografía tiene consecuencias económicas y narrativas reales (coste de combustible, tipo de vehículo necesario, demanda local).

### Fase 3 · Persistencia Compartida y Comunidad (Transición a MMO)
Solo cuando el ciclo económico y territorial merezca compartirse:
- Perfiles e identidad persistente de jugador en servidor (`api/`).
- Inventarios, propiedades y mercado entre jugadores sincronizados.
- Eventos comunitarios (Rally estacional, ferias, metas cooperativas de barrio).

### Fase 4 · Progresión de Largo Plazo y Expansión de las 12 Profesiones
- Escalar el modelo probado de las 3 profesiones al resto de las 12 profesiones y sus 4 eras.
- Progresión multidimensional: maestría profesional, reputación regional, colecciones, propiedades vivas, constelaciones y el gran misterio de *«El tiempo que falta»* integrado al mundo persistente.

---

## 6. Coordinación de Equipo y Roles

Para evitar trabajo fragmentado o rediseños contradictorios, todo cambio se divide en tres responsabilidades claras:

- **Dirección del Proyecto (Usuario):** define prioridades, aprueba cambios de arquitectura, evita duplicaciones, valida el tono narrativo y evalúa la experiencia en pruebas reales.
- **Agente A · Arquitecto y Desarrollador (Sistemas):** arquitectura y dependencias, núcleo económico y progresión, lógica de simulación, persistencia (`saveGame.js` / `api/`), sincronización e integración entre módulos.
- **Agente B · Experiencia y Pulido (Calidad):** dirección visual, animaciones, cinemáticas, interfaces y UX, legibilidad emocional, rendimiento gráfico y coherencia audiovisual.

> **Regla de colaboración:** Agente B no altera una mecánica sin respetar el contrato de Agente A; Agente A no introduce pantallas ni flujos sin considerar legibilidad, ritmo y rendimiento visual. Ambos consultan y respetan este `HIKLAND_VISION.md`.
