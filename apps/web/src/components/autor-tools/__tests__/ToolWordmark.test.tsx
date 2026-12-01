import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ToolWordmark } from "../ToolWordmark";

describe("ToolWordmark", () => {
  it("renders an accessible heading and optional tagline as text", () => {
    render(<ToolWordmark name="Ruleta Académica" tagline="Aprender jugando" heading />);
    expect(screen.getByRole("heading", { name: "Ruleta Académica", level: 1 })).toBeTruthy();
    expect(screen.getByText("Aprender jugando")).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
  });
});
