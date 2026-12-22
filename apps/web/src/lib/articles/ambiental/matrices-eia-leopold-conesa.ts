import { blogArticleSchema } from "@ia-next/contracts";
import type { BlogArticle } from "@ia-next/contracts";

// Migrado verbatim desde blog-articles.ts (ARQ-007). Se valida contra el contrato al cargar el modulo:
// un incumplimiento rompe el build, a proposito. No relajes los topes del esquema para que pase.
const article: BlogArticle = blogArticleSchema.parse({
  slug: "matrices-eia-leopold-conesa",
  title: "Matrices de Evaluación de Impacto Ambiental: Guía Práctica de Leopold, Conesa y Battelle",
  category: "Gestión Ambiental",
  date: "2024-12-09",
  dateModified: "2026-11-19",
  readTime: 6,
  excerpt: "¿Qué matriz EIA usar? La diferencia entre Leopold y Conesa, cuándo conviene Battelle-Columbus y cómo elegir según la fase del proyecto.",
  heroImage: "/images/portal-ambiental/blog/matrices-eia-metodologias.jpg",
  author: {
    name: "Pablo Cubides",
    avatar: "/images/portal-ambiental/autor/pablo-cubides.jpg",
    bio: "Científico ambiental, Ingeniero Químico y M.Sc. en Ingeniería Ambiental. Docente e investigador especializado en gestión integral del recurso hídrico.",
  },
  content: {
    introduction: "**Respuesta corta:** no hay una matriz mejor en abstracto, hay una adecuada para cada fase del estudio. Usa **Leopold** para ver rápido dónde están los impactos críticos de cada alternativa, **Conesa** para valorar cada impacto con un número que puedas justificar en el estudio de impacto ambiental (EIA) y **Battelle-Columbus** cuando el proyecto es hídrico y hay muchos parámetros medibles. Si no sabes cuál te corresponde, el [selector de matriz EIA](/ambiental/herramientas/generador-matrices/selector) te lo orienta con tres preguntas.\n\nLa Evaluación de Impacto Ambiental es el núcleo técnico de cualquier trámite de licenciamiento. No se trata solo de cumplir un requisito legal; es un ejercicio de predicción científica sobre cómo un proyecto alterará su entorno. Esta guía compara tres metodologías de uso habitual en los estudios de impacto ambiental: la clásica matriz de **Leopold** (Leopold et al., 1971), el método de **Conesa** (Conesa Fernández-Vítora) y el enfoque cuantitativo de **Battelle-Columbus** (Dee et al., 1973).",
    sections: [
      {
        id: "diferencia-leopold-conesa",
        title: "La diferencia entre Leopold y Conesa",
        content: "Las dos relacionan las acciones del proyecto con los componentes del ambiente, pero responden a preguntas distintas:\n\n• **Leopold responde «¿dónde están los puntos críticos?».** Cada celda significativa lleva dos valores, magnitud e importancia, de 1 a 10. Se llena en poco tiempo y da una vista de conjunto, pero el juicio del evaluador pesa mucho y cada valor no se descompone en criterios.\n• **Conesa responde «¿qué tan grave es cada impacto y por qué?».** La importancia (I) sale de una fórmula fija con 10 atributos (intensidad, extensión, momento, persistencia, reversibilidad, sinergia, acumulación, efecto, periodicidad y recuperabilidad), de modo que cada número se puede reconstruir y compararse con otro. Exige justificar esos atributos en cada interacción.\n• **En el resultado:** Leopold entrega un panorama de las celdas que importan; Conesa entrega un valor por impacto y lo clasifica como irrelevante, moderado, severo o crítico.\n\nPor eso no compiten: Leopold sirve para decidir dónde mirar y Conesa para valorar lo que importa. **Battelle-Columbus** es de otra naturaleza: no califica la gravedad de cada acción, sino la calidad ambiental del medio a partir de parámetros medibles. Cada metodología tiene su página con la explicación y el generador: [Leopold](/ambiental/herramientas/generador-matrices/matrices/leopold), [Conesa](/ambiental/herramientas/generador-matrices/matrices/conesa) y [Battelle-Columbus](/ambiental/herramientas/generador-matrices/matrices/battelle).",
      },
      {
        id: "metodologia-comparada",
        title: "Las bases técnicas de Leopold y de Conesa",
        content: "Elegir la metodología correcta depende de la fase del proyecto y del nivel de detalle requerido. Estas son las bases técnicas de las dos matrices:",
        subsections: [
          {
            id: "leopold-tecnico",
            title: "1. Matriz de Leopold: El cribado inicial",
            content: "Diseñada originalmente (Leopold et al., 1971, USGS Circular 645) con 100 acciones y 88 características ambientales, es decir, 8.800 interacciones posibles, esta matriz causa-efecto evalúa cada celda significativa con:\n• **Magnitud (M):** Escala de 1 a 10 (los impactos beneficiosos se marcan con +). Representa la extensión o escala de la alteración.\n• **Importancia (I):** Escala de 1 a 10. Representa el peso relativo del factor afectado en el ecosistema local.\n• **Uso:** Ideal para diagnósticos ambientales de alternativas (DAA) donde se requiere una visión rápida de los puntos críticos.",
          },
          {
            id: "conesa-tecnico",
            title: "2. Método de Conesa: Valoración Integral",
            content: "Es de uso habitual en Estudios de Impacto Ambiental por su fórmula de **Importancia (I)**, que integra 10 atributos técnicos para asignar un valor numérico a cada impacto (método de Conesa Fernández-Vítora):\n\n**I = ± [3IN + 2EX + MO + PE + RV + SI + AC + EF + PR + MC]**\n\n• **IN (Intensidad):** Grado de incidencia.\n• **EX (Extensión):** Área de influencia física.\n• **MO (Momento):** Tiempo entre la acción y la aparición del efecto.\n• **PE (Persistencia):** Tiempo que permanecería el efecto.\n• **RV (Reversibilidad):** Capacidad del medio de retornar a su estado inicial.\n• **Otros:** Sinergia, Acumulación, Efecto, Periodicidad y Recuperabilidad.\n\n**Interpretación:** I < 25 (Irrelevante), 25-50 (Moderado), 50-75 (Severo), > 75 (Crítico).",
          },
        ],
      },
      {
        id: "battelle-columbus",
        title: "Battelle-Columbus: Cuantificación Pura",
        content: "Diseñado para la planificación de proyectos hídricos (Dee et al., 1973), este sistema utiliza **Unidades de Impacto Ambiental (UIA)** y una estructura jerárquica de 4 categorías, 18 componentes y 78 parámetros ambientales. Se basa en funciones de transformación que convierten medidas físicas (ej. mg/L de DBO) en una escala de 0 a 1 de calidad ambiental. Incorpora un sistema de 'banderas rojas' que señala posibles problemas que merecen una atención más detallada.",
      },
      {
        "id": "ejemplo-conesa",
        "title": "Ejemplo práctico: valorar un impacto con Conesa",
        "content": "Supón que evalúas el impacto de la apertura de una zanja para una tubería sobre la calidad del suelo. Asignas valores a los atributos de la fórmula:\n\n• Intensidad (IN) = 4 · Extensión (EX) = 2 · Momento (MO) = 4 · Persistencia (PE) = 2\n• Reversibilidad (RV) = 1 · Sinergia (SI) = 1 · Acumulación (AC) = 1 · Efecto (EF) = 4\n• Periodicidad (PR) = 1 · Recuperabilidad (MC) = 2\n\nAplicando I = ±[3·IN + 2·EX + MO + PE + RV + SI + AC + EF + PR + MC] se obtiene 12 + 4 + 4 + 2 + 1 + 1 + 1 + 4 + 1 + 2 = 32. En la escala habitual de Conesa, un valor entre 25 y 50 se considera impacto **moderado**: exige medidas de manejo, pero no impide la ejecución del proyecto."
      },
      {
        "id": "como-elegir",
        "title": "Cuál usar: cómo elegir según la fase del proyecto",
        "content": "• **Diagnóstico de alternativas (DAA):** [Leopold](/ambiental/herramientas/generador-matrices/matrices/leopold), por su rapidez para ver los puntos críticos de cada alternativa.\n• **Estudio de impacto ambiental (EIA):** [Conesa](/ambiental/herramientas/generador-matrices/matrices/conesa), porque produce valores numéricos comparables y trazables para cada interacción.\n• **Proyectos hídricos con muchos parámetros medibles:** [Battelle-Columbus](/ambiental/herramientas/generador-matrices/matrices/battelle), que cuantifica la calidad ambiental antes y después.\n\nEn la práctica es habitual combinarlos: Leopold para el cribado, Conesa para valorar lo que importa y Battelle para comparar escenarios. Antes de decidir, revisa los términos de referencia de la autoridad ambiental, porque a veces exigen una metodología concreta. Si todavía dudas, el [selector de matriz EIA](/ambiental/herramientas/generador-matrices/selector) te propone una según tu caso."
      },
      {
        "id": "errores-eia",
        "title": "Errores frecuentes al elaborar matrices de impacto",
        "content": "• **Valorar sin línea base:** sin un diagnóstico del estado actual, la intensidad es subjetiva.\n• **Mezclar acciones y factores:** las filas deben ser actividades del proyecto y las columnas, componentes ambientales.\n• **Olvidar los impactos positivos:** empleo, mejoras de infraestructura o recuperación de áreas también deben quedar registrados.\n• **No justificar los valores:** cada puntuación necesita un argumento técnico que pueda defenderse ante la autoridad.\n• **Ignorar la sinergia y la acumulación:** varios impactos pequeños pueden sumar uno significativo."
      },
      {
        id: "herramienta-matrices",
        title: "Genera tus Matrices con AquatechIA",
        content: "Sabemos que el cálculo de matrices de Conesa para cientos de interacciones puede ser propenso a errores. Por ello, hemos integrado un generador automatizado en nuestra plataforma que sigue la fórmula de Conesa. Cada metodología tiene su página: [Leopold](/ambiental/herramientas/generador-matrices/matrices/leopold), [Conesa](/ambiental/herramientas/generador-matrices/matrices/conesa) y [Battelle-Columbus](/ambiental/herramientas/generador-matrices/matrices/battelle). Para saber cuál te conviene, empieza por el [selector](/ambiental/herramientas/generador-matrices/selector).",
        callout: {
          type: "success",
          title: "Herramienta Profesional",
          content: "Nuestro generador te permite calificar atributos, calcular la importancia automáticamente y exportar la matriz lista para incluir en tu EIA. \n\n [🚀 Ir al Generador de Matrices de Impacto](/ambiental/herramientas/generador-matrices)",
        },
      },
      {
        id: "preguntas-frecuentes",
        title: "Preguntas frecuentes",
        content: "Respuestas breves a las dudas más comunes sobre este tema.",
        subsections: [
          {
            id: "faq-1",
            title: "¿Cuándo uso Leopold, Conesa o Battelle-Columbus?",
            content: "Leopold sirve para el diagnóstico de alternativas por su rapidez para ver los puntos críticos. Conesa es la opción para el estudio de impacto ambiental porque produce valores numéricos comparables y trazables para cada interacción. Battelle-Columbus se usa en proyectos hídricos con muchos parámetros medibles.",
          },
          {
            id: "faq-diferencia-leopold-conesa",
            title: "¿Cuál es la diferencia entre Leopold y Conesa?",
            content: "Leopold califica cada celda con magnitud e importancia de 1 a 10 y da una vista rápida de los puntos críticos; el juicio del evaluador pesa mucho. Conesa calcula la importancia de cada impacto con una fórmula fija de 10 atributos y lo clasifica como irrelevante, moderado, severo o crítico, de modo que cada valor se puede reconstruir y comparar.",
          },
          {
            id: "faq-2",
            title: "¿Cómo evalúa la matriz de Leopold cada celda?",
            content: "La matriz, diseñada originalmente con 100 acciones y 88 características ambientales (8.800 interacciones posibles), evalúa cada celda significativa con dos valores: la magnitud, en una escala de 1 a 10 que representa la extensión de la alteración (los impactos beneficiosos se marcan con +), y la importancia, también de 1 a 10.",
          },
          {
            id: "faq-3",
            title: "¿Qué integra la fórmula de Conesa?",
            content: "La fórmula de Importancia (I) integra 10 atributos técnicos, entre ellos intensidad, extensión, momento, persistencia, reversibilidad, sinergia y acumulación, para asignar un valor numérico a cada impacto.",
          },
          {
            id: "faq-no-se-cual-usar",
            title: "¿Qué hago si no sé cuál usar?",
            content: "Revisa primero los términos de referencia de la autoridad ambiental, porque a veces exigen una metodología concreta. Si no lo hacen, elige según la fase: Leopold para comparar alternativas, Conesa para el estudio de impacto ambiental y Battelle-Columbus para proyectos hídricos con muchos parámetros medibles. El selector de matriz EIA de AquatechIA te orienta con tres preguntas.",
          },
          {
            id: "faq-4",
            title: "¿Cuáles son los errores más frecuentes al elaborar una matriz?",
            content: "Valorar sin línea base (la intensidad queda subjetiva), mezclar acciones y factores (las filas deben ser actividades del proyecto y las columnas, componentes ambientales) y olvidar los impactos positivos, como el empleo o las mejoras de infraestructura.",
          },
        ],
      },
    ],
    conclusion: "Las matrices de impacto ambiental no son tablas estáticas; son modelos dinámicos de riesgo territorial. Al utilizar metodologías rigurosas como Conesa y herramientas de automatización, ayudamos a que los Planes de Manejo Ambiental (PMA) sean sólidos frente a la revisión de la autoridad ambiental.",
  },
  tags: ["EIA", "Leopold", "Conesa", "Battelle", "licencia ambiental", "impacto ambiental", "ANLA"],
  references: [
    {
      title: "A procedure for evaluating environmental impact (Circular 645)",
      url: "https://pubs.usgs.gov/publication/cir645",
      source: "Leopold, L. B., Clarke, F. E., Hanshaw, B. B. y Balsley, J. R. (1971). U.S. Geological Survey",
      description: "Origen de la matriz de Leopold: 100 acciones por 88 características ambientales (8.800 interacciones posibles); magnitud e importancia de 1 a 10. DOI 10.3133/cir645. Consultado el 19 de noviembre de 2026.",
    },
    {
      title: "Guía metodológica para la evaluación del impacto ambiental",
      url: "https://www.casadellibro.com.co/libro-guia-metodologica-para-la-evaluacion-del-impacto-ambiental/9788471144454/213860",
      source: "Vicente Conesa Fernández-Vítora, Mundi-Prensa",
      description: "Obra en la que se basa el método de Conesa (ficha del libro, ISBN 9788471144454). Consultada el 19 de noviembre de 2026.",
    },
    {
      title: "The Battelle Environmental Evaluation System for Water Resource Planning",
      url: "https://ponce.sdsu.edu/the_battelle_ees.html",
      source: "Victor M. Ponce, San Diego State University; cita Dee et al. (1973), Water Resources Research 9(3), 523-535",
      description: "Describe el sistema de Battelle-Columbus: 4 categorías, 18 componentes y 78 parámetros, valores transformados a una escala de 0 a 1 y «banderas rojas». Consultado el 19 de noviembre de 2026.",
    },
  ],
  nextArticle: {
    slug: "navegador-normas-ambientales",
    title: "Guía de Normatividad Ambiental en Colombia: Agua, Aire, Vertimientos y Residuos Sólidos",
  },
});

export default article;
