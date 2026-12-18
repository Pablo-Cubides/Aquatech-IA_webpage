// Alcance del IRCA calculado por esta herramienta (DOM-001 B1 / DOM-002).
//
// Redacción aprobada por el coordinador; se usa TAL CUAL mientras no haya umbrales
// poblacionales confirmados. El orden de las cláusulas es deliberado: la condición de
// tamaño de la población cuelga SOLO de Giardia y Cryptosporidium (art. 34, Cuadro 16);
// las sustancias de los arts. 5 y 8 dependen del mapa de riesgo y de la autoridad
// sanitaria, no del número de suscriptores. No añadir cifras ni "debe medir".
// ING-003: la primera frase decía «se calcula con las 22», dos líneas bajo «Calculado sobre 8 de las 22»
// (describeIRCAScope), y se leía como si el cálculo hubiera usado las 22. Ahora separa el Cuadro 6 (22)
// de lo calculado (las que trae la muestra).
export const IRCA_SCOPE_REMINDER =
  "El Cuadro 6 de la Res. 2115 tiene 22 características; este IRCA se calculó solo con las que trae su muestra y describe esas, no el conjunto completo. La Res. 2115 exige además vigilar otras sustancias y, según el tamaño de la población atendida y el mapa de riesgo, Giardia y Cryptosporidium. Consulte a su autoridad sanitaria.";

/** Rótulo de los campos opcionales de los arts. 5/8 y Giardia/Cryptosporidium (sin empujar a medir). */
export const IRCA_OPTIONAL_INPUT_LABEL =
  "Solo si su mapa de riesgo o la autoridad sanitaria lo exige; no es obligatorio medirlos.";

/**
 * Frase base de la calculadora (RIG-013 §1.4, de docs/normativa/irca-alcance.md §6). Va junto a todo resultado, en pantalla y PDF.
 * No es un dictamen: aplica la fórmula del art. 14 a lo que el usuario ingresa.
 */
export const IRCA_FRASE_BASE =
  "Esta calculadora aplica la fórmula del art. 14 de la Res. 2115/2007 a las características del Cuadro 6 que usted ingresa y clasifica el resultado con el Cuadro 7; no emite un dictamen sobre la calidad del agua ni sustituye la vigilancia de su autoridad sanitaria: no cubre las demás sustancias de los arts. 5 y 8 ni Giardia y Cryptosporidium, que pueden llevar el IRCA a 100 y cuya exigibilidad depende del mapa de riesgo.";

/** Fecha en que Rigor verificó la vigencia (RIG-013 §1.1). Revisar cuando el Ministerio expida el decreto. */
export const IRCA_NORMA_CONSULTADA = "18-dic-2026";

/** Nota de vigencia con fecha. No afirma que la norma no vaya a cambiar ni da fecha de entrada en vigencia del decreto (no la hay). */
export const IRCA_NOTA_VIGENCIA = `Norma consultada el ${IRCA_NORMA_CONSULTADA}: la Res. 2115/2007 está vigente; el Ministerio de Salud tramita un decreto, todavía en proyecto, que prevé actualizar el IRCA.`;

/** Por qué se exigen los seis: es regla de la herramienta, no una frase literal de la resolución (RIG-013 §1.2, R1). */
export const IRCA_NOTA_BASICOS =
  "El IRCA por muestra necesita el análisis básico completo (art. 1 y Cuadros 11 y 12 de la Res. 2115/2007): turbiedad, color aparente, pH, cloro residual libre, coliformes totales y E. coli de la misma muestra (mismo punto y fecha). Exigir los seis es una regla de esta herramienta.";
