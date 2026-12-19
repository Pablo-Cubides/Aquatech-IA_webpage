import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PUBLIC_TOOLS } from "../events";

/** ING-C3: cada una de las 12 herramientas públicas marca su resultado con data-tool-result. */
const root = path.join(process.cwd(), "src/app/(portals)");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return name === "__tests__" ? [] : sourceFiles(full);
    return /\.tsx$/.test(name) && !/\.test\./.test(name) ? [full] : [];
  });
}

describe("marcas de resultado en las herramientas públicas (ING-C3)", () => {
  const cases = (Object.entries(PUBLIC_TOOLS) as [keyof typeof PUBLIC_TOOLS, readonly string[]][]).flatMap(([portal, tools]) =>
    tools.map((tool) => [portal, tool] as const),
  );

  it("son 12", () => expect(cases).toHaveLength(12));

  it.each(cases)("%s/%s tiene data-tool-result", (portal, tool) => {
    const dir = path.join(root, portal, "(marketing)", "herramientas", tool);
    const marked = sourceFiles(dir).some((f) => readFileSync(f, "utf8").includes("data-tool-result"));
    expect(marked, `${portal}/${tool} no marca ningún resultado`).toBe(true);
  });
});
