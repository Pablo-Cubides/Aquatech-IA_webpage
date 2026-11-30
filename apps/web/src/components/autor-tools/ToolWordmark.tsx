type ToolWordmarkProps = {
  name: string;
  tagline?: string;
  heading?: boolean;
  className?: string;
};

/** Un rótulo de texto sin fondo: hereda el color de la superficie del portal. */
export function ToolWordmark({ name, tagline, heading = false, className = "" }: ToolWordmarkProps) {
  return (
    <div className={`text-center ${className}`}>
      {heading ? (
        <h1 className="font-space-grotesk text-2xl font-bold tracking-tight sm:text-3xl">{name}</h1>
      ) : (
        <span className="block font-space-grotesk text-2xl font-bold tracking-tight sm:text-3xl">{name}</span>
      )}
      {tagline && <span className="mt-1 block text-sm font-medium">{tagline}</span>}
    </div>
  );
}
