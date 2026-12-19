import { blogArticleSchema } from "@ia-next/contracts";
import type { BlogArticle } from "@ia-next/contracts";

// Migrado verbatim desde blog-articles.ts (ARQ-007). Se valida contra el contrato al cargar el modulo:
// un incumplimiento rompe el build, a proposito. No relajes los topes del esquema para que pase.
const article: BlogArticle = blogArticleSchema.parse({
  slug: "calculadora-irca-calidad-agua",
  title: "Cómo Calcular el IRCA y Otros Índices de Calidad del Agua: Guía Completa con Herramienta Gratuita",
  category: "Gestión Ambiental",
  date: "2024-12-09",
  dateModified: "2026-11-30",
  readTime: 14,
  excerpt: "Cómo se calcula el IRCA según la Resolución 2115: fórmula, los 22 parámetros con su puntaje, ejemplo resuelto y calculadora gratuita.",
  heroImage: "/images/portal-ambiental/blog/irca-calidad-agua-potable.jpg",
  author: {
    name: "Pablo Cubides",
    avatar: "/images/portal-ambiental/autor/pablo-cubides.jpg",
    bio: "Científico ambiental, Ingeniero Químico y M.Sc. en Ingeniería Ambiental. Docente e investigador especializado en gestión integral del recurso hídrico.",
  },
  content: {
    introduction: "¿Alguna vez te has preguntado qué riesgo tiene el agua que bebes? Los índices de calidad del agua son herramientas científicas que transforman datos complejos de laboratorio en un solo número que cualquiera puede entender. En Colombia, el IRCA (Índice de Riesgo de la Calidad del Agua para Consumo Humano) es la herramienta oficial para evaluar el agua de consumo, pero también existen otros índices internacionales como el WQI y el DWQI. En este artículo, te mostraremos cómo funcionan estos índices, cómo calcularlos paso a paso y cómo usar nuestra herramienta gratuita para hacerlo automáticamente.",
    sections: [
      {
        id: "que-es-irca",
        title: "¿Qué es el IRCA y por qué es importante?",
        content: "El Índice de Riesgo de la Calidad del Agua para Consumo Humano (IRCA) es un indicador establecido por la Resolución 2115 de 2007 del Ministerio de la Protección Social de Colombia. Este índice asigna un puntaje de riesgo a 22 características fisicoquímicas y microbiológicas (Cuadro 6) para estimar el nivel de riesgo del agua que consumes. Se calcula sumando los puntajes de las características que no cumplen la norma, dividiéndolos entre los puntajes de todas las características que se analizaron y multiplicando por 100. El resultado es un porcentaje de 0% a 100%: entre más bajo, menor es el riesgo. Un IRCA de 0% se clasifica como «sin riesgo» según el Cuadro 7, para las características analizadas, mientras que 80% o más se clasifica como inviable sanitariamente.\n\nOjo: el IRCA por muestra solo se calcula con el análisis básico completo (art. 1 de la Resolución 2115): turbiedad, color aparente, pH, cloro residual libre, coliformes totales y E. coli, de la misma muestra (mismo punto de muestreo y misma fecha). Si falta alguno, no hay IRCA ordinario: la calculadora lo dice y lista lo que falta. Exigir los seis es una regla de nuestra herramienta, apoyada en el art. 1, el parágrafo del art. 14 y los Cuadros 11 y 12; la fórmula del art. 14 se calcula sobre las características analizadas.",
        image: "/images/portal-ambiental/blog/irca-laboratorio-monitoreo.jpg",
        callout: {
          type: "info",
          title: "Niveles de riesgo del IRCA (Cuadro 7, art. 15)",
          content: "• 0% - 5%: Sin riesgo (para el IRCA mensual, el Cuadro 7 añade «agua apta para consumo humano»; vale para las características analizadas, con el análisis básico completo, y no es un dictamen sobre el agua)\n• 5.1% - 14%: Riesgo bajo\n• 14.1% - 35%: Riesgo medio\n• 35.1% - 80%: Riesgo alto\n• >80%: Inviable sanitariamente\n\nPara el IRCA mensual, el Cuadro 7 describe como «agua no apta para consumo humano» todos los niveles por encima de 5 %.",
        },
        subsections: [
          {
            id: "parametros-irca",
            title: "Los 22 parámetros que evalúa el IRCA",
            content: "La Resolución 2115 de 2007 asigna un puntaje de riesgo a cada una de las 22 características del IRCA, y los puntajes suman 100:\n\n**Microbiológicas (40 puntos):**\n• Escherichia coli (25 puntos)\n• Coliformes totales (15 puntos)\n\n**Fisicoquímicas de mayor peso (36 puntos):**\n• Turbiedad (15 puntos) y cloro residual libre (15 puntos)\n• Color aparente (6 puntos)\n\n**Otras fisicoquímicas (24 puntos):**\n• Nitritos, aluminio y carbono orgánico total (3 puntos cada uno)\n• pH y hierro total (1.5 puntos cada uno)\n• Alcalinidad, calcio, cloruros, dureza total, fluoruros, fosfatos, magnesio, manganeso, molibdeno, nitratos, sulfatos y zinc (1 punto cada uno)\n\nEl puntaje de una característica solo cuenta en el IRCA cuando su resultado no cumple el valor aceptable. En las características adicionales, si el laboratorio no analizó alguna, no entra ni en el numerador ni en el denominador. Las seis del análisis básico (turbiedad, color aparente, pH, cloro residual libre, coliformes totales y E. coli) sí deben estar: sin ellas no hay IRCA ordinario.",
          },
        ],
      },
      {
        id: "otros-indices",
        title: "WQI y DWQI: índices internacionales de calidad de agua",
        content: "Además del IRCA, existen otros índices reconocidos internacionalmente que también son útiles para evaluar calidad de agua:",
        subsections: [
          {
            id: "wqi-nsf",
            title: "WQI (NSF Water Quality Index)",
            content: "Desarrollado por la National Sanitation Foundation de Estados Unidos, el WQI evalúa 9 parámetros con pesos ponderados según su importancia. A diferencia del IRCA que penaliza incumplimientos, el WQI calcula un puntaje de 0 a 100 donde valores altos indican mejor calidad.\n\n**Los 9 parámetros del WQI:**\n• Oxígeno disuelto (17% de peso)\n• Coliformes fecales (16%)\n• pH (11%)\n• DBO₅ (11%)\n• Temperatura (10%)\n• Fosfatos totales (10%)\n• Nitratos (10%)\n• Turbiedad (8%)\n• Sólidos disueltos totales (7%)\n\n**Categorías de calidad:**\n• 90-100: Excelente\n• 70-89: Buena\n• 50-69: Media\n• 25-49: Mala\n• 0-24: Muy mala\n\n**Cobertura:** nuestra herramienta calcula el WQI solo si la muestra trae al menos 4 de estos 9 parámetros (mínimo propio de la herramienta, no del método) e informa «calculado sobre N de 9 parámetros del método»; con menos, no entrega valor ni categoría. Las categorías son una convención del método, no una conclusión sobre salud: un WQI calculado con pocos parámetros no permite decir que el agua sea apta, segura ni de buena calidad.",
          },
          {
            id: "dwqi-internacional",
            title: "DWQI (índice aritmético ponderado de calidad del agua)",
            content: "El DWQI es el nombre que damos en este sitio al índice aritmético ponderado de calidad del agua (Tyagi et al., 2013, lo describen como Weighted Arithmetic Water Quality Index). Calcula un puntaje comparando cada concentración medida con un valor de referencia, con pesos inversamente proporcionales a esos valores. Nuestra herramienta lo calcula con hasta 18 parámetros: solo entran los que trae la muestra. Los valores de referencia están fijados en el código de la herramienta: solo tres de ellos (nitratos, fluoruros y cloro residual) son valores guía de la OMS para agua potable; otros se basan en umbrales de aceptabilidad o niveles prácticos que la OMS menciona sin establecer valores guía, y algunos no tienen una fuente oficial identificada. Tyagi et al. describen el método; no fijan esa lista de parámetros ni esos valores.\n\n**Fórmula del DWQI:**\n• Qi = (|Ci - Vi| / |Si - Vi|) × 100\n• Wi = K / Si\n• DWQI = Σ(Qi × Wi)\n\nDonde:\n• Ci = concentración medida\n• Si = valor de referencia\n• Vi = valor ideal (generalmente 0)\n• K = constante de proporcionalidad\n\n**Categorías (Tyagi et al., 2013, Tabla 2):**\n• 0-25: Excelente\n• 26-50: Buena\n• 51-75: Pobre\n• 76-100: Muy pobre\n• >100: No apta para consumo\n\nPara valores decimales entre los rangos enteros, la herramienta usa la categoría superior.\n\n**Cobertura:** la herramienta calcula el DWQI solo si la muestra trae al menos 4 de los 18 parámetros (mínimo propio de la herramienta) e informa «calculado sobre N de 18 parámetros del método»; con menos, no entrega valor ni categoría. Como en el WQI, las categorías son una convención del método: un DWQI calculado con pocos parámetros no permite decir que el agua sea apta, segura ni de buena calidad.",
          },
        ],
      },
      {
        id: "como-calcular",
        title: "Cómo calcular los índices paso a paso",
        content: "Calcular estos índices manualmente puede ser complejo, pero con nuestra herramienta gratuita es instantáneo. Para el IRCA necesitas, de una misma muestra (mismo punto de muestreo y misma fecha), el análisis básico completo: turbiedad (15 pts), color aparente (6 pts), pH (1.5 pts), cloro residual libre (15 pts), coliformes totales (15 pts) y E. coli (25 pts), que suman 77.5 puntos. Si falta alguno de los seis, la calculadora responde «Sin IRCA ordinario» y lista lo que falta, en lugar de dar un número. El cloro debe ser cloro residual libre: el cloro total no se acepta como libre, y con otro desinfectante la calculadora responde «caso no cubierto». Las demás características del Cuadro 6 son opcionales: cuentan en el cálculo solo si las traes. Para el WQI y el DWQI, el mínimo de la herramienta es de 4 parámetros.",
        callout: {
          type: "success",
          title: "Usa nuestra calculadora gratuita",
          content: "Ahorra tiempo y evita errores. Nuestra calculadora de índices de calidad de agua procesa tus datos en segundos y genera reportes profesionales. \n\n [🚀 Ir a la Calculadora de Índices de Calidad de Agua](/ambiental/herramientas/indice-calidad-agua)",
        },
        subsections: [
          {
            id: "ejemplo-practico-irca",
            title: "Ejemplo práctico: Calculando el IRCA",
            content: "Imagina que tienes los siguientes resultados de laboratorio, con el análisis básico completo (los seis básicos) más aluminio y hierro:\n\n**Muestra de agua de acueducto municipal:**\n• pH: 7.2 (Cumple: rango 6.5-9.0)\n• Turbiedad: 8 UNT (No cumple: máx 2 UNT) → +15 puntos\n• Cloro residual: 0.3 mg/L (Cumple: 0.3-2.0 mg/L)\n• E. coli: 0 UFC/100mL (Cumple: 0 UFC/100mL)\n• Coliformes totales: 5 UFC/100mL (No cumple: máx 0) → +15 puntos\n• Color: 5 UPC (Cumple: máx 15 UPC)\n• Aluminio: 0.15 mg/L (Cumple: máx 0.2 mg/L)\n• Hierro: 0.35 mg/L (No cumple: máx 0.3 mg/L) → +1.5 puntos\n\n**Cálculo:**\nPuntaje de las características analizadas = 1.5 (pH) + 15 (turbiedad) + 15 (cloro) + 25 (E. coli) + 15 (coliformes) + 6 (color) + 3 (aluminio) + 1.5 (hierro) = 82 puntos\nPuntaje de las que no cumplen = 15 + 15 + 1.5 = 31.5 puntos\nIRCA = 31.5 / 82 × 100 = 38.4%\nIRCA por muestra: 38.4 %, calculado sobre 8 de 22 características (82 de 100 puntos): análisis básico completo (art. 1).\n\n**Interpretación:**\nSegún el Cuadro 7, el nivel de riesgo es **alto** (35.1%-80%) para las características analizadas. Las prioridades son la turbiedad y la desinfección para eliminar los coliformes. Fíjate en que el denominador es 82 y no 100, porque solo se analizaron 8 de las 22 características.",
          },
          {
            id: "ejemplo-muestra-incompleta",
            title: "Qué pasa si la muestra está incompleta",
            content: "Imagina ahora que de la misma muestra solo tienes el pH (7). La calculadora no da un IRCA de 0 %: responde «Sin IRCA ordinario. Faltan: turbiedad, color aparente, cloro residual libre, coliformes totales, E. coli. El IRCA por muestra necesita el análisis básico completo (art. 1 y Cuadros 11 y 12). Los datos ingresados se conservan.»\n\nSi lo único que tienes es la turbiedad, con 8 UNT, la calculadora no calcula el IRCA, pero sí muestra lo observado: «Valor observado fuera del límite: turbiedad 8 UNT (máximo 2 UNT, art. 2). No se calcula IRCA con la información disponible; esto no dice nada sobre las características que no se ingresaron.»\n\nEn un mes con tres muestras, dos completas (IRCA de 19.35 % y 0 %) y una incompleta, el resultado es «IRCA mensual parcial: 9.68 % sobre 2 de 3 muestras con análisis básico completo». La muestra excluida se lista con su motivo, y el resultado no se clasifica con el Cuadro 7 como un IRCA mensual completo.\n\nHay una sola excepción: si se ingresa una sustancia de los artículos 5 y 8 por encima de su valor máximo, o presencia de Giardia o Cryptosporidium, el IRCA es 100 por el parágrafo del art. 13, aunque falten los seis básicos; la calculadora lo muestra con la advertencia de cobertura.",
          },
        ],
      },
      {
        id: "herramienta-calculadora",
        title: "Usa nuestra calculadora gratuita de índices",
        content: "Hemos desarrollado una herramienta web gratuita que te permite calcular los tres índices (IRCA, WQI y DWQI) de forma rápida y profesional. Solo necesitas cargar un archivo CSV, TXT o Excel (.xlsx) con tus datos de laboratorio y la herramienta hará todo el trabajo por ti.",
        image: "/images/portal-ambiental/blog/irca-analisis-datos.jpg",
        subsections: [
          {
            id: "caracteristicas-herramienta",
            title: "Características de la herramienta",
            content: "✅ **Carga masiva de datos:** Importa múltiples muestras desde CSV, TXT o Excel (.xlsx)\n✅ **Tres índices en uno:** Calcula IRCA, WQI y DWQI simultáneamente\n✅ **Validación automática:** Verifica que tus datos sean correctos\n✅ **Cobertura a la vista:** Informa sobre cuántas características o parámetros se calculó cada índice; sin el análisis básico completo, el IRCA dice «Sin IRCA ordinario»\n✅ **Reportes descargables:** Exporta resultados en CSV con memoria de cálculo\n✅ **Gráficos interactivos:** Visualiza categorías de calidad con colores\n✅ **Valores de referencia:** El IRCA se calcula con la Resolución 2115/2007; el DWQI, con valores fijados en la herramienta\n✅ **Reconocimiento inteligente:** Identifica parámetros aunque los nombres varíen\n✅ **Gratis y sin registro:** Úsala cuantas veces quieras",
          },
          {
            id: "formato-csv",
            title: "Formato del archivo (CSV, TXT o Excel)",
            content: "Tu archivo (CSV, TXT o Excel .xlsx) debe tener 5 columnas:\n\n**Estructura:**\n```\nfecha,ubicacion,parametro,valor,unidad\n2024-12-01,Acueducto Municipal,pH,7.2,Unidades de pH\n2024-12-01,Acueducto Municipal,Turbiedad,1.5,UNT\n2024-12-01,Acueducto Municipal,Cloro residual libre,0.5,mg/L\n2024-12-01,Acueducto Municipal,Color aparente,10,UPC\n2024-12-01,Acueducto Municipal,Coliformes totales,0,UFC/100mL\n2024-12-01,Acueducto Municipal,Escherichia coli,0,UFC/100mL\n```\n\n**Consejos:**\n• Usa nombres comunes de parámetros (pH, Turbiedad, E. coli, etc.)\n• Asegúrate de incluir las unidades correctas\n• Una muestra es un mismo sitio y una misma fecha: agrupa ahí todos sus parámetros (el ejemplo de arriba está abreviado: trae los seis del análisis básico)\n• Para el IRCA, incluye los seis del análisis básico (turbiedad, color aparente, pH, cloro residual libre, coliformes totales y E. coli); si falta alguno, la calculadora responde «Sin IRCA ordinario»\n• Escribe cloro residual libre: el cloro total no se acepta como libre\n• Un 0 es una medición válida (por ejemplo, E. coli en 0 UFC/100mL); deja el dato vacío solo si no se midió\n• Un resultado con «<» (menor que el límite de detección) solo sirve si permite saber si cumple el límite; si no, cuenta como dato faltante\n• En Excel (.xlsx): una hoja llamada «Datos» (o la primera) con esos mismos encabezados en la fila 1. Se leen solo los valores; las macros y las fórmulas no se ejecutan. Máximo 5 MB y 5000 filas\n• Los mismos datos en CSV, TXT o .xlsx dan el mismo resultado\n• Descarga nuestro CSV de ejemplo si tienes dudas",
          },
        ],
      },
      {
        id: "interpretacion-resultados",
        title: "Cómo interpretar los resultados y tomar acción",
        content: "Una vez obtengas el índice, es importante saber qué hacer con esa información. Aquí te explicamos las acciones recomendadas según el resultado. Son recomendaciones nuestras, no exigencias de la Resolución 2115: el Cuadro 7 solo dice a quién se notifica según el nivel.\n\nEstas acciones aplican a un IRCA calculado con el análisis básico completo. Si la calculadora responde «Sin IRCA ordinario» o «IRCA mensual parcial», no hay un nivel de riesgo que interpretar: primero hay que completar el análisis. Un resultado «sin riesgo» describe solo las características ingresadas; no es un dictamen sobre la calidad del agua ni sustituye la vigilancia de tu autoridad sanitaria.",
        callout: {
          type: "warning",
          title: "¿IRCA alto? Actúa de inmediato",
          content: "Con un IRCA mensual superior a 5% el Cuadro 7 de la Resolución 2115 deja de describir el agua como apta para consumo humano, y con más de 35% (riesgo alto) o un DWQI mayor a 100 la situación es grave. Reporta a las autoridades sanitarias, busca fuentes alternativas y no consumas el agua sin tratamiento (este último es un consejo nuestro, no una cita de la norma).",
        },
        subsections: [
          {
            id: "acciones-irca-bajo",
            title: "IRCA 5%-14% (Riesgo Bajo)",
            content: "**Acciones recomendadas:**\n• Implementar monitoreo preventivo trimestral\n• Revisar procesos de tratamiento\n• Capacitar operadores en mejores prácticas\n• Documentar incidencias menores\n• Mantener comunicación con autoridad sanitaria",
          },
          {
            id: "acciones-irca-medio",
            title: "IRCA 14%-35% (Riesgo Medio)",
            content: "**Acciones correctivas inmediatas:**\n• Identificar parámetros críticos que no cumplen\n• Ajustar dosificación de cloro/coagulantes\n• Revisar integridad de la red de distribución\n• Implementar plan de contingencia\n• Monitoreo mensual\n• Reportar a la autoridad sanitaria",
          },
          {
            id: "acciones-irca-alto",
            title: "IRCA 35%-80% (Riesgo Alto)",
            content: "**Medidas de emergencia:**\n• PROHIBIR consumo directo del agua\n• Notificar población inmediatamente\n• Implementar suministro alternativo (carrotanques)\n• Auditoría completa del sistema de tratamiento\n• Plan de mejoramiento con cronograma\n• Reporte inmediato a Superintendencia de Servicios Públicos\n• Monitoreo semanal hasta corrección",
          },
        ],
      },
      {
        id: "normatividad",
        title: "Marco legal y normativo en Colombia",
        content: "En Colombia, la calidad del agua potable está regulada principalmente por la Resolución 2115 de 2007, que establece los parámetros y valores límites permisibles. También aplican decretos complementarios como el Decreto 1575 de 2007 sobre el Sistema de Vigilancia de Calidad del Agua.",
        subsections: [
          {
            id: "resolucion-2115",
            title: "Resolución 2115 de 2007",
            content: "Esta norma define:\n• Características físicas, químicas y microbiológicas del agua para consumo humano\n• Valores máximos permisibles para 22 parámetros\n• Metodología de cálculo del IRCA\n• Frecuencias de muestreo según población atendida\n• Obligaciones de prestadores de servicio y autoridades\n\nLas frecuencias y el número mínimo de muestras dependen de la población atendida (Cuadros 11 y 12 de la Resolución 2115).\n\nNorma consultada el 18-dic-2026 en el Gestor Normativo de la CRA: no encontramos normas posteriores que la modifiquen (no se revisaron las notas de vigencia de Juriscol). Según la prensa especializada, el Ministerio de Salud tramita un proyecto de decreto que prevé actualizar la metodología del IRCA; no está expedido.",
          },
          {
            id: "vigilancia-sanitaria",
            title: "Sistema de vigilancia sanitaria",
            content: "Las Secretarías de Salud municipales y departamentales son responsables de:\n• Realizar muestreos de vigilancia independientes\n• Verificar cumplimiento del IRCA\n• Aplicar medidas sanitarias cuando sea necesario\n• Reportar información al SIVICAP (Sistema de Información de Vigilancia de Calidad del Agua)\n• Publicar IRCA mensual en página web",
          },
        ],
      },
      {
        id: "preguntas-frecuentes",
        title: "Preguntas frecuentes",
        content: "Respuestas breves a las dudas más comunes sobre este tema.",
        subsections: [
          {
            id: "faq-1",
            title: "¿Qué es el IRCA y quién lo definió?",
            content: "El Índice de Riesgo de la Calidad del Agua para Consumo Humano (IRCA) es el indicador oficial de Colombia para evaluar el agua de consumo. Lo establece la Resolución 2115 de 2007 y asigna puntaje a 22 características fisicoquímicas y microbiológicas, cuyos puntajes suman 100. Las características microbiológicas pesan 40 puntos: E. coli 25 y coliformes totales 15.",
          },
          {
            id: "faq-2",
            title: "¿Qué significan los rangos de riesgo del IRCA?",
            content: "Según nuestras recomendaciones en este artículo (no son exigencias de la Resolución 2115), un IRCA de 5 % a 14 % es riesgo bajo (monitoreo preventivo y revisión del tratamiento), de 14 % a 35 % es riesgo medio (acciones correctivas inmediatas y monitoreo mensual) y de 35 % a 80 % es riesgo alto (prohibir el consumo directo, notificar a la población y habilitar suministro alternativo).",
          },
          {
            id: "faq-3",
            title: "¿En qué se diferencian el IRCA, el WQI y el DWQI?",
            content: "El IRCA penaliza los incumplimientos de la norma colombiana. El WQI de la National Sanitation Foundation evalúa 9 parámetros con pesos ponderados y entrega un puntaje de 0 a 100 donde un valor alto indica mejor calidad. El DWQI compara las concentraciones medidas con valores de referencia fijados en la herramienta (solo tres son valores guía de la OMS), usando hasta 18 parámetros. Ambos solo se calculan con un mínimo de 4 parámetros (criterio de la herramienta) e informan sobre cuántos se usaron.",
          },
          {
            id: "faq-4",
            title: "¿Qué archivo necesita la calculadora gratuita?",
            content: "Un archivo CSV, TXT o Excel (.xlsx) con cinco columnas: fecha, ubicación, parámetro, valor y unidad. La herramienta calcula el IRCA, el WQI y el DWQI a la vez, valida los datos y permite exportar los resultados en CSV. El IRCA solo se calcula si la muestra trae los seis parámetros del análisis básico; el WQI y el DWQI, con al menos 4 parámetros.",
          },
          {
            id: "faq-5",
            title: "¿Quién vigila que el agua cumpla la norma?",
            content: "Las secretarías de salud municipales y departamentales hacen muestreos de vigilancia independientes, verifican el cumplimiento del IRCA y aplican medidas sanitarias cuando es necesario. El Decreto 1575 de 2007 regula el sistema de vigilancia de la calidad del agua.",
          },
          {
            id: "faq-6",
            title: "¿Qué pasa si faltan parámetros para calcular el IRCA?",
            content: "La calculadora no calcula un IRCA ordinario: responde «Sin IRCA ordinario», lista lo que falta y conserva los datos ingresados. El IRCA por muestra necesita el análisis básico completo (art. 1 y Cuadros 11 y 12 de la Resolución 2115): turbiedad, color aparente, pH, cloro residual libre, coliformes totales y E. coli de la misma muestra. Exigir los seis es una regla de la herramienta. Los valores observados fuera del límite se muestran igualmente, pero eso no dice nada sobre las características que no se ingresaron.",
          },
        ],
      },
    ],
    conclusion: "Los índices de calidad de agua son herramientas poderosas para proteger la salud pública. Ya sea que trabajes en un acueducto, laboratorio, autoridad sanitaria o simplemente quieras entender mejor la calidad del agua que consumes, conocer cómo calcular e interpretar estos índices es fundamental. Nuestra calculadora gratuita hace que este proceso sea rápido, preciso y accesible para todos. ¡No esperes más y comienza a evaluar la calidad de tu agua hoy mismo!",
  },
  tags: ["IRCA", "WQI", "DWQI", "calidad agua", "potabilización", "Resolución 2115", "herramienta gratuita"],
  references: [
    {
      title: "Water Quality Assessment in Terms of Water Quality Index",
      url: "https://doi.org/10.12691/ajwr-1-3-3",
      source: "Tyagi, S., Sharma, B., Singh, P. y Dobhal, R. (2013), American Journal of Water Resources, 1(3), 34-38",
      description: "Revisión del método aritmético ponderado y sus categorías (Tabla 2). Consultado el 28 de noviembre de 2026.",
    },
    {
      title: "Guidelines for drinking-water quality: fourth edition incorporating the first and second addenda",
      url: "https://iris.who.int/handle/10665/352532",
      source: "Organización Mundial de la Salud (2022)",
      description: "Valores guía, consideraciones de aceptabilidad y niveles prácticos para el agua de consumo. Consultado por Rigor técnico el 28 de noviembre de 2026.",
    },
    {
      title: "Resolución 2115 de 2007: características, instrumentos básicos y frecuencias del sistema de control y vigilancia de la calidad del agua para consumo humano",
      url: "https://cancilleria.gov.co/normograma/compilacion/docs/resolucion_minproteccion_2115_2007.htm",
      source: "Ministerio de la Protección Social y MAVDT, reproducida en el Normograma de la Cancillería",
      description: "Art. 13 (puntaje de riesgo de cada característica, Cuadro 6; suma 100), art. 14 (fórmulas del IRCA por muestra y mensual) y art. 15 (clasificación del nivel de riesgo, Cuadro 7). Texto consultado el 17 de noviembre de 2026; esa copia no incluye notas de vigencia.",
    },
    {
      title: "Decreto 1575 de 2007: Sistema para la Protección y Control de la Calidad del Agua para Consumo Humano",
      url: "https://normas.cra.gov.co/gestor/docs/decreto_1575_2007.htm",
      source: "Ministerio de la Protección Social, reproducido en el Gestor Normativo de la CRA",
      description: "Art. 12: define el IRCA como el grado de riesgo de ocurrencia de enfermedades por el incumplimiento de las características físicas, químicas y microbiológicas del agua. Texto consultado el 17 de noviembre de 2026.",
    },
  ],
  nextArticle: {
    slug: "indices-calidad-aire-aqi-ica",
    title: "Índices de Calidad del Aire: Cómo Interpretar el AQI, ICA e IBOCA",
  },
});

export default article;
