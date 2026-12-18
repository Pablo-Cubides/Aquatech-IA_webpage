/**
 * Registro de artículos en código (un archivo por artículo) — SPEC-100, ADR-0008, ARQ-007.
 *
 * Este archivo SOLO registra: exporta las dos listas que `getStaticArticleMap()` (en
 * ../blog-articles.ts) usa como única fuente estática. Cada archivo valida su artículo contra
 * `blogArticleSchema` al cargarse: un incumplimiento rompe el build, a propósito.
 *
 * Fuentes de artículos, de MAYOR a MENOR precedencia (si un slug se repite, gana la primera; SPEC-214):
 *   1. este registro               (articles/ia/*.ts y articles/ambiental/*.ts): el repositorio es la fuente de verdad
 *   2. PostgreSQL (BlogPost)       solo los borradores y artículos nuevos del panel; un slug que ya está aquí
 *                                  se muestra en el panel como solo lectura y la API de admin no lo modifica
 *
 * ORDEN: dentro de un mismo portal, el orden de estas listas es el desempate de los artículos con
 * la misma fecha (ver composeArticles en ../blog-articles.ts). Añade los nuevos al FINAL y no
 * reordenes los existentes: cambiaría el orden en que se ven los listados. (Los 14 migrados de la
 * BD van primero, por fecha descendente, porque antes ganaban el desempate como artículos de la BD.)
 *
 * Para añadir un artículo:
 *   1. pnpm content:new <portal> <slug>
 *   2. Rellena todos los campos [REQUIRED] del archivo generado
 *   3. Impórtalo y añádelo al final de la lista de su portal más abajo
 *
 * Nota: este archivo NO importa ../blog-articles (lo importa a él): así no hay ciclo.
 */

import type { BlogArticle } from "@ia-next/contracts";

// Migrados desde PostgreSQL (SPEC-214), de la fecha más reciente a la más antigua: conservan el orden que tenían en los listados.
import iaChatgptGeminiClaudeParaEmpresas from "./ia/chatgpt-gemini-claude-para-empresas";
import iaAgentesDeInteligenciaArtificialParaNegocios from "./ia/agentes-de-inteligencia-artificial-para-negocios";
import iaDisfrazHalloweenInteligenciaArtificial from "./ia/disfraz-halloween-inteligencia-artificial";
import iaConsumoDeAguaDeLaInteligenciaArtificial from "./ia/consumo-de-agua-de-la-inteligencia-artificial";
import iaGuiaPracticaImplementacionIaEmpresas from "./ia/guia-practica-implementacion-ia-empresas";
import iaQueEsUnModeloDeLenguaje from "./ia/que-es-un-modelo-de-lenguaje";
import iaIntroduccionALosAgentesAutonomosEnIngenieria from "./ia/introduccion-a-los-agentes-autonomos-en-ingenieria";
import iaDifusionStableDiffusion from "./ia/difusion-stable-diffusion";
import iaTokensEnEspanol from "./ia/tokens-en-espanol-medicion-reproducible";
import iaIaParaCierreDeAnoEmpresa from "./ia/ia-para-cierre-de-ano-empresa";

// Migrados desde PostgreSQL (SPEC-214), de la fecha más reciente a la más antigua.
import ambientalComoLeerInformeLaboratorioAguaParametros from "./ambiental/como-leer-informe-laboratorio-agua-parametros";
import ambientalHumedalesArtificialesAguasResiduales from "./ambiental/humedales-artificiales-aguas-residuales";
import ambientalPlanDeContingenciaSequiaIndustriaColombia from "./ambiental/plan-de-contingencia-sequia-industria-colombia";
import ambientalSoftwareGestionAmbientalAgua from "./ambiental/software-gestion-ambiental-agua";
import ambientalTratamientoDeAguasResidualesIndustrialesEnColombia from "./ambiental/tratamiento-de-aguas-residuales-industriales-en-colombia";
import ambientalGestionAmbientalEmpresarialColombia from "./ambiental/gestion-ambiental-empresarial-colombia";
import ambientalComoPredecirRiesgosDeCalidadDelAguaConTurbidezPhCloroResidualEIrca from "./ambiental/como-predecir-riesgos-de-calidad-del-agua-con-turbidez-ph-cloro-residual-e-irca";
import ambientalCalculadoraIrcaCalidadAgua from "./ambiental/calculadora-irca-calidad-agua";
import ambientalIndicesCalidadAireAqiIca from "./ambiental/indices-calidad-aire-aqi-ica";
import ambientalMatricesEiaLeopoldConesa from "./ambiental/matrices-eia-leopold-conesa";
import ambientalNavegadorNormasAmbientales from "./ambiental/navegador-normas-ambientales";
import ambientalCerebroDigitalGestionAmbientalEsg from "./ambiental/cerebro-digital-gestion-ambiental-esg";
import ambientalDesafioAguaAmericaLatinaRuralEstadisticas from "./ambiental/desafio-agua-america-latina-rural-estadisticas";
import ambientalDesafiosMecanismosTratamientoAguasRiego from "./ambiental/desafios-mecanismos-tratamiento-aguas-riego";
import ambientalSuperpoderBorraCafeLimpiarAgua from "./ambiental/superpoder-borra-cafe-limpiar-agua";
import ambientalParadojaAguaValleMedioMagdalenaProyectoMegia from "./ambiental/paradoja-agua-valle-medio-magdalena-proyecto-megia";
import ambientalResiduosFiestasFinDeAnoAgua from "./ambiental/residuos-fiestas-fin-de-ano-agua";

// ─── Portal IA ───────────────────────────────────────────────────────────────

export const NEW_IA_ARTICLES_V2: BlogArticle[] = [
  iaChatgptGeminiClaudeParaEmpresas,
  iaAgentesDeInteligenciaArtificialParaNegocios,
  iaDisfrazHalloweenInteligenciaArtificial,
  iaConsumoDeAguaDeLaInteligenciaArtificial,
  iaGuiaPracticaImplementacionIaEmpresas,
  iaQueEsUnModeloDeLenguaje,
  iaIntroduccionALosAgentesAutonomosEnIngenieria,
  iaDifusionStableDiffusion,
  iaTokensEnEspanol,
  iaIaParaCierreDeAnoEmpresa,
  // Añade aquí los nuevos artículos IA generados con: pnpm content:new ia <slug>
];

// ─── Portal Ambiental ────────────────────────────────────────────────────────

export const NEW_AMBIENTAL_ARTICLES_V2: BlogArticle[] = [
  ambientalComoLeerInformeLaboratorioAguaParametros,
  ambientalHumedalesArtificialesAguasResiduales,
  ambientalPlanDeContingenciaSequiaIndustriaColombia,
  ambientalSoftwareGestionAmbientalAgua,
  ambientalTratamientoDeAguasResidualesIndustrialesEnColombia,
  ambientalGestionAmbientalEmpresarialColombia,
  ambientalComoPredecirRiesgosDeCalidadDelAguaConTurbidezPhCloroResidualEIrca,
  ambientalCalculadoraIrcaCalidadAgua,
  ambientalIndicesCalidadAireAqiIca,
  ambientalMatricesEiaLeopoldConesa,
  ambientalNavegadorNormasAmbientales,
  ambientalCerebroDigitalGestionAmbientalEsg,
  ambientalDesafioAguaAmericaLatinaRuralEstadisticas,
  ambientalDesafiosMecanismosTratamientoAguasRiego,
  ambientalSuperpoderBorraCafeLimpiarAgua,
  ambientalParadojaAguaValleMedioMagdalenaProyectoMegia,
  ambientalResiduosFiestasFinDeAnoAgua,
  // Añade aquí los nuevos artículos Ambiental generados con: pnpm content:new ambiental <slug>
];
