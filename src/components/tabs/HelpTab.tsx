"use client";

import { Fragment, type ReactNode } from "react";
import { IoLogoGithub } from "react-icons/io5";
import { Card } from "@/components/ui/Card";
import { guideEn } from "@/lib/guideEn";
import { guideFormulas } from "@/lib/guideFormulas";
import { guideIt } from "@/lib/guideIt";
import { useT } from "@/lib/i18n";
import { useAppStore } from "@/lib/store";

const HEADINGS = [
  { Tag: "h1", className: "text-[22px] text-accent" },
  { Tag: "h2", className: "mt-6 border-t border-border pt-6 text-[18px]" },
  { Tag: "h3", className: "mt-6 text-base" },
  { Tag: "h4", className: "mt-5 text-[15px] text-accent" },
  { Tag: "h5", className: "mt-4 text-sm" },
] as const;

const INLINE = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|https?:\/\/\S+)/;

function renderInline(text: string): ReactNode[] {
  // split() with one capture group puts the matches at the odd indexes.
  return text.split(INLINE).map((part, index) => {
    if (index % 2 === 0) return <Fragment key={index}>{part}</Fragment>;
    if (part.startsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*")) return <em key={index}>{part.slice(1, -1)}</em>;
    if (part.startsWith("`")) return <code key={index}>{part.slice(1, -1)}</code>;
    return (
      <a key={index} href={part} target="_blank" rel="noopener noreferrer" className="break-words underline">
        {part}
      </a>
    );
  });
}

// Reads only the Markdown the guides use (headings, flat lists, bold,
// italic, code, bare URLs, $$formula$$). Tables, nested lists or [text](url)
// links would need a Markdown library.
function renderBlock(block: string, index: number): ReactNode {
  const heading = /^(#{1,5}) (.+)$/.exec(block);
  if (heading) {
    const { Tag, className } = HEADINGS[heading[1].length - 1];
    return <Tag key={index} className={`font-bold leading-tight ${className}`}>{heading[2]}</Tag>;
  }

  const formula = /^\$\$(\w+)\$\$$/.exec(block);
  if (formula) {
    return (
      <div
        key={index}
        className="mt-3 overflow-x-auto py-1 text-base"
        dangerouslySetInnerHTML={{ __html: guideFormulas[formula[1]] }}
      />
    );
  }

  const ordered = block.startsWith("1. ");
  if (ordered || block.startsWith("* ")) {
    const List = ordered ? "ol" : "ul";
    return (
      <List key={index} className={`mt-3 flex flex-col gap-1 pl-6 ${ordered ? "list-decimal" : "list-disc"}`}>
        {block.split("\n").map((item) => <li key={item}>{renderInline(item.replace(/^(\*|\d+\.) /, ""))}</li>)}
      </List>
    );
  }

  return <p key={index} className="mt-3">{renderInline(block)}</p>;
}

function GuideGithubCta() {
  const t = useT();
  return (
    <div className="mt-6 border-t border-border pt-6 text-sm">
      <p className="text-foreground-muted">{t("github_star_cta")}</p>
      <a
        href="https://github.com/Geophie/midna"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 font-medium text-foreground transition-colors hover:bg-background"
      >
        <IoLogoGithub size={18} aria-hidden="true" />
        {t("github_star_button")}
      </a>
    </div>
  );
}

export function HelpTab() {
  const lang = useAppStore((state) => state.lang);
  return (
    <Card className="text-sm leading-relaxed text-foreground">
      {(lang === "it" ? guideIt : guideEn).trim().split("\n\n").map(renderBlock)}
      <GuideGithubCta />
    </Card>
  );
}
