import type { IRCAScope } from "../types";
import { IRCA_FRASE_BASE, IRCA_NOTA_VIGENCIA } from "../data/irca-scope";

/**
 * Alcance del IRCA, junto al resultado y siempre visible (DOM-001 B1, DOM-002; RIG-013 §1.4).
 * La línea de cobertura la pone la tarjeta ANTES del nivel; aquí van lo observado, lo rechazado, los avisos y la frase base.
 * Declara sobre qué se calculó y qué no cubre; no sugiere que ningún ensayo sea obligatorio.
 */
export default function IRCAScopeNotice({ scope }: { scope: IRCAScope }) {
  return (
    <div className="text-xs text-gray-700 bg-gray-50 border border-gray-200 p-3 rounded space-y-2" data-testid="irca-scope">
      {scope.overrides.length > 0 && (
        <div className="text-red-800 bg-red-50 border border-red-200 p-2 rounded">
          <p className="font-semibold">IRCA = 100 por el parágrafo del art. 13 (Res. 2115/2007)</p>
          <ul className="list-disc list-inside">
            {scope.overrides.map((o) => (
              <li key={o.motivo}>
                {o.motivo} <span className="text-red-600">({o.cita})</span>
              </li>
            ))}
          </ul>
          <p className="mt-1">Valor según la fórmula del art. 14: {scope.formulaValue}%.</p>
        </div>
      )}
      {scope.observed.length > 0 && scope.status !== "ordinario" && (
        <div className="text-red-800 bg-red-50 border border-red-200 p-2 rounded" data-testid="irca-observado">
          <p className="font-semibold">Valor observado fuera del límite:</p>
          <ul className="list-disc list-inside">
            {scope.observed.map((o) => (
              <li key={o.parameter}>
                {o.parameter} {o.measured} {o.unit} (límite {o.limit}; {o.citation})
              </li>
            ))}
          </ul>
          {scope.status === "sin-irca" && (
            <p className="mt-1">No se calcula IRCA con la información disponible; esto no indica que el resto del agua cumpla.</p>
          )}
        </div>
      )}
      {scope.notices.map((n) => (
        <p key={n} className="text-red-800 bg-red-50 border border-red-200 p-2 rounded font-medium">
          {n}
        </p>
      ))}
      {scope.rejected.map((r) => (
        <p key={r.parameter} className="text-amber-800 bg-amber-50 p-2 rounded">
          <strong>{r.parameter}:</strong> {r.motivo}
        </p>
      ))}
      {scope.unrecognized.length > 0 && (
        <p className="text-amber-800 bg-amber-50 p-2 rounded">
          No se reconocieron y NO entraron al cálculo: {scope.unrecognized.join(", ")}. Revise los nombres
          (p. ej. &quot;Escherichia coli&quot;, &quot;E. coli&quot;).
        </p>
      )}
      {scope.indeterminate.length > 0 && (
        <p className="text-amber-800 bg-amber-50 p-2 rounded">
          Resultados censurados que no permiten decidir si cumplen (excluidos del cálculo):{" "}
          {scope.indeterminate.join(", ")}.
        </p>
      )}
      <p>{IRCA_FRASE_BASE}</p>
      <p>{scope.reminder}</p>
      <p className="text-gray-500">{IRCA_NOTA_VIGENCIA}</p>
    </div>
  );
}
