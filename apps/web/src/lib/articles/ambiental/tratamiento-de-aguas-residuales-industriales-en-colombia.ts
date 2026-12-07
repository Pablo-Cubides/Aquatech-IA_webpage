import type { BlogArticle } from "@ia-next/contracts";

import { parseMigratedArticle } from "../migrated-legacy";

// Migrado desde PostgreSQL el 2026-12-06 (SPEC-214, ING-ART-REPO): contenido y metadatos tal como se servían ese día.
// Desde ahora el repositorio es la fuente de este artículo: se corrige con una PR, no desde el panel.
// Se valida contra el contrato canónico, salvo que conserva sus dos etiquetas (ver migrated-legacy.ts): al añadirle la tercera, quita su slug de esa lista.
const article: BlogArticle = parseMigratedArticle({
  slug: "tratamiento-de-aguas-residuales-industriales-en-colombia",
  title: "Tratamiento de Aguas Residuales Industriales en Colombia: Normativa, Reúso y Claves de Eficiencia",
  category: "nuevas-tecnologias-ambientales",
  date: "2026-10-05",
  readTime: 9,
  excerpt: "Guía técnica sobre el tratamiento de aguas residuales industriales en Colombia, normas de vertimiento, reúso hídrico, PTAR e incentivos tributarios.",
  heroImage: "https://res.cloudinary.com/lv3hwy1f/image/upload/v1792086635/articulos/aquatech-ambiental/tratamiento-de-aguas-residuales-industriales-en-colombia.jpg",
  author: {
    name: "Pablo Cubides",
    avatar: "/images/portal-ambiental/autor/pablo-cubides.jpg",
    bio: "Ingeniero Ambiental y Químico"
  },
  content: {
    sections: [
      {
        id: "marco-regulatorio-y-complejidad-juridica-de-los-vertimientos-industriales",
        title: "Marco Regulatorio y Complejidad Jurídica de los Vertimientos Industriales",
        content: "El ordenamiento jurídico colombiano para el control de la contaminación hídrica se fundamenta en la Ley 99 de 1993, que creó el Sistema Nacional Ambiental (SINA) y definió el marco de gestión ambiental para las Corporaciones Autónomas Regionales (CAR) y las autoridades ambientales territoriales. Posteriormente, el Decreto Único Reglamentario del Sector Ambiente (Decreto 1076 de 2015) compiló las disposiciones técnicas sobre uso del agua y permisos de vertimiento. Los parámetros fisicoquímicos y microbiológicos que deben cumplir los vertimientos a cuerpos de agua superficiales y a redes públicas de alcantarillado están en la Resolución 631 de 2015 del Ministerio de Ambiente y Desarrollo Sostenible.\n\nUno de los aspectos más complejos en la gestión de efluentes es la interacción regulatoria entre las empresas generadoras y los prestadores de servicios públicos domiciliarios. En los vertimientos a la red de alcantarillado, el Decreto 1076 de 2015 (art. 2.2.3.3.4.17) obliga a los suscriptores comerciales, industriales, oficiales y especiales a cumplir la norma de vertimiento vigente y a presentar la caracterización de sus vertimientos al prestador del servicio, y la Resolución 631 de 2015 (art. 16) fija los límites que deben cumplir esas aguas residuales no domésticas al descargar al alcantarillado público. El prestador del servicio de alcantarillado, por su parte, debe cumplir la norma y contar con permiso de vertimiento o con un Plan de Saneamiento y Manejo de Vertimientos (PSMV) por su propia descarga al recurso hídrico (art. 2.2.3.3.4.18).\n\nAsimismo, la Superintendencia de Servicios Públicos Domiciliarios (SSPD), en el Concepto SSPD-OJ-2024-325 del 31 de julio de 2024, respondió una consulta sobre propiedad horizontal (jardinería, lavado de pisos) y señaló que la distribución o el suministro de agua con fines diferentes al consumo humano no es un servicio público domiciliario y no está sujeto a su vigilancia ([SSPD, 2024](https://normas.cra.gov.co/gestor/docs/concepto_superservicios_0000325_2024.htm)). Es un concepto, es decir, una orientación no vinculante, y sus conclusiones son condicionales. En él, la SSPD planteó que entidades como el Ministerio de Ambiente y el Ministerio de Vivienda deberían supervisar y regular esas actividades. Para las empresas que planean construir o negociar esquemas independientes de suministro de agua tratada, lo prudente es confirmar con la autoridad ambiental competente y con asesoría jurídica qué reglas aplican a su caso.\n\nEn nuestro análisis sobre la [Gestión Ambiental Empresarial en Colombia](/ambiental/blog/gestion-ambiental-empresarial-colombia) profundizamos en cómo la matriz regulatoria exige a las organizaciones integrar la gestión de efluentes dentro de sus planes de cumplimiento ambiental para prevenir procesos sancionatorios. De forma complementaria, el artículo especializado sobre [predicción de riesgos de calidad del agua](/ambiental/blog/como-predecir-riesgos-de-calidad-del-agua-con-turbidez-ph-cloro-residual-e-irca) ilustra la manera en que variables operativas como turbidez, pH y cloro residual afectan el índice IRCA, que mide el agua de abastecimiento para consumo humano y no los vertimientos."
      },
      {
        id: "diferencias-entre-recirculacion-interna-y-reuso-de-aguas-residuales",
        title: "Diferencias entre Recirculación Interna y Reúso de Aguas Residuales",
        content: "La transición hacia modelos sostenibles en la industria colombiana exige comprender la distinción legal y técnica entre la recirculación interna y el reúso de aguas residuales, definida con claridad en la Resolución 1256 de 2021 del Ministerio de Ambiente y Desarrollo Sostenible (que derogó la Resolución 1207 de 2014, según el artículo 8 de la [Resolución 1256/2021](https://normas.cra.gov.co/gestor/docs/resolucion_minambienteds_1256_2021.htm)):\n\n1. **Recirculación:** Consiste en el uso del agua residual tratada dentro de la misma actividad económica que la generó, sin contacto con el suelo (salvo suelo de soporte de infraestructura). Este proceso no requiere autorización ambiental adicional si es técnica y económicamente viable.\n2. **Reúso de Aguas Residuales:** Se configura cuando el agua residual tratada es entregada a un tercero (denominado Usuario Receptor) para ser empleada en un uso distinto al original, tal como el riego agrícola de cultivos o el enfriamiento industrial (la Resolución 1256 solo admite los usos agrícola e industrial). Para llevar a cabo esta modalidad, se requiere obtener previamente una Concesión de Aguas Residuales otorgada por la CAR correspondiente.\n\nUn caso que ilustra el reúso por terceros en una gran infraestructura: según un comunicado de Bogotá.gov.co del 11 de marzo de 2025, la Empresa de Acueducto y Alcantarillado de Bogotá (EAAB) radicó ante la CAR una solicitud de concesión para reusar 77 litros por segundo de agua tratada de la PTAR Salitre, en usos industriales como el enfriamiento industrial y la fabricación de materiales de construcción. Ese caudal se tomaría de la descarga de la planta al río Bogotá, que actualmente es de unos 5.500 litros por segundo. La ANLA había concluido que ese reúso no exigía modificar la licencia ambiental del saneamiento del río Bogotá. La fuente consultada no informa de que la CAR hubiera otorgado ya la concesión ([Bogotá.gov.co, 2025](https://bogota.gov.co/mi-ciudad/habitat/acueducto-de-bogota-radico-solicitud-para-aprovechar-agua-ptar-salitre)).\n\n| Modalidad | Definición Legal (Res. 1256 de 2021) | Trámite Ambiental Requerido | Aplicaciones Industriales Comunes |\n| :--- | :--- | :--- | :--- |\n| **Recirculación** | Reutilización interna en el mismo predio y actividad generadora, sin contacto con el suelo (salvo suelo de soporte de infraestructura). | No requiere autorización ambiental (art. 3); en suelo de soporte de infraestructura, balance hídrico, riesgos y medidas a disposición de la autoridad. | Torres de enfriamiento, lavado de maquinaria interna, calderas secundarias. |\n| **Reúso Externo / Terceros** | Transferencia de agua tratada a un Usuario Receptor para una actividad diferente. | Concesión de Aguas Residuales ante la CAR o ANLA. | Uso agrícola (riego de cultivos) y uso industrial (enfriamiento industrial), según el art. 5. |"
      },
      {
        id: "tecnologias-y-procesos-en-plantas-de-tratamiento-de-aguas-residuales-ptar",
        title: "Tecnologías y Procesos en Plantas de Tratamiento de Aguas Residuales (PTAR)",
        content: "La eficacia en la depuración de aguas industriales depende de la correcta combinación de procesos físicos, químicos y biológicos instalados en las PTAR. Cada sector productivo —desde la industria textil y de alimentos hasta la minería y manufactura química— genera efluentes con cargas contaminantes específicas caracterizadas por variaciones en la Demanda Biológica de Oxígeno (DBO), Demanda Química de Oxígeno (DQO), Sólidos Suspendidos Totales (SST), grasas, aceites y metales pesados.\n\nLas fases estándar de tratamiento industrial abarcan:\n\n- **Pretratamiento y Ecualización:** Tanques de homogenización con rejillas y desarenadores que estabilizan los caudales y neutralizan los picos de carga contaminante y variaciones drásticas de pH.\n- **Tratamiento Primario:** Remoción de sólidos sedimentables y grasas flotantes mediante trampas de grasa, decantadores primarios y sistemas de Flotación por Aire Disuelto (DAF).\n- **Tratamiento Secundario (Biológico):** Degradación de la materia orgánica disuelta utilizando reactores biológicos de lodos activados, filtros biológicos, reactores anaerobios de flujo ascendente (UASB) o sistemas de biopelícula de lecho móvil (MBBR).\n- **Tratamiento Terciario Avanzado:** Etapa imprescindible para alcanzar estándares de reúso o cumplimientos estrictos de descarga. Incluye filtración por membranas (ultrafiltración, ósmosis inversa), desinfección ultravioleta o cloración, y procesos de oxidación avanzada (AOP) para eliminar microcontaminantes y trazas químicas recalcitrantes.\n\nEl mantenimiento riguroso de estas etapas garantiza que las descargas hídricas de las plantas no superen los límites de carga contaminante estipulados por el Ministerio de Ambiente, protegiendo las fuentes receptoras y reduciendo sustancialmente el pago de tasas retributivas."
      },
      {
        id: "incentivos-tributarios-y-esquemas-de-financiacion-ambiental-en-colombia",
        title: "Incentivos Tributarios y Esquemas de Financiación Ambiental en Colombia",
        content: "Para estimular la inversión privada en tecnologías de control ambiental y tratamientos eficientes del agua, el Estado colombiano, mediante el Ministerio de Ambiente y el Estatuto Tributario, pone a disposición de las empresas importantes beneficios fiscales y líneas de crédito preferenciales:\n\n- **Beneficios Tributarios en Renta:** Las inversiones orientadas al control, conservación y mejoramiento del medio ambiente —incluyendo la construcción de plantas de tratamiento e implementación de sistemas de monitoreo— permiten acceder a beneficios fiscales conforme a la normativa tributaria ambiental, previa certificación de la autoridad ambiental competente.\n- **Exclusión del Impuesto a las Ventas (IVA):** Equipos, maquinaria y elementos nacionales o importados destinados exclusivamente a sistemas de control y monitoreo ambiental (certificados por la autoridad ambiental competente) están excluidos del IVA.\n- **Líneas de Redescuento y Créditos Verdes:** Entidades financieras de desarrollo como Bancóldex y Findeter ofrecen líneas de financiamiento especializadas para proyectos de desarrollo sostenible, reconversión industrial y eficiencia hídrica con tasas de interés competitivas y plazos ampliados.\n- **Plataformas de Financiación Alternativa:** Esquemas como la plataforma a2censo habilitan la captación de recursos para emprendimientos y proyectos sostenibles mediante financiación colaborativa.\n- **Sello Ambiental Colombiano (SAC):** Es un distintivo voluntario, para bienes o servicios que cumplen los requisitos de su categoría. No certifica los procesos industriales de una empresa ni su huella hídrica en general ([Ministerio de Ambiente, Sello Ambiental Colombiano](https://www.minambiente.gov.co/asuntos-ambientales-sectorial-y-urbana/sello-ambiental-colombiano-sac/))."
      },
      {
        id: "el-papel-estrategico-de-la-inteligencia-artificial-y-el-monitoreo-en-tiempo-real",
        title: "El Papel Estratégico de la Inteligencia Artificial y el Monitoreo en Tiempo Real",
        content: "La gestión moderna de efluentes en Colombia ha superado la fase de controles manuales mediante muestreos puntuales periódicos. La incorporación de sensores IoT y modelos de Inteligencia Artificial permite supervisar continuamente variables clave como pH, turbidez, conductividad eléctrica y oxígeno disuelto directamente en los puntos de vertimiento y recirculación.\n\nMediante algoritmos de aprendizaje automático, las plantas de tratamiento pueden predecir desviaciones en la calidad del efluente con horas de anticipación, ajustar de forma automática la dosificación de insumos químicos (coagulantes y floculantes) y optimizar el consumo de energía en los sopladores de aireación. Esta capacidad analítica no solo minimiza los riesgos de incumplimiento sancionatorio ante la CAR, sino que asegura una calidad constante del agua tratada para su aprovechamiento en procesos industriales de economía circular.\n\nEn conclusión, el tratamiento de aguas residuales industriales en Colombia ha dejado de ser una simple exigencia de cumplimiento legal para convertirse en una ventaja estratégica competitiva. Las empresas que combinan infraestructura tecnológica avanzada, apego riguroso al marco normativo de reúso y aprovechamiento de incentivos tributarios logran blindar su operación hídrica frente a la escasez y consolidar su liderazgo ambiental en el país."
      },
      {
        id: "preguntas-frecuentes",
        title: "Preguntas frecuentes",
        content: "### ¿Qué ley regula los vertimientos industriales en Colombia?\n\nEl control de la contaminación hídrica se fundamenta en la Ley 99 de 1993, que creó el Sistema Nacional Ambiental (SINA) y definió el marco de la gestión ambiental.\n\n### ¿Cuál es la diferencia entre recirculación interna y reúso de aguas residuales?\n\nEs una distinción legal y técnica que define la Resolución 1256: la recirculación ocurre dentro del propio proceso y el reúso destina el agua tratada a otro uso.\n\n### ¿Qué procesos tiene una PTAR industrial?\n\nUna combinación de procesos físicos, químicos y biológicos, que cambia según el sector productivo, desde el textil hasta el de alimentos.\n\n### ¿Cómo ayuda la IA al tratamiento de efluentes?\n\nCon sensores IoT y modelos de IA que supervisan variables clave de forma continua, superando los muestreos manuales puntuales."
      },
      {
        id: "lee-tambien",
        title: "Lee también",
        content: "[Cómo calcular el IRCA: calculadora gratuita y guía](/ambiental/blog/calculadora-irca-calidad-agua): calcula el riesgo del agua para consumo con la Resolución 2115\n\n[El Desafío del Agua en la América Latina Rural](/ambiental/blog/desafio-agua-america-latina-rural-estadisticas)\n\n"
      }
    ],
    conclusion: "Tratar las aguas residuales industriales en Colombia exige cumplir el marco regulatorio de vertimientos, distinguir entre recirculación y reúso, y apoyarse en el monitoreo continuo y la inteligencia artificial para anticipar desviaciones en la calidad del efluente.",
    introduction: "El tratamiento de aguas residuales industriales en Colombia se ha transformado en un pilar decisivo para la sostenibilidad de las empresas, la conservación ambiental y la resiliencia operativa ante contingencias hídricas. De acuerdo con los informes del Ministerio de Ambiente y Desarrollo Sostenible y las evaluaciones ambientales sectoriales, la presión sobre las fuentes hídricas en zonas de mayor densidad productiva exige que las empresas adopten esquemas avanzados de depuración. La gestión eficiente de efluentes no solo responde a la obligación de proteger la biodiversidad y los cuerpos de agua continentales y marinos, sino que representa una oportunidad para fortalecer la competitividad industrial mediante la economía circular. En esta guía técnica explicamos el marco legal vigente, las distinciones operativas entre recirculación y reúso, las tecnologías empleadas en plantas de tratamiento y los incentivos tributarios aprobados por el Estado colombiano."
  },
  tags: [
    "nuevas-tecnologias-ambientales",
    "AMBIENTAL",
    "Aguas residuales industriales"
  ],
  references: [
    {
      title: "Ley 99 de 1993: crea el Ministerio del Medio Ambiente y organiza el Sistema Nacional Ambiental (SINA)",
      url: "https://normas.cra.gov.co/gestor/docs/ley_0099_1993.htm",
      source: "Congreso de la República, reproducida en el Gestor Normativo de la CRA",
      description: "Norma que el texto cita como base del control de la contaminación hídrica y del SINA. Consultado el 7 de diciembre de 2026.",
    },
    {
      title: "Decreto 1076 de 2015: Decreto Único Reglamentario del Sector Ambiente y Desarrollo Sostenible",
      url: "https://normas.cra.gov.co/gestor/docs/decreto_1076_2015.htm",
      source: "Ministerio de Ambiente y Desarrollo Sostenible, reproducido en el Gestor Normativo de la CRA",
      description: "Compilación de los decretos reglamentarios del sector ambiental. El texto cita su art. 2.2.3.3.4.17 (obligaciones de los suscriptores en los vertimientos a la red de alcantarillado) y el art. 2.2.3.3.4.18 (obligaciones del prestador del servicio de alcantarillado). Consultado el 7 de diciembre de 2026.",
    },
    {
      title: "Resolución 631 de 2015: parámetros y valores límites máximos permisibles en los vertimientos puntuales a cuerpos de aguas superficiales y a los sistemas de alcantarillado público",
      url: "https://normas.cra.gov.co/gestor/docs/resolucion_minambienteds_0631_2015.htm",
      source: "Ministerio de Ambiente y Desarrollo Sostenible, reproducida en el Gestor Normativo de la CRA",
      description: "Norma de los límites de vertimiento a aguas superficiales y alcantarillado; el texto cita su art. 16. Consultado el 7 de diciembre de 2026.",
    },
    {
      title: "Resolución 1256 de 2021: por la cual se reglamenta el uso de las aguas residuales",
      url: "https://normas.cra.gov.co/gestor/docs/resolucion_minambienteds_1256_2021.htm",
      source: "Ministerio de Ambiente y Desarrollo Sostenible, reproducida en el Gestor Normativo de la CRA",
      description: "Norma que define recirculación y reúso; el texto la cita en la tabla y en el art. 8, que deroga la Resolución 1207 de 2014. Consultado el 7 de diciembre de 2026.",
    },
    {
      title: "Resolución 1207 de 2014: disposiciones relacionadas con el uso de aguas residuales tratadas",
      url: "https://normas.cra.gov.co/gestor/docs/resolucion_minambienteds_1207_2014.htm",
      source: "Ministerio de Ambiente y Desarrollo Sostenible, reproducida en el Gestor Normativo de la CRA",
      description: "Norma anterior de reúso, que el texto menciona como derogada por la Resolución 1256 de 2021. Consultado el 7 de diciembre de 2026.",
    },
    {
      title: "Concepto SSPD-OJ-2024-325 (31 de julio de 2024)",
      url: "https://normas.cra.gov.co/gestor/docs/concepto_superservicios_0000325_2024.htm",
      source: "Superintendencia de Servicios Públicos Domiciliarios, reproducido en el Gestor Normativo de la CRA",
      description: "Concepto que el texto cita como orientación no vinculante sobre la distribución de agua con fines diferentes al consumo. Consultado el 7 de diciembre de 2026.",
    },
    {
      title: "Acueducto de Bogotá radicó solicitud para aprovechar agua PTAR Salitre",
      url: "https://bogota.gov.co/mi-ciudad/habitat/acueducto-de-bogota-radico-solicitud-para-aprovechar-agua-ptar-salitre",
      source: "Alcaldía de Bogotá, Bogota.gov.co (comunicado del 11 de marzo de 2025)",
      description: "Comunicado que el texto cita para la solicitud de concesión de reúso de 77 litros por segundo de la PTAR Salitre. Es un comunicado: no informa de que la concesión se hubiera otorgado. Consultado el 7 de diciembre de 2026.",
    },
    {
      title: "Sello Ambiental Colombiano (SAC)",
      url: "https://www.minambiente.gov.co/asuntos-ambientales-sectorial-y-urbana/sello-ambiental-colombiano-sac/",
      source: "Ministerio de Ambiente y Desarrollo Sostenible",
      description: "Página oficial del distintivo voluntario que el texto describe en los incentivos. Consultado el 7 de diciembre de 2026.",
    },
    {
      title: "Resolución 2115 de 2007: características, instrumentos básicos y frecuencias del sistema de control y vigilancia de la calidad del agua para consumo humano",
      url: "https://cancilleria.gov.co/normograma/compilacion/docs/resolucion_minproteccion_2115_2007.htm",
      source: "Ministerio de la Protección Social y MAVDT, reproducida en el Normograma de la Cancillería",
      description: "Norma del IRCA que el texto menciona al aclarar que el IRCA mide el agua de abastecimiento para consumo humano y no los vertimientos. Consultado el 7 de diciembre de 2026.",
    },
  ]
});

export default article;
