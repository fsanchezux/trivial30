import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { createContext, runInContext } from "node:vm";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const jsonPath = resolve(root, "preguntas.json");
const demoPath = resolve(root, "banco-demo.js");
const demoHeader = "// Copia de preguntas.json para jugar al abrir index.html o revisar.html en local.\n";

const sandbox = createContext({ URL, window: {} });
for (const file of ["geografia.js", "banco.js"]) {
  runInContext(readFileSync(resolve(root, file), "utf8"), sandbox, { filename: file });
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
}

function checkBank(bank) {
  const clean = sandbox.validateBank(bank);
  for (const { tipo, pais } of clean.categorias.geografia) {
    if (!existsSync(resolve(root, "imagenes", tipo, `${pais}.png`))) {
      throw new Error(`Falta imagenes/${tipo}/${pais}.png.`);
    }
  }
}

function addQuestions(base, batch) {
  checkBank(base);
  checkBank(batch);
  const entries = Object.entries(batch.categorias);
  const count = entries.reduce((sum, [, questions]) => sum + questions.length, 0);
  if (!count) throw new Error("El lote está vacío.");

  const merged = structuredClone(base);
  for (const [id, questions] of entries) {
    merged.categorias[id] = [...(merged.categorias[id] ?? []), ...questions];
  }
  checkBank(merged);
  return { merged, count };
}

function formatBank(bank) {
  const lists = Object.entries(bank.categorias).map(([id, questions]) =>
    `    "${id}": [\n${questions.map((question) => `      ${JSON.stringify(question)}`).join(",\n")}\n    ]`,
  );
  return `{\n  "version": ${bank.version},\n  "categorias": {\n${lists.join(",\n")}\n  }\n}\n`;
}

function writeProjectBank(bank) {
  const json = formatBank(bank);
  const previous = readFileSync(jsonPath, "utf8");
  const pendingJson = `${jsonPath}.${process.pid}.tmp`;
  const pendingDemo = `${demoPath}.${process.pid}.tmp`;

  try {
    writeFileSync(pendingJson, json, { flag: "wx" });
    writeFileSync(pendingDemo, `${demoHeader}window.TRIVIAL30_DEMO_BANK = ${json.trimEnd()};\n`, { flag: "wx" });
    renameSync(pendingJson, jsonPath);
    try {
      renameSync(pendingDemo, demoPath);
    } catch (error) {
      writeFileSync(jsonPath, previous);
      throw error;
    }
  } finally {
    rmSync(pendingJson, { force: true });
    rmSync(pendingDemo, { force: true });
  }
}

const [command, ...args] = process.argv.slice(2);
try {
  if (command === "verificar" && args.length === 0) {
    const bank = readJson(jsonPath);
    checkBank(bank);
    runInContext(readFileSync(demoPath, "utf8"), sandbox, { filename: "banco-demo.js" });
    if (JSON.stringify(bank) !== JSON.stringify(sandbox.window.TRIVIAL30_DEMO_BANK)) {
      throw new Error("preguntas.json y banco-demo.js contienen bancos distintos.");
    }
    const count = Object.values(bank.categorias).reduce((sum, questions) => sum + questions.length, 0);
    console.log(`Banco verificado con ${count} preguntas.`);
  } else if (command === "agregar" && args.length === 1) {
    const { merged, count } = addQuestions(readJson(jsonPath), readJson(args[0]));
    writeProjectBank(merged);
    console.log(`Se han añadido ${count} preguntas al banco inicial.`);
  } else if (command === "combinar" && args.length === 3) {
    const { merged, count } = addQuestions(readJson(args[0]), readJson(args[1]));
    writeFileSync(args[2], formatBank(merged), { flag: "wx" });
    console.log(`Se han añadido ${count} preguntas a ${args[2]}.`);
  } else {
    throw new Error("Uso: banco.mjs verificar | agregar lote.json | combinar banco.json lote.json salida.json");
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
