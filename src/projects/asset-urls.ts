const thumbs = import.meta.glob("../assets/thumbs/*.webp", {
  eager: true,
  import: "default",
  query: "?url",
});

function match(map: Record<string, unknown>, file: string): string | undefined {
  const entry = Object.entries(map).find(([key]) => key.endsWith(`/${file}`));
  return typeof entry?.[1] === "string" ? entry[1] : undefined;
}

export function thumbUrl(file: string): string | undefined {
  return match(thumbs, file);
}
