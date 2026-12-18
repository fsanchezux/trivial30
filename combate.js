"use strict";

// Combate por turnos para los ataques. Reutiliza el estado y las preguntas de app.js.
const battleDialog = get("battle-dialog");
const battleMoves = {
  videojuegos: "Combo Final",
  pantalla: "Claqueta Cortante",
  geografia: "Giro Planetario",
  deportes: "Chut Supersónico",
  ciencia: "Reacción Explosiva",
};

function wait(ms) {
  return new Promise((resolve) => { window.setTimeout(resolve, ms); });
}

function animateBattle(element, frames, options) {
  if (reducedMotion.matches) return Promise.resolve();
  return element.animate(frames, options).finished.catch(() => {});
}

async function battleSay(text) {
  const output = get("battle-text");
  get("battle-status").textContent = text;
  if (!reducedMotion.matches) {
    for (let end = 1; end < text.length; end += 1) {
      output.textContent = text.slice(0, end);
      await wait(17);
    }
  }
  output.textContent = text;
  await wait(700);
}

// Categoría con más fallos del equipo en esta partida. Los empates se sortean.
function weakCategory(team) {
  const usable = categories.filter(({ id }) => usableQuestions(id).length);
  const most = Math.max(...usable.map(({ id }) => team.fails[id] ?? 0));
  const tied = usable.filter(({ id }) => (team.fails[id] ?? 0) === most);
  return tied[Math.floor(Math.random() * tied.length)];
}

function battleCard(team, role) {
  const size = team.quesitos.size;
  return `<strong>${escapeHtml(team.name)}</strong>
    <div class="battle-meter" data-level="${size > 2 ? "high" : size === 2 ? "medium" : "low"}">
      <span>Quesitos</span><span class="battle-bar" style="--share:${size / categories.length}"></span><span>${size}/${categories.length}</span>
    </div>
    <div class="battle-quesitos">${quesitoMarkers(team)}</div>
    ${role === "attacker" ? `<div class="battle-charge" role="img" aria-label="${chargeLabel(team)}"><span>Ataque</span>
      ${Array.from({ length: maxCharge }, (_, index) => `<i data-full="${index < team.charge}"></i>`).join("")}</div>` : ""}`;
}

function updateBattleCard(role) {
  get(`battle-card-${role}`).innerHTML = battleCard(game.battle[role], role);
}

function openBattle() {
  const attacker = currentTeam();
  const targets = attackTargets();
  const category = weakCategory(attacker);
  if (!targets.length || !category) {
    advanceGame(game.lastCorrect);
    return;
  }
  const rival = targets.reduce((best, team) => team.quesitos.size > best.quesitos.size ? team : best);
  game.battle = { attacker, rival, targets, category, selected: null, question: null, drawn: null, correct: null };
  game.status = "battle";
  battleDialog.innerHTML = `<div class="battle" id="battle" data-phase="intro">
    <div class="battle-field" id="battle-field" aria-hidden="true">
      <div class="battle-side battle-side-rival" id="battle-side-rival"><div class="battle-fighter" id="battle-rival">${teamToken(rival)}</div></div>
      <div class="battle-side battle-side-attacker" id="battle-side-attacker"><div class="battle-fighter" id="battle-attacker">${teamToken(attacker)}</div></div>
      <div class="battle-card battle-card-rival" id="battle-card-rival">${battleCard(rival, "rival")}</div>
      <div class="battle-card battle-card-attacker" id="battle-card-attacker">${battleCard(attacker, "attacker")}</div>
      <div class="battle-flash" id="battle-flash"></div>
      <div class="battle-wipe" id="battle-wipe">${"<i></i>".repeat(8)}</div>
    </div>
    <div class="battle-console">
      <div class="battle-box" id="battle-box"><p class="battle-text" id="battle-text" aria-hidden="true"></p><div id="battle-menu"></div></div>
      <div class="battle-question" id="battle-question" hidden></div>
    </div>
    <p class="sr-only" id="battle-status" role="status"></p>
  </div>`;
  battleDialog.showModal();
  playBattleIntro();
}

async function playBattleIntro() {
  const { attacker, targets, rival } = game.battle;
  const slide = { duration: 820, easing: "cubic-bezier(.2,.75,.3,1)", fill: "backwards", delay: 620 };
  const cards = { duration: 330, easing: "ease-out", fill: "backwards", delay: 1380 };
  const wipe = [...get("battle-wipe").children].map((bar, index) => animateBattle(bar, [
    { transform: "none" }, { transform: `translateX(${index % 2 ? 102 : -102}%)` },
  ], { duration: 430, delay: 430 + index * 24, easing: "ease-in", fill: "both" }));
  animateBattle(get("battle-flash"), [0, 1, 0, 1, 0, 1, 0].map((opacity) => ({ opacity })), { duration: 430 });
  await Promise.all([
    ...wipe,
    animateBattle(get("battle-side-rival"), [{ transform: "translateX(-130%)" }, { transform: "none" }], slide),
    animateBattle(get("battle-side-attacker"), [{ transform: "translateX(130%)" }, { transform: "none" }], slide),
    animateBattle(get("battle-card-rival"), [{ transform: "translateX(-120%)" }, { transform: "none" }], cards),
    animateBattle(get("battle-card-attacker"), [{ transform: "translateX(120%)" }, { transform: "none" }], cards),
  ]);
  get("battle-wipe").hidden = true;
  await battleSay(targets.length > 1 ? `¡${attacker.name} busca pelea!` : `¡${attacker.name} desafía a ${rival.name}!`);
  showBattleMenu();
}

function showBattleMenu() {
  const { attacker, targets, rival, category } = game.battle;
  const fails = attacker.fails[category.id] ?? 0;
  get("battle").dataset.phase = "menu";
  get("battle-text").textContent = `¿Qué hará ${attacker.name}?`;
  get("battle-status").textContent = `¿Qué hará ${attacker.name}?`;
  get("battle-menu").innerHTML = `
    ${targets.length > 1 ? `<div class="battle-targets" role="group" aria-label="Equipo rival">
      ${targets.map((team) => `<button class="battle-target" type="button" data-rival="${game.teams.indexOf(team)}"
        aria-pressed="${team === rival}">${escapeHtml(team.name)} · ${plural(team.quesitos.size, "quesito", "quesitos")}</button>`).join("")}
    </div>` : ""}
    <p class="battle-rules">Pregunta difícil de <strong>${escapeHtml(category.name)}</strong>${fails ? `, donde más has fallado (${fails})` : ""}.
      Si aciertas, quitas un quesito y gastas ${attackCost} tramos. Si fallas, pierdes toda la carga y el turno.</p>
    <div class="battle-commands">
      <button class="battle-command battle-command-attack" id="battle-attack" type="button">Atacar</button>
      <button class="battle-command" id="battle-pass" type="button">Pasar</button>
    </div>`;
  get("battle-attack").focus();
}

function chooseRival(team) {
  const { battle } = game;
  if (!battle.targets.includes(team) || team === battle.rival) return;
  battle.rival = team;
  get("battle-rival").innerHTML = teamToken(team);
  updateBattleCard("rival");
  animateBattle(get("battle-rival"), [{ transform: "translateX(90%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300, easing: "ease-out" });
  showBattleMenu();
  battleDialog.querySelector(`[data-rival="${game.teams.indexOf(team)}"]`).focus();
}

function askBattleQuestion() {
  const { battle } = game;
  if (!restockHardQuestions(battle.category.id)) {
    battle.category = weakCategory(battle.attacker);
    if (!battle.category) {
      finishBattle();
      return;
    }
    restockHardQuestions(battle.category.id);
  }
  Object.assign(battle, drawQuestion(battle.category, hardLevel), { selected: null });
  get("battle").dataset.phase = "question";
  get("battle-box").hidden = true;
  get("battle-question").hidden = false;
  renderBattleQuestion();
  get("battle-question-title").focus();
}

function renderBattleQuestion() {
  const { question, category, selected, correct } = game.battle;
  const revealed = correct !== null;
  get("battle-question").innerHTML = `
    <div class="question-tags">
      <span class="pill category-tag" style="--category-color:var(${category.color})">${escapeHtml(category.name)}</span>
      <span class="pill">${difficultyLabels[question.dificultad - 1]}</span>
      <span class="pill">Pregunta de ataque</span>
    </div>
    ${questionHeading(question, category, "battle-question-title")}
    ${questionVisual(question, category.id, revealed)}
    ${answerFields(question, selected, revealed, "battle-")}
    ${revealed ? `<p class="question-feedback">${correct ? "¡Correcto! El ataque está listo." : "Incorrecto. El ataque va a fallar."}</p>
      ${answerExplanation(question)}
      <div class="question-actions"><button class="button button-primary" id="battle-launch" type="button">${correct ? "¡Lanzar ataque!" : "Continuar"} ${icon("arrow")}</button></div>`
      : checkButton(question, selected, "battle-")}`;
}

function answerBattle() {
  const { battle } = game;
  if (!battle?.question || battle.correct !== null || battle.selected === null) return;
  const { attacker, rival, category } = battle;
  battle.correct = isCorrectAnswer(battle.question, battle.selected);
  game.attacks += 1;
  recordAnswer(attacker, category, battle.correct);
  if (battle.correct) {
    const owned = [...rival.quesitos];
    const lost = owned[Math.floor(Math.random() * owned.length)];
    battle.lost = categories.find(({ id }) => id === lost);
    rival.quesitos.delete(lost);
    attacker.charge -= attackCost;
  } else {
    attacker.charge = 0;
  }
  renderBattleQuestion();
  get("battle-status").textContent = battle.correct ? "Correcto." : "Incorrecto.";
  get("battle-launch").focus();
}

function battlePoint(id) {
  const field = get("battle-field").getBoundingClientRect();
  const bounds = get(id).getBoundingClientRect();
  return { x: bounds.left - field.left + bounds.width / 2, y: bounds.top - field.top + bounds.height / 2 };
}

function battleParticle(className, { x, y }, color) {
  const particle = document.createElement("span");
  particle.className = className;
  particle.style.cssText = `left:${x}px;top:${y}px;--particle-color:var(${color})`;
  get("battle-field").append(particle);
  return particle;
}

async function throwAttack(hits) {
  if (reducedMotion.matches) return;
  const from = battlePoint("battle-attacker");
  const to = battlePoint("battle-rival");
  const { color } = game.battle.category;
  const dx = (to.x - from.x) * (hits ? 1 : 1.55);
  const dy = (to.y - from.y) * (hits ? 1 : 1.75);
  animateBattle(get("battle-attacker"), [
    { transform: "none" }, { transform: "translate(-9%, 5%) scale(1.06, .92)", offset: .3 },
    { transform: "translate(27%, -13%) scale(.95, 1.07)", offset: .55 }, { transform: "none" },
  ], { duration: 560, easing: "ease-in-out" });
  await wait(260);
  await Promise.all(Array.from({ length: 7 }, async (_, index) => {
    const shot = battleParticle("battle-shot", from, color);
    const bend = (index % 2 ? 1 : -1) * (12 + index * 4);
    await animateBattle(shot, [
      { transform: "translate(-50%, -50%) scale(.3)", opacity: 0 },
      { transform: `translate(calc(-50% + ${dx / 2 + bend}px), calc(-50% + ${dy / 2 + bend}px)) scale(1.15)`, opacity: 1, offset: .5 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.75)`, opacity: hits ? 1 : 0 },
    ], { duration: 460, delay: index * 65, easing: "ease-in", fill: "both" });
    shot.remove();
  }));
}

async function hitRival() {
  if (reducedMotion.matches) return;
  const point = battlePoint("battle-rival");
  const { color } = game.battle.category;
  Array.from({ length: 8 }, async (_, index) => {
    const spark = battleParticle("battle-spark", point, color);
    const angle = Math.PI / 4 * index;
    await animateBattle(spark, [
      { transform: "translate(-50%, -50%) scale(.3)", opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(angle) * 85}px), calc(-50% + ${Math.sin(angle) * 65}px)) scale(1.2)`, opacity: 0 },
    ], { duration: 480, easing: "ease-out", fill: "both" });
    spark.remove();
  });
  animateBattle(get("battle-flash"), [{ opacity: .85 }, { opacity: 0 }], { duration: 220 });
  animateBattle(get("battle-field"), [0, -9, 8, -6, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 380 });
  // Parpadeo a saltos del monigote golpeado
  await animateBattle(get("battle-rival"), [1, 0, 1, 0, 1, 0, 1].map((opacity) => ({ opacity, easing: "steps(1)" })), { duration: 720 });
}

async function dropQuesito() {
  const { lost } = game.battle;
  if (!reducedMotion.matches) {
    const quesito = battleParticle("battle-lost", battlePoint("battle-rival"), lost.color);
    await animateBattle(quesito, [
      { transform: "translate(-50%, -50%) scale(.3)", opacity: 1 },
      { transform: "translate(-50%, -165%) rotate(120deg) scale(1.25)", opacity: 1, offset: .38, easing: "ease-in" },
      { transform: "translate(25%, 190%) rotate(400deg) scale(.9)", opacity: 0 },
    ], { duration: 950, easing: "ease-out", fill: "both" });
    quesito.remove();
  }
  updateBattleCard("rival");
  animateBattle(get("battle-card-rival"), [0, -6, 6, -4, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 300 });
}

async function playBattleAttack() {
  const { battle } = game;
  const { attacker, rival, category, correct, lost } = battle;
  get("battle").dataset.phase = "fight";
  get("battle-question").hidden = true;
  get("battle-menu").innerHTML = "";
  get("battle-box").hidden = false;
  battleDialog.scrollTop = 0;
  await battleSay(`¡${attacker.name} usa ${battleMoves[category.id]}!`);
  await throwAttack(correct);
  if (correct) {
    await hitRival();
    await battleSay("¡Golpe directo!");
    updateBattleCard("attacker");
    await dropQuesito();
    await battleSay(`¡${rival.name} pierde el quesito de ${lost.name}!`);
    if (!rival.quesitos.size) {
      await animateBattle(get("battle-rival"), [{ transform: "none", opacity: 1 }, { transform: "translateY(85%)", opacity: 0 }],
        { duration: 620, easing: "ease-in", fill: "forwards" });
      await battleSay(`¡${rival.name} se queda sin quesitos!`);
    }
  } else {
    animateBattle(get("battle-rival"), [{ transform: "none" }, { transform: "translate(22%, -16%)" }, { transform: "none" }], { duration: 420, easing: "ease-in-out" });
    await battleSay("¡Pero el ataque falla!");
    updateBattleCard("attacker");
    await animateBattle(get("battle-attacker"), [
      { transform: "none", filter: "none" }, { transform: "translateY(9%) scale(1.05, .86)", filter: "grayscale(.8)" }, { transform: "none", filter: "none" },
    ], { duration: 620 });
    await battleSay(`${attacker.name} pierde toda la carga de ataque.`);
  }
  get("battle").dataset.phase = "end";
  get("battle-menu").innerHTML = `<div class="battle-commands"><button class="battle-command battle-command-attack" id="battle-next" type="button">${turnLabel(battleKeepsTurn())}</button></div>`;
  get("battle-next").focus();
}

function battleKeepsTurn() {
  return game.lastCorrect && game.battle.correct !== false;
}

function finishBattle() {
  const keepsTurn = battleKeepsTurn();
  commentBattle(game.battle);
  game.battle = null;
  battleDialog.close();
  battleDialog.innerHTML = "";
  advanceGame(keepsTurn);
}

battleDialog.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  const battle = game?.battle;
  if (!button || !battle) return;
  if (button.dataset.rival !== undefined) chooseRival(game.teams[Number(button.dataset.rival)]);
  if (button.id === "battle-attack") askBattleQuestion();
  if (button.id === "battle-pass" || button.id === "battle-next") finishBattle();
  if (button.dataset.answer !== undefined && battle.correct === null) {
    battle.selected = Number(button.dataset.answer);
    renderBattleQuestion();
    battleDialog.querySelector(`[data-answer="${battle.selected}"]`).focus({ preventScroll: true });
  }
  if (button.id === "battle-check-answer" && battle.question.tipo !== "nota") answerBattle();
  if (button.id === "battle-launch") playBattleAttack();
  if (button.id === "battle-replace-photo") {
    game.skipped.add(battle.drawn);
    askBattleQuestion();
  }
});

battleDialog.addEventListener("submit", (event) => {
  if (event.target.id !== "battle-rating-answer") return;
  event.preventDefault();
  game.battle.selected = get("battle-rating-value").valueAsNumber;
  answerBattle();
});

battleDialog.addEventListener("error", (event) => {
  const photo = event.target.closest?.(".question-photo");
  if (!photo || !game?.battle) return;
  const pending = game.battle.correct === null;
  showPhotoError(photo, pending ? "battle-replace-photo" : "");
  if (pending) get("battle-check-answer").disabled = true;
}, true);

// Escape no puede servir para librarse de una pregunta a medias.
battleDialog.addEventListener("cancel", (event) => event.preventDefault());
new MutationObserver(() => {
  if (game?.battle && !battleDialog.open) battleDialog.showModal();
}).observe(battleDialog, { attributeFilter: ["open"] });
