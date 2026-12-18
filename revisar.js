"use strict";

const categoryInput = document.getElementById("review-category");
const filterInput = document.getElementById("review-filter");
const deck = document.getElementById("review-deck");
const feedback = document.getElementById("review-feedback");
const fileInput = document.getElementById("review-file");
const gameWindow = window.opener;
const messageOrigin = location.protocol === "file:" ? "*" : location.origin;
const statusNames = { pendiente: "Pendiente", aprobada: "Aprobada", descartada: "Descartada" };
let bank;
let cursor = 0;
let pointerStart;
let editMode = "";

function category() {
  return categories.find(({ id }) => id === categoryInput.value);
}

function reviewList() {
  return bank.categorias[categoryInput.value].map((question, index) => ({ question, index }))
    .filter(({ question }) => filterInput.value === "todas" || (question.revision ?? "pendiente") === filterInput.value);
}

function reviewMessage(message = "", error = false) {
  feedback.textContent = message;
  feedback.classList.toggle("error", error);
}

function renderReview() {
  editMode = "";
  const list = reviewList();
  cursor = Math.min(cursor, Math.max(0, list.length - 1));
  const entry = list[cursor];
  if (!entry) {
    deck.innerHTML = `<div class="review-empty"><p>No hay preguntas con este estado.</p>
      <button class="button button-outline" type="button" data-action="all">Ver todas</button>
      <button class="button button-primary" type="button" data-action="new">Nueva pregunta</button></div>`;
    return;
  }
  const { question } = entry;
  const id = categoryInput.value;
  const display = prepareQuestion(question, id);
  const state = question.revision ?? "pendiente";
  const answers = question.tipo === "nota"
    ? `<p class="review-rating">Nota de referencia: <strong>${ratingFormat.format(question.nota)}/100</strong></p>`
    : `<ol class="review-answers">${display.opciones.map((option, index) => `<li
      class="${letters[index] === display.correcta ? "review-correct" : ""}">${escapeHtml(option)}
      ${letters[index] === display.correcta ? '<span aria-label="Correcta">✓</span>' : ""}</li>`).join("")}</ol>`;
  deck.innerHTML = `
    <div class="review-position">
      <button class="button button-outline" type="button" data-action="previous" aria-label="Pregunta anterior" ${cursor === 0 ? "disabled" : ""}>←</button>
      <span>${cursor + 1} de ${list.length}</span>
      <button class="button button-outline" type="button" data-action="next" aria-label="Pregunta siguiente" ${cursor + 1 === list.length ? "disabled" : ""}>→</button>
    </div>
    <article class="review-card" style="--category-color:var(${category().color})">
      <div class="question-tags">
        <span class="pill category-tag">${escapeHtml(category().name)}</span>
        <span class="pill">${difficultyLabels[question.dificultad - 1]}</span>
        <span class="pill" data-status="${state}">${statusNames[state]}</span>
      </div>
      <h2 data-length="${questionTitleLength(display.pregunta)}" tabindex="-1">${escapeHtml(display.pregunta)}</h2>
      ${questionVisual(display, id, false)}
      ${display.imagen?.recorte ? `<details class="review-image"><summary>Ver imagen completa</summary>${questionVisual(display, id, true)}</details>` : ""}
      ${answers}
      ${question.explicacion ? `<p class="answer-explanation">${escapeHtml(question.explicacion)}</p>` : ""}
      ${question.fuente ? `<a href="${escapeHtml(question.fuente)}" target="_blank" rel="noopener noreferrer">Ver fuente</a>` : ""}
      <div class="editor-actions">
        <button class="button button-outline" type="button" data-action="edit">Editar</button>
        <button class="button button-outline" type="button" data-action="duplicate">Duplicar</button>
        <button class="button button-text" type="button" data-action="new">Nueva pregunta</button>
      </div>
    </article>
    <div class="review-verdict">
      <button class="button review-no" type="button" data-action="descartada">← Esta no</button>
      <button class="button review-yes" type="button" data-action="aprobada">Esta sí →</button>
    </div>`;
}

function applyBank(next) {
  bank = validateBank(next);
  const saved = storeBank(bank);
  if (gameWindow && !gameWindow.closed) {
    gameWindow.postMessage({ type: "trivial30:bank-updated", bank }, messageOrigin);
  }
  return saved;
}

function openEditor(mode) {
  editMode = mode;
  const previous = mode === "new" ? null : reviewList()[cursor].question;
  const title = { edit: "Editar pregunta", duplicate: "Duplicar pregunta", new: "Nueva pregunta" }[mode];
  deck.innerHTML = `<article class="review-card">
    <h2>${title}</h2>
    <form class="editor" id="review-editor">
      ${questionEditorFields(categoryInput.value, previous)}
      <div class="editor-actions">
        <button class="button button-primary" type="submit">Guardar pregunta</button>
        <button class="button button-outline" type="button" data-action="cancel">Cancelar</button>
      </div>
    </form>
  </article>`;
  deck.querySelector("input, select").focus();
}

function judge(state) {
  const entry = reviewList()[cursor];
  if (!entry || editMode) return;
  const next = structuredClone(bank);
  next.categorias[categoryInput.value][entry.index].revision = state;
  const saved = applyBank(next);
  if (filterInput.value === "todas" || filterInput.value === state) cursor += 1;
  renderReview();
  deck.querySelector("h2")?.focus({ preventScroll: true });
  reviewMessage(`Pregunta ${state}.${saved ? "" : " Exporta el banco para conservar los cambios."}`);
}

function onAction(action) {
  if (action === "aprobada" || action === "descartada") return judge(action);
  reviewMessage();
  if (["new", "edit", "duplicate"].includes(action)) return openEditor(action);
  if (action === "previous") cursor = Math.max(0, cursor - 1);
  if (action === "next") cursor += 1;
  if (action === "all") {
    filterInput.value = "todas";
    cursor = 0;
  }
  renderReview();
}

deck.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action) onAction(action);
});

deck.addEventListener("change", updateQuestionEditor);
deck.addEventListener("submit", (event) => {
  if (event.target.id !== "review-editor") return;
  event.preventDefault();
  const id = categoryInput.value;
  const next = structuredClone(bank);
  const question = readQuestionForm(event.target, id);
  let index = next.categorias[id].length;
  if (editMode === "edit") {
    const previous = reviewList()[cursor];
    index = previous.index;
    question.revision = previous.question.revision;
  }
  next.categorias[id][index] = question;
  try {
    const saved = applyBank(next);
    if (editMode !== "edit") filterInput.value = "pendiente";
    cursor = Math.max(0, reviewList().findIndex((entry) => entry.index === index));
    renderReview();
    reviewMessage(saved ? "Pregunta guardada." : "Pregunta guardada. Exporta el banco para conservar los cambios.");
  } catch (error) {
    reviewMessage(error.message, true);
  }
});

deck.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.target.closest("a, button, summary") || !event.target.closest(".review-card") || editMode) return;
  pointerStart = { x: event.clientX, y: event.clientY };
});

deck.addEventListener("pointerup", (event) => {
  if (!pointerStart || !event.isPrimary) return;
  const dx = event.clientX - pointerStart.x;
  const dy = event.clientY - pointerStart.y;
  pointerStart = null;
  if (Math.abs(dx) >= 70 && Math.abs(dx) >= Math.abs(dy) * 1.5) judge(dx > 0 ? "aprobada" : "descartada");
});
deck.addEventListener("pointercancel", () => { pointerStart = null; });

document.addEventListener("keydown", (event) => {
  if (!bank || editMode || event.repeat || !["ArrowLeft", "ArrowRight"].includes(event.key) ||
      event.target.closest("button, a, input, select, textarea, summary")) return;
  event.preventDefault();
  judge(event.key === "ArrowRight" ? "aprobada" : "descartada");
});

for (const input of [categoryInput, filterInput]) {
  input.addEventListener("change", () => {
    cursor = 0;
    reviewMessage();
    renderReview();
  });
}

document.getElementById("review-import").addEventListener("click", () => fileInput.click());
document.getElementById("review-export").addEventListener("click", () => downloadBank(bank));
document.getElementById("back-to-game").addEventListener("click", (event) => {
  if (!gameWindow || gameWindow.closed) return;
  event.preventDefault();
  gameWindow.focus();
  window.close();
});
fileInput.addEventListener("change", async () => {
  const file = fileInput.files[0];
  if (!file) return;
  try {
    const next = migrateBank(JSON.parse((await file.text()).replace(/^\uFEFF/, "")));
    applyBank(next);
    cursor = 0;
    renderReview();
    reviewMessage(`Banco cargado desde ${file.name}.`);
  } catch (error) {
    reviewMessage(error instanceof SyntaxError ? "El archivo no contiene un JSON válido." : error.message, true);
  } finally {
    fileInput.value = "";
  }
});

window.addEventListener("message", (event) => {
  if (event.source !== gameWindow || (messageOrigin !== "*" && event.origin !== messageOrigin)) return;
  if (event.data?.type !== "trivial30:bank-current") return;
  bank = validateBank(event.data.bank);
  renderReview();
});

async function initializeReview() {
  bank = await getInitialBank();
  categoryInput.innerHTML = categories.map(({ id, name }) => `<option value="${id}">${escapeHtml(name)}</option>`).join("");
  renderReview();
  deck.removeAttribute("aria-busy");
  document.getElementById("review-import").disabled = false;
  document.getElementById("review-export").disabled = false;
  if (gameWindow && !gameWindow.closed) gameWindow.postMessage({ type: "trivial30:bank-request" }, messageOrigin);
}

initializeReview();
