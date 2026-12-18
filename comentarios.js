"use strict";

// Comentarios de la mascota. Los porcentajes salen de las respuestas de la partida en curso.
const minimumAttempts = 2;
const rememberedLines = 16;
let talkingTimer;

function talk(text) {
  const comment = get("speech-comment");
  get("page-title").classList.add("sr-only");
  comment.hidden = false;
  comment.textContent = text;
  comment.dataset.length = text.length > 85 ? "long" : text.length > 48 ? "medium" : "short";
  if (!reducedMotion.matches) {
    get("speech").animate([
      { transform: "scale(.94) rotate(-1deg)" }, { transform: "scale(1.02) rotate(.4deg)", offset: .6 }, { transform: "none" },
    ], { duration: 280, easing: "ease-out" });
  }
  const mascot = document.querySelector(".hero-mascot");
  mascot.classList.add("is-talking");
  window.clearTimeout(talkingTimer);
  talkingTimer = window.setTimeout(() => mascot.classList.remove("is-talking"), Math.min(3200, 700 + text.length * 28));
}

function showTitleSpeech() {
  get("page-title").classList.remove("sr-only");
  get("speech-comment").hidden = true;
}

function randomItem(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// Evita las frases recientes. Cada una se reconoce por su grupo y su posición.
function pickLine(group, lines) {
  game.saidLines ??= [];
  const options = lines.map((text, index) => ({ key: `${group}-${index}`, text })).filter(({ text }) => text);
  const fresh = options.filter(({ key }) => !game.saidLines.includes(key));
  const line = randomItem(fresh.length ? fresh : options);
  game.saidLines = [...game.saidLines, line.key].slice(-rememberedLines);
  return line.text;
}

function rateText({ hits, total }) {
  return `${Math.round(hits / total * 100)} % de acierto (${hits} de ${total})`;
}

function teamTotals(team) {
  return Object.values(team.record).reduce((sum, { hits, total }) => ({ hits: sum.hits + hits, total: sum.total + total }), { hits: 0, total: 0 });
}

// Mejor y peor categoría, solo si destacan sobre otra con intentos suficientes.
function categoryExtremes(team) {
  const stats = categories.filter(({ id }) => team.record[id]?.total >= minimumAttempts)
    .map(({ id, name }) => ({ id, name, ...team.record[id], rate: team.record[id].hits / team.record[id].total }))
    .sort((a, b) => a.rate - b.rate);
  if (stats.length < 2) return {};
  const [first, second] = stats;
  const [beforeLast, last] = stats.slice(-2);
  return {
    worst: first.rate <= .5 && first.rate < second.rate ? first : null,
    best: last.rate >= .6 && last.rate > beforeLast.rate ? last : null,
  };
}

function standing(team) {
  const others = game.teams.filter((other) => other !== team).map(progress);
  if (!others.length) return {};
  const own = progress(team);
  return {
    isLast: own < Math.min(...others),
    isLeader: own > Math.max(...others),
    gap: Math.max(...others) - own,
  };
}

function progressText(amount) {
  return game.mode === "quesitos" ? plural(amount, "quesito", "quesitos") : plural(amount, "punto", "puntos");
}

function tauntLines(team, gap) {
  const { name } = team;
  const prize = game.mode === "quesitos" ? "quesitos" : "puntos";
  return [
    `${name}, los ${prize} se ganan. No los traen a domicilio.`,
    `Turno de ${name}. Buen momento para ir a por palomitas.`,
    `${name}, ¿os guardáis lo bueno para la próxima partida?`,
    `A ${progressText(gap)} del primero, ${name}. Desde ahí abajo todo se ve precioso.`,
    `${name}, lo importante es participar. Es lo que dicen siempre los últimos.`,
    `Tranquilidad, ${name}. Alguien tiene que sujetar la clasificación por abajo.`,
    `${name}, ¿queréis que os lea la pregunta más despacio?`,
    progress(team) ? "" : `He visto plantas con más ${prize} que ${name}.`,
  ];
}

function statLines(team) {
  const { name } = team;
  const { worst, best } = categoryExtremes(team);
  const totals = teamTotals(team);
  const rate = totals.hits / totals.total;
  const lines = [];
  if (worst) lines.push(["peor", [
    `Dato: a ${name} se le atraganta ${worst.name}. ${rateText(worst)}.`,
    `${name}, cruzad los dedos para que no salga ${worst.name}: ${rateText(worst)}.`,
  ]]);
  if (best) lines.push(["mejor", [
    `Dato: lo mejor de ${name} es ${best.name}. ${rateText(best)}.`,
    `Si sale ${best.name}, temblad: ${name} lleva un ${rateText(best)}.`,
  ]]);
  if (totals.total >= 4 && rate >= .6) lines.push(["acierto-alto", [
    `${name}, lleváis un ${rateText(totals)}. Dais un poco de miedo.`,
    `${rateText(totals)} para ${name}. ¿Alguien ha mirado si hay chuletas?`,
  ]]);
  if (totals.total >= 4 && rate <= .4) lines.push(["acierto-bajo", [
    `${name}, lleváis un ${rateText(totals)}. Mi abuela tira mejor al azar.`,
    `${rateText(totals)} para ${name}. Las matemáticas están tristes.`,
  ]]);
  return lines;
}

function commentTurn() {
  const team = currentTeam();
  const { name } = team;
  if (game.heldComment) {
    talk(game.heldComment);
    game.heldComment = "";
    return;
  }
  if (!game.turn) {
    talk(pickLine("inicio", [`Empieza ${name}. ¡Suerte, que falta os hará!`, `Abre la partida ${name}. Sin presión, solo os miramos todos.`]));
    return;
  }
  const { isLast, isLeader, gap } = standing(team);
  const groups = [["turno", [
    `Le toca a ${name}. ¡Dale a esa ruleta!`,
    `${name}, la ruleta os espera. Yo también, pero con menos paciencia.`,
    `Turno de ${name}. Silencio en la sala.`,
  ], 1]];
  statLines(team).forEach(([key, lines]) => groups.push([key, lines, 2]));
  if (isLast && game.turn >= 4) groups.push(["ultimo", tauntLines(team, gap), 5]);
  if (isLeader && game.turn >= 4) groups.push(["lider", [
    `${name}, vais en cabeza con ${progressText(progress(team))}. Disfrutad, que esto cambia rápido.`,
    `Que alguien vigile a ${name}, que se nos escapa.`,
    `Va primero ${name}. Los demás, ¿pensáis hacer algo?`,
  ], 2]);
  if (game.streak >= 2) groups.push(["racha", [
    `¡${game.streak} seguidas de ${name}! ¿Alguien piensa pararlo?`,
    `${game.streak} aciertos seguidos. ${name}, dejad algo para los demás.`,
    `Los demás, poneos cómodos: ${name} lleva ${game.streak} seguidas.`,
  ], 5]);
  if (game.mode === "quesitos" && team.quesitos.size === categories.length - 1) {
    const missing = categories.find(({ id }) => !team.quesitos.has(id));
    groups.push(["falta-uno", [`${name}, solo os falta ${missing.name}. Sin presión.`, `Huele a corona: a ${name} le falta un quesito.`], 4]);
  }
  if (game.attacksEnabled && team.charge === maxCharge - 1) {
    groups.push(["carga", [`A ${name} le falta un tramo para atacar. Yo iría escondiendo los quesitos.`], 3]);
  }
  let point = Math.random() * groups.reduce((sum, [, , weight]) => sum + weight, 0);
  const [key, lines] = groups.find(([, , weight]) => (point -= weight) < 0) ?? groups[0];
  talk(pickLine(key, lines));
}

// Al salir la categoría solo habla si hay un dato que merezca la pena.
function commentCategory(category) {
  const team = currentTeam();
  const { name } = team;
  if (game.crown) {
    talk(pickLine("corona-pregunta", [`${category.name} por la corona. Respirad hondo, ${name}.`, `Pregunta de corona. Yo no miro, ${name}.`]));
    return;
  }
  const { worst, best } = categoryExtremes(team);
  const record = team.record[category.id];
  if (worst?.id === category.id) {
    talk(pickLine("sale-peor", [
      `¡Ojo! ${category.name} es la categoría que peor se le da a ${name}: ${rateText(worst)}.`,
      `Uy, ${category.name}. La peor de ${name}, con un ${rateText(worst)}.`,
    ]));
  } else if (best?.id === category.id) {
    talk(pickLine("sale-mejor", [
      `¡Ojo! ${category.name} es la especialidad de ${name}: ${rateText(best)}.`,
      `${category.name}, la favorita de ${name}: ${rateText(best)}. Como falléis esta, me río.`,
    ]));
  } else if (record?.total >= minimumAttempts && Math.random() < .5) {
    talk(`${name} en ${category.name}: ${rateText(record)}. A ver qué pasa.`);
  }
}

function commentAnswer(correct) {
  const team = currentTeam();
  const { name } = team;
  const { category, question } = game;
  const record = team.record[category.id];
  if (game.winner) return;
  if (game.crown?.failed) {
    talk(pickLine("corona-fallo", [`¡Uy! Con lo cerca que estaba la corona, ${name}…`, `La corona vuelve a la vitrina. Otra vez será, ${name}.`]));
  } else if (game.crown?.step) {
    talk(`¡Bien, ${name}! Una menos para la corona.`);
  } else if (game.crown) {
    talk(pickLine("corona", [`¡Cinco quesitos! ${name}, toca Super Crown Quiz. Ahora sí que os miramos todos.`, `¡${name} va a por la corona! Que nadie respire.`]));
  } else if (correct) {
    const lines = game.earnedQuesito
      ? [`¡Quesito de ${category.name} para ${name}!`, `¡A la saca! ${name} ya tiene el de ${category.name}.`]
      : [`¡Correcto! Esta os la sabíais, ${name}.`, `Muy bien, ${name}. Empiezo a respetaros.`, `¡Sí! Y sin mirar el móvil, espero.`];
    if (question.dificultad === 3) lines.push(`¡Toma ya, ${name}! Y era de las difíciles.`);
    talk(pickLine(game.earnedQuesito ? "quesito" : "acierto", lines));
  } else {
    const misses = record.total - record.hits;
    const key = game.streak >= 3 ? "racha-rota" : standing(team).isLast ? "fallo-ultimo" : "fallo";
    talk(pickLine(key, {
      "racha-rota": [`Se acabó la racha de ${game.streak}, ${name}. Ya era hora.`, `¡${game.streak} seguidas y tropezón! Los demás respiran.`],
      "fallo-ultimo": [
        `Así no se remonta, ${name}.`,
        `${name}, desde el fondo solo se puede subir. En teoría.`,
        `Nada, ${name}. Al menos sois constantes.`,
      ],
      fallo: [
        `¡Nooo, ${name}! Si la sabía hasta yo.`,
        `Fallo de ${name}. Haremos como que no lo hemos visto.`,
        question.dificultad === 1 ? `Y era de las fáciles, ${name}…` : "",
        misses >= 3 ? `Otra de ${category.name} que se escapa, ${name}. Ya van ${misses}.` : "",
      ],
    }[key]));
  }
}

// El resultado del combate se guarda para cuando se cierre el popup.
function commentBattle({ attacker, rival, correct, lost }) {
  if (correct === null) return;
  game.heldComment = pickLine(correct ? "combate-gana" : "combate-falla", correct ? [
    `¡Menudo golpe de ${attacker.name}! ${rival.name}, decid adiós al quesito de ${lost.name}.`,
    `${rival.name}, ¿eso que falta ahí no era un quesito de ${lost.name}?`,
  ] : [
    `${attacker.name} ataca… y se da en el pie. Carga a cero.`,
    `${rival.name}, podéis respirar: ${attacker.name} no le da ni a un elefante.`,
  ]);
}

function commentResults() {
  if (!game.winner) {
    talk("¿Ya está? Con lo bien que me lo estaba pasando.");
    return;
  }
  const { name } = game.winner;
  const totals = teamTotals(game.winner);
  const last = game.teams.find((team) => standing(team).isLast);
  talk(pickLine("final", [
    `¡Gana ${name} con un ${rateText(totals)}! Reverencias, por favor.`,
    last && last !== game.winner ? `¡Gana ${name}! ${last.name}, a vosotros os toca recoger la mesa.` : "",
  ]));
}
