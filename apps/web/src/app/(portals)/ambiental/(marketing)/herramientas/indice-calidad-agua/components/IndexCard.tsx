import type { IndexResult, IndexType } from "../types";
import type { IndexScale } from "@/lib/scales/scale-direction";
import { describeScale } from "@/lib/scales/scale-direction";
import IRCAScopeNotice from "./IRCAScopeNotice";
import { coverageHeadline, headlineValue, resultColor } from "../utils/index-presentation";

// Tarjeta de un índice: valor, categoría y alcance. `scale` declara el sentido de lectura (WQI: más
// alto es mejor; DWQI e IRCA: más bajo es mejor) y se muestra junto al número (ING-003).
export interface IndexCardProps {
  /** Qué índice es: decide cómo se declara la cobertura. */
  type: IndexType;
  title: string;
  subtitle: string;
  result: IndexResult;
  color: string;
  scale: IndexScale;
  onExplain: () => void;
}

export default function IndexCard({
  type,
  title,
  subtitle,
  result,
  color: categoryColor,
  scale,
  onExplain,
}: IndexCardProps) {
  // RIG-013: un resultado incompleto o parcial no usa el color de su categoría (nada de verde que sugiera «bien»).
  const color = resultColor(type, result, categoryColor);
  const hasValue = result.value !== null;
  return (
    <div className="bg-white rounded-lg shadow-lg p-6 border-t-4" style={{ borderTopColor: color }}>
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-bold text-gray-900">{title}</h3>
          <p className="text-sm text-gray-500">{subtitle}</p>
        </div>
        <button
          onClick={onExplain}
          className="text-primary-600 hover:text-primary-700 text-sm font-medium"
          title="Ver cálculo detallado"
        >
          ℹ️
        </button>
      </div>

      {/* La cobertura va ANTES del nivel de riesgo (RIG-013 §1.4). */}
      <p className="text-xs font-medium text-gray-800 bg-gray-50 border border-gray-200 rounded p-2 mb-3" data-testid="cobertura-indice">
        {coverageHeadline(type, result)}
      </p>

      <div className="mb-4">
        <div className={hasValue ? "text-4xl font-bold" : "text-2xl font-bold"} style={{ color }}>
          {headlineValue(result)}
        </div>
        {hasValue && (
          <p className="text-xs text-gray-600 mt-1" data-testid="escala-indice">
            {describeScale(scale)}
          </p>
        )}
        {hasValue && (
          <div
            className="inline-block px-3 py-1 rounded-full text-sm font-medium mt-2"
            style={{ backgroundColor: `${color}20`, color }}
          >
            {result.category}
          </div>
        )}
      </div>

      {result.riskLevel && <p className="text-sm text-gray-600 mb-4">{result.riskLevel}</p>}

      {result.scope ? (
        <IRCAScopeNotice scope={result.scope} />
      ) : (
        result.missingParameters &&
        result.missingParameters.length > 0 && (
          <div className="text-xs text-yellow-700 bg-yellow-50 p-2 rounded">
            ⚠️ Faltan {result.missingParameters.length} parámetros
          </div>
        )
      )}
    </div>
  );
}
