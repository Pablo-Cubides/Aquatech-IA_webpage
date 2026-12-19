/**
 * Enlace «Saltar al contenido»: invisible hasta que recibe el foco con el teclado. Debe ir como primer elemento
 * enfocable de la página, y el <main> de destino lleva id="contenido-principal" tabIndex={-1} para recibir el foco.
 * Lo usan los layouts de los dos portales y las páginas de la raíz (/, /faq, /soporte, /links, /guia), que no pasan
 * por esos layouts. Es blanco con texto oscuro: se lee igual sobre fondo claro u oscuro.
 */
export const SKIP_LINK_TARGET_ID = "contenido-principal";

export default function SkipLink() {
  return (
    <a
      href={`#${SKIP_LINK_TARGET_ID}`}
      className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-slate-900 focus:shadow-lg"
    >
      Saltar al contenido
    </a>
  );
}
