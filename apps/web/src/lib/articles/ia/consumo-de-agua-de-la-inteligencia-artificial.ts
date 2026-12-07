import { blogArticleSchema } from "@ia-next/contracts";
import type { BlogArticle } from "@ia-next/contracts";

// Migrado desde PostgreSQL el 2026-12-06 (SPEC-214, ING-ART-REPO): contenido y metadatos tal como se servían ese día.
// Desde ahora el repositorio es la fuente de este artículo: se corrige con una PR, no desde el panel. Se valida contra el
// contrato al cargar el módulo; no relajes los topes del esquema para que pase.
const article: BlogArticle = blogArticleSchema.parse({
  slug: "consumo-de-agua-de-la-inteligencia-artificial",
  title: "¿Cuánta agua consume la IA? Lo que se sabe y lo que no",
  category: "fundamentos-inteligencia-artificial",
  date: "2026-10-12",
  readTime: 11,
  excerpt: "Cuánta agua usa la IA: lo medido (entrenamiento de GPT-3), lo estimado con supuestos (por consulta) y lo que se sabe a escala global. Y cómo reducir el consumo.",
  heroImage: "https://res.cloudinary.com/lv3hwy1f/image/upload/v1792086639/articulos/aquatech-ia/consumo-de-agua-de-la-inteligencia-artificial.jpg",
  author: {
    name: "Pablo Cubides",
    avatar: "/images/portal-ia/autor/pablo-cubides.png",
    bio: "Investigador en IA y Automatización"
  },
  content: {
    sections: [
      {
        id: "por-que-la-inteligencia-artificial-necesita-agua",
        title: "¿Por Qué la Inteligencia Artificial Necesita Agua?",
        content: "La inteligencia artificial no \"bebe\" agua en sentido literal. El agua aparece porque los sistemas que entrenan y ejecutan los modelos generan una enorme cantidad de calor, y ese calor hay que retirarlo para que los equipos no fallen. Los clústeres de GPU que procesan los modelos modernos concentran mucha potencia en poco espacio, y el método más económico para enfriarlos a gran escala sigue siendo la evaporación de agua en torres de enfriamiento. El problema es que el agua evaporada sale del ciclo local: no vuelve a la cuenca de la que se tomó.\r\n\r\nPara entender la huella completa conviene separarla en tres niveles:\r\n\r\n1. **Consumo directo en el centro de datos:** es el agua que se usa en el sitio para refrigerar los servidores, principalmente por evaporación.\r\n2. **Consumo indirecto por la electricidad:** las plantas que generan la energía que alimenta al centro de datos también usan agua, por ejemplo para su propia refrigeración. Esa agua no se ve en el sitio, pero existe.\r\n3. **Consumo en la fabricación de los chips:** producir semiconductores es uno de los procesos industriales más intensivos en agua, y esa huella queda incorporada en cada equipo antes de que se encienda.\r\n\r\nSegún la investigadora Yingyan Lin (Universidad Rice), citada en un comunicado de la universidad sobre aceleradores de redes neuronales, en las redes neuronales profundas de gran escala más del 90 % de la electricidad del sistema se va en mover datos entre la memoria y el procesador y no en calcular ([AIhub reproduce el comunicado de Rice](https://aihub.org/2020/07/06/energy-saving-designs-for-data-intensive-computer-processing/))."
      },
      {
        id: "las-cifras-de-la-huella-hidrica-entrenar-usar-y-fabricar",
        title: "Las Cifras de la Huella Hídrica: Entrenar, Usar y Fabricar",
        content: "La investigación académica ha permitido construir estimaciones para cada etapa de la vida de un modelo.\r\n\r\n**Entrenar un modelo.** El estudio \"Making AI Less Thirsty\", de Shaolei Ren y su equipo en la Universidad de California en Riverside, estimó que entrenar GPT-3 pudo evaporar directamente alrededor de 700.000 litros de agua dulce limpia. Es el costo de una sola fase de entrenamiento de un solo modelo, sin contar las versiones posteriores ni los experimentos previos.\r\n\r\nUsar un modelo. El entrenamiento ocurre una vez, pero el uso se repite con cada consulta. En el mismo trabajo sobre GPT-3, Li et al. estiman que 500 ml de agua cubren entre 10 y 50 respuestas de longitud media, según dónde y cuándo se ejecute ([Li et al., 2023](https://arxiv.org/abs/2304.03271)). Una estimación posterior, de 2024 (The Washington Post con investigadores de UC Riverside), dio 519 ml por un correo de 100 palabras con GPT-4, pero depende de supuestos de esa fecha y uno de sus investigadores pide no usarla para describir los sistemas actuales ([aclaración de Ren, citada por Sentient Media](https://sentientmedia.org/?p=52568)).\r\n\r\n**Operar un centro de datos grande.** Cuando esa demanda se concentra en una región con escasez, compite directamente con el consumo humano y agrícola.\r\n\r\n**Fabricar los chips.** Un caso ilustra la escala: según informó TSMC (recogido por Tech Monitor en 2021), su consumo diario de agua subió un 25 % en 2020, hasta unas 193.000 toneladas por día, en plena sequía, la peor en Taiwán en unos 50 años ([Tech Monitor, 2021](https://www.techmonitor.ai/?p=357375)).\r\n\r\nEn conjunto, estas cifras muestran que la huella hídrica de la IA no depende solo de cuántos modelos se entrenan, sino de cuánto se usan, dónde se ubican los centros de datos que los ejecutan y cómo se fabrica el hardware que los sostiene."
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
        content: "### ¿Cuántos litros de agua consume la IA por consulta?\n\nDepende del modelo y del centro de datos. Para GPT-3, el trabajo de Li et al. (2023) estima 500 ml por cada 10-50 respuestas de longitud media. La cifra de 519 ml por 100 palabras es una estimación de prensa de 2024 para GPT-4, con supuestos de la época.\n\n### ¿Cuánta agua consume la IA al día y al año?\n\nLas fuentes citadas no dan una cifra por persona. A escala global, las estimaciones para 2025 van de 312.500 a 764.600 millones de litros al año, es decir, entre unos 856 y 2.095 millones de litros por día.\n\n### ¿Por qué la inteligencia artificial necesita agua?\n\nNo \"bebe\" agua: los servidores que entrenan y ejecutan los modelos generan mucho calor, y retirarlo con sistemas de refrigeración consume agua, que en muchos casos se evapora.\n\n### ¿Cuánta agua consume entrenar un modelo de IA?\n\nLas estimaciones académicas, como el estudio \"Making AI Less Thirsty\" de Shaolei Ren y su equipo, construyen cifras para cada etapa de la vida de un modelo: entrenar, usar y fabricar. El artículo las detalla.\n\n### ¿Refrigerar con aire o con agua resuelve el problema?\n\nEs un dilema: cada opción traslada el problema, porque enfriar con aire consume más energía y enfriar con agua consume más agua. La industria responde además con compromisos de reposición.\n\n### ¿Cómo puede una empresa reducir la huella hídrica de su uso de IA?\n\nLa mayoría no construye centros de datos pero sí contrata nube e IA, y esas decisiones de compra y de uso también determinan cuánta agua se consume. La guía propone criterios concretos para decidir."
      },
      {
        id: "lee-tambien",
        title: "Lee también",
        content: "[Qué es un modelo de lenguaje (LLM) y cómo funciona: guía](/ia/blog/que-es-un-modelo-de-lenguaje)\n\n[ChatGPT, Gemini o Claude para empresas: cómo elegir según privacidad, costo y tarea](/ia/blog/chatgpt-gemini-claude-para-empresas)\n\n[Guía Práctica: Cómo Implementar Inteligencia Artificial en Procesos Empresariales con Alto ROI](/ia/blog/guia-practica-implementacion-ia-empresas)"
      }
    ],
    conclusion: "La huella hídrica de la inteligencia artificial es grande, crece rápido y todavía es en gran medida invisible para quienes construyen y usan estos sistemas. Viene de tres fuentes que conviene mirar juntas: la refrigeración de los centros de datos, la electricidad que los alimenta y la fabricación de los chips. Las soluciones parciales, como la reposición de agua en otras cuencas o el cambio a enfriamiento por aire, alivian una parte del problema pero pueden trasladar la otra a comunidades distintas.\r\n\r\nPara las empresas de la región, la conclusión práctica es que el agua ya es un factor de riesgo y de reputación en cualquier estrategia digital. El caso de Chile muestra que la falta de transparencia sobre el impacto hídrico puede frenar proyectos completos. Medir, preguntar a los proveedores, elegir el modelo adecuado para cada tarea y evitar el cómputo innecesario son pasos concretos que reducen la huella sin renunciar a los beneficios de la inteligencia artificial.",
    introduction: "Respuesta corta: no existe una cifra única y medida de agua por consulta; depende del modelo, del centro de datos, del clima y de si se cuenta solo el agua del sitio o también la de la electricidad. Lo publicado: entrenar GPT-3 en centros de datos de Microsoft en EE. UU. pudo evaporar directamente unos 700.000 litros, y ese mismo trabajo estima que 500 ml de agua alcanzan para entre 10 y 50 respuestas de longitud media con GPT-3 ([Li et al., 2023](https://arxiv.org/abs/2304.03271)). Una estimación de The Washington Post con investigadores de UC Riverside, de 2024, llegó a 519 ml para un correo de 100 palabras con GPT-4; uno de esos investigadores ha dicho que esa estimación dependía de supuestos de la época y no debe usarse para describir los sistemas actuales ([aclaración de Ren, citada por Sentient Media](https://sentientmedia.org/?p=52568)). A escala global, un estudio de 2025 estima que la huella hídrica de la IA podría estar entre 312.500 y 764.600 millones de litros ese año ([de Vries-Gao, 2025](https://doi.org/10.1016/j.patter.2025.101430)).\n\nA escala global, el rango anual de 2025 equivale, dividido entre 365 (cálculo propio), a entre unos 856 y 2.095 millones de litros por día ([de Vries-Gao, 2025](https://doi.org/10.1016/j.patter.2025.101430)).\n\nCada vez que una empresa automatiza un proceso con inteligencia artificial, o que una persona le hace una pregunta a un asistente conversacional, se activa una cadena física que casi nadie ve: servidores que se calientan, sistemas de refrigeración que los enfrían y, en muchos casos, agua que se evapora para lograrlo. La conversación pública sobre el costo ambiental de la IA se ha concentrado en la electricidad y en las emisiones de carbono, pero la huella hídrica está creciendo a un ritmo que ya preocupa a investigadores, comunidades y reguladores.\r\n\nEntender de dónde sale esa agua, por qué se necesita y qué se puede hacer para reducirla es hoy una pregunta de gestión, no solo de conciencia ambiental."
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
