const shots = import.meta.glob("../assets/screenshots/*.webp", {
  eager: true,
  import: "default",
  query: "?url",
});

export function screenshotUrl(file: string): string | undefined {
  const entry = Object.entries(shots).find(([key]) => key.endsWith(`/${file}`));
  return typeof entry?.[1] === "string" ? entry[1] : undefined;
}
