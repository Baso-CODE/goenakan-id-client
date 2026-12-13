export function formatAttributeLabel(value: unknown): string {
  if (typeof value !== "string") return "";

  const parts = value.split("|");

  const metadataIndex = parts.findIndex((part, index) => {
    if (index === 0) return false;

    const segment = part.trim();

    return (
      /^https?:\/\//i.test(segment) ||
      /^#[0-9a-f]{3,8}$/i.test(segment) ||
      /^(rgb|rgba|cmyk|hsl|hsla)\(/i.test(segment)
    );
  });

  if (metadataIndex !== -1) {
    return parts.slice(0, metadataIndex).join("|").trim();
  }

  return value.trim();
}
