import { StrictMode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Gloss, GlossaryProvider, GlossScope, markGlossaryText } from "@/components/Glossary";

describe("glossary terms", () => {
  it("uses the longest match when two terms start at the same position", () => {
    const pieces = markGlossaryText("PQC-Frontier uses PQC.", new Set());
    const marked = pieces.filter((piece) => typeof piece !== "string");
    expect(marked.map((piece) => typeof piece === "string" ? "" : piece.entry.id)).toEqual(["pqc-frontier", "pqc"]);
  });

  it("marks a term once per scope, including repeated text in later components", () => {
    render(
      <GlossaryProvider>
        <GlossScope>
          <Gloss>Base and Base.</Gloss>
          <Gloss>Base again.</Gloss>
        </GlossScope>
      </GlossaryProvider>,
    );
    expect(screen.getAllByRole("button", { name: "Base" })).toHaveLength(1);
  });

  it("keeps one pinned popover at a time and closes it with Escape", () => {
    render(
      <GlossaryProvider>
        <GlossScope><Gloss>Base and White Circle.</Gloss></GlossScope>
      </GlossaryProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Base" }));
    expect(screen.getByRole("tooltip")).toHaveAttribute("data-pinned", "true");
    fireEvent.mouseOver(screen.getByRole("button", { name: "White Circle" }));
    expect(screen.getByRole("button", { name: "Base" })).toHaveAttribute("aria-describedby", "glossary-popover");
    fireEvent.click(screen.getByRole("button", { name: "White Circle" }));
    expect(screen.getAllByRole("tooltip")).toHaveLength(1);
    expect(screen.getByRole("tooltip")).toHaveTextContent("White Circle");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("marks a term repeated in two sections of the same page scope once", () => {
    render(
      <GlossaryProvider>
        <GlossScope>
          <section><h2>One</h2><p><Gloss>Base model.</Gloss></p></section>
          <section><h2>Two</h2><p><Gloss>Base again.</Gloss></p></section>
        </GlossScope>
      </GlossaryProvider>,
    );
    expect(screen.getAllByRole("button", { name: "Base" })).toHaveLength(1);
    expect(screen.getByText("One").closest("section")).toContainElement(screen.getByRole("button", { name: "Base" }));
  });

  it("does not re-mark in an inheriting child scope a term marked by its parent before it", () => {
    render(
      <GlossaryProvider>
        <GlossScope>
          <Gloss>Base first.</Gloss>
          <GlossScope inherit resetKey="a"><Gloss>Base and White Circle.</Gloss></GlossScope>
        </GlossScope>
      </GlossaryProvider>,
    );
    expect(screen.getAllByRole("button", { name: "Base" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "White Circle" })).toHaveLength(1);
  });

  it("keeps the first occurrence marked under StrictMode double rendering", () => {
    render(
      <StrictMode>
        <GlossaryProvider>
          <GlossScope><Gloss>Base one.</Gloss><Gloss>Base two.</Gloss></GlossScope>
        </GlossaryProvider>
      </StrictMode>,
    );
    const marks = screen.getAllByRole("button", { name: "Base" });
    expect(marks).toHaveLength(1);
    expect(marks[0]?.parentElement?.textContent).toContain("Base one.");
  });
});
