# Trivial 30

Abre `index.html` con Chrome, Edge o Firefox. Configura los equipos y elige el modo. Gira la ruleta y confirma una respuesta por turno.

- **Quesitos.** Consigue los cinco y supera el Super Crown Quiz para ganar. Un acierto da el quesito de esa categoría. Durante las primeras 30 preguntas, la ruleta también incluye las categorías que el equipo ya tiene. Desde la pregunta 31, cada equipo solo puede girar entre las categorías que le faltan.
- **Super Crown Quiz.** Al reunir los cinco quesitos, el equipo elige tres categorías y responde una pregunta difícil de cada una en el mismo turno. Si acierta las tres, gana. Al primer fallo pierde el quesito de esa categoría y la partida sigue. Las categorías que ya ha acertado en el quiz quedan superadas, así que en el siguiente intento solo tiene que elegir las que le falten hasta tres.
- **Puntuación objetivo.** Elige cuántos puntos hacen falta para ganar. Cada acierto suma un punto y gana el primer equipo que alcanza la cifra elegida.

La dificultad se calcula para cada equipo según sus aciertos. Con cero aciertos recibe preguntas fáciles, con uno, dos o tres preguntas medias y con cuatro o más preguntas difíciles. Si se agotan las de ese nivel, la ruleta usa el nivel disponible más cercano. Si el equipo se queda sin preguntas nuevas en las categorías que puede jugar, la ruleta vuelve a utilizar preguntas del banco para que la partida pueda seguir hasta el objetivo.

Mientras los ataques están activos, las categorías que el equipo ya tiene pesan un poco más en la ruleta, un 8 % por cada quesito conseguido. Con cuatro quesitos, la probabilidad de repetir categoría pasa del 80 % al 84 %. Desde la pregunta 31 deja de aplicarse, porque solo salen las que faltan.

En partidas de Quesitos con varios equipos, cada monigote tiene un anillo de tres tramos. Acertar una pregunta de una categoría cuyo quesito ya tienes añade un tramo. Con los tres tramos llenos puedes atacar a un rival o pasar el turno. Atacar gasta dos tramos de tu anillo. Si el rival tenía defensa, pierde hasta dos tramos. Si su anillo estaba vacío, pierde un quesito al azar.

Al completar la pregunta 20, el juego ofrece desactivar los ataques para el resto de la partida. La ruleta se ajusta a los quesitos pendientes desde la pregunta 31 aunque se mantengan los ataques.

## Banco de preguntas

El banco incluye 316 preguntas. Las banderas y las siluetas se guardan en la carpeta `imagenes`. Los retratos, las fotos deportivas y las ilustraciones de personajes se cargan desde sus sitios de origen. Si una imagen no está disponible, se puede cambiar de pregunta sin consumir el turno.

Las preguntas de nota se responden sobre 100. El margen es del 10 % en las fáciles y del 5 % en las medias y difíciles. Por ejemplo, con una nota oficial de 80 se admite entre 72 y 88 en una fácil y entre 76 y 84 en las demás.

El orden de las cuatro opciones se mezcla cada vez que sale una pregunta.

Deportes usa las dos últimas temporadas completas a diciembre de 2026. Para críquet se usa la Indian Premier League y para WWE se usan sus eventos de 2025 y 2026. El Mundial masculino usa las ediciones de 2022 y 2026. Las preguntas con datos de referencia incluyen la fuente, accesible después de confirmar.

## Revisar y editar

Abre **Revisar preguntas** desde la partida para que ambas páginas compartan el banco. También puedes abrir `revisar.html` directamente. Elige categoría y estado y avanza con los botones. Desliza una ficha hacia la derecha para aprobarla o hacia la izquierda para descartarla. También puedes usar **Esta sí** y **Esta no**.

La ruleta usa las preguntas pendientes y aprobadas. En **Descartadas** puedes recuperar preguntas con **Esta sí**. **Duplicar** abre un borrador con los campos de la ficha original para crear una pregunta nueva sin modificarla. Los cambios se aplican al iniciar la siguiente partida.

**Exportar JSON** guarda una copia que puedes importar desde cualquiera de las páginas. Si abres los archivos por separado y el navegador aísla su almacenamiento local, abre el revisor desde la partida o transfiere el banco con **Exportar JSON** e **Importar JSON**.

Para preparar nuevos lotes, usa la habilidad del proyecto [trivial30-preguntas](skills/trivial30-preguntas/SKILL.md). Incluye los criterios de cada categoría y el comando que añade las preguntas a las dos copias del banco.

## Formato del JSON

`preguntas.json` y `banco-demo.js` contienen el banco inicial. Las categorías son `videojuegos`, `pantalla`, `geografia`, `deportes` y `ciencia`. El valor `dificultad` va de 1 a 3.

- Las preguntas de opciones tienen `pregunta`, cuatro `opciones` y la letra `correcta`. Pueden incluir una `imagen` con su `url` y un `recorte` opcional con los porcentajes de centro horizontal, centro vertical y ampliación.
- Las preguntas de nota tienen `tipo: "nota"`, `pregunta` y `nota` de 0 a 100.
- Geografía usa `tipo: "bandera"` o `"silueta"`, un código de país `pais` y tres códigos de país en `distractores`.
- Science, Bitch usa `pregunta`, `esBulo` y `explicacion`.
- `revision` puede ser `"aprobada"` o `"descartada"`. Las fichas sin ese campo están pendientes.

Al cargar un banco de la versión 1, se incorporan las preguntas nuevas de Videojuegos y se conservan las preguntas personalizadas de esa categoría. Las categorías de Cine y Series, Geografía, Deportes y Science, Bitch se actualizan con las preguntas de los formatos actuales.

Siluetas simplificadas a partir de los datos de [world.geo.json](https://github.com/johan/world.geo.json). Las banderas se dibujaron siguiendo los diseños de referencia de [Flagpedia](https://flagpedia.net/index).
