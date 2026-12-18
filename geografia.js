"use strict";

const geographyTypes = {
  bandera: {
    label: "Bandera",
    prompt: "¿De qué país es esta bandera?",
    alt: "Bandera nacional que hay que identificar",
    countries: "am ar at au az bd be bg bj br bs bw ch ci cl cm cn co cu cz de dk ee fi fr ga gb gh gn gr hu id ie is it jm jp lt lu lv ma mg ml ng nl no nz pa pk pl pw ro se sg sl sn so to tr ua vn ye".split(" "),
  },
  silueta: {
    label: "Silueta",
    prompt: "¿Qué país tiene esta silueta?",
    alt: "Contorno del país que hay que identificar",
    countries: "ar at au be br ch cl co cr cu cz de dk ec eg es et fi fr gb gh gr hu ie in is it jm jp ke kr lk ma mg mx nl no np nz pa pe pl pt py ro sn th tr uy vn za".split(" "),
  },
};

const geographyCountryNames = new Map(
  [...new Set(Object.values(geographyTypes).flatMap(({ countries }) => countries))]
    .map((code) => [code, new Intl.DisplayNames("es", { type: "region" }).of(code.toUpperCase())])
    .sort(([, a], [, b]) => a.localeCompare(b, "es")),
);
