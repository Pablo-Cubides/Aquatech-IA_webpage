import type { BlogArticle } from "@ia-next/contracts";

import { parseMigratedArticle } from "../migrated-legacy";

// Migrado desde PostgreSQL el 2026-12-06 (SPEC-214, ING-ART-REPO): contenido y metadatos tal como se servían ese día.
// Desde ahora el repositorio es la fuente de este artículo: se corrige con una PR, no desde el panel.
// Se valida contra el contrato canónico, salvo que conserva sus dos etiquetas (ver migrated-legacy.ts): al añadirle la tercera, quita su slug de esa lista.
const article: BlogArticle = parseMigratedArticle({
  "slug": "que-es-un-modelo-de-lenguaje",
  "title": "Qué es un modelo de lenguaje (LLM) y cómo funciona: guía",
  "category": "modelos-lenguaje-asistentes-llm",
  "date": "2026-09-14",
  "readTime": 9,
  "excerpt": "Un modelo de lenguaje (LLM) predice la siguiente palabra con probabilidades. Cómo funciona, qué es la perplejidad y cuándo dudar de sus respuestas.",
  "heroImage": "https://res.cloudinary.com/lv3hwy1f/image/upload/v1792086621/articulos/aquatech-ia/que-es-un-modelo-de-lenguaje.jpg",
  "author": {
    "name": "Pablo Cubides",
    "avatar": "/images/portal-ia/autor/pablo-cubides.png",
    "bio": "Investigador en IA y Automatización"
  },
  "content": {
    "sections": [
      {
        "id": "que-significa-que-un-modelo-de-lenguaje-prediga-texto",
        "title": "Qué significa que un modelo de lenguaje \"prediga\" texto",
        "content": "Para entender cómo funciona un modelo de lenguaje de gran escala (LLM, por sus siglas en inglés), sirve pensar en el texto predictivo del teléfono, pero entrenado con volúmenes enormes de texto digital y con una capacidad de contexto incomparablemente mayor. Durante el entrenamiento, el modelo analiza grandes cantidades de material escrito —libros, artículos, sitios web, documentos— para identificar asociaciones estadísticas entre palabras, conceptos y estructuras gramaticales.\n\nCuando le formulas una pregunta o le das una instrucción (lo que se llama *prompt*), el modelo no consulta una carpeta interna de conocimientos fijos ni un índice de documentos. Analiza la secuencia de palabras de tu consulta y construye la respuesta paso a paso, eligiendo en cada paso de predicción la continuación que resulta más probable a partir de lo aprendido. Predecir texto significa exactamente eso: ir armando la respuesta token por token, no recuperarla de un archivo donde estaba guardada.\n\nEse mecanismo tiene una consecuencia práctica que conviene tener presente desde el principio. Un modelo estadístico enfrenta el problema de la dispersión de datos: ocurre cuando una secuencia perfectamente válida simplemente no apareció en el material de entrenamiento, lo que llevaría al modelo a asignarle probabilidad cero. Para corregir eso existen técnicas de suavizado (*smoothing*) y de retroceso (*backoff*), que redistribuyen probabilidad hacia las secuencias no observadas. Es decir: parte del diseño de estos sistemas consiste en darle una respuesta razonable a algo que nunca vio. Esa misma capacidad es la que, mal aplicada, produce respuestas inventadas con tono de certeza."
      },
      {
        "id": "de-las-cadenas-de-markov-a-los-transformers",
        "title": "De las cadenas de Markov a los Transformers",
        "content": "La arquitectura de estos modelos no apareció de golpe. Recorrió un camino largo, desde el análisis de frecuencias locales hasta la captura de relaciones semánticas globales.\n\nLa etapa estadística inicial, que va aproximadamente de 1913 a 1948, se apoyó en cadenas de Markov: la probabilidad de un elemento se estimaba a partir de los caracteres o palabras inmediatamente anteriores. Después llegó la etapa clásica de los n-gramas, que trabajaba con una ventana de contexto fija y quedaba limitada por dos problemas conocidos: la llamada maldición de la dimensionalidad y la dispersión de datos ya mencionada.\n\nLa etapa neuronal introdujo redes recurrentes (RNN y LSTM), que mantenían estados ocultos para arrastrar información previa. Mejoraron el manejo del contexto, pero su procesamiento secuencial dificultaba la paralelización y arrastraban el problema del desvanecimiento de gradiente. La etapa contemporánea es la de los Transformers, basados en mecanismos de atención: capturan correlaciones complejas sin importar la distancia entre los elementos de la secuencia y son completamente paralelizables. Ese último punto es el que hizo económicamente viable entrenar modelos del tamaño actual.\n\nVale la pena notar algo que suele perderse en la conversación pública: los avances no vienen solo de hacer los modelos más grandes. La investigación en modelos estadísticos sigue produciendo mejoras relevantes. Un enfoque conocido como Modelo de Lenguaje Generalizado (GLM), que combina *skip n-grams* con suavizado Kneser-Ney modificado, explora sistemáticamente todas las combinaciones posibles de huecos en la secuencia en lugar de omitir solo la primera palabra del contexto. Con esa estrategia se reportan reducciones de incertidumbre de hasta el 12.7% en corpus grandes y del 25.7% en escenarios de datos escasos, este último sobre un conjunto de entrenamiento de apenas 736 KB de texto. Aprovechar mejor la información de contextos no contiguos permite construir modelos más pequeños y competitivos."
      },
      {
        "id": "como-se-mide-la-incertidumbre-de-un-modelo-la-perplejidad",
        "title": "Cómo se mide la incertidumbre de un modelo: la perplejidad",
        "content": "Si el modelo trabaja con probabilidades, hace falta una forma de medir qué tan seguro está. La métrica habitual es la perplejidad, que mide la incertidumbre al predecir el siguiente token. Su interpretación es bastante intuitiva: la perplejidad representa el número de elecciones igualmente probables ante las que el modelo duda en cada paso de predicción. Un valor de 50 significa que el modelo vacila entre 50 opciones igualmente plausibles.\n\nHay una advertencia importante al leer estas cifras: la perplejidad depende del tamaño del vocabulario. Modelos con vocabularios más grandes tienden a mostrar perplejidades más altas que modelos con vocabularios pequeños, incluso cuando su precisión real es mayor. Un modelo con un vocabulario de 128k tokens y otro de 50k tokens no son directamente comparables por esta métrica. Es un buen recordatorio de que una sola cifra rara vez resume la calidad de un sistema, y de que comparar modelos por un número aislado suele llevar a conclusiones equivocadas."
      },
      {
        "id": "en-que-se-diferencia-de-un-buscador-web",
        "title": "En qué se diferencia de un buscador web",
        "content": "Es común confundir un modelo de lenguaje con un motor de búsqueda, pero su objetivo y su arquitectura son distintos.\n\n- **Un buscador** indexa páginas y te devuelve enlaces a fuentes originales ordenados por relevancia. No redacta contenido nuevo: te dirige al lugar donde alguien escribió la respuesta, y ese lugar queda a la vista para que lo evalúes.\n- **Un modelo de lenguaje** genera texto nuevo en el momento. No consulta un índice cada vez que le escribes, sino que reconstruye una explicación a partir de los patrones que aprendió, sin exhibir de dónde salió cada afirmación.\n\nLa diferencia operativa es la trazabilidad. El buscador te entrega documentos de terceros que puedes verificar; el modelo actúa como un redactor que sintetiza, traduce, resume o reorganiza ideas, pero cuya respuesta no viene acompañada de la fuente que la respalda. Por eso ambas herramientas se complementan mejor de lo que compiten: el modelo sirve para ordenar y redactar, el buscador para comprobar."
      },
      {
        "id": "para-que-sirve-para-que-no-sirve-y-cuando-desconfiar",
        "title": "Para qué sirve, para qué no sirve, y cuándo desconfiar",
        "content": "Delimitar el alcance de la herramienta es lo que evita las dos decepciones típicas: esperar de ella algo que no puede dar, o descartarla por completo tras un error.\n\n**Donde aporta valor real:**\n\n- **Redacción y corrección:** redactar correos, pulir borradores, resumir documentos extensos o ajustar el tono de un texto.\n- **Explicación de conceptos:** simplificar temas complejos y adaptar el nivel de detalle a la audiencia.\n- **Exploración y estructura:** generar listas de ideas, esquemas de trabajo o guiones iniciales cuando el problema es arrancar.\n- **Traducción y apoyo en programación:** trasladar fragmentos entre idiomas o detectar errores básicos de sintaxis.\n\n**Donde no debe reemplazar a nadie:**\n\n- **Juicio profesional:** no sustituye el diagnóstico médico, la asesoría jurídica, la consultoría financiera ni el criterio técnico de quien responde por una decisión.\n- **Fuente de hechos verificables:** salvo que esté conectado a una búsqueda en vivo, su conocimiento se limita a los datos de entrenamiento y no comprueba la veracidad de lo que afirma.\n- **Razonamiento formal estricto:** imita la forma de una deducción lógica o de un cálculo, lo cual no es lo mismo que ejecutarlo con garantías.\n\nComo el sistema está optimizado para producir texto fluido y convincente, puede generar afirmaciones rotundas y falsas, fenómeno conocido como *alucinación*. Conviene verificar siempre que aparezcan citas bibliográficas, referencias normativas o nombres de documentos —suenan plausibles y a veces no existen—, cifras exactas y fechas, y afirmaciones sobre personas o empresas concretas, donde el modelo puede cruzar datos y atribuir hechos equivocados.\n\nEste no es un problema ignorado por la industria. La llamada alineación de modelos busca precisamente que sean más útiles, veraces y seguros, mitigando sesgos y alucinaciones, y es un área de desarrollo activo. El método tradicional de aprendizaje por refuerzo con retroalimentación humana requiere mantener cuatro redes neuronales en paralelo (actor, referencia, recompensa y crítico), lo que resulta inestable y costoso. Alternativas más recientes como la Optimización Directa de Preferencias (DPO) reemplazan esa maquinaria por una pérdida de clasificación binaria, sin necesidad de un modelo de recompensa explícito. Otro enfoque, GRPO, elimina la red crítica y evalúa varias respuestas al mismo *prompt* comparándolas entre sí, lo que abarata el entrenamiento y funciona especialmente bien donde el acierto se puede verificar con reglas deterministas, como en matemáticas o programación.\n\nConviene leer esos avances con la misma cautela que el resto: simplifican la ingeniería, no la medición. La validez del resultado sigue dependiendo de la calidad de las comparaciones y de la fiabilidad de quien juzga, sea una persona u otro modelo."
      },
      {
        "id": "preguntas-frecuentes",
        "title": "Preguntas frecuentes",
        "content": "### ¿Qué es un modelo de lenguaje (LLM)?\n\nEs un sistema informático diseñado para procesar y generar texto en lenguaje natural de manera fluida. Herramientas como ChatGPT, Claude o Gemini están basadas en modelos de lenguaje.\n\n### ¿Cómo funciona un modelo de lenguaje?\n\nPredice texto: sirve pensar en el texto predictivo del teléfono, pero a gran escala. Trabaja con probabilidades para decidir cuál es la siguiente palabra más adecuada.\n\n### ¿Qué es la perplejidad?\n\nEs la métrica habitual para medir la incertidumbre de un modelo de lenguaje, es decir, qué tan seguro está de sus predicciones.\n\n### ¿En qué se diferencia un modelo de lenguaje de un buscador?\n\nSu objetivo y su arquitectura son distintos: un buscador indexa páginas y las recupera, mientras que un modelo genera texto a partir de probabilidades aprendidas, y puede equivocarse."
      },
      {
        "id": "lee-tambien",
        "title": "Lee también",
        "content": "[Disfraz de Halloween con inteligencia artificial en casa](/ia/blog/disfraz-halloween-inteligencia-artificial)\n\n[Introducción a los Agentes Autónomos en Ingeniería y Ciencia de Datos](/ia/blog/introduccion-a-los-agentes-autonomos-en-ingenieria)\n\n[¿Cuánta agua consume la IA? Cifras por consulta y por modelo](/ia/blog/consumo-de-agua-de-la-inteligencia-artificial)"
      }
    ],
    "conclusion": "Un modelo de lenguaje es una herramienta notable para redactar, explicar, resumir y explorar ideas, construida sobre un siglo de trabajo en modelado estadístico del lenguaje. Pero su mecanismo —predecir la continuación más probable— explica a la vez su fluidez y su principal limitación: puede sonar igual de seguro cuando acierta y cuando no. La recomendación práctica es tratarlo como un primer borrador o un asistente de trabajo, y mantener la responsabilidad de verificar los datos clave en fuentes primarias antes de decidir o publicar. Si quieres seguir profundizando en cómo aplicar estas herramientas con criterio, puedes revisar los demás artículos en [el blog de Aquatech IA](/ia/blog).",
    "introduction": "Un modelo de lenguaje es un sistema informático diseñado para procesar y generar texto en lenguaje natural de manera fluida. Aunque interactuar con herramientas como ChatGPT, Claude o Gemini se siente como conversar con una entidad que entiende, en su nivel fundamental estos modelos no comprenden el mundo como lo hace una persona: su función es calcular qué fragmento de texto resulta más probable a continuación, a partir de patrones aprendidos durante el entrenamiento. Entender esa diferencia no es un detalle académico. Es lo que separa a quien usa la herramienta con criterio de quien le entrega decisiones que no está en condiciones de tomar."
  },
  "tags": [
    "modelos-lenguaje-asistentes-llm",
    "IA"
  ]
});

export default article;
