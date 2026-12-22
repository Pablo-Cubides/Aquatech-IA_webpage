import Link from "next/link";
import { getStaticArticles } from "@/lib/blog-articles";
import { EJEMPLO_CASO, ENLACE_COMPARACION, ejemploBattelle, ejemploConesa, ejemploLeopold } from "../../src/lib/ejemplos";

const celda = "border border-gray-200 px-3 py-2";
const cabecera = `${celda} bg-gray-50 text-left font-semibold`;
const numero = `${celda} text-right tabular-nums`;

function Tabla({ children, descripcion }: { children: React.ReactNode; descripcion: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{descripcion}</caption>
        {children}
      </table>
    </div>
  );
}

function Leopold() {
  const { filas, prioritario } = ejemploLeopold();
  return (
    <>
      <p className="text-gray-700">
        Cuatro interacciones del caso «{EJEMPLO_CASO}», calculadas con S = |magnitud| × importancia. El signo de la magnitud dice si el
        impacto es perjudicial (−) o beneficioso (+); S mide su peso.
      </p>
      <Tabla descripcion="Ejemplo resuelto de la matriz de Leopold">
        <thead>
          <tr>
            <th className={cabecera}>Acción</th>
            <th className={cabecera}>Factor</th>
            <th className={`${cabecera} text-right`}>Magnitud</th>
            <th className={`${cabecera} text-right`}>Importancia</th>
            <th className={`${cabecera} text-right`}>S</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr key={`${f.accion}-${f.factor}`}>
              <td className={celda}>{f.accion}</td>
              <td className={celda}>{f.factor}</td>
              <td className={numero}>{f.magnitud > 0 ? `+${f.magnitud}` : f.magnitud}</td>
              <td className={numero}>{f.importancia}</td>
              <td className={`${numero} font-semibold`}>{f.S}</td>
            </tr>
          ))}
        </tbody>
      </Tabla>
      <p className="text-gray-700">
        Lectura: el impacto de mayor peso es «{prioritario.accion}» sobre «{prioritario.factor}» (S = {prioritario.S}), así que sería el primero
        en recibir medidas.
      </p>
    </>
  );
}

function Conesa() {
  const { filas } = ejemploConesa();
  return (
    <>
      <p className="text-gray-700">
        Las mismas cuatro interacciones valoradas con los diez atributos: I = 3×IN + 2×EX + MO + PE + RV + SI + AC + EF + PR + MC. Las
        categorías son: irrelevante (menos de 25), moderado (25 a 49), severo (50 a 74) y crítico (75 o más).
      </p>
      <Tabla descripcion="Ejemplo resuelto de la matriz de Conesa">
        <thead>
          <tr>
            <th className={cabecera}>Impacto</th>
            <th className={`${cabecera} text-center`}>Signo</th>
            {["IN", "EX", "MO", "PE", "RV", "SI", "AC", "EF", "PR", "MC"].map((c) => (
              <th key={c} className={`${cabecera} text-right`}>
                {c}
              </th>
            ))}
            <th className={`${cabecera} text-right`}>I</th>
            <th className={cabecera}>Categoría</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr key={`${f.accion}-${f.factor}`}>
              <td className={celda}>
                {f.accion} → {f.factor}
              </td>
              <td className={`${celda} text-center`}>{f.signo === "-" ? "−" : "+"}</td>
              {[f.IN, f.EX, f.MO, f.PE, f.RV, f.SI, f.AC, f.EF, f.PR, f.MC].map((v, i) => (
                <td key={i} className={numero}>
                  {v}
                </td>
              ))}
              <td className={`${numero} font-semibold`}>{f.I}</td>
              <td className={celda}>{f.categoria}</td>
            </tr>
          ))}
        </tbody>
      </Tabla>
      <p className="text-gray-700">
        Cuenta de la primera fila: 3×8 + 2×2 + 4 + 4 + 4 + 1 + 4 + 4 + 4 + 4 = {filas[0].I}, un impacto {filas[0].categoria.toLowerCase()}. La
        revegetación, aunque beneficiosa, también se valora (I = {filas[3].I}).
      </p>
    </>
  );
}

function Battelle() {
  const { filas, totalUia, totalUip } = ejemploBattelle();
  return (
    <>
      <p className="text-gray-700">
        Cuatro parámetros del mismo caso, con UIA = UIP × (calidad con proyecto − calidad sin proyecto). La calidad va de 1 (muy mala) a 4
        (buena). Es la escala simplificada de esta herramienta; el método original usa funciones de transformación a una escala de 0 a 1. Los pesos suman {totalUip} UIP de los 1000 que repartiría un estudio completo.
      </p>
      <Tabla descripcion="Ejemplo resuelto del sistema Battelle-Columbus">
        <thead>
          <tr>
            <th className={cabecera}>Parámetro</th>
            <th className={`${cabecera} text-right`}>UIP</th>
            <th className={`${cabecera} text-right`}>Calidad sin</th>
            <th className={`${cabecera} text-right`}>Calidad con</th>
            <th className={`${cabecera} text-right`}>PIA sin</th>
            <th className={`${cabecera} text-right`}>PIA con</th>
            <th className={`${cabecera} text-right`}>UIA</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.factor}>
              <td className={celda}>{f.factor}</td>
              <td className={numero}>{f.uip}</td>
              <td className={numero}>{f.calidad_sin}</td>
              <td className={numero}>{f.calidad_con}</td>
              <td className={numero}>{f.pia_sin}</td>
              <td className={numero}>{f.pia_con}</td>
              <td className={`${numero} font-semibold`}>{f.uia > 0 ? `+${f.uia}` : f.uia}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th className={cabecera} colSpan={6}>
              Total UIA
            </th>
            <td className={`${numero} font-bold`}>{totalUia > 0 ? `+${totalUia}` : totalUia}</td>
          </tr>
        </tfoot>
      </Tabla>
      <p className="text-gray-700">
        Lectura: con estos valores el proyecto resta {Math.abs(totalUia)} unidades de impacto ambiental netas; la mayor pérdida está en la
        cobertura vegetal ({filas[1].uia} UIA) y la única ganancia, en la movilidad ({filas[3].uia > 0 ? `+${filas[3].uia}` : filas[3].uia} UIA).
      </p>
    </>
  );
}

const EJEMPLOS: Record<string, () => React.JSX.Element> = { leopold: Leopold, conesa: Conesa, battelle: Battelle };

export default function EjemploResuelto({ type }: { type: string }) {
  const Ejemplo = EJEMPLOS[type];
  if (!Ejemplo) return null;
  // El texto del enlace es el titulo vigente del articulo (si Redaccion lo cambia, esta pagina lo sigue).
  const comparacion = getStaticArticles("ambiental").find((a) => ENLACE_COMPARACION.endsWith(`/${a.slug}`));
  return (
    <section className="bg-white rounded-lg shadow p-8 space-y-4" aria-labelledby="ejemplo-resuelto">
      <h2 id="ejemplo-resuelto" className="text-2xl font-bold">
        Un ejemplo resuelto
      </h2>
      <Ejemplo />
      <p className="text-sm text-gray-600">
        Los valores son ilustrativos, escogidos para el ejemplo: no corresponden a un proyecto real ni sustituyen un estudio de impacto
        ambiental. ¿Cuándo conviene cada matriz? Lo comparamos en{" "}
        <Link href={ENLACE_COMPARACION} className="text-blue-600 underline hover:text-blue-700">
          {comparacion?.title ?? "Matrices de Evaluación de Impacto Ambiental: guía práctica de Leopold, Conesa y Battelle"}
        </Link>
        .
      </p>
    </section>
  );
}
