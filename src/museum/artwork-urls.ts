const artwork = import.meta.glob("../assets/artwork/*.webp", {
  eager: true,
  import: "default",
  query: "?url",
});

export function artworkUrl(file: string): string | undefined {
  const entry = Object.entries(artwork).find(([key]) => key.endsWith(`/${file}`));
  return typeof entry?.[1] === "string" ? entry[1] : undefined;
}
