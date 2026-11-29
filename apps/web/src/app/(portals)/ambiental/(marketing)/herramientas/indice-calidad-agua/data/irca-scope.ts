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
