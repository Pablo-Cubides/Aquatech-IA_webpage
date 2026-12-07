import type { BlogArticle } from "@ia-next/contracts";

import { parseMigratedArticle } from "../migrated-legacy";

// Migrado desde PostgreSQL el 2026-12-06 (SPEC-214, ING-ART-REPO): contenido y metadatos tal como se servían ese día.
// Desde ahora el repositorio es la fuente de este artículo: se corrige con una PR, no desde el panel.
// Se valida contra el contrato canónico, salvo que conserva sus dos etiquetas (ver migrated-legacy.ts): al añadirle la tercera, quita su slug de esa lista.
const article: BlogArticle = parseMigratedArticle({
  slug: "como-predecir-riesgos-de-calidad-del-agua-con-turbidez-ph-cloro-residual-e-irca",
  title: "Cómo Predecir Riesgos en la Calidad del Agua Mediante Turbidez, pH, Cloro Residual e IRCA",
  category: "nuevas-tecnologias-ambientales",
  date: "2026-09-14",
  readTime: 8,
  excerpt: "Aprende a anticipar riesgos microbiológicos y físico-químicos en agua potable correlacionando turbidez, pH, cloro residual e índice IRCA en acueductos.",
  heroImage: "https://res.cloudinary.com/lv3hwy1f/image/upload/v1792086618/articulos/aquatech-ambiental/como-predecir-riesgos-de-calidad-del-agua-con-turbidez-ph-cloro-residual-e-irca.jpg",
  author: {
    name: "Pablo Cubides",
    avatar: "/images/portal-ambiental/autor/pablo-cubides.jpg",
    bio: "Ingeniero Ambiental y Químico"
  },
  content: {
    sections: [
      {
        id: "fundamentos-fisicoquimicos-y-la-interaccion-entre-turbidez-ph-y-cloro-residual",
        title: "Fundamentos Fisicoquímicos y la Interacción entre Turbidez, pH y Cloro Residual",
        content: "El control de la calidad del agua potable reposa sobre una triada de parámetros críticos cuya variación conjunta determina la efectividad del proceso de potabilización:\n\n1. **Turbidez (NTU):** Mide la interferencia a la transmisión de luz en el agua debido a sólidos suspendidos, arcillas, materia orgánica y microorganismos. Un incremento repentino en los niveles de turbidez en la cuenca de abastecimiento no solo sobrecarga las unidades de floculación y sedimentación, sino que crea un \"efecto escudo\" (shielding) donde bacterias y virus quedan protegidos del contacto directo con el desinfectante.\n2. **pH (Potencial de Hidrógeno):** Determina el equilibrio químico de la desinfección por cloración. Al disolver cloro gaseoso o hipoclorito de sodio en agua, se forman dos especies químicas: el ácido hipocloroso (HOCl), con un poder desinfectante hasta 80 veces mayor que el ion hipoclorito (OCl-). A un pH cercano a 6.5 - 7.2, predomina el ácido hipocloroso; a valores de pH superiores a 8.0, la fracción desinfectante HOCl cae por debajo del 20%, reduciendo drásticamente la capacidad de inactivación de patógenos.\n3. **Cloro Residual Libre (mg/L):** Representa la concentración de desinfectante activo que permanece en la red de distribución tras haber satisfecho la demanda inicial del agua. La Resolución 2115 de 2007 establece un rango aceptable entre 0.3 y 2.0 mg/L en la red de distribución."
      },
      {
        id: "monitoreo-continuo-de-turbidez-como-alerta-temprana-frente-a-cargas-organicas",
        title: "Monitoreo Continuo de Turbidez Como Alerta Temprana Frente a Cargas Orgánicas",
        content: "La turbidez no es solo una propiedad óptica; en la práctica operativa de los acueductos, actúa como el primer indicador de cambio en la matriz del agua cruda. Durante eventos de lluvia intensa en la microcuenca, el agua de escorrentía arrastra elevados volúmenes de sólidos y materia orgánica disuelta (MOD).\n\nLa buena práctica operativa es filtrar el agua hasta alcanzar una turbidez de una unidad (UNT) o menos antes de aplicar el desinfectante, ya que por encima de ese punto los sólidos suspendidos protegen a los microorganismos del contacto con el cloro y reducen su eficiencia. Si la dosificación en planta no ajusta de inmediato la tasa de cloro libre para compensar un pico de materia orgánica, el desinfectante libre puede agotarse antes de lo previsto en la red de distribución. La correlación en tiempo real entre sensores turbidimétricos de alta precisión y el caudal de entrada permite calcular la carga masiva de sólidos y ajustar proactivamente la dosificación de coagulantes (como sulfato de aluminio o policloruro de aluminio) para evitar el colapso del lecho filtrante."
      },
      {
        id: "el-rol-critico-del-ph-en-la-eficiencia-de-desinfeccion-con-cloro-libre",
        title: "El Rol Crítico del pH en la Eficiencia de Desinfección con Cloro Libre",
        content: "El cloro es más eficaz a un pH cercano a 7.0, y su eficiencia disminuye drásticamente a valores de pH superiores a 8.0. Mantener una dosis fija de cloro residual sin monitorear el pH ignora esta sensibilidad química. El comportamiento de la desinfección a lo largo de la escala de pH es el siguiente:\n\n* **pH 7.0:** Aproximadamente el 75% del cloro disponible se encuentra en forma de ácido hipocloroso (HOCl), logrando tiempos de inactivación bacteriana (CT) mínimos.\n* **pH 8.0:** El ácido hipocloroso disponible se reduce al 28%, mientras que el resto se convierte en ion hipoclorito (OCl-), requiriendo hasta 3 veces más tiempo de contacto para lograr la misma remoción de Escherichia coli.\n* **pH > 8.5:** La desinfección se degrada severamente. Además, a valores de pH elevados aumenta la reactividad con precursores orgánicos, favoreciendo la formación de subproductos indeseados como los trihalometanos (THMs).\n\nPor lo tanto, la predicción de riesgo exige vigilar la deriva del pH en tiempo real. Un incremento imprevisto del pH exige una corrección rápida con agentes acidificantes o un reajuste en la curva de dosificación de cloro libre para mantener el valor equivalente de CT (Concentración x Tiempo)."
      },
      {
        id: "interpretacion-dinamica-del-irca-para-evitar-sanciones-y-riesgos-poblacionales",
        title: "Interpretación Dinámica del IRCA Para Evitar Sanciones y Riesgos Poblacionales",
        content: "El IRCA (Índice de Riesgo de la Calidad del Agua) asigna un puntaje de riesgo de 0 a 100% calculado a partir del incumplimiento de las características físicas, químicas y microbiológicas analizadas. La turbidez aporta hasta 15 puntos porcentuales de riesgo, el cloro residual libre hasta 15 puntos y el pH hasta 1.5 puntos en la fórmula oficial.\n\nSeguir de cerca la turbidez y el cloro residual entre una toma de muestra oficial y la siguiente permite anticipar hacia qué franja de riesgo se está moviendo el IRCA, en lugar de enterarse del resultado solo cuando ya llegó el reporte de laboratorio. Esto es consistente con lo que recomienda el análisis técnico del sector: concertar puntos y frecuencias de muestreo estadísticamente significativos según la población atendida, y mantener actualizados los mapas de riesgo de las cuencas abastecedoras para anticipar el impacto de vertimientos y erosión antes de que se traduzcan en un IRCA fuera de rango."
      },
      {
        id: "hacia-donde-avanza-el-monitoreo-de-redes-de-distribucion",
        title: "Hacia Dónde Avanza el Monitoreo de Redes de Distribución",
        content: "Más allá del cumplimiento normativo puntual, el sector del agua potable en Latinoamérica viene explorando un enfoque más proactivo para gestionar estos riesgos. Sin que exista todavía una metodología única y estandarizada, las siguientes son líneas de trabajo que distintos operadores y consultoras del sector están empezando a adoptar, a manera de recomendación general:\n\n- **Ampliar la instrumentación en red:** complementar los puntos de muestreo regulatorios con sensores adicionales en tanques de almacenamiento y nodos terminales, para tener visibilidad más allá de la salida de la PTAP.\n- **Sistematizar el histórico de datos:** llevar un registro estructurado de turbidez, pH y cloro residual que permita identificar patrones de comportamiento propios de cada red, en lugar de depender únicamente de mediciones puntuales.\n- **Anticipar la demanda de cloro:** usar esos patrones históricos como referencia para estimar cómo podría comportarse el cloro residual ante eventos de turbidez elevada, apoyando decisiones operativas antes de que ocurra un incumplimiento.\n- **Actualizar los mapas de riesgo de las cuencas abastecedoras:** revisarlos periódicamente para anticipar el impacto de vertimientos y erosión sobre la turbidez del agua cruda, en lugar de reaccionar solo cuando ya se presenta el evento.\n- **Mantener trazabilidad para efectos regulatorios:** conservar registros ordenados de los parámetros monitoreados como respaldo ante las Secretarías de Salud y la Superintendencia de Servicios Públicos Domiciliarios.\n\nEstas son direcciones de mejora, no un estándar obligatorio: la viabilidad de cada una depende de la infraestructura, el presupuesto y el marco regulatorio específico de cada sistema de acueducto."
      },
      {
        id: "preguntas-frecuentes",
        title: "Preguntas frecuentes",
        content: "### ¿Qué es el IRCA?\n\nEl Índice de Riesgo de la Calidad del Agua (IRCA) asigna un puntaje de riesgo de 0 a 100 % calculado a partir del incumplimiento de las características del agua potable. Interpretarlo de forma dinámica ayuda a evitar sanciones y riesgos para la población.\n\n### ¿Por qué la turbidez es una alerta temprana?\n\nPorque en los acueductos no es solo una propiedad óptica: es el primer indicador de cambio en la matriz del agua, por ejemplo ante cargas orgánicas.\n\n### ¿A qué pH es más eficaz el cloro?\n\nA un pH cercano a 7.0. Su eficiencia disminuye drásticamente con valores de pH superiores a 8.0, por eso hay que controlar el pH para que la desinfección funcione.\n\n### ¿Qué parámetros determinan la efectividad de la potabilización?\n\nUna tríada: turbidez, pH y cloro residual, cuya variación conjunta define qué tan bien funciona el proceso."
      },
      {
        id: "lee-tambien",
        title: "Lee también",
        content: "[Cómo calcular el IRCA: calculadora gratuita y guía](/ambiental/blog/calculadora-irca-calidad-agua): calcula el riesgo del agua para consumo con la Resolución 2115\n\n[Tratamiento de Aguas Residuales Industriales en Colombia](/ambiental/blog/tratamiento-de-aguas-residuales-industriales-en-colombia)\n\n[Gestión Ambiental Empresarial en Colombia](/ambiental/blog/gestion-ambiental-empresarial-colombia)"
      }
    ],
    conclusion: "La transición desde una gestión analítica estática hacia un monitoreo predictivo basado en la correlación continua entre turbidez, pH, cloro residual libre e IRCA constituye un salto cualitativo para la infraestructura hídrica en Latinoamérica. Vigilar de forma continua cómo se mueven estos tres parámetros entre muestreos, en lugar de esperar al próximo reporte oficial, es lo que permite a las organizaciones operadoras anticipar desviaciones antes de que se conviertan en un incumplimiento reportado. Para explorar soluciones integradas de analítica hídrica e inteligencia aplicada al sector agua, consulta los recursos de [Aquatech Ambiental](/ambiental/blog).",
    introduction: "La gestión de plantas de tratamiento de agua potable (PTAP) y redes de distribución en Colombia exige ir más allá de la medición reactiva de parámetros físico-químicos. Tradicionalmente, la evaluación de la calidad del agua potable se ha basado en la toma puntual de muestras para el cálculo del Índice de Riesgo de la Calidad del Agua para Consumo Humano (IRCA), norma regulada por la Resolución 2115 de 2007. Sin embargo, depender exclusivamente de muestreos puntuales genera una ventana de vulnerabilidad operacional: cuando un análisis de laboratorio reporta un aumento en la turbidez o un decaimiento en el cloro residual, la población consumidora ya ha estado expuesta a agua fuera de los límites de permisibilidad.\n\nPara transformar la operación hídrica en un modelo predictivo y preventivo, los equipos de ingeniería y gestión ambiental deben analizar la interacción física y química en tiempo real entre la turbidez, el pH y la demanda de cloro libre desinfectante. La integración de sensores de transmisión continua y modelos matemáticos de correlación permite anticipar incrementos en el IRCA antes de que ocurra una contingencia sanitaria o una sanción regulatoria por parte de la autoridad ambiental."
  },
  tags: [
    "nuevas-tecnologias-ambientales",
    "AMBIENTAL",
    "IRCA"
  ],
  references: [
    {
      title: "Resolución 2115 de 2007: características, instrumentos básicos y frecuencias del sistema de control y vigilancia de la calidad del agua para consumo humano",
      url: "https://cancilleria.gov.co/normograma/compilacion/docs/resolucion_minproteccion_2115_2007.htm",
      source: "Ministerio de la Protección Social y MAVDT, reproducida en el Normograma de la Cancillería",
      description: "Norma del IRCA que el texto cita, incluido el rango de cloro residual libre de 0,3 a 2,0 mg/L en la red de distribución. Consultado el 7 de diciembre de 2026.",
    },
  ]
});

export default article;
