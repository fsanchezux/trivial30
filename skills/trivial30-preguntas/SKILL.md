---
name: trivial30-preguntas
description: Amplía o actualiza el banco de preguntas de Trivial 30 según sus categorías, formatos y dificultades. Úsala cuando se pidan más preguntas, nuevos lotes, temporadas recientes o nuevas imágenes para este juego.
---

# Ampliar el banco de Trivial 30

Trabaja desde la carpeta que contiene `preguntas.json`, `banco.js` y `geografia.js`. Lee las fichas de la categoría afectada antes de preparar el lote. Al ampliar un banco, conserva las preguntas existentes y su campo `revision`. Sustituye una ficha cuando el usuario haya pedido actualizarla.

## Contenido por categoría

- **Videojuegos (`videojuegos`)**. Alterna historia, ganadores recientes de The Game Awards, estudios desarrolladores de esos ganadores, notas de Metacritic por plataforma y personajes vistos de cerca. Para notas, especifica juego y plataforma. Indica la edición cuando haya ambigüedad. Reserva los estudios y los detalles históricos menos conocidos para las fichas difíciles.
- **Cine y Series (`pantalla`)**. Usa estrenos desde 2001 e incluye cine español. Alterna reparto de sagas, notas de IMDb o Metacritic y reseñas de Letterboxd que permitan identificar el título sin revelar giros ni finales. Parafrasea una reseña real en español y enlaza su página en `fuente`. Convierte IMDb sobre 10 a la escala sobre 100 del juego e indica esa escala en la pregunta.
- **Geografía (`geografia`)**. Usa banderas y siluetas de países. Elige un código de país de dos letras en minúsculas con imagen en `geografia.js` y tres países distintos como distractores. Cada imagen tiene una ficha. Para incorporar un país, añade su PNG local a `imagenes/bandera` o `imagenes/silueta` y registra el código en `geografia.js`.
- **Deportes (`deportes`)**. Usa las últimas dos temporadas completas por competición y las últimas dos ediciones del Mundial masculino. Verifica las fechas de cierre al preparar el lote. El banco cubre F1, NBA, LaLiga, ACB, Premier League, Champions League de fútbol, WWE, Mundial masculino, IPL de críquet, NFL y MLB. Combina campeones, líderes estadísticos y premios oficiales. En F1 y WWE usa métricas de la competición, como victorias, vueltas rápidas o eliminaciones. Las fotos de momentos deben corresponder al acontecimiento preciso. En retratos, recorta la franja de los ojos y comprueba la foto completa.
- **Science, Bitch (`ciencia`)**. Cada ficha plantea si un supuesto estudio es real o un bulo. Marca `esBulo` y explica el veredicto con una fuente. Distingue el hallazgo publicado de interpretaciones exageradas y enlaza el artículo original o una explicación institucional.

## Preparar el lote

1. Verifica hechos, fechas, premios, notas y reseñas. Usa `fuente` para la página que respalda la respuesta. Comprueba que las imágenes se cargan y muestran a la persona, personaje o momento indicados. Si incluyes un recorte, revisa el encuadre antes de responder y la imagen completa después.
2. Usa `dificultad` de 1 a 3. Reparte las fichas nuevas entre niveles cuando el tamaño del lote lo permita. Identifica el año, temporada, edición o criterio estadístico cuando cambie la respuesta.
3. Usa el [formato del banco](../../README.md#formato-del-json). Las fichas de opciones tienen cuatro respuestas distintas y `correcta` entre `A` y `D`. Las fichas de estimación usan `tipo: "nota"` y `nota` numérica sobre 100. Las fotos tienen `imagen.url` y, si procede, `imagen.recorte: [horizontal, vertical, ampliación]` en porcentajes. Usa `explicacion` para información que se revela tras responder.
4. Guarda las fichas en un lote con la misma estructura que el banco, `{"version":2,"categorias":{…}}`. Incluye las categorías que amplías y omite `revision` para que las fichas se puedan revisar como pendientes.
5. Desde la raíz del proyecto ejecuta `node skills/trivial30-preguntas/scripts/banco.mjs agregar ruta/al/lote.json`. El comando usa el validador del juego y actualiza las dos copias del banco inicial. Tras una edición manual, comprueba los archivos con `node skills/trivial30-preguntas/scripts/banco.mjs verificar`.

Para ampliar una copia exportada que contenga cambios de revisión, ejecuta `node skills/trivial30-preguntas/scripts/banco.mjs combinar banco-exportado.json lote.json banco-ampliado.json` y carga el resultado con **Importar JSON**. Una copia ya guardada en el navegador conserva su propio banco.
