import type { Citation } from "../shared";

export function verifyCitations(
  text: string,
  sources: Pick<Citation, "id">[],
): void {
  // Code samples and Markdown link labels are not policy citations.
  const prose = text.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]+`/g, "");
  const cited = [...prose.matchAll(/\[([^\]\n]+)\](?!\()/g)]
    .flatMap((match) => match[1].split(",").map((id) => id.trim()))
    .filter(Boolean);
  const allowed = new Set(sources.map((source) => source.id));
  if (
    cited.some((id) => !allowed.has(id)) ||
    (sources.length > 0 && cited.length === 0)
  )
    throw new Error("The generated answer did not pass citation verification.");
}
