"use strict";

const teamColors = ["var(--purple)", "var(--green)", "var(--pink)", "var(--blue)"];
const mascotColors = ["var(--violet)", "var(--green-deep)", "var(--pink-deep)", "var(--blue-deep)"];
const mascotShapes = ["bean", "cloud", "diamond", "ghost", "bunny", "spark", "flower", "capsule"];
const compactScore = new Intl.NumberFormat("es", { notation: "compact", maximumFractionDigits: 1 });
const spinDuration = 3250;
const maxCharge = 3;
const attackCost = 2;
const manyAttacks = 6;
const focusOfferAfter = 60;
const focusOfferEvery = 30;
const repeatBoostPerQuesito = .08;
const crownQuestions = 3;
const hardLevel = 3;
const hardAfterHits = 4;
const icons = {
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  book: '<path d="M4 19V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v15H6a2 2 0 0 1 0-4h14M8 8h8m-8 4h5"/>',
  wheel: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M12 3.5v6.5m8.1-.6-6.2 2m3.1 7.5-3.8-5.3m-6 5.3 3.7-5.3M3.9 9.4l6.2 2"/>',
  upload: '<path d="M12 16V4m-4 4 4-4 4 4M4 16v4h16v-4"/>',
  download: '<path d="M12 4v12m-4-4 4 4 4-4M4 17v3h16v-3"/>',
  crown: '<path d="M4 19h16M5 15.5 3.5 7 8.5 10.5 12 5l3.5 5.5 5-3.5L19 15.5z"/>',
  trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v5m-4 1h8"/>',
};
const firstTeam = makeTeam("Equipo 1", []);
const setup = { teams: [firstTeam, makeTeam("Equipo 2", [firstTeam])], mode: "quesitos", target: "10" };
let bank;
let game = null;
let wheelCategories = categories;
let wheelAngle = 0;
let activeBankCategory = categories[0].id;
let reviewWindow;

const get = (id) => document.getElementById(id);
const wheel = get("wheel");
const spinButton = get("spin-wheel");
const arena = get("arena");
const controls = get("controls");
const gameGrid = controls.closest(".game-grid");
const dialog = get("bank-dialog");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function icon(name, className = "") {
  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

function announce(message) {
  get("announcement").textContent = message;
}

function saveBank(data) {
  bank = validateBank(data);
  return storeBank(bank);
}

function makeTeam(name, teams) {
  const color = teamColors.find((candidate) => teams.every((team) => team.color !== candidate));
  const available = mascotShapes.filter((shape) => teams.every((team) => team.mascot !== shape));
  return { name, color, mascotColor: mascotColors[teamColors.indexOf(color)], mascot: available[Math.floor(Math.random() * available.length)] };
}

function teamToken(team) {
  return `<span class="team-token" data-shape="${team.mascot}" style="--mascot-color:${team.mascotColor}" aria-hidden="true">
    <span class="token-character">
      <span class="token-shape"></span>
      <span class="token-face">
        <span class="token-eyes">
          <span class="token-eye"><span class="mascot-pupil"></span></span>
          <span class="token-eye"><span class="mascot-pupil"></span></span>
        </span>
        <span class="token-mouth"></span>
      </span>
    </span>
  </span>`;
}

function setupRow(team, index) {
  const remove = setup.teams.length > 1
    ? `<button class="icon-button" type="button" data-remove-team="${index}" aria-label="Quitar equipo ${index + 1}">${icon("close")}</button>`
    : "";
  return `<div class="setup-row">
    ${teamToken(team)}
    <input type="text" data-team-index="${index}" maxlength="40" aria-label="Nombre del equipo ${index + 1}" placeholder="Equipo ${index + 1}" value="${escapeHtml(team.name)}">
    ${remove}
  </div>`;
}

function setControlTitle(kicker, title) {
  const label = get("control-kicker");
  label.hidden = !kicker;
  label.lastChild.nodeValue = ` ${kicker}`;
  get("control-title").textContent = title;
}

function showSetup() {
  const points = setup.mode === "points";
  gameGrid.dataset.mode = "setup";
  showTitleSpeech();
  get("turn-banner").hidden = true;
  setControlTitle("", "Prepara la partida");
  get("arena-title").lastChild.nodeValue = "Ruleta de categorías";
  showWheel("Empieza la partida para girar.", categories);
  controls.innerHTML = `<form class="setup-form" id="setup-form">
    <section class="form-section" aria-labelledby="team-title">
      <div class="form-section-heading">
        <h3 id="team-title">Equipos</h3>
        <button class="button button-text" id="add-team" type="button" ${setup.teams.length === teamColors.length ? "disabled" : ""}>${icon("plus")} Añadir</button>
      </div>
      <div class="setup-list">${setup.teams.map(setupRow).join("")}</div>
    </section>
    <fieldset class="form-section setup-modes">
      <legend>Modo de partida</legend>
      <label class="setup-mode">
        <input type="radio" name="mode" value="quesitos" ${points ? "" : "checked"}>
        <span><strong>Quesitos</strong><small>Consigue un quesito de cada categoría y supera el Super Crown Quiz.</small></span>
      </label>
      <label class="setup-mode">
        <input type="radio" name="mode" value="points" ${points ? "checked" : ""}>
        <span><strong>Puntuación objetivo</strong><small>Suma un punto por cada acierto.</small></span>
      </label>
      <label class="setup-target" id="setup-target" ${points ? "" : "hidden"}>
        <span>Puntos para ganar</span>
        <input id="target-points" type="number" min="1" max="${Number.MAX_SAFE_INTEGER}" step="1" required
          value="${escapeHtml(setup.target)}" ${points ? "" : "disabled"}>
      </label>
    </fieldset>
    <div class="setup-actions">
      <p class="form-error" id="setup-error" role="alert" hidden></p>
      <button class="button button-primary" type="submit">Empezar partida ${icon("arrow", "button-arrow")}</button>
    </div>
  </form>`;
}

function showWheel(caption, available) {
  get("wheel-view").hidden = false;
  get("arena-content").hidden = true;
  get("arena-content").className = "";
  get("wheel-caption").textContent = caption;
  get("arena-tag").textContent = plural(available.length, "categoría", "categorías");
  wheelCategories = available;
  spinButton.disabled = game?.status !== "turn";
  wheelAngle = 0;
  wheel.classList.add("snap");
  wheel.style.setProperty("--angle", "0deg");
  wheel.getBoundingClientRect();
  wheel.classList.remove("snap");
  drawWheel();
}

function drawWheel() {
  const ctx = wheel.getContext("2d");
  const palette = getComputedStyle(wheel);
  const ink = palette.getPropertyValue("--on-bright").trim();
  const center = wheel.width / 2;
  const radius = center - 3;
  const size = wheelCategories.length;
  const arc = Math.PI * 2 / size;
  ctx.clearRect(0, 0, wheel.width, wheel.height);
  ctx.lineWidth = 5;
  ctx.strokeStyle = ink;

  wheelCategories.forEach((category, index) => {
    const angle = -Math.PI / 2 + arc * index;
    ctx.beginPath();
    if (size === 1) {
      ctx.arc(center, center, radius, 0, Math.PI * 2);
    } else {
      ctx.moveTo(center, center);
      ctx.arc(center, center, radius, angle - arc / 2, angle + arc / 2);
      ctx.closePath();
    }
    ctx.fillStyle = palette.getPropertyValue(category.color).trim();
    ctx.fill();
    ctx.stroke();
  });

  wheelCategories.forEach((category, index) => {
    const angle = -Math.PI / 2 + arc * index;
    const x = center + Math.cos(angle) * radius * .59;
    const y = center + Math.sin(angle) * radius * .59;
    ctx.save();
    ctx.translate(x, y - 10);
    ctx.scale(2.45, 2.45);
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(new Path2D(wheelIcon(category.icon)));
    ctx.restore();

    ctx.fillStyle = ink;
    ctx.font = "800 27px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    category.wheelLines.forEach((line, lineIndex) => ctx.fillText(line, x, y + 34 + lineIndex * 28));
  });
}

function wheelIcon(name) {
  return {
    game: "M-5-7H5Q9-7 10-3L12 4Q13 8 9 8L5 5H-5L-9 8Q-13 8-12 4L-10-3Q-9-7-5-7Z M-7-1H-2M-4.5-3.5V1.5 M4-3h.1M7 0h.1",
    film: "M-10-3H10V9H-10Z M-10-3L-9-8L10-11L11-6L-10-3 M-5-8L-1-5 M2-9L6-7 M-6 2H6",
    globe: "M11 0A11 11 0 1 1-11 0A11 11 0 1 1 11 0 M-11 0H11 M0-11Q-9 0 0 11Q9 0 0-11Z M-9-5H9 M-9 5H9",
    ball: "M11 0A11 11 0 1 1-11 0A11 11 0 1 1 11 0 M-8-8L8 8 M8-8L-8 8 M-11 1Q0 3 1-11 M-1 11Q0-3 11-1",
    flask: "M-4-11H4 M-3-11V-3L-9 7Q-10 10-7 10H7Q10 10 9 7L3-3V-11 M-5 2H5 M-2 6h.1 M2 4h.1",
  }[name];
}

function startGame() {
  const teams = setup.teams.map((team, index) => ({
    ...team, name: team.name.trim() || `Equipo ${index + 1}`, score: 0, quesitos: new Set(), charge: 0, crownPassed: new Set(), fails: {}, record: {},
  }));
  const mode = setup.mode;
  const goal = mode === "quesitos" ? categories.length : Number(setup.target);
  const pool = structuredClone(Object.fromEntries(
    Object.entries(bank.categorias).map(([id, questions]) => [id, questions.filter(({ revision }) => revision !== "descartada")]),
  ));
  const missing = categories.filter(({ id }) => !pool[id].length);
  const error = get("setup-error");
  if (!Number.isSafeInteger(goal) || goal < 1) {
    error.textContent = "Introduce un número entero de puntos mayor que cero.";
  } else if (missing.length === categories.length) {
    error.textContent = "Añade o aprueba alguna pregunta antes de empezar.";
  } else if (mode === "quesitos" && missing.length) {
    error.textContent = `Necesitas preguntas para conseguir todos los quesitos. Faltan en ${missing.map(({ name }) => name).join(", ")}.`;
  } else {
    const remaining = Object.fromEntries(Object.entries(pool).map(([id, questions]) => [id, [...questions]]));
    const attacksEnabled = mode === "quesitos" && teams.length > 1;
    game = { teams, mode, goal, pool, remaining, skipped: new Set(), turn: 0, active: 0, round: 0, streak: 0, status: "turn", selected: null, attacksEnabled, attacks: 0, focusOffer: focusOfferAfter, pendingOnly: false, crown: null, battle: null };
    showTurn();
    return;
  }
  error.hidden = false;
}

function currentTeam() {
  return game.teams[game.active];
}

// game.turn cuenta preguntas. Quien acierta conserva el turno y quien falla lo pasa.
function advanceGame(keepsTurn) {
  game.turn += 1;
  if (keepsTurn) {
    game.streak += 1;
  } else {
    game.streak = 0;
    game.active = (game.active + 1) % game.teams.length;
    if (game.active === 0) game.round += 1;
  }
  showTurn();
}

function progress(team) {
  return game.mode === "quesitos" ? team.quesitos.size : team.score;
}

function scoreShare(team) {
  return Math.min(1, progress(team) / game.goal);
}

function goalLabel() {
  return game.mode === "quesitos" ? `Objetivo · ${game.goal} quesitos y Super Crown Quiz` : `Objetivo · ${plural(game.goal, "punto", "puntos")}`;
}

function scoreLabel(team) {
  const score = progress(team);
  const unit = game.mode === "quesitos" ? "quesitos" : "puntos";
  return `${score} de ${game.goal} ${unit}`;
}

function quesitoMarkers(team) {
  return categories.map(({ id, name, color }) => {
    const label = `${name} · ${team.quesitos.has(id) ? "Conseguido" : "Pendiente"}`;
    return `<span class="score-quesito" role="img" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}"
      style="--quesito-color:var(${color})" data-collected="${team.quesitos.has(id)}"></span>`;
  }).join("");
}

function chargeLabel(team) {
  return `${team.charge} de ${maxCharge} tramos de ataque`;
}

function scoreMascot(team) {
  if (!game.attacksEnabled) return teamToken(team);
  const label = chargeLabel(team);
  return `<span class="score-mascot">${teamToken(team)}
    <span class="charge-ring" data-charge="${team.charge}" role="img" aria-label="${label}" title="${label}"></span>
  </span>`;
}

function scoreColumns(teams) {
  return teams.map((team) => `<li class="score-team" style="--team-color:${team.color};--score-share:${scoreShare(team)}">
    <div class="score-meter">
      <div class="score-rise">
        <div class="score-figure"><span class="score-mascot-slot">${scoreMascot(team)}</span>
          <span class="score-number"><span aria-hidden="true">${compactScore.format(progress(team))}</span><span class="sr-only">${scoreLabel(team)}</span></span>
        </div>
        <span class="score-bar" aria-hidden="true"></span>
      </div>
    </div>
    <strong class="score-name">${escapeHtml(team.name)}</strong>
    ${game.mode === "quesitos" ? `<div class="score-quesitos" role="group" aria-label="Quesitos de ${escapeHtml(team.name)}">${quesitoMarkers(team)}</div>` : ""}
  </li>`).join("");
}

// Se vuelve a pintar solo al cambiar de equipo o de racha, para que la entrada del monigote se vea una vez.
function renderTurnBanner() {
  const team = currentTeam();
  const banner = get("turn-banner");
  const isNewTeam = banner.hidden || game.shownTeam !== team;
  if (!isNewTeam && game.shownStreak === game.streak) return;
  game.shownTeam = team;
  game.shownStreak = game.streak;
  banner.hidden = false;
  banner.style.setProperty("--team-color", team.color);
  banner.dataset.entering = isNewTeam;
  banner.innerHTML = `${teamToken(team)}
    <p class="turn-banner-text"><span>Le toca a</span><strong>${escapeHtml(team.name)}</strong></p>
    ${game.streak ? `<span class="pill">Racha de ${game.streak}</span>` : ""}`;
}

function renderTurnPanel() {
  const team = currentTeam();
  renderTurnBanner();
  setControlTitle(`RONDA ${game.round + 1}`, `Turno de ${team.name}`);
  if (!get("score-chart")) {
    controls.innerHTML = `<div class="turn-panel">
      <p class="turn-round" id="turn-round"></p>
      <ul class="score-list" id="score-chart" aria-label="Marcador">${scoreColumns(game.teams)}</ul>
      <div class="turn-actions"><button class="button button-text" id="end-game" type="button">Acabar partida</button></div>
    </div>`;
  }
  get("turn-round").textContent = `Pregunta ${game.turn + 1} · ${goalLabel()}`;
  const rows = get("score-chart").children;
  game.teams.forEach((entry, index) => {
    const column = rows[index];
    if (entry === team) column.setAttribute("aria-current", "true");
    else column.removeAttribute("aria-current");
    const score = column.querySelector(".score-number");
    score.firstElementChild.textContent = compactScore.format(progress(entry));
    score.lastElementChild.textContent = scoreLabel(entry);
    column.style.setProperty("--score-share", scoreShare(entry));
    const ring = column.querySelector(".charge-ring");
    if (ring && game.attacksEnabled) {
      ring.dataset.charge = entry.charge;
      ring.setAttribute("aria-label", chargeLabel(entry));
      ring.title = chargeLabel(entry);
    } else if (ring) {
      column.querySelector(".score-mascot-slot").innerHTML = teamToken(entry);
    }
    if (game.mode === "quesitos") column.querySelector(".score-quesitos").innerHTML = quesitoMarkers(entry);
  });
}

// Una categoría sin preguntas nuevas recupera las suyas. Si saliera de la ruleta, su quesito sería imposible.
function availableCategories(team) {
  return categories.filter(({ id }) => {
    if (game.pendingOnly && team.quesitos.has(id)) return false;
    if (!game.remaining[id].length) game.remaining[id] = usableQuestions(id);
    return game.remaining[id].length;
  });
}

function showTurn() {
  game.status = "turn";
  game.selected = null;
  game.notice = "";
  game.battle = null;
  game.crown = null;
  gameGrid.dataset.mode = "turn";
  get("arena-title").lastChild.nodeValue = "Ruleta de categorías";
  const available = availableCategories(currentTeam());
  if (!available.length) {
    showResults("No quedan preguntas disponibles para continuar.");
    return;
  }
  const streak = game.streak ? `¡${plural(game.streak, "acierto seguido", "aciertos seguidos")}! Vuelves a tirar. ` : "";
  showWheel(streak + (game.pendingOnly ? "Gira la ruleta para conseguir los quesitos que te faltan." : "Pulsa la ruleta para girar."), available);
  renderTurnPanel();
  commentTurn();
  spinButton.focus();
  announce(`${streak}Ronda ${game.round + 1}. Turno de ${currentTeam().name}.`);
}

function spinIndex(team) {
  // Las categorías repetidas cargan el anillo, así que solo pesan más mientras haya ataques.
  const boost = game.attacksEnabled ? repeatBoostPerQuesito * team.quesitos.size : 0;
  const weights = wheelCategories.map(({ id }) => team.quesitos.has(id) ? 1 + boost : 1);
  let point = Math.random() * weights.reduce((sum, weight) => sum + weight, 0);
  const index = weights.findIndex((weight) => (point -= weight) < 0);
  return index < 0 ? weights.length - 1 : index;
}

function questionLevel(team) {
  if (!team.score) return 1;
  return team.score < hardAfterHits ? 2 : 3;
}

function shuffleOptions(question) {
  if (question.opciones?.length !== letters.length) return question;
  const order = letters.map((letter) => ({ letter, position: Math.random() })).sort((a, b) => a.position - b.position);
  return {
    ...question,
    opciones: order.map(({ letter }) => question.opciones[letters.indexOf(letter)]),
    correcta: letters[order.findIndex(({ letter }) => letter === question.correcta)],
  };
}

function drawQuestion(category, desired) {
  const questions = game.remaining[category.id];
  const levels = [...new Set(questions.map(({ dificultad }) => dificultad))];
  const closest = levels.sort((a, b) => Math.abs(a - desired) - Math.abs(b - desired) || a - b)[0];
  const candidates = questions.filter(({ dificultad }) => dificultad === closest);
  const question = candidates[Math.floor(Math.random() * candidates.length)];
  questions.splice(questions.indexOf(question), 1);
  return { drawn: question, question: shuffleOptions(prepareQuestion(question, category.id)) };
}

function askQuestion(category, desired) {
  const { drawn, question } = drawQuestion(category, desired);
  game.category = category;
  game.drawnQuestion = drawn;
  game.question = question;
  game.selected = null;
  game.status = "question";
  showQuestion();
  get("question-title").focus();
  commentCategory(category);
  announce(category.name);
}

function spinWheel() {
  if (game?.status !== "turn") return;
  const activeGame = game;
  const index = spinIndex(currentTeam());
  const category = wheelCategories[index];
  const sector = 360 / wheelCategories.length;
  const offset = (Math.random() - .5) * sector * .52;
  const target = ((-index * sector + offset) % 360 + 360) % 360;
  const rotation = (target - wheelAngle % 360 + 360) % 360;
  wheelAngle += 360 * 5 + rotation;
  game.status = "spinning";
  spinButton.disabled = true;
  wheel.style.setProperty("--angle", `${wheelAngle}deg`);
  get("wheel-caption").textContent = "La ruleta está girando…";
  get("wheel-view").focus({ preventScroll: true });
  arena.scrollIntoView({ block: "nearest" });
  window.setTimeout(() => {
    if (game !== activeGame || game.status !== "spinning") return;
    askQuestion(category, questionLevel(currentTeam()));
  }, reducedMotion.matches ? 25 : spinDuration + 160);
}

function crownPending() {
  return Boolean(game.crown) && !game.crown.failed && !game.winner;
}

function crownCategories(team) {
  return categories.filter(({ id }) => !team.crownPassed.has(id) && usableQuestions(id).length);
}

function showCrownPick() {
  const team = currentTeam();
  const available = crownCategories(team);
  if (!available.length) {
    showResults("No quedan preguntas disponibles para continuar.");
    return;
  }
  const count = Math.min(crownQuestions - team.crownPassed.size, available.length);
  const passed = categories.filter(({ id }) => team.crownPassed.has(id)).map(({ name }) => name);
  game.status = "crown";
  game.crown = { picks: [], step: 0, count, total: passed.length + count, failed: false };
  get("arena-title").lastChild.nodeValue = "Super Crown Quiz";
  get("arena-tag").textContent = `Pregunta ${game.turn + 1}`;
  get("wheel-view").hidden = true;
  const content = get("arena-content");
  content.hidden = false;
  content.innerHTML = `
    <div class="crown-heading"><span class="crown-badge">${icon("crown")}</span>
      <h3 class="question-title" id="crown-title" tabindex="-1">Super Crown Quiz</h3></div>
    <p>${escapeHtml(team.name)}, elige ${plural(count, "categoría", "categorías")}. Responderás una pregunta difícil ${count === 1 ? "de esa categoría" : "de cada una"}.
      ${count === 1 ? "Si la aciertas, ganas. Si la fallas, pierdes su quesito" : "Si las aciertas todas, ganas. Si fallas una, pierdes el quesito de esa categoría"} y sigue la partida.</p>
    ${passed.length ? `<p class="question-feedback">Ya superadas · ${escapeHtml(passed.join(" · "))}</p>` : ""}
    <form class="crown-form" id="crown-form">
      <fieldset class="crown-options"><legend class="sr-only">Categorías del Super Crown Quiz</legend>
        ${available.map(({ id, name, color }) => `<label class="crown-option" style="--category-color:var(${color})">
          <input type="checkbox" name="category" value="${id}"><span>${escapeHtml(name)}</span></label>`).join("")}
      </fieldset>
      <div class="question-actions">
        <button class="button button-primary" id="start-crown" type="submit" disabled>Empezar ${icon("arrow")}</button>
        <p class="question-feedback" id="crown-count" role="status">0 de ${count} ${count === 1 ? "elegida" : "elegidas"}</p>
      </div>
    </form>`;
  renderTurnPanel();
  get("crown-title").focus();
  arena.scrollIntoView({ block: "nearest" });
}

function updateCrownPick() {
  const inputs = [...get("crown-form").elements.category];
  const chosen = inputs.filter(({ checked }) => checked).length;
  const complete = chosen === game.crown.count;
  inputs.forEach((input) => { input.disabled = complete && !input.checked; });
  get("start-crown").disabled = !complete;
  get("crown-count").textContent = `${chosen} de ${game.crown.count} ${game.crown.count === 1 ? "elegida" : "elegidas"}`;
}

function usableQuestions(id) {
  return game.pool[id].filter((question) => !game.skipped.has(question));
}

// Sin difíciles nuevas se recuperan las ya usadas, para no bajar el nivel.
function restockHardQuestions(id) {
  const usable = usableQuestions(id);
  const isHard = ({ dificultad }) => dificultad === hardLevel;
  const remaining = game.remaining[id];
  if (!remaining.some(isHard)) {
    const hard = usable.filter(isHard);
    if (hard.length) remaining.push(...hard);
    else if (!remaining.length) remaining.push(...usable);
  }
  return usable.length > 0;
}

function askCrownQuestion() {
  const category = categories.find(({ id }) => id === game.crown.picks[game.crown.step]);
  if (restockHardQuestions(category.id)) askQuestion(category, hardLevel);
  else showCrownPick();
}

function ratingMargin({ dificultad }) {
  return dificultad === 1 ? 10 : 5;
}

function isCorrectAnswer(question, selected) {
  return question.tipo === "nota"
    ? selected !== null && Math.abs(selected - question.nota) <= question.nota * ratingMargin(question) / 100 + 1e-9
    : letters[selected] === question.correcta;
}

// Ajustes opcionales que se ofrecen al acabar una pregunta, de uno en uno.
function pendingOffer() {
  if (game.status !== "answered" || game.winner || crownPending()) return "";
  if (game.attacksEnabled && !game.attackOfferSeen && game.attacks >= manyAttacks) return "attacks";
  if (game.mode === "quesitos" && !game.pendingOnly && game.turn + 1 >= game.focusOffer) return "focus";
  return "";
}

function answerOffer(accepted) {
  const offer = pendingOffer();
  if (offer === "attacks") {
    game.attackOfferSeen = true;
    if (accepted) {
      game.attacksEnabled = false;
      game.notice = "Combates desactivados para esta partida.";
    }
  } else if (offer === "focus") {
    game.focusOffer = game.turn + 1 + focusOfferEvery;
    if (accepted) {
      game.pendingOnly = true;
      game.notice = "Desde ahora, a cada equipo solo le salen las categorías que le faltan.";
    }
  }
  if (accepted) announce(game.notice);
  refreshAnsweredQuestion();
}

function attackTargets() {
  if (!game.attacksEnabled || game.status !== "answered" || game.winner || crownPending() ||
      currentTeam().charge !== maxCharge || pendingOffer()) return [];
  return game.teams.filter((team) => team !== currentTeam() && team.quesitos.size);
}

function continueLabel() {
  if (game.winner) return "Ver resultados";
  if (crownPending()) return game.crown.step ? "Siguiente pregunta" : "Ir al Super Crown Quiz";
  if (attackTargets().length) return "Continuar";
  return turnLabel(game.lastCorrect);
}

function turnLabel(keepsTurn) {
  return keepsTurn || game.teams.length === 1 ? "Volver a tirar" : "Siguiente equipo";
}

function afterAnswerControls() {
  const offer = pendingOffer();
  if (offer) {
    const { title, text, accept, decline } = offer === "attacks" ? {
      title: "¿Desactivar los combates?",
      text: `Ya van ${game.attacks} ataques. Sin combates, la partida avanza más rápido.`,
      accept: "Desactivar combates",
      decline: "Seguir con combates",
    } : {
      title: "¿Acelerar el final?",
      text: `Ya van ${game.turn + 1} preguntas. La ruleta puede sacar solo las categorías que le faltan a cada equipo.${
        game.attacksEnabled ? " Los anillos dejarán de cargarse." : ""}`,
      accept: "Solo las que faltan",
      decline: "Seguir igual",
    };
    return `<section class="offer-panel" aria-labelledby="offer-title">
      <h4 id="offer-title">${title}</h4>
      <p>${text}</p>
      <div class="question-actions">
        <button class="button button-primary" id="accept-offer" type="button">${accept}</button>
        <button class="button button-outline" id="decline-offer" type="button">${decline}</button>
      </div>
    </section>`;
  }
  const message = attackTargets().length ? "¡Anillo lleno! Ahora puedes atacar." : game.notice;
  return `<div class="question-actions">
    <button class="button button-primary" id="next-turn" type="button">${continueLabel()} ${icon("arrow")}</button>
    ${message ? `<p class="question-feedback">${escapeHtml(message)}</p>` : ""}
  </div>`;
}

function crownStepLabel() {
  const { step, count, total, lastStep } = game.crown;
  return `Super Crown Quiz · ${total - count + (game.status === "answered" ? lastStep : step + 1)} de ${total}`;
}

function answerFields(question, selected, revealed, prefix = "") {
  if (question.tipo === "nota") {
    return `<form id="${prefix}rating-answer" class="rating-answer">
      <label for="${prefix}rating-value">Tu nota sobre 100</label>
      <div class="rating-input"><input type="number" id="${prefix}rating-value" name="nota" min="0" max="100" step="0.01"
        inputmode="decimal" value="${selected ?? ""}" required ${revealed ? "disabled" : ""}> <span>/ 100</span></div>
      <p>Margen del ${ratingMargin(question)} % sobre la nota de referencia.</p>
    </form>`;
  }
  const correctIndex = letters.indexOf(question.correcta);
  return `<div class="answers" role="group" aria-label="Opciones de respuesta">
    ${question.opciones.map((option, index) => {
      const correct = revealed && index === correctIndex;
      const incorrect = revealed && index === selected && !correct;
      const marker = correct ? '<small class="answer-status">Respuesta correcta</small>' : incorrect ? '<small class="answer-status">Respuesta elegida</small>' : "";
      return `<button class="answer${correct ? " correct" : ""}${incorrect ? " incorrect" : ""}${!revealed && index === selected ? " selected" : ""}"
        type="button" data-answer="${index}" aria-pressed="${index === selected}" ${revealed ? "disabled" : ""}>
        <span>${letters[index]}</span><span>${escapeHtml(option)}${marker}</span>
      </button>`;
    }).join("")}
  </div>`;
}

function checkButton(question, selected, prefix = "") {
  return `<div class="question-actions"><button class="button button-primary" id="${prefix}check-answer" ${question.tipo === "nota"
    ? `type="submit" form="${prefix}rating-answer"` : `type="button" ${selected === null ? "disabled" : ""}`}
      >Confirmar respuesta ${icon("arrow")}</button></div>`;
}

function questionHeading(question, category, titleId) {
  return `${category.id === "ciencia" ? '<p class="science-instructions">¿Estudio real o bulo?</p>' : ""}
    <h3 class="question-title" id="${titleId}" data-length="${questionTitleLength(question.pregunta)}" tabindex="-1">${escapeHtml(question.pregunta)}</h3>`;
}

function answerExplanation(question) {
  const rating = question.tipo === "nota";
  if (!rating && !question.explicacion && !question.fuente) return "";
  return `<div class="answer-explanation">
    ${rating ? `<p><strong>Nota de referencia: ${ratingFormat.format(question.nota)}/100.</strong></p>` : ""}
    ${question.explicacion ? `<p>${escapeHtml(question.explicacion)}</p>` : ""}
    ${question.fuente ? `<p><a href="${escapeHtml(question.fuente)}" target="_blank" rel="noopener noreferrer">Ver fuente</a></p>` : ""}
  </div>`;
}

function showQuestion() {
  const { question, category, selected, status } = game;
  const revealed = status === "answered";
  get("arena-title").lastChild.nodeValue = "Pregunta";
  get("arena-tag").textContent = `Pregunta ${game.turn + 1}`;
  get("wheel-view").hidden = true;
  const content = get("arena-content");
  content.hidden = false;
  content.innerHTML = `
    <div class="question-tags">
      <span class="pill category-tag" style="--category-color:var(${category.color})">${escapeHtml(category.name)}</span>
      <span class="pill">${difficultyLabels[question.dificultad - 1]}</span>
      ${game.crown?.picks.length ? `<span class="pill crown-pill">${icon("crown")} ${crownStepLabel()}</span>` : ""}
    </div>
    ${questionHeading(question, category, "question-title")}
    ${questionVisual(question, category.id, revealed)}
    ${answerFields(question, selected, revealed)}
    ${revealed
      ? `<p class="question-feedback">${answerFeedback(isCorrectAnswer(question, selected))}</p>`
      : checkButton(question, selected)}
    ${revealed ? answerExplanation(question) + afterAnswerControls() : ""}`;
  renderTurnPanel();
}

function recordAnswer(team, { id }, correct) {
  const record = team.record[id] ??= { hits: 0, total: 0 };
  record.total += 1;
  if (correct) record.hits += 1;
  else team.fails[id] = (team.fails[id] ?? 0) + 1;
}

function answerQuestion() {
  if (game?.status !== "question" || game.selected === null) return;
  const correct = isCorrectAnswer(game.question, game.selected);
  const team = currentTeam();
  const inCrown = crownPending();
  game.lastCorrect = correct;
  recordAnswer(team, game.category, correct);
  const alreadyOwned = team.quesitos.has(game.category.id);
  game.earnedCharge = correct && !inCrown && game.attacksEnabled && alreadyOwned && team.charge < maxCharge;
  if (game.earnedCharge) team.charge += 1;
  game.earnedQuesito = correct && game.mode === "quesitos" && !alreadyOwned;
  if (inCrown) {
    game.crown.lastStep = game.crown.step + 1;
    if (!correct) {
      team.quesitos.delete(game.category.id);
      game.crown.failed = true;
    } else {
      team.crownPassed.add(game.category.id);
      game.crown.step += 1;
      if (game.crown.step === game.crown.count) game.winner = team;
    }
  } else if (correct) {
    team.score += 1;
    if (game.earnedQuesito) team.quesitos.add(game.category.id);
    if (progress(team) >= game.goal) {
      if (game.mode === "quesitos") game.crown = { picks: [], step: 0, failed: false };
      else game.winner = team;
    }
  }
  game.status = "answered";
  refreshAnsweredQuestion();
  commentAnswer(correct);
  const { tipo, nota, correcta } = game.question;
  const solution = tipo === "nota" ? ratingFormat.format(nota) : correcta;
  announce(correct ? answerFeedback(true) : `${answerFeedback(false)} La respuesta correcta es ${solution}.`);
}

function answerFeedback(correct) {
  if (game.winner) return game.crown ? "¡Correcto! Super Crown Quiz superado." : "¡Correcto! Objetivo alcanzado.";
  if (game.crown?.failed) {
    const passed = currentTeam().crownPassed.size;
    const kept = passed ? ` Guardas ${plural(passed, "categoría superada", "categorías superadas")} para el próximo intento.` : "";
    return `Incorrecto. Pierdes el quesito de ${escapeHtml(game.category.name)} y sigue la partida.${kept}`;
  }
  if (game.crown?.step) return `¡Correcto! Llevas ${currentTeam().crownPassed.size} de ${game.crown.total}.`;
  if (game.crown) return "¡Correcto! Tienes todos los quesitos. Para ganar, supera el Super Crown Quiz.";
  if (game.earnedQuesito) return "¡Correcto! Quesito conseguido.";
  if (game.earnedCharge) return "¡Correcto! +1 de carga.";
  if (!correct) return "Incorrecto.";
  return game.mode === "points" ? "¡Correcto! +1 punto" : "¡Correcto!";
}

function refreshAnsweredQuestion() {
  showQuestion();
  (get("accept-offer") ?? get("next-turn")).focus();
}

function showResults(reason = "") {
  const playedTurns = game.turn + Number(game.status === "answered" || Boolean(game.crown));
  game.status = "finished";
  gameGrid.dataset.mode = "finished";
  get("turn-banner").hidden = true;
  const ranked = [...game.teams].sort((a, b) => progress(b) - progress(a));
  const winner = game.winner;
  const headline = winner ? `¡Gana ${escapeHtml(winner.name)}!` : "Partida finalizada";
  get("arena-title").lastChild.nodeValue = "Resultados";
  get("arena-tag").textContent = "Partida terminada";
  get("wheel-view").hidden = true;
  const content = get("arena-content");
  content.hidden = false;
  content.className = "results";
  content.innerHTML = `
    <div class="trophy">${icon("trophy")}</div>
    <h3 class="question-title" id="winner-title" tabindex="-1">${playedTurns ? headline : "Partida sin respuestas"}</h3>
    ${reason ? `<p>${escapeHtml(reason)}</p>` : ""}
    ${winner ? `<div class="winner-mascots">${teamToken(winner)}</div>` : ""}`;
  setControlTitle("", "Marcador final");
  controls.innerHTML = `<div class="turn-panel">
    <p class="turn-round">${plural(playedTurns, "pregunta respondida", "preguntas respondidas")} · ${goalLabel()}</p>
    <ol class="score-list" aria-label="Clasificación final">${scoreColumns(ranked)}</ol>
    <div class="turn-actions"><button class="button button-primary" id="reset-game" type="button">Nueva partida ${icon("arrow", "button-arrow")}</button></div>
  </div>`;
  commentResults();
  get("winner-title").focus();
}

function showBank() {
  renderBank();
  bankFeedback(game && game.status !== "finished" ? "Los cambios se aplicarán a la próxima partida." : "");
  dialog.showModal();
}

function renderBank() {
  get("bank-tabs").innerHTML = categories.map((category) => `
    <button class="bank-tab" type="button" aria-pressed="${category.id === activeBankCategory}"
      style="--category-color:var(${category.color})" data-category="${category.id}">${escapeHtml(category.name)} · ${bank.categorias[category.id].length}</button>`).join("");
  const questions = bank.categorias[activeBankCategory];
  const questionLabel = activeBankCategory === "geografia"
    ? ({ tipo, pais }) => `${geographyTypes[tipo].label} · ${geographyCountryNames.get(pais)}`
    : ({ pregunta }) => pregunta;
  get("bank-content").innerHTML = `
    <div class="bank-content-heading"><h3>${plural(questions.length, "pregunta", "preguntas")}</h3>
      <button class="button button-text" id="new-question" type="button">${icon("plus")} Añadir pregunta</button>
    </div>
    ${questions.length
      ? `<ul class="bank-list">${questions.map((question, index) => `<li><span>${escapeHtml(questionLabel(question))}</span><button class="button button-text" type="button" data-edit="${index}" aria-label="Editar pregunta ${index + 1}">Editar</button></li>`).join("")}</ul>`
      : '<p class="bank-empty">Esta categoría todavía está vacía.</p>'}`;
}

function bankFeedback(message, error = false) {
  const output = get("bank-feedback");
  output.textContent = message;
  output.classList.toggle("error", error);
}

function showEditor(index = null) {
  const previous = index === null ? null : bank.categorias[activeBankCategory][index];
  get("bank-content").innerHTML = `<form class="editor" id="question-editor" data-edit-index="${index ?? ""}">
    ${questionEditorFields(activeBankCategory, previous)}
    <div class="editor-actions">
      <button class="button button-primary" type="submit">Guardar pregunta</button>
      <button class="button button-outline" id="cancel-editor" type="button">Cancelar</button>
      ${previous ? '<button class="button button-text delete-button" id="delete-question" type="button">Eliminar pregunta</button>' : ""}
    </div>
  </form>`;
  bankFeedback("");
  get("question-editor").querySelector("input, select").focus();
}

function bankChanged(data, message) {
  const persisted = saveBank(data);
  renderBank();
  bankFeedback(persisted ? message : `${message} Exporta el JSON para conservar los cambios al cerrar.`);
}

function persistQuestion(form) {
  const next = structuredClone(bank);
  const questions = next.categorias[activeBankCategory];
  const previous = questions[Number(form.dataset.editIndex)];
  const question = { ...readQuestionForm(form, activeBankCategory), revision: previous?.revision };
  if (form.dataset.editIndex === "") questions.push(question);
  else questions[Number(form.dataset.editIndex)] = question;

  try {
    bankChanged(next, "Pregunta guardada.");
    get("new-question").focus();
  } catch (error) {
    bankFeedback(error.message, true);
  }
}

function updateBankFromReview(data) {
  bank = validateBank(migrateBank(data));
  if (dialog.open && !get("question-editor")) renderBank();
}

get("open-review").addEventListener("click", (event) => {
  reviewWindow = window.open(event.currentTarget.href, "trivial30-review");
  if (reviewWindow) event.preventDefault();
});

window.addEventListener("message", (event) => {
  const origin = location.protocol === "file:" ? "*" : location.origin;
  if (event.source !== reviewWindow || (origin !== "*" && event.origin !== origin) || !bank) return;
  if (event.data?.type === "trivial30:bank-request") {
    reviewWindow.postMessage({ type: "trivial30:bank-current", bank }, origin);
  }
  if (event.data?.type === "trivial30:bank-updated") {
    updateBankFromReview(event.data.bank);
    storeBank(bank);
  }
});

window.addEventListener("storage", (event) => {
  if (event.key === storageKey && event.newValue) updateBankFromReview(JSON.parse(event.newValue));
});

async function importBank(event) {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const next = JSON.parse((await file.text()).replace(/^\uFEFF/, ""));
    const migrated = migrateBank(next);
    const message = migrated === next ? "" : " Se han actualizado las categorías a los formatos actuales.";
    bankChanged(migrated, `Banco cargado desde ${file.name}.${message}`);
  } catch (error) {
    bankFeedback(error instanceof SyntaxError ? "El archivo no contiene un JSON válido." : error.message, true);
  } finally {
    event.target.value = "";
  }
}

controls.addEventListener("input", (event) => {
  const { teamIndex } = event.target.dataset;
  if (teamIndex !== undefined) setup.teams[Number(teamIndex)].name = event.target.value;
  if (event.target.id === "target-points") setup.target = event.target.value;
});

controls.addEventListener("change", (event) => {
  if (event.target.name !== "mode") return;
  setup.mode = event.target.value;
  const showTarget = setup.mode === "points";
  get("setup-target").hidden = !showTarget;
  get("target-points").disabled = !showTarget;
  get("setup-error").hidden = true;
});

controls.addEventListener("submit", (event) => {
  if (event.target.id !== "setup-form") return;
  event.preventDefault();
  startGame();
});

controls.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.id === "add-team") {
    let number = setup.teams.length + 1;
    while (setup.teams.some(({ name }) => name === `Equipo ${number}`)) number += 1;
    setup.teams.push(makeTeam(`Equipo ${number}`, setup.teams));
    showSetup();
    controls.querySelector(`input[data-team-index="${setup.teams.length - 1}"]`).select();
  }
  if (button.dataset.removeTeam !== undefined) {
    setup.teams.splice(Number(button.dataset.removeTeam), 1);
    showSetup();
    get("add-team").focus();
  }
  if (button.id === "end-game" && window.confirm("¿Acabar la partida y ver el marcador actual?")) showResults();
  if (button.id === "reset-game") {
    game = null;
    showSetup();
    controls.querySelector("input").focus();
  }
});

arena.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || !game) return;
  if (button.dataset.answer !== undefined && game.status === "question") {
    game.selected = Number(button.dataset.answer);
    showQuestion();
    arena.querySelector(`[data-answer="${game.selected}"]`).focus({ preventScroll: true });
  }
  if (button.id === "check-answer" && game.question.tipo !== "nota") answerQuestion();
  if (button.id === "replace-photo" && game.status === "question") {
    game.skipped.add(game.drawnQuestion);
    if (game.crown) askCrownQuestion();
    else showTurn();
  }
  if (button.id === "accept-offer" || button.id === "decline-offer") answerOffer(button.id === "accept-offer");
  if (button.id === "next-turn" && game.status === "answered") {
    if (game.winner) {
      showResults();
    } else if (crownPending()) {
      if (game.crown.step) askCrownQuestion();
      else showCrownPick();
    } else if (attackTargets().length) {
      openBattle();
    } else {
      advanceGame(game.lastCorrect);
    }
  }
});

arena.addEventListener("change", (event) => {
  if (event.target.form?.id === "crown-form" && game?.status === "crown") updateCrownPick();
});

arena.addEventListener("submit", (event) => {
  if (event.target.id === "crown-form" && game?.status === "crown") {
    event.preventDefault();
    const picks = new FormData(event.target).getAll("category");
    if (picks.length !== game.crown.count) return;
    game.crown.picks = picks;
    askCrownQuestion();
  }
  if (event.target.id === "rating-answer" && game?.status === "question") {
    event.preventDefault();
    game.selected = get("rating-value").valueAsNumber;
    answerQuestion();
  }
});

function showPhotoError(photo, replaceId) {
  photo.classList.remove("question-photo-crop");
  photo.innerHTML = `<div class="photo-error"><p>No se pudo cargar la imagen.</p>${replaceId
    ? `<button class="button button-outline" id="${replaceId}" type="button">Cambiar pregunta</button>` : ""}</div>`;
}

arena.addEventListener("error", (event) => {
  const photo = event.target.closest?.(".question-photo");
  if (!photo || !arena.contains(photo)) return;
  showPhotoError(photo, game?.status === "question" ? "replace-photo" : "");
  if (game?.status === "question") get("check-answer").disabled = true;
}, true);

dialog.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.id === "close-bank") dialog.close();
  if (button.id === "import-bank") get("bank-file").click();
  if (button.id === "export-bank") downloadBank(bank);
  if (button.dataset.category) {
    activeBankCategory = button.dataset.category;
    renderBank();
    dialog.querySelector(`[data-category="${activeBankCategory}"]`).focus();
  }
  if (button.id === "new-question") showEditor();
  if (button.dataset.edit !== undefined) showEditor(Number(button.dataset.edit));
  if (button.id === "cancel-editor") {
    renderBank();
    get("new-question").focus();
  }
  if (button.id === "delete-question" && window.confirm("¿Eliminar esta pregunta del banco?")) {
    const next = structuredClone(bank);
    next.categorias[activeBankCategory].splice(Number(get("question-editor").dataset.editIndex), 1);
    bankChanged(next, "Pregunta eliminada.");
    get("new-question").focus();
  }
});

dialog.addEventListener("submit", (event) => {
  if (event.target.id !== "question-editor") return;
  event.preventDefault();
  persistQuestion(event.target);
});

dialog.addEventListener("change", updateQuestionEditor);

function bindMascot() {
  const eyes = () => document.querySelectorAll(".mascot-eye, .token-eye");
  let frame = null;
  let pointerX;
  let pointerY;

  function setGaze(eye, x, y) {
    const pupil = eye.firstElementChild;
    pupil.style.setProperty("--look-x", `${x}px`);
    pupil.style.setProperty("--look-y", `${y}px`);
  }

  function followPointer() {
    frame = null;
    eyes().forEach((eye) => {
      const bounds = eye.getBoundingClientRect();
      const x = pointerX - (bounds.left + bounds.width / 2);
      const y = pointerY - (bounds.top + bounds.height / 2);
      const scale = bounds.width * .19 / Math.max(80, Math.hypot(x, y));
      setGaze(eye, x * scale, y * scale);
    });
  }

  function resetGaze() {
    if (frame !== null) window.cancelAnimationFrame(frame);
    frame = null;
    eyes().forEach((eye) => setGaze(eye, 0, 0));
  }

  window.addEventListener("pointermove", (event) => {
    if (reducedMotion.matches || event.pointerType === "touch") return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (frame === null) frame = window.requestAnimationFrame(followPointer);
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", resetGaze);
  window.addEventListener("blur", resetGaze);
  reducedMotion.addEventListener("change", resetGaze);
}

async function initialize() {
  bank = await getInitialBank();
  document.querySelectorAll("[data-icon]").forEach((element) => {
    element.insertAdjacentHTML("afterbegin", icon(element.dataset.icon));
  });
  showSetup();
  spinButton.addEventListener("click", spinWheel);
  get("open-bank").addEventListener("click", showBank);
  get("bank-file").addEventListener("change", importBank);
  bindMascot();
}

initialize();
