import type { BlogArticle } from "@ia-next/contracts";

import { parseMigratedArticle } from "../migrated-legacy";

// Migrado desde PostgreSQL el 2026-12-06 (SPEC-214, ING-ART-REPO): contenido y metadatos tal como se servían ese día.
// Desde ahora el repositorio es la fuente de este artículo: se corrige con una PR, no desde el panel.
// Se valida contra el contrato canónico, salvo que conserva sus dos etiquetas (ver migrated-legacy.ts): al añadirle la tercera, quita su slug de esa lista.
const article: BlogArticle = parseMigratedArticle({
  slug: "plan-de-contingencia-sequia-industria-colombia",
  title: "Plan de Contingencia Hídrica para Industrias ante Sequías y El Niño: Protocolos, Umbrales Operativos y Eficiencia de Reúso",
  category: "nuevas-tecnologias-ambientales",
  date: "2026-11-02",
  readTime: 10,
  excerpt: "Guía técnica de plan de contingencia ante sequías y El Niño para la industria colombiana: umbrales operativos, ISO 46001 y optimización hídrica.",
  heroImage: "https://res.cloudinary.com/lv3hwy1f/image/upload/v1792086651/articulos/aquatech-ambiental/plan-de-contingencia-sequia-industria-colombia.jpg",
  author: {
    name: "Pablo Cubides",
    avatar: "/images/portal-ambiental/autor/pablo-cubides.jpg",
    bio: "Ingeniero Ambiental y Químico"
  },
  content: {
    sections: [
      {
        id: "que-es-un-plan-de-contingencia-hidrica-industrial-y-por-que-es-critico-ante-el-nino",
        title: "¿Qué es un plan de contingencia hídrica industrial y por qué es crítico ante El Niño?",
        content: "Un plan de contingencia hídrica industrial es un instrumento técnico y procedimental diseñado para prevenir, mitigar y responder ante reducciones críticas en el abastecimiento de agua requerido en las operaciones. A diferencia de programas genéricos de ahorro, formaliza protocolos escalonados según umbrales cuantitativos de disponibilidad, asigna responsabilidades operativas en planta y define rutas de contingencia con fuentes alternas y priorización interna de procesos.\n\nEl fenómeno de El Niño-Oscilación del Sur (ENSO) altera el régimen de precipitaciones en las cuencas colombianas, generando estiajes prolongados que reducen los niveles de embalses y caudales concesionados. Durante estos periodos, las autoridades ambientales decretan reducciones obligatorias en las concesiones de captación, priorizando el consumo humano sobre requerimientos industriales.\n\nPara las empresas, carecer de un plan estructurado desemboca en paradas imprevistas de planta, penalizaciones y tensiones comunitarias. Al diseñar un plan de contingencia, las industrias identifican consumos mínimos indispensables, calculan su inventario de reserva y despliegan esquemas que reducen la demanda de agua fresca. En el contexto de la [gestión ambiental empresarial en Colombia](/ambiental/blog/gestion-ambiental-empresarial-colombia), la contingencia hídrica consolida los Sistemas de Gestión Ambiental (SGA), reduce la huella corporativa del agua y asegura la viabilidad fabril frente a crisis climáticas."
      },
      {
        id: "diagnostico-de-vulnerabilidad-climatica-y-lecciones-de-estres-hidrico-en-colombia",
        title: "Diagnóstico de vulnerabilidad climática y lecciones de estrés hídrico en Colombia",
        content: "La severidad del estrés hídrico en el país quedó evidenciada durante El Niño en 2024. En la capital colombiana, el sistema de acueducto que abastece a Bogotá y municipios conurbados registró una contracción crítica de almacenamiento. El Sistema Chingaza, integrado por los embalses Chuza y San Rafael y la Planta de Tratamiento Francisco Wiesner, descendió a un nivel crítico del 16,63% de su capacidad el 11 de abril de 2024. Al mismo tiempo, el subsistema de Sumapaz alcanzó un 54,23% y el subsistema de Tibitóc se situó en un 44,34% de su capacidad útil acumulada.\n\nAntes del racionamiento en la capital, el consumo urbano base se situaba en 17,39 m³/s. Las proyecciones de demanda basadas en datos censales del DANE para 8.002.180 habitantes estimaban un requerimiento de 18,40 m³/s para 2024. Ante la caída del caudal disponible, la administración municipal fijó un objetivo de reducción de consumo a 15,00 m³/s, alcanzando en junio de 2024 un registro de 15,69 m³/s.\n\nEl análisis de series de precipitación mensual desde 1982 en 27 estaciones climatológicas procesadas mediante el Índice de Precipitación Estandarizado a 12 meses (SPI-12) aporta evidencia científica determinante: los Períodos de Retorno de Severidad (SRP) de 5 años presentan una vinculación directa con el fenómeno El Niño-Oscilación del Sur (ENSO), mientras que los ciclos de 10 años revelan sequías severas con grados de 7 a 10 en la cuenca del río Bogotá.\n\nLas investigaciones sobre la respuesta comunitaria ante estas crisis ofrecen lecciones relevantes para el sector industrial. En Bogotá, las medidas operativas inmediatas de bajo costo registraron alta adopción: el 77,8% redujo el tiempo en servicios sanitarios, el 72,2% recurrió al almacenamiento en tanques y el 66,7% adoptó el reúso manual de aguas grises. En contraste, las medidas tecnológicas tuvieron una baja adopción del 11,1% en reparación de fugas domésticas y del 11,1% en sustitución de accesorios por equipos eficientes. Para el sector manufacturero, la lección es directa: no es viable depender de medidas reactivas o almacenamiento provisional en plena crisis; la resiliencia industrial demanda intervenciones estructurales previas en infraestructura y monitoreo continuo de pérdidas."
      },
      {
        id: "umbrales-de-activacion-y-cronograma-operativo-por-niveles-de-severidad",
        title: "Umbrales de activación y cronograma operativo por niveles de severidad",
        content: "La efectividad de un plan de contingencia depende de la definición de umbrales cuantitativos de activación (*triggers* e indicadores) que eviten improvisaciones en planta. La industria debe estructurar su respuesta en cuatro niveles operativos escalonados:\n\n1. **Nivel 1: Vigilancia y Alerta Temprana (Verde):** Se activa cuando los informes del IDEAM indican una probabilidad de El Niño superior al 70% o cuando el índice SPI-12 regional cae por debajo de -0,5. El equipo técnico audita la estanqueidad de las tuberías, calibra macromedidores de entrada y verifica bombas de respaldo. Se verifica la disponibilidad en tanques frente a la unidad técnica internacional de contingencia, donde un acre-pie equivale a 325.850 galones.\n2. **Nivel 2: Restricción Preventiva Moderada (Amarillo):** Se declara cuando las fuentes autorizadas registran una caída del caudal superior al 25% frente a su promedio histórico. Se suspenden usos secundarios no productivos, como el riego de zonas verdes, lavado de patios y pruebas hidráulicas sin recirculación. Se incrementan los ciclos de concentración en torres de enfriamiento y se ajustan purgas de calderas.\n3. **Nivel 3: Contingencia Crítica y Racionamiento Interno (Naranja):** Entra en vigor ante caídas de caudal de suministro entre el 25% y el 50%, o cuando la reserva de planta desciende a menos de tres días de autonomía. Se priorizan líneas indispensables y se habilitan fuentes alternas autorizadas, como pozos profundos de emergencia o carrotanques certificados. Se aplica la recirculación de efluentes tratados en procesos no sanitarios.\n4. **Nivel 4: Emergencia Severa y Continuidad de Negocio (Rojo):** Corresponde a caídas de suministro superiores al 50%. Se ejecuta la parada técnica ordenada de procesos no esenciales, protegiendo equipos térmicos críticos (calderas y generadores) para prevenir fallas mayores."
      },
      {
        id: "metodologia-de-water-pinch-analysis-y-tecnologias-para-optimizacion-de-efluentes",
        title: "Metodología de Water Pinch Analysis y tecnologías para optimización de efluentes",
        content: "Para garantizar la viabilidad del plan de contingencia, las plantas deben reducir su captación de agua fresca antes de la consolidación del estiaje. La metodología de ingeniería más rigurosa para este propósito es el Análisis de Pellizco Hídrico (*Water Pinch Analysis*, WPA). Este enfoque evalúa los balances de masa de las corrientes de proceso para definir la red óptima de recirculación, minimizando la captación de agua fresca y el efluente vertido.\n\nLa conveniencia de evaluar múltiples contaminantes simultáneos frente a métodos de contaminante único ha sido demostrada en la industria. En la Refinería del Sur de Teherán, tres operaciones consumen cerca de 340 m³/h, lo que representa el 67,4% de su consumo total de agua de 505 m³/h: el desalador, las torres de enfriamiento y la red de agua potable, contra incendios y de planta.\n\nAl analizar estas operaciones mediante el modelo de contaminante único, la reducción teórica de agua fresca alcanzó:\n* 60,9 m³/h (17%) para sólidos en suspensión (SS).\n* 203 m³/h (59,7%) para dureza (H).\n* 143 m³/h (42,5%) para demanda química de oxígeno (COD).\n\nLos sólidos en suspensión registraron la menor reducción porcentual (17%), consolidándose como el contaminante limitante operacional que frena la integración global.\n\nAl optimizar la red con el enfoque de doble contaminante simultáneo, se lograron eficiencias superiores:\n* La combinación de sólidos en suspensión y dureza (SS & H) obtuvo una reducción de agua fresca de 142,74 m³/h (42,0%).\n* La integración de SS y COD alcanzó una reducción del 26,0% (86,30 m³/h).\n* La evaluación de COD y dureza generó una reducción del 37,0% (124,00 m³/h).\n\nEn la configuración optimizada, la planta integró corrientes internas de alta calidad: la purga de caldera aportó 20 m³/h con 0 ppm de dureza y COD, mientras que la salida de servicios sumó 45 m³/h a 0 ppm de contaminantes. Estos flujos se enviaron al desalador y a la red de servicios y planta, permitiendo fijar la captación fresca de las torres de enfriamiento en 84,26 m³/h y reduciendo el vertimiento final a 262,26 m³/h.\n\nPara alcanzar esta recirculación en plantas industriales, es indispensable incorporar tecnologías avanzadas en el [tratamiento de aguas residuales industriales en Colombia](/ambiental/blog/tratamiento-de-aguas-residuales-industriales-en-colombia). Las principales soluciones de economía circular comprenden precipitación química, coagulación avanzada, oxidación química y sistemas electroquímicos. Estas unidades remueven contaminantes limitantes de corrientes intermedias, permitiendo su retorno seguro a sistemas de enfriamiento o lavado durante sequías."
      },
      {
        id: "estandares-internacionales-de-eficiencia-y-gobernanza-del-agua-bajo-iso-46001",
        title: "Estándares internacionales de eficiencia y gobernanza del agua bajo ISO 46001",
        content: "La sostenibilidad de los planes de contingencia hídrica requiere un marco de gestión corporativo que trascienda la respuesta ante emergencias climáticas. Las industrias en Colombia están incorporando la norma internacional ISO 46001:2019 (*Water Efficiency Management Systems*), que fija directrices para planificar, ejecutar y mejorar sistemas de gestión de eficiencia hídrica en instalaciones productivas.\n\nLa norma ISO 46001 aplica la estructura de mejora continua PHVA (Planificar, Hacer, Verificar y Actuar), guiando a las empresas a:\n* Determinar balances y líneas base de consumo hídrico por departamento y línea de producto.\n* Establecer Indicadores de Desempeño Hídrico (*Water Efficiency KPIs*), tales como metros cúbicos consumidos por unidad producida o tasa de reúso interno.\n* Supervisar balances de masa mediante instrumentación y [software de gestión ambiental del agua](/ambiental/blog/software-gestion-ambiental-agua).\n* Formular planes de acción con metas anuales de reducción de pérdidas y optimización de efluentes.\n\nA diferencia de la norma ISO 14046, orientada a la medición de ciclo de vida de la huella de agua, la ISO 46001 brinda el estándar procedimental para la operación diaria en planta. Su adopción institucionaliza las auditorías hídricas y garantiza la asignación presupuestal para tecnologías de recirculación y almacenamiento de emergencia."
      },
      {
        id: "estrategia-de-resiliencia-hidrica-a-largo-plazo-para-el-sector-productivo",
        title: "Estrategia de resiliencia hídrica a largo plazo para el sector productivo",
        content: "La recurrencia de las sequías en Colombia exige sustituir esquemas reactivos por una estrategia de resiliencia estructurada en tres ejes:\n\nPrimero, diversificación y almacenamiento de contingencia. Las organizaciones deben reducir la vulnerabilidad de depender de una única fuente superficial o municipal. Esto implica validar la viabilidad hidrogeológica de pozos subterráneos autorizados, ampliar el almacenamiento para sostener quince días de producción crítica y acondicionar cubiertas para captación pluvial.\n\nSegundo, ingeniería de procesos y economía circular del agua. El uso de balances de masa mediante Water Pinch Analysis y tecnologías fisicoquímicas y electroquímicas permite desacoplar los volúmenes de producción de la captación de agua fresca. Tasas de recirculación interna superiores al 40% confieren autonomía operativa ante racionamientos externos.\n\nTercero, institucionalización de la gestión hídrica mediante normas como la ISO 46001 y telemetría de caudales. El monitoreo continuo y los umbrales predefinidos aseguran que la respuesta operativa se active oportunamente antes de que las fuentes alcancen condiciones críticas de agotamiento.\n\nFrente a la variabilidad climática proyectada para Colombia, las organizaciones que adopten planes de contingencia hídrica, tecnologías de reúso y gobernanza basada en datos protegerán su estabilidad financiera y consolidarán su competitividad ambiental."
      },
      {
        id: "preguntas-frecuentes",
        title: "Preguntas frecuentes",
        content: "### ¿Qué es un plan de contingencia hídrica industrial?\n\nEs un instrumento técnico y procedimental para prevenir, mitigar y responder a reducciones críticas del agua que necesitan las operaciones, pensado especialmente para eventos como El Niño.\n\n### ¿Qué son los umbrales de activación?\n\nSon indicadores cuantitativos que definen cuándo se activa cada nivel de respuesta. La guía propone cuatro niveles operativos según la severidad, para no improvisar en planta.\n\n### ¿Qué es el Water Pinch Analysis?\n\nEs una metodología de ingeniería para reducir la captación de agua fresca optimizando el reúso de efluentes dentro de la planta, antes de que se consolide el estiaje.\n\n### ¿Qué relación tiene la norma ISO 46001 con la contingencia hídrica?\n\nLa norma ISO 46001:2019 (eficiencia del uso del agua) ofrece un marco de gestión corporativo que va más allá de responder a emergencias climáticas y sostiene los planes en el tiempo."
      },
      {
        id: "lee-tambien",
        title: "Lee también",
        content: "[Cómo calcular el IRCA: calculadora gratuita y guía](/ambiental/blog/calculadora-irca-calidad-agua): calcula el riesgo del agua para consumo con la Resolución 2115\n\n[Tratamiento de Aguas Residuales Industriales en Colombia](/ambiental/blog/tratamiento-de-aguas-residuales-industriales-en-colombia)\n\n[Gestión Ambiental Empresarial en Colombia](/ambiental/blog/gestion-ambiental-empresarial-colombia)"
      }
    ],
    introduction: "La vulnerabilidad hídrica del sector productivo en Colombia se ha convertido en una restricción operativa recurrente. Los eventos climáticos asociados a El Niño imponen presiones sobre fuentes superficiales y subterráneas, comprometiendo plantas fabriles y agroindustriales. En este entorno, las industrias que dependen de caudales concesionados o redes de acueducto afrontan suspensiones, sobrecostos y metas de ahorro ambiental. Estructurar un plan de contingencia sequia industria colombia no solo atiende al cumplimiento normativo, sino que representa una transformación hacia la resiliencia. La integración de diagnósticos locales, matrices de activación basadas en indicadores y tecnologías de optimización hídrica permite desacoplar los procesos fabriles de la incertidumbre climática."
  },
  tags: [
    "nuevas-tecnologias-ambientales",
    "AMBIENTAL",
    "Sequía y El Niño"
  ],
  references: [
    {
      title: "ISO 46001:2019: Water efficiency management systems. Requirements with guidance for use",
      url: "https://www.iso.org/standard/68286.html",
      source: "Organización Internacional de Normalización (ISO), 2019",
      description: "Norma de sistemas de gestión de eficiencia hídrica que el texto cita en el plan de contingencia. Ficha oficial; el texto completo de la norma es de pago. Consultado el 7 de diciembre de 2026.",
    },
    {
      title: "ISO 14046:2014: Environmental management. Water footprint. Principles, requirements and guidelines",
      url: "https://www.iso.org/standard/43263.html",
      source: "Organización Internacional de Normalización (ISO), 2014",
      description: "Norma de huella de agua que el texto contrapone a la ISO 46001. Ficha oficial; el texto completo de la norma es de pago. Consultado el 7 de diciembre de 2026.",
    },
  ]
});

export default article;
