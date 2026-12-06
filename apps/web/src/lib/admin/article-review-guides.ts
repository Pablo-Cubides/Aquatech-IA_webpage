export type ArticleReviewField = "title" | "excerpt" | "content";
export type ArticleReviewIntent = "replace" | "remove";
export type ArticleReviewStatus = "ready_to_bind" | "pending_source";

export type ArticleReviewChange = {
  id: string;
  label: string;
  slug: string;
  field: ArticleReviewField;
  location: string;
  intent: ArticleReviewIntent;
  /**
   * What the proposal binds to. Default "sentence": only the sentence containing the cues is replaced/removed and neighbors
   * stay byte-identical. "paragraph" is opt-in per proposal, only where Redacción rewrites/removes a whole passage.
   */
  granularity?: "sentence" | "paragraph";
  proposedText?: string;
  sourceUrls: string[];
  rationale: string;
  status: ArticleReviewStatus;
  /** Semantic cues used only to locate a candidate in the loaded record; never an exact anchor. */
  matchTerms?: string[];
  /** Extra precision: every one of these phrases must also appear in the candidate (AND), e.g. the lead words of the passage. */
  requiredTerms?: string[];
};

export type ArticleReviewGuide = {
  portal: "ia" | "ambiental";
  slug: string;
  title: string;
  /**
   * Set when the guide must NOT be offered any more (reason shown in the panel): no proposals, no «Aceptar todas». The
   * changes stay in this file for the record and for engine tests; the panel ignores them.
   */
  retired?: string;
  changes: ArticleReviewChange[];
};

const S = {
  sentient: "https://sentientmedia.org/?p=52568",
  li: "https://arxiv.org/abs/2304.03271",
  global: "https://doi.org/10.1016/j.patter.2025.101430",
  rice: "https://aihub.org/2020/07/06/energy-saving-designs-for-data-intensive-computer-processing/",
  tsmc: "https://www.techmonitor.ai/?p=357375",
  biobio: "https://www.biobiochile.cl/noticias/nacional/region-metropolitana/2024/02/27/anulan-parcialmente-permiso-de-data-center-de-google-piden-que-incluya-efectos-de-cambio-climatico.shtml",
  gartner: "https://www.gartner.com/en/newsroom/press-releases/2025-08-26-gartner-predicts-40-percent-of-enterprise-apps-will-feature-task-specific-ai-agents-by-2026-up-from-less-than-5-percent-in-2025",
  mcp: "https://www.anthropic.com/news/donating-the-model-context-protocol-and-establishing-of-the-agentic-ai-foundation",
  harvey: "https://www.harvey.ai/blog/built-by-lawyers-tailored-by-you",
  mckinsey: "https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai",
  deloitte: "https://www.deloitte.com/us/en/about/press-room/state-of-ai-report-2026",
  pwc: "https://www.pwc.ie/reports/ceo-survey-2025/artificial-intelligence.html",
  cra: "https://normas.cra.gov.co/gestor/docs/resolucion_minambienteds_1256_2021.htm",
};

const ready = (slug: string, change: Omit<ArticleReviewChange, "slug" | "status">): ArticleReviewChange => ({ ...change, slug, status: "ready_to_bind" });
const waterSlug = "consumo-de-agua-de-la-inteligencia-artificial";
const agentsSlug = "agentes-de-inteligencia-artificial-para-negocios";
const guideSlug = "guia-practica-implementacion-ia-empresas";
const wastewaterSlug = "tratamiento-de-aguas-residuales-industriales-en-colombia";

export const ARTICLE_REVIEW_GUIDES: ArticleReviewGuide[] = [
  {
    portal: "ia",
    slug: waterSlug,
    title: "Consumo de agua de la IA",
    changes: [
      ready(waterSlug, { id: "water-title", label: "Título visible", field: "title", location: "title", intent: "replace", proposedText: "¿Cuánta agua consume la IA? Lo que se sabe y lo que no", sourceUrls: [], rationale: "Retira la promesa de una cifra diaria individual; no modifica el slug.", matchTerms: [] }),
      ready(waterSlug, { id: "water-excerpt", label: "Resumen", field: "excerpt", location: "excerpt", intent: "replace", proposedText: "Cuánta agua usa la IA: lo medido (entrenamiento de GPT-3), lo estimado con supuestos (por consulta) y lo que se sabe a escala global. Y cómo reducir el consumo.", sourceUrls: [S.li, S.global, S.sentient], rationale: "Distingue mediciones, estimaciones y escala global.", matchTerms: [] }),
      ready(waterSlug, { id: "water-short-answer", label: "Respuesta corta", field: "content", location: "intro.short_answer", intent: "replace", granularity: "paragraph", proposedText: `Respuesta corta: no existe una cifra única y medida de agua por consulta; depende del modelo, del centro de datos, del clima y de si se cuenta solo el agua del sitio o también la de la electricidad. Lo publicado: entrenar GPT-3 en centros de datos de Microsoft en EE. UU. pudo evaporar directamente unos 700.000 litros, y ese mismo trabajo estima que 500 ml de agua alcanzan para entre 10 y 50 respuestas de longitud media con GPT-3 ([Li et al., 2023](${S.li})). Una estimación de The Washington Post con investigadores de UC Riverside, de 2024, llegó a 519 ml para un correo de 100 palabras con GPT-4; uno de esos investigadores ha dicho que esa estimación dependía de supuestos de la época y no debe usarse para describir los sistemas actuales ([aclaración de Ren, citada por Sentient Media](${S.sentient})). A escala global, un estudio de 2025 estima que la huella hídrica de la IA podría estar entre 312.500 y 764.600 millones de litros ese año ([de Vries-Gao, 2025](${S.global})).`, sourceUrls: [S.li, S.sentient, S.global], rationale: "Separa las cifras de GPT-3 y GPT-4 y destaca la limitación temporal de 519 ml.", matchTerms: ["519", "GPT-3", "respuesta"] }),
      ready(waterSlug, { id: "water-daily", label: "Cálculo diario", field: "content", location: "faq.daily_estimate", intent: "remove", sourceUrls: [], rationale: "Retira solo la oración del cálculo personal (10 consultas, 5 L al día, 1.894 L al año), que descansaba en 519 ml; la cifra global por día ya figura en la misma respuesta de las preguntas frecuentes y se conserva tal cual.", matchTerms: ["10 consultas", "1.894"] }),
      ready(waterSlug, { id: "water-faq-519", label: "FAQ: litros por consulta", field: "content", location: "faq.per_query", intent: "replace", granularity: "paragraph", proposedText: "Depende del modelo y del centro de datos. Para GPT-3, el trabajo de Li et al. (2023) estima 500 ml por cada 10-50 respuestas de longitud media. La cifra de 519 ml por 100 palabras es una estimación de prensa de 2024 para GPT-4, con supuestos de la época.", sourceUrls: [S.li, S.sentient], rationale: "Texto aprobado por Redacción (encargo 2, §1c): la respuesta de la FAQ deja de presentar 519 ml como cifra actual y la acota como estimación de 2024 con supuestos de la época.", matchTerms: ["519 mililitros"] }),
      ready(waterSlug, { id: "water-rice", label: "Atribución del >90 %", field: "content", location: "section.energy_transfer", intent: "replace", proposedText: `Según un estudio de la Universidad Rice sobre aceleradores de redes neuronales, en las redes neuronales profundas de gran escala más del 90 % de la electricidad del sistema se va en mover datos entre la memoria y el procesador y no en calcular ([AIhub reproduce el comunicado de Rice](${S.rice})).`, sourceUrls: [S.rice], rationale: "Corrige universidad y alcance: redes neuronales y movimiento de datos, no entrenamiento de un modelo.", matchTerms: ["90", "memoria", "procesador"] }),
      ready(waterSlug, { id: "water-model-use", label: "Uso del modelo", field: "content", location: "section.water_footprint.use_model", intent: "replace", granularity: "paragraph", proposedText: `Usar un modelo. El entrenamiento ocurre una vez, pero el uso se repite con cada consulta. En el mismo trabajo sobre GPT-3, Li et al. estiman que 500 ml de agua cubren entre 10 y 50 respuestas de longitud media, según dónde y cuándo se ejecute ([Li et al., 2023](${S.li})). Una estimación posterior, de 2024 (The Washington Post con investigadores de UC Riverside), dio 519 ml por un correo de 100 palabras con GPT-4, pero depende de supuestos de esa fecha y uno de sus investigadores pide no usarla para describir los sistemas actuales ([aclaración de Ren, citada por Sentient Media](${S.sentient})).`, sourceUrls: [S.li, S.sentient], rationale: "Separa el rango de GPT-3 de la estimación histórica de GPT-4 y hace explícita su limitación actual.", matchTerms: ["519", "100 palabras", "Riverside"], requiredTerms: ["Usar un modelo"] }),
      ready(waterSlug, { id: "water-data-center", label: "Galones por centro de datos", field: "content", location: "section.water_footprint.data_center", intent: "remove", sourceUrls: [], rationale: "Retira la afirmación de hasta 5 millones de galones diarios/ciudad de 50.000 personas, sin cifra sustituta.", matchTerms: ["5 millones", "galones", "50.000"] }),
      ready(waterSlug, { id: "water-chips", label: "Agua para chips", field: "content", location: "section.water_footprint.chips", intent: "remove", sourceUrls: [], rationale: "Retira las cifras de 100 litros de agua ultrapura y 140–160 litros de agua ordinaria, sin cifra sustituta.", matchTerms: ["ultrapura", "140", "160"] }),
      ready(waterSlug, { id: "water-tsmc", label: "TSMC y sequía", field: "content", location: "section.water_footprint.tsmc", intent: "replace", proposedText: `Un caso ilustra la escala: según informó TSMC (recogido por Tech Monitor en 2021), su consumo diario de agua subió un 25 % en 2020, hasta unas 193.000 toneladas por día, en plena sequía, la peor en Taiwán en unos 50 años ([Tech Monitor, 2021](${S.tsmc})).`, sourceUrls: [S.tsmc], rationale: "Conserva el dato como reporte secundario y retira la afirmación de prioridad a la industria.", matchTerms: ["TSMC", "sequía"] }),
      ready(waterSlug, { id: "water-michigan", label: "Michigan 97 % / 32 %", field: "content", location: "section.cooling.michigan", intent: "remove", sourceUrls: [], rationale: "Elimina la afirmación no respaldada; no añade cifras sustitutas.", matchTerms: ["Michigan", "97", "32"] }),
      ready(waterSlug, { id: "water-latin-heading", label: "Encabezado de América Latina", field: "content", location: "section.latin_america.heading", intent: "replace", proposedText: "Caso en América Latina: Cerrillos", sourceUrls: [], rationale: "Quita Querétaro del encabezado si se elimina ese caso; conserva su nivel y formato al vincular.", matchTerms: ["Querétaro", "México"] }),
      ready(waterSlug, { id: "water-cerrillos", label: "Caso Cerrillos", field: "content", location: "section.latin_america.cerrillos", intent: "replace", granularity: "paragraph", proposedText: "En 2024, el Segundo Tribunal Ambiental anuló parcialmente la aprobación del proyecto de centro de datos de Google en Cerrillos para que la evaluación incorporara los efectos del cambio climático sobre el componente hídrico. La noticia de BioBioChile informa que faltaban antecedentes que justificaran la inexistencia de impactos significativos en el Acuífero Santiago Central.", sourceUrls: [S.biobio], rationale: "Retira 169 L/s y no afirma que Google cambió a refrigeración por aire.", matchTerms: ["Cerrillos", "169", "Google"] }),
      ready(waterSlug, { id: "water-queretaro", label: "Caso Querétaro / Oxfam", field: "content", location: "section.latin_america.queretaro", intent: "remove", granularity: "paragraph", sourceUrls: [], rationale: "Retira el párrafo de Querétaro/Oxfam no revisado; el plural posterior se ajusta solo si la ubicación es inequívoca.", matchTerms: ["Querétaro", "Oxfam"] }),
      ready(waterSlug, { id: "water-conclusion", label: "Cierre de América Latina", field: "content", location: "conclusion.latin_america", intent: "replace", proposedText: "El caso de Chile", sourceUrls: [], rationale: "Cambia «Los casos de Chile y México» por «El caso de Chile»; si les sigue un verbo en plural (muestran, ilustran…), lo pasa al singular para que la oración concuerde.", matchTerms: ["casos de Chile", "México"] }),
      ready(waterSlug, { id: "water-conclusion-verb", label: "Concordancia del cierre", field: "content", location: "conclusion.latin_america_verb", intent: "replace", proposedText: "El caso de Chile muestra", sourceUrls: [], rationale: "Corrección gramatical de un registro ya publicado: «El caso de Chile muestran» pasa a «El caso de Chile muestra». Solo cambia la frase delimitada; si ya concuerda, queda como ya aplicada.", matchTerms: ["caso de Chile", "muestran"] }),
    ],
  },
  {
    portal: "ia",
    slug: agentsSlug,
    title: "Agentes de inteligencia artificial para negocios",
    retired: "El 5-dic-2026 «Aceptar todas y guardar» borró texto de este artículo (Fase 2, Fase 3, la viñeta ACP/UCP y las etiquetas en negrita). Se restauró a mano el 6-dic; estas propuestas quedan retiradas y no se pueden aplicar desde el panel.",
    changes: [
      ready(agentsSlug, { id: "agents-gartner", label: "Pronóstico Gartner", field: "content", location: "intro.gartner_forecast", intent: "replace", proposedText: `Gartner pronosticó en agosto de 2025 que hasta el 40 % de las aplicaciones empresariales incluirían agentes específicos para tareas antes de que terminara 2026, frente a menos del 5 % en 2025. Es una predicción, no una medición ([Gartner, 2025](${S.gartner})).`, sourceUrls: [S.gartner], rationale: "Formula correctamente la previsión y deja claro que no es una medición observada.", matchTerms: ["Gartner", "40", "2026"] }),
      ready(agentsSlug, { id: "agents-mckinsey-roi", label: "Productividad / ROI / ingresos", field: "content", location: "intro.mckinsey_benefits", intent: "remove", sourceUrls: [], rationale: "Retira la oración que mezcla métricas de IA generativa general y agentes.", matchTerms: ["McKinsey", "26", "3.70", "15"] }),
      ready(agentsSlug, { id: "agents-mcp", label: "MCP y descargas SDK", field: "content", location: "section.architecture.mcp", intent: "replace", proposedText: `El Model Context Protocol (MCP), desarrollado por Anthropic y donado en diciembre de 2025 a la Agentic AI Foundation; sus SDK de Python y TypeScript superaban entonces los 97 millones de descargas mensuales ([Anthropic, 2025](${S.mcp})).`, sourceUrls: [S.mcp], rationale: "Precisa la donación, la unidad y la periodicidad de la cifra.", matchTerms: ["MCP", "97 millones"] }),
      ready(agentsSlug, { id: "agents-forrester", label: "Forrester 210 %", field: "content", location: "section.architecture.forrester_roi", intent: "remove", sourceUrls: [], rationale: "Retira el dato de ROI/retorno no respaldado sin añadir otra cifra.", matchTerms: ["Forrester", "210", "seis meses"] }),
      ready(agentsSlug, { id: "agents-harvey", label: "Harvey >25.000 agentes", field: "content", location: "section.use_cases.harvey", intent: "replace", proposedText: `Según la propia Harvey (mayo de 2026), sus clientes del sector jurídico han creado más de 25.000 agentes personalizados en su plataforma ([Harvey](${S.harvey})).`, sourceUrls: [S.harvey], rationale: "Atribuye la cifra a Harvey y elimina tareas/sectores no respaldados.", matchTerms: ["Harvey", "25,000", "25.000"] }),
      ready(agentsSlug, { id: "agents-glean", label: "Glean 100 millones", field: "content", location: "section.use_cases.glean", intent: "replace", proposedText: "Herramientas como Glean conectan repositorios documentales y ayudan a localizar información crítica.", sourceUrls: [], rationale: "Quita la cifra anual y conserva la descripción general de la función.", matchTerms: ["Glean", "100 millones", "acciones"] }),
      ready(agentsSlug, { id: "agents-mckinsey-scale", label: "Escalamiento de agentes", field: "content", location: "section.use_cases.mckinsey_scale", intent: "replace", proposedText: `Según la encuesta de McKinsey publicada en agosto de 2026, el 40 % de los encuestados de organizaciones con más de 1.000 millones de dólares de ingresos decía estar escalando agentes de IA en al menos una función (el 27 % un año antes); entre las organizaciones menores, el 22 % ([McKinsey, 2026](${S.mckinsey})).`, sourceUrls: [S.mckinsey], rationale: "Usa la encuesta 2026, sus segmentos y el lenguaje de autopercepción; no mezcla cifras de 2025.", matchTerms: ["McKinsey", "10 %", "escalar"] }),
      ready(agentsSlug, { id: "agents-deloitte", label: "Deloitte 21 %", field: "content", location: "section.common_errors.deloitte", intent: "replace", proposedText: `Según Deloitte (State of AI in the Enterprise 2026), solo el 21 % de las empresas que planean desplegar agentes decía tener un modelo maduro de gobernanza para ellos ([Deloitte, 2026](${S.deloitte})).`, sourceUrls: [S.deloitte], rationale: "Acota el porcentaje a empresas que planean desplegar agentes.", matchTerms: ["Deloitte", "21", "gobernanza"] }),
      ready(agentsSlug, { id: "agents-pwc", label: "PwC 44 % / 24 %", field: "content", location: "section.common_errors.pwc", intent: "replace", proposedText: `En la encuesta a directores generales de PwC de 2025, el 44 % de los líderes decía haber logrado eficiencia laboral con IA, pero solo el 24 % veía impacto en el beneficio (la encuesta trata la IA en general, no solo agentes) ([PwC, 2025](${S.pwc})).`, sourceUrls: [S.pwc], rationale: "Explicita que la encuesta trata IA general, no específicamente agentes.", matchTerms: ["PwC", "44", "24"] }),
      ready(agentsSlug, { id: "agents-gartner-faq", label: "FAQ Gartner", field: "content", location: "faq.gartner", intent: "replace", granularity: "paragraph", proposedText: `Gartner pronosticó en agosto de 2025 que hasta el 40 % de las aplicaciones empresariales incluirían agentes específicos para tareas antes de que terminara 2026, frente a menos del 5 % en 2025. Es una predicción, no una medición ([Gartner, 2025](${S.gartner})).`, sourceUrls: [S.gartner], rationale: "Actualiza la respuesta Gartner manteniendo intacta la pregunta y la estructura FAQ.", matchTerms: ["Gartner", "40", "2026"] }),
    ],
  },
  {
    portal: "ambiental",
    slug: wastewaterSlug,
    title: "Tratamiento de aguas residuales industriales en Colombia",
    changes: [ready(wastewaterSlug, { id: "wastewater-res-1256", label: "Resolución 1256/2021", field: "content", location: "section.reuse.definition", intent: "replace", proposedText: `(que derogó la Resolución 1207 de 2014, según el artículo 8 de la [Resolución 1256/2021](${S.cra}))`, sourceUrls: [S.cra], rationale: "Corrige únicamente la relación normativa citada; no revisa ni reescribe tablas.", matchTerms: ["1207"] })],
  },
  {
    portal: "ia",
    slug: guideSlug,
    title: "Guía práctica para implementar IA en empresas",
    changes: [ready(guideSlug, { id: "implementation-intro", label: "Introducción: transición sin cifras", field: "content", location: "intro.failure_rate_and_experimentation", intent: "replace", proposedText: "El paso del piloto a producción requiere seleccionar casos de uso con criterios claros, gobernar los datos y alinearlos con la arquitectura de la organización. A continuación, presentamos una metodología para abordar esos aspectos.", sourceUrls: [], rationale: "Retira ANDI/Fedesoft y las cifras 29 %/33 %/80 %; no enlaza Portafolio ni convierte sus cifras en propuesta.", matchTerms: ["ANDI", "Fedesoft", "80 %"] }),
      ready(guideSlug, { id: "guide-intro-fenomeno", label: "Introducción: oración sin referente", field: "content", location: "intro.fenomeno", intent: "remove", sourceUrls: [], rationale: "Tras la transición queda sin referente, repite la idea de metodología y afirma una causa sin fuente que dependía del 80 % ya retirado.", matchTerms: ["Este fenómeno", "deficiencias intrínsecas"] }),
    ],
  },
];
