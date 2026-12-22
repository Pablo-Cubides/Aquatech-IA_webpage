/**
 * Ejemplos resueltos de las tres matrices (ING-H1). Usan el caso «Vía regional» de la propia herramienta (sus acciones y
 * factores) y las MISMAS funciones de cálculo del generador (`matrices.ts`), así que las cifras que se muestran no pueden
 * diferir de las que da la herramienta. Los valores asignados son ilustrativos (los de un ejercicio de aula, no los de un
 * proyecto real) y así se dice en la página.
 */
import { computeBattelle, computeConesa, computeLeopoldCell } from "./matrices";
import type { ConesaImpact } from "../types";

export const EJEMPLO_CASO = "Vía regional";
export const ENLACE_COMPARACION = "/ambiental/blog/matrices-eia-leopold-conesa";

type Impacto = { accion: string; factor: string };

const IMPACTOS: Impacto[] = [
  { accion: "Desmonte y limpieza", factor: "Cobertura vegetal" },
  { accion: "Excavación y movimiento de tierras", factor: "Calidad del agua" },
  { accion: "Construcción de pavimento", factor: "Calidad del aire" },
  { accion: "Revegetación de taludes", factor: "Cobertura vegetal" },
];

export function ejemploLeopold() {
  const valores = [
    { magnitud: -8, importancia: 9 },
    { magnitud: -6, importancia: 9 },
    { magnitud: -3, importancia: 6 },
    { magnitud: 7, importancia: 8 },
  ];
  const filas = IMPACTOS.map((impacto, i) => {
    const celda = computeLeopoldCell({ impactoId: `i${i + 1}`, ...valores[i], S: 0 });
    return { ...impacto, magnitud: celda.magnitud, importancia: celda.importancia, S: celda.S };
  });
  const prioritario = filas.reduce((a, b) => (b.S > a.S ? b : a));
  return { filas, prioritario };
}

export type FilaConesa = Impacto & ConesaImpact;

export function ejemploConesa() {
  const atributos: Array<Pick<ConesaImpact, "signo" | "IN" | "EX" | "MO" | "PE" | "RV" | "SI" | "AC" | "EF" | "PR" | "MC">> = [
    { signo: "-", IN: 8, EX: 2, MO: 4, PE: 4, RV: 4, SI: 1, AC: 4, EF: 4, PR: 4, MC: 4 },
    { signo: "-", IN: 4, EX: 4, MO: 4, PE: 2, RV: 2, SI: 2, AC: 1, EF: 4, PR: 1, MC: 2 },
    { signo: "-", IN: 2, EX: 2, MO: 2, PE: 1, RV: 1, SI: 1, AC: 1, EF: 4, PR: 2, MC: 1 },
    { signo: "+", IN: 4, EX: 2, MO: 2, PE: 4, RV: 4, SI: 1, AC: 4, EF: 4, PR: 1, MC: 1 },
  ];
  const filas: FilaConesa[] = IMPACTOS.map((impacto, i) => ({
    ...impacto,
    ...computeConesa({ impactoId: `i${i + 1}`, ...atributos[i] }),
  }));
  return { filas };
}

export function ejemploBattelle() {
  const parametros = [
    { factor: "Calidad del agua", uip: 120, calidad_sin: 3, calidad_con: 2 },
    { factor: "Cobertura vegetal", uip: 90, calidad_sin: 4, calidad_con: 2 },
    { factor: "Calidad del aire", uip: 80, calidad_sin: 4, calidad_con: 3 },
    { factor: "Movilidad y acceso", uip: 60, calidad_sin: 2, calidad_con: 4 },
  ];
  const filas = parametros.map((p, i) => ({
    factor: p.factor,
    ...computeBattelle({ impactoId: `p${i + 1}`, uip: p.uip, calidad_sin: p.calidad_sin, calidad_con: p.calidad_con }),
  }));
  const totalUia = filas.reduce((suma, f) => suma + f.uia, 0);
  const totalUip = filas.reduce((suma, f) => suma + f.uip, 0);
  return { filas, totalUia, totalUip };
}
