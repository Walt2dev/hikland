# HIKLAND

Juego de aventura y mundo abierto para navegador construido con Three.js. Incluye modos de
sandbox procedural, multijugador local a pantalla dividida, rally, misiones editables y una
version clasica por biomas.

Este repositorio contiene unicamente el codigo y los assets necesarios para jugar, junto con la
API local. Los editores de desarrollo, ejemplos, documentos personales y material no usado por
el runtime se mantienen fuera del repositorio. Incluye un launcher de escritorio para Windows
basado en Electron y el juego se puede ejecutar tambien desde el navegador.

Sitio publico: [hikland.xyz](https://hikland.xyz/)

## Descargar para Windows

La ultima version esta disponible en
[GitHub Releases](https://github.com/Walt2dev/hikland/releases/latest):

- `Hikland-Setup-1.0.0.exe`: instalador para Windows x64.
- `Hikland-Portable-1.0.0.exe`: version portable, sin instalacion.

El ejecutable no esta firmado digitalmente, por lo que Windows SmartScreen puede mostrar un
aviso la primera vez. Elige "Mas informacion" y "Ejecutar de todas formas" si confias en el
archivo descargado desde este repositorio.

## Estado

- Juego web jugable en local mediante XAMPP/Apache o cualquier servidor estatico con PHP.
- Launcher de escritorio para Windows disponible como instalador y version portable.
- Landing publica en hikland.xyz con acceso al juego web y un editor de avatar (ojos, cabello, ropa y zapatos).
- Primera persona con modelo simple de brazos/arma y armas o municion aleatorias en techos.
- Modo inmobiliario: fantasmas nocturnos capturables con la linterna, casas despejadas, fotos, resenas y venta a NPCs (meta de 100 casas y 100 compradores).
- Guia interactiva opcional de controles, con progreso guardado y boton para saltarla o retomarla.
- El nahual perro tiene saltos mas altos y mas largos que el jugador humano.
- Persistencia actual: `localStorage`, IndexedDB y archivos JSON gestionados por la API local.
- En desarrollo: guardado online con cuentas para la version web.

La landing muestra el acceso al juego en linea y el editor de avatar. El launcher de Windows
sigue disponible en los Releases de GitHub.

## Requisitos para ejecutar en local

- Un servidor web con PHP 8 o superior. La forma recomendada en Windows es XAMPP.
- El proyecto debe servirse por HTTP; abrir los HTML con `file://` no funciona por los modulos
  ES y las peticiones `fetch`.

Con XAMPP, coloca la carpeta como `htdocs/jjw/hikland` y abre:

```
http://localhost/jjw/hikland/
```

La raiz muestra la landing publica. El juego se abre desde `launcher.html`.

## Estructura

```
index.html           Landing publica (hikland.xyz) con editor de avatar
avatar-editor.js     Editor de avatar (ojos, cabello, ropa, mangas y zapatos)
launcher.html        Launcher web del juego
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

## Launcher de escritorio

El launcher empaqueta el juego con Electron y lo sirve desde un puerto local. No necesita
XAMPP, PHP ni conexion a Internet.

- Instalar dependencias: `npm install`
- Ejecutar en desarrollo: `npm start`
- Generar instalador y version portable: `npm run dist`

Los archivos generados quedan en `dist/` y no se versionan. La aplicacion guarda su
configuracion en `%APPDATA%\Hikland`.

## Datos y guardado

- El progreso del navegador se guarda en `localStorage` e IndexedDB.
- La API PHP escribe avatares, vehiculos, quests y mundos dentro de las carpetas del proyecto.
- El launcher de escritorio escribe los datos en `%APPDATA%\Hikland\data` y guarda las
  partidas y descargas `.hik` en `%APPDATA%\Hikland\saves`.
- Las partidas exportadas usan la extension `.hik`.

## Nota de seguridad

La API PHP incluida esta pensada para uso local (XAMPP) y para el launcher de escritorio.
No esta endurecida para exponerse directamente a Internet sin autenticacion, aislamiento por
usuario y proteccion de escritura. La version online usara guardado local del navegador.

## Creditos y licencias

Revisa [CREDITS.md](CREDITS.md). Los assets de audio y modelos pueden tener licencias propias
distintas a las del codigo.

## Repositorio

https://github.com/Walt2dev/hikland
