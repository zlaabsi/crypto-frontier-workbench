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
});
