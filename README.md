# HIKLAND

Juego de aventura y mundo abierto para navegador construido con Three.js. Incluye modos de
sandbox procedural, multijugador local a pantalla dividida, rally, misiones editables y una
version clasica por biomas.

Este repositorio contiene unicamente el codigo y los assets necesarios para jugar, junto con la
API local. Los editores de desarrollo, ejemplos, documentos personales y material no usado por
el runtime se mantienen fuera del repositorio. El launcher de escritorio para Windows y el
sitio publico se iran integrando por fases.

## Estado

- Juego web jugable en local mediante XAMPP/Apache o cualquier servidor estatico con PHP.
- Persistencia actual: `localStorage`, IndexedDB y archivos JSON gestionados por la API PHP.
- En desarrollo: launcher Electron con guardado en `%APPDATA%\Hikland` y autoactualizaciones.
- En desarrollo: landing publica en hikland.xyz con acceso a "Jugar en linea" y descarga.

## Requisitos para ejecutar en local

- Un servidor web con PHP 8 o superior. La forma recomendada en Windows es XAMPP.
- El proyecto debe servirse por HTTP; abrir los HTML con `file://` no funciona por los modulos
  ES y las peticiones `fetch`.

Con XAMPP, coloca la carpeta como `htdocs/jjw/hikland` y abre:

```
http://localhost/jjw/hikland/
```

La raiz redirige al launcher web (`launcher.html`).

## Estructura

```
api/                 Endpoints PHP locales (avatares, garaje, quests, mundos)
audio/               Efectos de sonido del juego
musica/              Musica de ambiente
sonidos/             Audio de la version clasica
player/              Motor del jugador y sandbox
rally/               Modo rally
quests/              Misiones jugables guardadas
taller/              Taller de vehiculos
worlds/              Mundos disenados
libs/three/          Copias locales de Three.js (r128 y r152)
texturas/buildings/  Texturas de edificios usadas por el juego
arboles/             Texturas de suelo usadas por el juego
cielo/               Assets de cielo
portada/             Imagenes de portada usadas por el juego
```

## Datos y guardado

- El progreso del navegador se guarda en `localStorage` e IndexedDB.
- La API PHP escribe avatares, vehiculos, quests y mundos dentro de las carpetas del proyecto.
- Las partidas exportadas usan la extension `.hik`.
- El launcher de escritorio usara una ruta fija: `%APPDATA%\Hikland`.

## Nota de seguridad

La API PHP incluida esta pensada para uso local (XAMPP) y para el launcher de escritorio.
No esta endurecida para exponerse directamente a Internet sin autenticacion, aislamiento por
usuario y proteccion de escritura. La version online usara guardado local del navegador.

## Creditos y licencias

Revisa [CREDITS.md](CREDITS.md). Los assets de audio y modelos pueden tener licencias propias
distintas a las del codigo.

## Repositorio

https://github.com/Walt2dev/hikland
