# Nibbles.js

Una recreación para navegador, escrita desde cero en HTML/CSS/JavaScript, inspirada en el clásico **NIBBLES.BAS** distribuido con QBasic/MS-DOS.

## Jugar localmente

No necesita compilación ni dependencias:

1. Abrí `index.html` en un navegador moderno.
2. Elegí 1 o 2 jugadores.
3. Jugá.

Controles:

- **Sammy:** flechas.
- **Jake:** W/A/S/D.
- **P:** pausa.
- **R:** reiniciar la partida.
- En pantallas táctiles aparecen controles en pantalla.

## Publicar en GitHub Pages

1. Creá un repositorio nuevo en GitHub.
2. Subí `index.html`, `style.css` y `nibbles.js` a la raíz.
3. En el repositorio: **Settings → Pages**.
4. En **Build and deployment**, elegí **Deploy from a branch**.
5. Seleccioná la rama `main` y la carpeta `/ (root)`.
6. Guardá. GitHub mostrará la URL pública del juego.

## Fidelidad al original

Esta versión conserva deliberadamente varias ideas del Nibbles original:

- grilla lógica de 80×50;
- borde y geometría de los niveles clásicos;
- 1 o 2 jugadores;
- flechas para Sammy y W/A/S/D para Jake;
- 5 vidas;
- números del 1 al 9;
- crecimiento proporcional a `4 × número`;
- puntuación por el valor del número;
- penalización de 10 puntos al morir;
- progresión de nivel después del 9;
- pausa con `P`.

La temporización fue adaptada al navegador porque la demora del programa QBasic dependía de la velocidad de la computadora.

## Procedencia

`NIBBLES.BAS` fue un programa de ejemplo de Microsoft para QBasic. El archivo original lleva copyright de Microsoft Corporation (1990).

Este repositorio **no contiene ni relicencia el código BASIC original**. La implementación JavaScript fue escrita desde cero. Las referencias históricas y el código original pueden consultarse, entre otros lugares, en mirrors públicos de GitHub y en Internet Archive.

## Licencia

El código original de esta recreación (`index.html`, `style.css`, `nibbles.js`) se publica bajo licencia MIT. Esto no concede derechos sobre el código, nombre, materiales o activos originales de Microsoft.


## Paleta original

La versión v2 usa la tabla de colores del `NIBBLES.BAS` original en modo color:

- Sammy: QBasic 14 — amarillo
- Jake: QBasic 13 — magenta claro
- paredes: QBasic 12 — rojo claro
- fondo del tablero: QBasic 1 — azul
- texto/puntaje: QBasic 15 — blanco
- fondo de diálogos: QBasic 4 — rojo
- números: amarillo sobre azul


## Respuesta del teclado (v3)

Los giros adelantan sólo el siguiente paso hasta un máximo de unos 24 ms de espera. Después, el juego vuelve al ritmo elegido. Esto elimina el retardo perceptible sin acelerar permanentemente la serpiente.


## Empezar en otro nivel (v4)

Se puede usar un parámetro oculto en la URL:

- `?level=7` empieza directamente en el nivel 7.
- `?level=3` empieza en el nivel 3.
- sin `?level=...`, el juego empieza normalmente en el nivel 1.

Ejemplo en GitHub Pages:

`https://TU-USUARIO.github.io/TU-REPO/?level=7`

El parámetro está pensado como un pequeño "cheat" y también sirve para probar niveles durante el desarrollo.
