import { blogArticleSchema } from "@ia-next/contracts";
import type { BlogArticle } from "@ia-next/contracts";

// Migrado desde PostgreSQL el 2026-12-06 (SPEC-214, ING-ART-REPO): contenido y metadatos tal como se servían ese día.
// Desde ahora el repositorio es la fuente de este artículo: se corrige con una PR, no desde el panel. Se valida contra el
// contrato al cargar el módulo; no relajes los topes del esquema para que pase.
const article: BlogArticle = blogArticleSchema.parse({
  slug: "consumo-de-agua-de-la-inteligencia-artificial",
  title: "¿Cuánta agua consume la IA? Litros por consulta, día y año",
  category: "fundamentos-inteligencia-artificial",
  date: "2026-10-12",
  readTime: 17,
  excerpt: "¿Cuánta agua gasta ChatGPT? OpenAI declara 0,002 ml por consulta mediana en el centro de datos y 0,91 ml con la electricidad (EE. UU.). No auditado.",
  heroImage: "https://res.cloudinary.com/lv3hwy1f/image/upload/v1792086639/articulos/aquatech-ia/consumo-de-agua-de-la-inteligencia-artificial.jpg",
  author: {
    name: "Pablo Cubides",
    avatar: "/images/portal-ia/autor/pablo-cubides.png",
    bio: "Investigador en IA y Automatización"
  },
  content: {
    sections: [
      {
        id: "lo-que-dice-openai-diciembre-de-2026",
        title: "Lo que dice OpenAI (diciembre de 2026)",
        content: "**Declaradas por OpenAI, no auditadas.** En un informe técnico del 9 de diciembre de 2026, OpenAI declaró que una consulta mediana de ChatGPT o Codex consumió en julio de 2026 unos 0,002 ml de agua (0,000002 litros) en el centro de datos, es decir, la refrigeración, y 0,33 Wh de electricidad ([OpenAI, 2026](https://cdn.openai.com/pdf/inference-energy-and-water-use.pdf)). El promedio del agua del centro de datos es de 0,97 ml, porque unas pocas consultas muy exigentes elevan el promedio. Esta agua se calculó con datos de sitios de todo el mundo.\n\n**El agua de la electricidad.** Para generar esa electricidad, solo en sitios de EE. UU., OpenAI estima una mediana de 0,91 ml de agua por consulta (0,55 ml si no se cuenta la evaporación de los embalses hidroeléctricos; dice que el valor real estará entre ambos) y un promedio de 11 ml (0,011 litros). Es agua que se consume en las centrales eléctricas y que puede estar en otra cuenca. Estas cifras no se deben sumar a las del centro de datos: son muestras distintas (la del centro de datos, de todo el mundo; la de la electricidad, solo de EE. UU.) y OpenAI advierte que las medianas no deben sumarse.\n\n**Una cautela de OpenAI sobre los 0,002 ml.** Es una cifra muy sesgada: la mediana (0,002 ml) es muy inferior al promedio (0,97 ml). OpenAI sospecha que la mediana corresponde a centros de datos con refrigeración no evaporativa que además reportan retiros de agua domésticos; no pudo confirmarlo y los trató como consumo. Por eso conviene no leer la mediana sola como si ChatGPT casi no gastara agua. OpenAI también señala que su cifra no es directamente comparable con la de Google, porque su frontera de medición es más amplia (incluye capacidad ociosa y consultas multimodales).\n\n**Alcance.** Son cifras declaradas por la empresa, con una revisión externa de la metodología pero sin verificación independiente de los resultados, de un solo mes (julio de 2026); no incluyen la API, el entrenamiento ni la fabricación de los equipos. Entre marzo y julio de 2026, según OpenAI, el promedio de agua del centro de datos por consulta bajó un 49 %. Originales: [informe «Inference Water and Energy Use»](https://cdn.openai.com/pdf/inference-energy-and-water-use.pdf) y [página de resumen de OpenAI](https://openai.com/index/how-much-water-and-electricity-does-ai-use/).\n\n**Cómo encaja con las otras cifras.** En junio de 2025, el director ejecutivo de OpenAI, Sam Altman, había citado unos 0,32 ml de agua por consulta media en su blog personal, sin explicar el método ([Altman, 2025](https://blog.samaltman.com/the-gentle-singularity)). El informe de diciembre de 2026 no menciona esa cifra: ni la corrige ni la confirma. Para cifras de OpenAI, la fuente con método es el informe. Frente a las estimaciones para GPT-3, el informe recuerda el supuesto de 4 Wh por consulta de Li et al., contra una mediana actual de 0,33 Wh; y el promedio del agua de la electricidad (11 ml, solo EE. UU.) es del mismo orden que los 17 ml de Li et al. en el promedio de EE. UU. La diferencia entre las cifras viene sobre todo del modelo, la época, la eficiencia y de si se mide la mediana o el promedio."
      },
      {
        id: "cuanta-agua-gasta-una-imagen-hecha-con-ia",
        title: "¿Cuánta agua gasta una imagen hecha con IA?",
        content: "No hay una cifra de agua por imagen que se pueda verificar. OpenAI incluye las solicitudes de imagen dentro de sus consultas, pero no las separa, y el estudio más citado sobre generación de imágenes mide energía, no agua: unos 2,9 vatios-hora por imagen en promedio (hasta 11,5 según el modelo) ([Luccioni et al., 2024](https://arxiv.org/abs/2311.16863)). Convertir eso en litros exige suponer cuánta agua gasta cada kilovatio-hora, y esa suposición cambia el resultado muchas veces; por eso aquí no damos un número."
      },
      {
        id: "por-que-la-inteligencia-artificial-necesita-agua",
        title: "¿Por Qué la Inteligencia Artificial Necesita Agua?",
        content: "La inteligencia artificial no \"bebe\" agua en sentido literal. El agua aparece porque los sistemas que entrenan y ejecutan los modelos generan una enorme cantidad de calor, y ese calor hay que retirarlo para que los equipos no fallen. Los clústeres de GPU que procesan los modelos modernos concentran mucha potencia en poco espacio, y el método más económico para enfriarlos a gran escala sigue siendo la evaporación de agua en torres de enfriamiento. El problema es que el agua evaporada sale del ciclo local: no vuelve a la cuenca de la que se tomó.\r\n\r\nPara entender la huella completa conviene separarla en tres niveles:\r\n\r\n1. **Consumo directo en el centro de datos:** es el agua que se usa en el sitio para refrigerar los servidores, principalmente por evaporación.\r\n2. **Consumo indirecto por la electricidad:** las plantas que generan la energía que alimenta al centro de datos también usan agua, por ejemplo para su propia refrigeración. Esa agua no se ve en el sitio, pero existe.\r\n3. **Consumo en la fabricación de los chips:** producir semiconductores es uno de los procesos industriales más intensivos en agua, y esa huella queda incorporada en cada equipo antes de que se encienda.\r\n\r\nSegún la investigadora Yingyan Lin (Universidad Rice), citada en un comunicado de la universidad sobre aceleradores de redes neuronales, en las redes neuronales profundas de gran escala más del 90 % de la electricidad del sistema se va en mover datos entre la memoria y el procesador y no en calcular ([AIhub reproduce el comunicado de Rice](https://aihub.org/2020/07/06/energy-saving-designs-for-data-intensive-computer-processing/))."
      },
      {
        id: "las-cifras-de-la-huella-hidrica-entrenar-usar-y-fabricar",
        title: "Las Cifras de la Huella Hídrica: Entrenar, Usar y Fabricar",
        content: "La investigación académica ha permitido construir estimaciones para cada etapa de la vida de un modelo.\r\n\r\n**Entrenar un modelo.** El estudio \"Making AI Less Thirsty\", de Shaolei Ren y su equipo en la Universidad de California en Riverside, estimó que entrenar GPT-3 pudo evaporar directamente alrededor de 700.000 litros de agua dulce limpia. Es el costo de una sola fase de entrenamiento de un solo modelo, sin contar las versiones posteriores ni los experimentos previos.\r\n\r\nUsar un modelo. El entrenamiento ocurre una vez, pero el uso se repite con cada consulta. En el mismo trabajo sobre GPT-3, Li et al. estiman, según el resumen del trabajo, que 500 ml de agua cubren entre 10 y 50 respuestas de longitud media, según dónde y cuándo se ejecute; la Tabla 1 da entre 7 y 48 ml por consulta ([Li et al., 2023](https://arxiv.org/abs/2304.03271)). Una estimación de 2024 de The Washington Post con investigadores de UC Riverside depende de supuestos de esa fecha, y uno de sus investigadores pide no usarla para describir los sistemas actuales ([aclaración de Ren, citada por Sentient Media](https://sentientmedia.org/chatgpts-water-use-what-uses-more/)). Microsoft estimó en junio de 2026, para modelos grandes en producción y con supuestos conservadores, que una consulta típica usa entre 0,0 y 0,067 ml de agua, contando solo la de refrigeración de sus centros de datos; es una estimación modelada, no una medición ([blog de Microsoft](https://www.microsoft.com/en-us/microsoft-cloud/blog/2026/06/15/scaling-ai-with-8-to-20x-energy-efficiency/)).\r\n\r\n**Operar un centro de datos grande.** Cuando esa demanda se concentra en una región con escasez, compite directamente con el consumo humano y agrícola.\r\n\r\n**Fabricar los chips.** Un caso ilustra la escala: según informó TSMC (recogido por Tech Monitor en 2021), su consumo diario de agua subió un 25 % en 2020, hasta unas 193.000 toneladas por día, en plena sequía, la peor en Taiwán en unos 50 años ([Tech Monitor, 2021](https://www.techmonitor.ai/leadership/sustainability/chip-making-and-sustainability-intel-tsmc)).\r\n\r\nEn conjunto, estas cifras muestran que la huella hídrica de la IA no depende solo de cuántos modelos se entrenan, sino de cuánto se usan, dónde se ubican los centros de datos que los ejecutan y cómo se fabrica el hardware que los sostiene."
      },
      {
        id: "refrigeracion-por-aire-o-por-agua-el-dilema-que-traslada-el-problema",
        title: "Refrigeración por Aire o por Agua: El Dilema que Traslada el Problema",
        content: "Frente a la presión pública, la industria ha respondido con dos estrategias principales. La primera son los compromisos de reposición: las grandes tecnológicas prometen devolver a las cuencas más agua de la que consumen. La segunda es cambiar la forma de refrigerar, reemplazando los sistemas evaporativos por enfriamiento por aire o por enfriamiento líquido directo al chip.\r\n\r\nNinguna de las dos resuelve el problema por completo. Los compromisos de reposición tienen una limitación geográfica importante: el agua suele reponerse en cuencas distintas a aquellas donde se extrajo, de modo que la comunidad que vive junto al centro de datos sigue enfrentando el mismo estrés hídrico. Además, los reportes corporativos muestran que el consumo ha seguido creciendo aun con esas metas vigentes.\r\n\r\nEl cambio de tecnología de refrigeración tiene su propio costo oculto. Como las plantas eléctricas también usan agua, parte de la carga hídrica no desaparece: se traslada del sitio del centro de datos a las comunidades donde se genera la energía. El enfriamiento líquido directo al chip mejora la eficiencia, pero tampoco elimina la demanda de energía y de refrigeración de fondo.\r\n\r\nLa lección para quien toma decisiones es que ninguna métrica aislada cuenta la historia completa. Un proveedor puede mostrar un consumo de agua en sitio muy bajo y, al mismo tiempo, depender de una red eléctrica con alta huella hídrica. Por eso los análisis más serios recomiendan reportar juntos el consumo directo y el indirecto asociado a la electricidad, y hacerlo con resolución mensual: los promedios anuales esconden los picos de estrés hídrico de las temporadas secas."
      },
      {
        id: "casos-en-america-latina-cerrillos-y-queretaro",
        title: "Caso en América Latina: Cerrillos",
        content: "La discusión no es abstracta ni exclusiva de Estados Unidos o Asia. En América Latina ya hay casos que muestran cómo el agua se convirtió en un riesgo real de negocio para los proyectos de infraestructura digital.\r\n\r\nEn 2024, el Segundo Tribunal Ambiental anuló parcialmente la aprobación del proyecto de centro de datos de Google en Cerrillos para que la evaluación incorporara los efectos del cambio climático sobre el componente hídrico. La noticia de BioBioChile informa que faltaban antecedentes que justificaran la inexistencia de impactos significativos en el Acuífero Santiago Central.\r\n\r\n\r\n\r\nEstos casos dejan tres aprendizajes útiles para cualquier empresa de la región:\r\n\r\n- **La ubicación importa tanto como la tecnología.** Un centro de datos eficiente en una cuenca con escasez puede generar más conflicto que uno menos eficiente en una zona con agua abundante.\r\n- **La transparencia es una condición para operar.** La presión ciudadana y judicial puede detener megaproyectos cuando no hay información clara sobre el impacto en el acuífero.\r\n- **La evaluación ambiental debe incluir el clima futuro.** Lo que fue sostenible con los caudales del pasado puede no serlo con las condiciones que ya trae el cambio climático."
      },
      {
        id: "como-reducir-la-huella-hidrica-de-la-ia-en-tu-empresa",
        title: "Cómo Reducir la Huella Hídrica de la IA en tu Empresa",
        content: "La mayoría de las empresas en Colombia no construye centros de datos, pero sí contrata servicios de nube e inteligencia artificial, y esas decisiones de compra y de uso también determinan cuánta agua se consume. Estas son las palancas más prácticas:\r\n\r\n1. **Medir el consumo directo y el indirecto.** Los análisis del sector recomiendan reportar juntos el agua usada en el sitio y la asociada a la electricidad. Pida a sus proveedores de nube e IA información sobre el uso de agua de las regiones donde se procesan sus cargas de trabajo. La industria usa el indicador WUE (Water Usage Effectiveness), propuesto por The Green Grid, que relaciona el agua usada por el centro de datos con la energía consumida por sus equipos de TI. Pregunte también por el consumo indirecto asociado a la electricidad, no solo por el de sitio.\r\n2. **Incluir el agua como criterio de riesgo.** Al elegir la región donde se alojan sus datos y modelos, considere la disponibilidad de agua local como un criterio de riesgo de negocio, al mismo nivel que el costo o la latencia.\r\n3. **Reducir el cómputo y la precisión innecesarios.** Las propuestas técnicas para bajar la huella apuntan a minimizar el movimiento de datos y la precisión que no aporta, porque eso es lo que genera el calor. En la práctica, no todas las tareas necesitan el modelo más grande disponible: para clasificar documentos, resumir textos cortos o responder preguntas frecuentes, un modelo más pequeño suele bastar.\r\n4. **Exigir reportes con detalle mensual.** Si su organización reporta indicadores de sostenibilidad, incorpore la huella hídrica de los servicios digitales y pida a los proveedores datos mensuales, no solo promedios anuales.\r\n\r\nEstas medidas se integran mejor cuando forman parte del plan general de adopción de IA y no se agregan al final. En nuestra [guía práctica para implementar inteligencia artificial en procesos empresariales](/ia/blog/guia-practica-implementacion-ia-empresas) explicamos cómo priorizar casos de uso; la eficiencia en el uso de recursos es un criterio más para decidir qué proyectos valen la pena."
      },
      {
        id: "preguntas-frecuentes",
        title: "Preguntas frecuentes",
        content: "### ¿Cuánta agua consume la IA por consulta?\n\nEs una estimación, no una medición. Para GPT-3, Li et al. (2023) estiman entre 7 y 48 mililitros (0,007 a 0,048 litros) por consulta de longitud media según el centro de datos de Microsoft donde se ejecute, y unos 17 ml (0,017 litros) en el promedio de EE. UU., contando el agua de refrigeración y la de generar la electricidad. Los propios autores dicen que podría ser varias veces más, y que son cifras de GPT-3, no de los modelos actuales. No hay una cifra medida por persona; las cifras por día y por año son globales (ver la pregunta siguiente).\n\n### ¿Cuánta agua consume la IA al día y al año?\n\nSon cifras globales, no por persona. Un estudio de 2025 (de Vries-Gao) estima que la huella hídrica de la IA a escala global podría estar entre 312.500 y 764.600 millones de litros al año; es una estimación, no una medición. La cifra por día, entre unos 856 y 2.095 millones de litros, es un cálculo propio, dividiendo entre 365 la estimación anual de de Vries-Gao (2025) para la IA. Las fuentes citadas no dan una cifra por persona.\n\n### ¿Cuántos litros gasta ChatGPT por pregunta?\n\nSegún OpenAI (informe del 9 de dic. de 2026, datos de julio de 2026, no auditado), una consulta mediana consume 0,002 ml de agua en el centro de datos (0,000002 litros) y, solo en EE. UU., 0,91 ml (0,00091 litros) para generar su electricidad. En promedio, 0,97 ml en el centro de datos y 11 ml (0,011 litros) en la electricidad. No se deben sumar: son muestras distintas, y las cifras no incluyen el entrenamiento. OpenAI advierte que la mediana de 0,002 ml es una cifra muy sesgada.\n\n### ¿Cuánta agua gasta una imagen hecha con IA?\n\nNo se sabe con una cifra verificable: no hay mediciones de agua específicas por imagen. OpenAI cuenta las imágenes dentro de sus consultas sin separarlas, y el estudio de Luccioni et al. (2024) mide energía (en promedio unos 2,9 Wh por imagen), no agua.\n\n### ¿Por qué la inteligencia artificial necesita agua?\n\nNo \"bebe\" agua: los servidores que entrenan y ejecutan los modelos generan mucho calor, y retirarlo con sistemas de refrigeración consume agua, que en muchos casos se evapora.\n\n### ¿Cuánta agua consume entrenar un modelo de IA?\n\nLas estimaciones académicas, como el estudio \"Making AI Less Thirsty\" de Shaolei Ren y su equipo, construyen cifras para cada etapa de la vida de un modelo: entrenar, usar y fabricar. El artículo las detalla.\n\n### ¿Refrigerar con aire o con agua resuelve el problema?\n\nEs un dilema: cada opción traslada el problema, porque enfriar con aire consume más energía y enfriar con agua consume más agua. La industria responde además con compromisos de reposición.\n\n### ¿Cómo puede una empresa reducir la huella hídrica de su uso de IA?\n\nLa mayoría no construye centros de datos pero sí contrata nube e IA, y esas decisiones de compra y de uso también determinan cuánta agua se consume. La guía propone criterios concretos para decidir.\n\n### ¿Por qué la IA usa agua?\n\nPorque los servidores generan calor y la refrigeración puede consumir agua en el propio centro de datos (agua directa), y porque la electricidad que usan se genera en parte con centrales que también consumen agua (agua indirecta, que puede estar en otra cuenca). OpenAI y Google miden cosas distintas: Google cuenta solo la directa; OpenAI informa las dos por separado ([OpenAI, 2026](https://cdn.openai.com/pdf/inference-energy-and-water-use.pdf))."
      },
      {
        id: "lee-tambien",
        title: "Lee también",
        content: "[Qué es un modelo de lenguaje (LLM) y cómo funciona: guía](/ia/blog/que-es-un-modelo-de-lenguaje)\n\n[ChatGPT, Gemini o Claude para empresas: cómo elegir según privacidad, costo y tarea](/ia/blog/chatgpt-gemini-claude-para-empresas)\n\n[Guía Práctica: Cómo Implementar Inteligencia Artificial en Procesos Empresariales con Alto ROI](/ia/blog/guia-practica-implementacion-ia-empresas)"
      }
    ],
    conclusion: "La huella hídrica de la inteligencia artificial es grande, crece rápido y todavía es en gran medida invisible para quienes construyen y usan estos sistemas. Viene de tres fuentes que conviene mirar juntas: la refrigeración de los centros de datos, la electricidad que los alimenta y la fabricación de los chips. Las soluciones parciales, como la reposición de agua en otras cuencas o el cambio a enfriamiento por aire, alivian una parte del problema pero pueden trasladar la otra a comunidades distintas.\r\n\r\nPara las empresas de la región, la conclusión práctica es que el agua ya es un factor de riesgo y de reputación en cualquier estrategia digital. El caso de Chile muestra que la falta de transparencia sobre el impacto hídrico puede frenar proyectos completos. Medir, preguntar a los proveedores, elegir el modelo adecuado para cada tarea y evitar el cómputo innecesario son pasos concretos que reducen la huella sin renunciar a los beneficios de la inteligencia artificial.",
    introduction: "**Respuesta corta (estimación, no medición):** una consulta de longitud media a GPT-3 consumiría entre unos 7 y 48 mililitros de agua (0,007 a 0,048 litros) según el centro de datos de Microsoft donde se ejecute, y unos 17 ml (0,017 litros) en el promedio de EE. UU., contando el agua de refrigeración y la de generar la electricidad ([Li et al., 2023](https://arxiv.org/abs/2304.03271), Tabla 1; consulta de unas 800 palabras de entrada y 150-300 de salida, 0,004 kWh supuestos). Los propios autores dicen que podría ser varias veces más, y que sus cifras son de GPT-3, no de los modelos actuales. Los proveedores declaran cifras mucho menores y no auditadas por terceros: [Google](https://cloud.google.com/blog/products/infrastructure/measuring-the-environmental-impact-of-ai-inference), 0,26 ml por consulta mediana de Gemini (datos de mayo de 2025) contando solo el agua de refrigeración de sus centros de datos ([paper en arXiv](https://arxiv.org/abs/2508.15734)), y [Sam Altman](https://blog.samaltman.com/the-gentle-singularity), director ejecutivo de OpenAI, en su blog personal, unos 0,32 ml (0,000085 galones) por consulta media de ChatGPT, sin explicar qué incluye ni cómo lo calculó. La diferencia con las estimaciones por consulta de Li et al. (que suman el agua de la electricidad) se debe sobre todo a qué agua se cuenta, y al modelo y la época; el análisis de ciclo de vida que [Mistral](https://mistral.ai/news/our-contribution-to-a-global-environmental-standard-for-ai/) declara (22-jul-2025), que incluye la fabricación de servidores, da 45 ml por respuesta de 400 tokens, del mismo orden de magnitud que la estimación de Li et al. A escala global, un estudio de 2025 estima que la huella hídrica de la IA podría estar entre 312.500 y 764.600 millones de litros ese año ([de Vries-Gao, 2025](https://doi.org/10.1016/j.patter.2025.101430)), es decir, entre unos 856 y 2.095 millones de litros por día (cálculo propio, dividiendo entre 365). Las cifras por día y por año son globales, no por persona, y no hay una cifra medida por persona.\n\nCada vez que una empresa automatiza un proceso con inteligencia artificial, o que una persona le hace una pregunta a un asistente conversacional, se activa una cadena física que casi nadie ve: servidores que se calientan, sistemas de refrigeración que los enfrían y, en muchos casos, agua que se evapora para lograrlo. La conversación pública sobre el costo ambiental de la IA se ha concentrado en la electricidad y en las emisiones de carbono, pero la huella hídrica está creciendo a un ritmo que ya preocupa a investigadores, comunidades y reguladores.\n\nEntender de dónde sale esa agua, por qué se necesita y qué se puede hacer para reducirla es hoy una pregunta de gestión, no solo de conciencia ambiental."
  },
  tags: [
    "IA",
    "Huella hídrica",
    "Centros de datos",
    "Consumo de agua",
    "Sostenibilidad"
  ],
  references: [
    {
      title: "Energy-saving designs for data-intensive computer processing",
      url: "https://aihub.org/2020/07/06/energy-saving-designs-for-data-intensive-computer-processing/",
      source: "AIhub (2020), reproduce un comunicado de la Universidad Rice",
      description: "Fuente que el texto cita para la afirmación de la investigadora Yingyan Lin (Universidad Rice) sobre la electricidad que se va en mover datos. Consultado el 7 de diciembre de 2026.",
    },
    {
      title: "Making AI Less “Thirsty”: Uncovering and Addressing the Secret Water Footprint of AI Models",
      url: "https://arxiv.org/abs/2304.03271",
      source: "arXiv:2304.03271 (Li, Yang, Islam y Ren, 2023)",
      description: "Estudio que el texto cita como «Li et al., 2023» para el agua del entrenamiento de GPT-3 y la estimación de 500 ml por entre 10 y 50 respuestas. Consultado el 7 de diciembre de 2026.",
    },
    {
      title: "Measuring the environmental impact of delivering AI at Google Scale",
      url: "https://arxiv.org/abs/2508.15734",
      source: "arXiv:2508.15734 (Elsworth et al., Google, agosto de 2025)",
      description: "Paper de Google que el texto cita para los 0,26 ml de agua por consulta mediana de Gemini (datos de mayo de 2025), que cuenta solo el agua de refrigeración de sus centros de datos. Cifra declarada por el proveedor y no verificada por un tercero independiente. Consultado el 7 de diciembre de 2026.",
    },
    {
      title: "The Gentle Singularity",
      url: "https://blog.samaltman.com/the-gentle-singularity",
      source: "Sam Altman (OpenAI), blog personal, junio de 2025",
      description: "Ensayo de opinión que el texto cita para los 0,000085 galones (unos 0,32 ml) de agua por consulta media de ChatGPT. Es una afirmación de un directivo, sin método ni frontera de medición y no auditada. Consultado el 7 de diciembre de 2026.",
    },
    {
      title: "Our contribution to a global environmental standard for AI",
      url: "https://mistral.ai/news/our-contribution-to-a-global-environmental-standard-for-ai/",
      source: "Mistral AI (22 de julio de 2025)",
      description: "Página de Mistral que el texto cita para los 45 ml de agua por respuesta de 400 tokens de Le Chat. Es un análisis de ciclo de vida (incluye la fabricación de servidores), declarado por el proveedor; no es comparable con las cifras de solo refrigeración. Consultado el 7 de diciembre de 2026.",
    },
    {
      title: "Scaling AI with 8 to 20x energy efficiency",
      url: "https://www.microsoft.com/en-us/microsoft-cloud/blog/2026/06/15/scaling-ai-with-8-to-20x-energy-efficiency/",
      source: "Microsoft (blog de Microsoft Cloud, 15 de junio de 2026)",
      description: "Blog que el texto cita para la estimación de 0,0 a 0,067 ml de agua por consulta típica de modelos grandes en producción. Es una estimación modelada, con supuestos conservadores, que cuenta solo el agua de refrigeración de los centros de datos; no es una medición ni es específica de un producto. Consultado el 7 de diciembre de 2026.",
    },
    {
      title: "Inference Water and Energy Use",
      url: "https://cdn.openai.com/pdf/inference-energy-and-water-use.pdf",
      source: "OpenAI (Chun, Donnelly, Mohammad y Gaubert), informe técnico del 9 de diciembre de 2026",
      description: "Informe que el texto cita para las cifras de agua y electricidad por consulta de ChatGPT y Codex en julio de 2026 (mediana de 0,002 ml de agua en el centro de datos, 0,91 ml de la electricidad solo en EE. UU.; promedios de 0,97 ml y 11 ml). Cifras declaradas por OpenAI: la metodología tuvo revisión externa, los resultados no fueron verificados de forma independiente. Consultado el 16 de diciembre de 2026.",
    },
    {
      title: "How much water and electricity does AI use?",
      url: "https://openai.com/index/how-much-water-and-electricity-does-ai-use/",
      source: "OpenAI, página de resumen del informe técnico",
      description: "Página de OpenAI que resume el informe «Inference Water and Energy Use». El texto la enlaza junto al informe original; las cifras del artículo salen del informe. Consultado el 16 de diciembre de 2026.",
    },
    {
      title: "Power Hungry Processing: Watts Driving the Cost of AI Deployment?",
      url: "https://arxiv.org/abs/2311.16863",
      source: "arXiv:2311.16863 (Luccioni, Jernite y Strubell, 2024)",
      description: "Estudio que el texto cita para la energía de generar imágenes con IA (unos 2,9 Wh por imagen en promedio, hasta 11,5 Wh según el modelo). Mide energía, no agua: no da ninguna cifra de agua por imagen. Consultado el 16 de diciembre de 2026.",
    },
    {
      title: "AI’s Water Use Is in the Spotlight. Meat Deserves a Look, Too.",
      url: "https://sentientmedia.org/chatgpts-water-use-what-uses-more/",
      source: "Sentient Media",
      description: "Medio que recoge la aclaración de Shaolei Ren que el texto cita sobre la estimación de 2024 de The Washington Post con UC Riverside. Es una fuente secundaria. Consultado el 7 de diciembre de 2026.",
    },
    {
      title: "The sustainability of chip making needs closer scrutiny",
      url: "https://www.techmonitor.ai/leadership/sustainability/chip-making-and-sustainability-intel-tsmc",
      source: "Tech Monitor (2021)",
      description: "Fuente secundaria que el texto cita para el consumo de agua de TSMC en 2020. Consultado el 7 de diciembre de 2026.",
    },
    {
      title: "The carbon and water footprints of data centers and what this could mean for artificial intelligence",
      url: "https://doi.org/10.1016/j.patter.2025.101430",
      source: "de Vries-Gao, A. (2025), Patterns",
      description: "Estudio que el texto cita para el rango de la huella hídrica global de la IA en 2025. Consultado el 7 de diciembre de 2026.",
    },
  ]
});

export default article;
