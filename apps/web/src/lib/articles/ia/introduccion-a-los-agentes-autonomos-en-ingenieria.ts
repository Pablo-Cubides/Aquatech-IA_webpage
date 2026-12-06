import { blogArticleSchema } from "@ia-next/contracts";
import type { BlogArticle } from "@ia-next/contracts";

// Migrado desde PostgreSQL el 2026-12-06 (SPEC-214, ING-ART-REPO): contenido y metadatos tal como se servían ese día.
// Desde ahora el repositorio es la fuente de este artículo: se corrige con una PR, no desde el panel. Se valida contra el
// contrato al cargar el módulo; no relajes los topes del esquema para que pase.
const article: BlogArticle = blogArticleSchema.parse({
  "slug": "introduccion-a-los-agentes-autonomos-en-ingenieria",
  "title": "Introducción a los Agentes Autónomos en Ingeniería y Ciencia de Datos",
  "category": "Agentes y Automatización",
  "date": "2026-09-09",
  "readTime": 4,
  "excerpt": "Cómo los agentes basados en LLM ejecutan tareas complejas de código, análisis y supervisión técnica en entornos de producción.",
  "heroImage": "/images/portal-ia/blog/llm-transformers-architecture.jpg",
  "author": {
    "name": "Pablo Cubides",
    "avatar": "/images/portal-ia/autor/pablo-cubides.png",
    "bio": "Generado y estructurado automáticamente por el sistema de agentes autónomos."
  },
  "content": {
    "sections": [
      {
        "id": "que-es-un-agente",
        "title": "¿Qué define a un Agente Autónomo?",
        "callout": {
          "type": "info",
          "title": "Bucle ReAct",
          "content": "El paradigma ReAct (Reason + Act) permite al modelo descomponer metas ambiciosas en subtareas verificables antes de emitir una respuesta final."
        },
        "content": "A diferencia de un chat tradicional, un agente opera en un bucle continuo de **Percepción, Razonamiento, Acción y Reflexión**. Dispone de herramientas (APIs, bases de datos, ejecución de código) y una memoria de trabajo que le permite corregir sus propios errores."
      },
      {
        "id": "aplicacion-en-aquatech",
        "title": "Aplicación en Aquatech IA",
        "content": "En entornos de ingeniería ambiental e hídrica, los agentes pueden consultar normativas vigentes, procesar datos de sensores de calidad de agua y redactar informes técnicos listos para la revisión humana."
      },
      {
        "id": "ciclo-del-agente",
        "title": "Cómo funciona el ciclo de un agente",
        "content": "Un agente parte de un objetivo en lenguaje natural, por ejemplo «revisa estos datos de turbidez y avísame si algo se sale de rango». Primero **planifica**: divide la meta en pasos pequeños y comprobables. Luego **actúa** llamando a una herramienta (consultar una base de datos, ejecutar código, leer un documento) y **observa** el resultado. Con lo observado decide si el paso funcionó, corrige o sigue con el siguiente.\n\nEse ciclo se repite hasta que se cumple el criterio de éxito o se alcanza un límite que tú defines (número de pasos, tiempo o costo). La **memoria de trabajo** guarda lo que ya se hizo para no repetir errores, y los **criterios de parada** evitan que el agente siga indefinidamente."
      },
      {
        "id": "casos-de-uso-ingenieria",
        "title": "Casos de uso en ingeniería y ciencia de datos",
        "content": "Los agentes rinden mejor en tareas repetitivas, con pasos claros y resultado verificable:\n\n**Código:** revisar cambios, proponer pruebas y detectar errores comunes antes de que lleguen a producción.\n\n**Datos:** limpiar tablas, hacer un análisis exploratorio inicial y señalar valores atípicos para que una persona los revise.\n\n**Monitoreo:** leer datos de sensores con regularidad, compararlos con límites y generar una alerta con el contexto necesario.\n\n**Informes:** convertir resultados de laboratorio o de campo en un borrador de informe técnico con tablas y conclusiones preliminares.\n\n**Normativa:** buscar el artículo aplicable de una norma y resumir qué exige, siempre con la fuente a la vista para verificarla."
      },
      {
        "id": "limites-y-controles",
        "title": "Límites y controles que conviene exigir",
        "content": "Un agente que actúa necesita más controles que un chat que solo responde:\n\n**Permisos mínimos:** que solo pueda leer y escribir donde la tarea lo exige. Empieza con herramientas de solo lectura.\n\n**Aprobación humana** para toda acción difícil de deshacer: enviar un correo, modificar una base de datos, publicar un informe.\n\n**Registro de cada paso:** qué herramienta usó, con qué entrada y qué obtuvo, para poder auditar el resultado.\n\n**Topes de costo y de iteraciones**, para que un error no se convierta en un gasto inesperado.\n\n**Datos sensibles:** define qué información nunca debe salir de tu entorno y revisa las condiciones del proveedor del modelo."
      },
      {
        "id": "como-empezar",
        "title": "Cómo empezar sin complicarte",
        "content": "Elige **una tarea acotada y repetitiva** que hoy te quite tiempo, y define cómo sabrás que salió bien (por ejemplo, un informe con las tres tablas esperadas). Dale primero herramientas de lectura, revisa sus resultados contra el trabajo de una persona durante unas semanas y solo entonces amplía permisos o súmale otra tarea. Medir antes de escalar evita adoptar un agente por moda y descubrir tarde que no ahorra tiempo."
      },
      {
        "id": "preguntas-frecuentes",
        "title": "Preguntas frecuentes",
        "content": "### ¿Qué es un agente autónomo de IA?\n\nEs la evolución natural de los modelos de lenguaje: de simples generadores de texto a sistemas capaces de razonar, planificar y usar herramientas externas para resolver problemas complejos.\n\n### ¿En qué se diferencia de un chat tradicional?\n\nOpera en un bucle continuo de percepción, razonamiento, acción y reflexión, y dispone de herramientas como APIs y bases de datos, en lugar de responder una sola vez.\n\n### ¿Cómo se aplican los agentes en ingeniería ambiental e hídrica?\n\nPueden consultar normativas vigentes, procesar datos de sensores de calidad de agua y redactar informes técnicos."
      },
      {
        "id": "lee-tambien",
        "title": "Lee también",
        "content": "[¿Cuánta agua consume la IA? Cifras por consulta y por modelo](/ia/blog/consumo-de-agua-de-la-inteligencia-artificial)\n\n[Qué es un modelo de lenguaje (LLM) y cómo funciona](/ia/blog/que-es-un-modelo-de-lenguaje)\n\n[LLM Tune](/ia/herramientas/parametros-decodificacion): herramienta interactiva gratuita"
      }
    ],
    "conclusion": "La supervisión humana sigue siendo esencial: los agentes aceleran la producción y estructuración de contenido técnico, mientras que los especialistas validan y gestionan su publicación.",
    "introduction": "Los agentes autónomos representan la evolución natural de los modelos de lenguaje: de simples generadores de texto a sistemas capaces de razonar, planificar y utilizar herramientas externas para resolver problemas complejos de ingeniería."
  },
  "tags": [
    "Agentes",
    "IA",
    "Automatización",
    "Ingeniería"
  ]
});

export default article;
