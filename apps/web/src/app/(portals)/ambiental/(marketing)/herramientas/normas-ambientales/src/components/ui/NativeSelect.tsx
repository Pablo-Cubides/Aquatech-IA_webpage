"use client";

import { useId, type SelectHTMLAttributes } from "react";

type NativeSelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
};

/** Usa la interacción nativa del navegador y asocia la etiqueta al control. */
export function NativeSelect({ label, id, className = "", children, ...props }: NativeSelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  return (
    <div>
      <label htmlFor={selectId} className="block mb-3 text-sm font-semibold tracking-wide text-gray-900 uppercase">
        {label}
      </label>
      <select
        {...props}
        id={selectId}
        className={`w-full px-4 py-4 text-base font-medium text-gray-900 bg-white border-2 border-gray-300 rounded-lg hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 disabled:opacity-60 ${className}`}
      >
        {children}
      </select>
    </div>
  );
}
