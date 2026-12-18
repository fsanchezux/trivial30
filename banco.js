"use strict";

const categories = [
  { id: "videojuegos", name: "Videojuegos", wheelLines: ["VIDEOJUEGOS"], color: "--green", icon: "game" },
  { id: "pantalla", name: "Cine / Series", wheelLines: ["CINE", "Y SERIES"], color: "--pink", icon: "film" },
  { id: "geografia", name: "Geografía", wheelLines: ["GEOGRAFÍA"], color: "--blue", icon: "globe" },
  { id: "deportes", name: "Deportes", wheelLines: ["DEPORTES"], color: "--red", icon: "ball" },
  { id: "ciencia", name: "Science, Bitch", wheelLines: ["SCIENCE,", "BITCH"], color: "--yellow", icon: "flask" },
];
const letters = ["A", "B", "C", "D"];
const difficultyLabels = ["Fácil", "Media", "Difícil"];
const ratingCategories = ["videojuegos", "pantalla"];
const ratingFormat = new Intl.NumberFormat("es", { maximumFractionDigits: 2 });
const storageKey = "trivial30.question-bank.v1";

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (symbol) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[symbol]);
}

function plural(count, singular, pluralForm) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

function questionTitleLength(prompt) {
  if (prompt.length > 110) return "long";
  if (prompt.length > 65) return "medium";
  return "short";
}

function validateBank(data) {
  if (data?.version !== 2 || !data.categorias || typeof data.categorias !== "object" || Array.isArray(data.categorias)) {
    throw new Error("El JSON debe incluir «version»: 1 o 2 y un objeto «categorias».");
  }
  if (Object.keys(data.categorias).some((id) => !categories.some((category) => category.id === id))) {
    throw new Error("El JSON contiene una categoría desconocida. Usa un banco exportado como plantilla.");
  }

  const entries = categories.map(({ id, name }) => {
    const questions = Object.hasOwn(data.categorias, id) ? data.categorias[id] : [];
    if (!Array.isArray(questions)) throw new Error(`${name} debe contener una lista de preguntas.`);
    if (id === "geografia") return [id, validateGeography(questions)];
    const prompts = new Set();
    const normalized = questions.map((question, index) => {
      const { pregunta, opciones, correcta, tipo, nota, esBulo, imagen, explicacion, fuente } = question ?? {};
      const label = `${name}, pregunta ${index + 1}.`;
      if (typeof pregunta !== "string" || !pregunta.trim()) throw new Error(`${label} Escribe un enunciado.`);
      const key = pregunta.trim().toLocaleLowerCase("es");
      if (prompts.has(key) && !imagen) throw new Error(`${label} El enunciado está repetido.`);
      prompts.add(key);
      const result = { pregunta: pregunta.trim(), dificultad: validateDifficulty(question, label), ...reviewStatus(question) };
      if (typeof explicacion === "string" && explicacion.trim()) result.explicacion = explicacion.trim();
      if (fuente) result.fuente = httpsUrl(fuente, label);
      if (id === "ciencia") {
        if (typeof esBulo !== "boolean" || !result.explicacion) {
          throw new Error(`${label} Indica si es un estudio real o un bulo y explica la respuesta.`);
        }
        return { ...result, esBulo };
      }
      if (tipo === "nota" && ratingCategories.includes(id)) {
        if (!Number.isFinite(nota) || nota < 0 || nota > 100) throw new Error(`${label} Introduce una nota de 0 a 100.`);
        return { ...result, tipo, nota };
      }
      if (!Array.isArray(opciones) || opciones.length !== 4 ||
          opciones.some((option) => typeof option !== "string" || !option.trim()) ||
          new Set(opciones.map((option) => option.trim().toLocaleLowerCase("es"))).size !== 4 ||
          !letters.includes(correcta)) {
        throw new Error(`${label} Escribe cuatro opciones distintas y marca una letra correcta de la A a la D.`);
      }
      if (imagen) {
        const { url, recorte } = imagen;
        result.imagen = { url: httpsUrl(url, label) };
        if (recorte !== undefined) {
          if (!Array.isArray(recorte) || recorte.length !== 3 || recorte.some((value, i) =>
              !Number.isFinite(value) || value < (i === 2 ? 100 : 0) || value > (i === 2 ? 500 : 100))) {
            throw new Error(`${label} El recorte debe indicar el centro horizontal, el vertical y la ampliación en porcentajes.`);
          }
          result.imagen.recorte = recorte;
        }
      }
      return { ...result, opciones: opciones.map((option) => option.trim()), correcta };
    });
    return [id, normalized];
  });
  return { version: 2, categorias: Object.fromEntries(entries) };
}

function reviewStatus(question) {
  const { revision } = question;
  return ["aprobada", "descartada"].includes(revision) ? { revision } : {};
}

function validateDifficulty(question, label) {
  const difficulty = question.dificultad ?? 1;
  if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > difficultyLabels.length) {
    throw new Error(`${label} Elige un nivel de dificultad del 1 al 3.`);
  }
  return difficulty;
}

function httpsUrl(value, label) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:") return url.href;
  } catch {
    // Las fuentes y fotos requieren una dirección completa.
  }
  throw new Error(`${label} Usa una dirección HTTPS válida para la imagen o fuente.`);
}

function validateGeography(questions) {
  const images = new Set();
  return questions.map((question, index) => {
    const { tipo, pais, distractores } = question ?? {};
    const label = `Geografía, pregunta ${index + 1}.`;
    if (!Object.hasOwn(geographyTypes, tipo) || !geographyTypes[tipo].countries.includes(pais)) {
      throw new Error(`${label} Elige un país con una bandera o silueta disponible.`);
    }
    if (!Array.isArray(distractores) || distractores.length !== 3 ||
        distractores.some((code) => !geographyCountryNames.has(code)) ||
        new Set([pais, ...distractores]).size !== 4) {
      throw new Error(`${label} Elige tres opciones incorrectas distintas entre sí y del país de la imagen.`);
    }
    const image = `${tipo}/${pais}`;
    if (images.has(image)) throw new Error(`${label} Esta imagen ya tiene una pregunta.`);
    images.add(image);
    return { tipo, pais, distractores, dificultad: validateDifficulty(question, label), ...reviewStatus(question) };
  });
}

function migrateBank(data) {
  if (data?.version !== 1 || !data.categorias || Array.isArray(data.categorias) || typeof data.categorias !== "object") return data;
  const categorias = { ...data.categorias };
  const defaults = window.TRIVIAL30_DEMO_BANK.categorias;
  for (const id of ["geografia", "deportes", "ciencia", "pantalla"]) {
    if (Array.isArray(categorias[id]) && categorias[id].length) categorias[id] = defaults[id];
  }
  if (Array.isArray(categorias.videojuegos) && categorias.videojuegos.length) {
    const defaultPrompts = new Set(defaults.videojuegos.map(({ pregunta }) => pregunta.toLocaleLowerCase("es")));
    const custom = categorias.videojuegos.filter((question) => typeof question?.pregunta === "string" &&
      !defaultPrompts.has(question.pregunta.trim().toLocaleLowerCase("es")));
    categorias.videojuegos = [...defaults.videojuegos, ...custom];
  }
  return { version: 2, categorias };
}

function loadSavedBank() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) return validateBank(migrateBank(JSON.parse(saved)));
  } catch {
    // The browser may block storage for local files.
  }
  return null;
}

function storeBank(data) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

async function getInitialBank() {
  const saved = loadSavedBank();
  if (saved) return saved;
  if (location.protocol !== "file:") {
    try {
      const response = await fetch("./preguntas.json");
      if (response.ok) return validateBank(migrateBank(await response.json()));
    } catch {
      // El banco incluido también funciona desde un archivo local.
    }
  }
  return validateBank(window.TRIVIAL30_DEMO_BANK);
}

function downloadBank(data) {
  const file = new Blob([JSON.stringify(data, null, 2), "\n"], { type: "application/json" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "preguntas.json";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function prepareQuestion(question, category) {
  if (category === "geografia") {
    const { tipo, pais, distractores } = question;
    const opciones = distractores.map((code) => geographyCountryNames.get(code));
    const index = Math.floor(Math.random() * letters.length);
    opciones.splice(index, 0, geographyCountryNames.get(pais));
    return { ...question, pregunta: geographyTypes[tipo].prompt, opciones, correcta: letters[index] };
  }
  if (category === "ciencia") {
    return { ...question, opciones: ["Estudio real", "Bulo"], correcta: question.esBulo ? "B" : "A" };
  }
  return question;
}

function questionVisual(question, category, revealed) {
  if (category === "geografia") {
    return `<div class="question-visual">
      <img class="geography-image" data-type="${question.tipo}"
        src="imagenes/${question.tipo}/${question.pais}.png" alt="${geographyTypes[question.tipo].alt}">
    </div>`;
  }
  if (!question.imagen) return "";
  const { url, recorte } = question.imagen;
  const cropped = recorte && !revealed;
  const [x, y, zoom] = recorte ?? [];
  const style = cropped ? ` style="--crop-x:${x}%;--crop-y:${y}%;--zoom:${zoom}%"` : "";
  const alt = revealed ? question.opciones[letters.indexOf(question.correcta)]
    : "Imagen que hay que identificar";
  return `<div class="question-photo${cropped ? " question-photo-crop" : ""}"${style}>
    <img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" referrerpolicy="no-referrer">
  </div>`;
}

function countryOptions(selected, countries) {
  return '<option value="">Elige un país</option>' + [...geographyCountryNames]
    .filter(([code]) => !countries || countries.includes(code))
    .map(([code, name]) => `<option value="${code}" ${code === selected ? "selected" : ""}>${escapeHtml(name)}</option>`)
    .join("");
}

function geographyFields(previous) {
  const type = previous?.tipo ?? "bandera";
  return `<label><span>Tipo de imagen</span><select id="editor-type" name="tipo" required>
    ${Object.entries(geographyTypes).map(([id, { label }]) => `<option value="${id}" ${id === type ? "selected" : ""}>${label}</option>`).join("")}
  </select></label>
  <label><span>País de la imagen</span><select id="editor-country" name="pais" required>
    ${countryOptions(previous?.pais, geographyTypes[type].countries)}
  </select></label>
  <fieldset><legend>Opciones incorrectas</legend>
    ${[0, 1, 2].map((index) => `<label><span>País ${index + 1}</span><select name="distractores" required>
      ${countryOptions(previous?.distractores[index])}
    </select></label>`).join("")}
  </fieldset>`;
}

function editorFields(category, previous) {
  if (category === "geografia") return geographyFields(previous);
  const prompt = `<label><span>Enunciado</span><input name="pregunta" required value="${escapeHtml(previous?.pregunta ?? "")}"></label>`;
  if (category === "ciencia") {
    return `${prompt}<label><span>Respuesta correcta</span><select name="esBulo" required>
      <option value="">Elige una opción</option>
      <option value="false" ${previous?.esBulo === false ? "selected" : ""}>Estudio real</option>
      <option value="true" ${previous?.esBulo === true ? "selected" : ""}>Bulo</option>
    </select></label>`;
  }
  const rating = previous?.tipo === "nota";
  const allowsRating = ratingCategories.includes(category);
  return `${prompt}
    ${allowsRating ? `<label><span>Formato</span><select id="editor-format" name="tipo">
      <option value="">Cuatro opciones</option><option value="nota" ${rating ? "selected" : ""}>Estimar una nota</option>
    </select></label>
    <fieldset id="editor-rating" ${rating ? "" : "hidden disabled"}><legend>Nota</legend>
      <label><span>Nota de referencia sobre 100</span><input type="number" min="0" max="100" step="0.01"
        name="nota" required value="${previous?.nota ?? ""}"></label>
    </fieldset>` : ""}
    <fieldset id="editor-options" ${rating ? "hidden disabled" : ""}><legend>Opciones</legend>
      ${letters.map((letter, index) => `<label><span>${letter}</span><input name="opcion-${letter}" required
        value="${escapeHtml(previous?.opciones?.[index] ?? "")}"></label>`).join("")}
      <label><span>Respuesta correcta</span><select name="correcta" required>
        <option value="">Elige una letra</option>
        ${letters.map((letter) => `<option value="${letter}" ${letter === previous?.correcta ? "selected" : ""}>${letter}</option>`).join("")}
      </select></label>
      <label><span>URL de la foto o imagen (opcional)</span><input type="url" name="imagen"
        value="${escapeHtml(previous?.imagen?.url ?? "")}"></label>
      <label><span>Recorte en porcentajes (horizontal, vertical, ampliación)</span><input name="recorte"
        placeholder="50, 35, 200" value="${previous?.imagen?.recorte?.join(", ") ?? ""}"></label>
    </fieldset>`;
}

function questionEditorFields(category, previous) {
  return `${editorFields(category, previous)}
    <label><span>Dificultad</span><select name="dificultad">
      ${difficultyLabels.map((label, index) => `<option value="${index + 1}"
        ${index + 1 === previous?.dificultad ? "selected" : ""}>${label}</option>`).join("")}
    </select></label>
    ${category !== "geografia" ? `
      <label><span>Explicación ${category === "ciencia" ? "" : "(opcional)"}</span><textarea name="explicacion"
        ${category === "ciencia" ? "required" : ""}>${escapeHtml(previous?.explicacion ?? "")}</textarea></label>
      <label><span>URL de la fuente (opcional)</span><input type="url" name="fuente" value="${escapeHtml(previous?.fuente ?? "")}"></label>
    ` : ""}`;
}

function readQuestionForm(form, category) {
  const formData = new FormData(form);
  const dificultad = Number(formData.get("dificultad"));
  if (category === "geografia") {
    return { dificultad, tipo: formData.get("tipo"), pais: formData.get("pais"), distractores: formData.getAll("distractores") };
  }
  const question = { dificultad, pregunta: formData.get("pregunta"), explicacion: formData.get("explicacion"), fuente: formData.get("fuente") };
  if (category === "ciencia") return { ...question, esBulo: formData.get("esBulo") === "true" };
  if (formData.get("tipo") === "nota") return { ...question, tipo: "nota", nota: Number(formData.get("nota")) };
  const url = formData.get("imagen")?.trim();
  const crop = formData.get("recorte")?.trim();
  if (url) question.imagen = { url, ...(crop ? { recorte: crop.split(",").map(Number) } : {}) };
  return { ...question, opciones: letters.map((letter) => formData.get(`opcion-${letter}`)), correcta: formData.get("correcta") };
}

function updateQuestionEditor(event) {
  if (event.target.id === "editor-type") {
    const country = event.target.form.elements.pais;
    country.innerHTML = countryOptions(country.value, geographyTypes[event.target.value].countries);
  }
  if (event.target.id === "editor-format") {
    const form = event.target.form;
    const rating = event.target.value === "nota";
    const ratingFields = form.querySelector("#editor-rating");
    const optionFields = form.querySelector("#editor-options");
    ratingFields.hidden = ratingFields.disabled = !rating;
    optionFields.hidden = optionFields.disabled = rating;
  }
}

