import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { HelpTab } from "@/components/tabs/HelpTab";
import { guideFormulas } from "@/lib/guideFormulas";
import { useAppStore } from "@/lib/store";

afterEach(() => {
  cleanup();
  useAppStore.setState({ lang: "en" });
});

function renderGuide(lang: "en" | "it") {
  useAppStore.setState({ lang });
  return render(<HelpTab />).container;
}

// Tag of every block, with the number of items for lists.
function outline(container: HTMLElement) {
  return [...container.firstElementChild!.children].map((node) =>
    /^[OU]L$/.test(node.tagName) ? `${node.tagName}${node.children.length}` : node.tagName);
}

describe("Guide", () => {
  it.each(["en", "it"] as const)("renders the %s Markdown without leftovers", (lang) => {
    const container = renderGuide(lang);
    expect(container.textContent).not.toMatch(/\*|\$\$|`|\\|#|undefined/);
    // A list glued to a paragraph would stay inside it as raw lines.
    for (const paragraph of container.querySelectorAll("p")) expect(paragraph.textContent).not.toContain("\n");
    expect(container.querySelectorAll("math")).toHaveLength(Object.keys(guideFormulas).length);
  });

  it("keeps the two languages block for block aligned", () => {
    const english = outline(renderGuide("en"));
    cleanup();
    expect(outline(renderGuide("it"))).toEqual(english);
  });
});
