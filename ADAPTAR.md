# Cómo adaptar esta plataforma a otra materia

Guía técnica para reutilizar este sitio (práctica por niveles + mini-examen) con otro contenido, por ejemplo matemáticas.

## Arquitectura

Sitio estático para GitHub Pages, sin dependencias ni compilación. El avance se guarda en `localStorage` del navegador.

| Archivo | Qué contiene | ¿Cambia para otra materia? |
|---|---|---|
| `js/content.js` | **Todo el contenido**: datos, temas, generadores de preguntas y corrección de respuestas (`checkPart`). No toca el DOM; se puede probar con `node`. | **Sí: se reescribe casi entero.** |
| `js/app.js` | Interfaz: inicio, lista de temas, práctica por niveles, mini-examen, errores, pausas, ajustes. | Solo textos de inicio, la función `consult()` (hojas de consulta) y la clave de `localStorage` (`KEY`). |
| `js/games.js` | Juegos de la pausa (culebra, burbujas, saltar). | No. |
| `css/style.css` | Estilos mobile-first. | No (opcional: colores). |
| `index.html` | Carga los archivos con `?v=N` para romper caché. | Título; subir `?v=N` en cada publicación. |

## Contrato de `content.js`

Exporta `QC = { TOPICS, ORDER, BY, generate, checkPart, F, ... }`.

- Cada tema: `{ id, name, hoja, gen: function (lv) { ... } }`, donde `lv` es 1, 2 o 3.
  - **Nivel 1 · Reconocer**: opción múltiple o conceptos.
  - **Nivel 2 · Completar**: el enunciado da parte del procedimiento y se pide el paso que falta.
  - **Nivel 3 · Resolver**: ejercicio completo, como en el examen (el mini-examen usa solo nivel 3).
- `gen(lv)` devuelve un objeto **serializable a JSON** (se guarda en “mis errores”):
  `{ q: 'enunciado en HTML', parts: [ ... ], sol: 'explicación paso a paso en HTML' }`
- Tipos de `parts` (cada uno se corrige en `checkPart`):
  - `{ k: 'mc', opts: [...], ans: índice }` opción múltiple
  - `{ k: 'text', ans: ['respuesta', 'variante'], label }` texto (sin acentos ni mayúsculas)
  - `{ k: 'num', ans: número, tol: tolerancia, label }` número
  - `{ k: 'charge', ans: entero con signo }` número con signo (botón ±)
  - `{ k: 'sci', ans: número, rel: 0.02 }` notación científica (mantisa y exponente)
  - `{ k: 'formula', ans: 'Fe2O3' }` fórmula química (sensible a mayúsculas)
  - `{ k: 'coef', eq: [...], given: [...], ans: [...] }` coeficientes de una ecuación química
- Para otra materia se pueden quitar `formula`, `charge` y `coef`, y agregar tipos nuevos (por ejemplo, fracción o expresión algebraica). Un tipo nuevo necesita tres cosas: su caso en `checkPart` (content.js), su `partHtml` y su lectura en `collect`/`filled` (app.js), y su relleno en el gancho de pruebas `window.__fill` (app.js).
- `ORDER` define el orden recomendado de los temas.

## Reglas pedagógicas que ya implementa la interfaz

- Se sube de nivel con 4 aciertos de las últimas 5 respuestas del nivel actual.
- Una pregunta fallada vuelve dos preguntas después; además se guarda en “Repasar mis errores”.
- En práctica se muestra retroalimentación y la solución paso a paso; en el mini-examen, solo al final.
- Sin temporizador por pregunta; el mini-examen mide el tiempo y lo muestra al final (cronómetro visible opcional en Ajustes).
- Pausa con juego cada N preguntas (configurable o desactivable).

## Cómo probar

- Generadores: con `node`, generar ~1500 preguntas por tema y nivel y comprobar que `checkPart(part, respuestaCorrecta)` dé `ok` y que no aparezca `undefined` ni `NaN` en el texto.
- Interfaz: servir la carpeta (`python3 -m http.server`) y abrir `/?test`. Eso activa `window.__fill(true|false)`, que llena la pregunta actual con la respuesta correcta o incorrecta para recorrer los flujos con Playwright.
