export function optimizeImageUrl(src: string, width = 1200, quality = 70): string {
  if (!src) return src;
  try {
    const url = new URL(src);

    if (url.hostname.endsWith(".supabase.co") && url.pathname.includes("/storage/v1/object/public/")) {
      const segments = url.pathname.split("/").filter(Boolean);
      const fileName = segments[segments.length - 1] || "";
      const versionHint = fileName.split("-")[0];
      const numericVersion = Number(versionHint);
      if (!url.searchParams.has("t")) {
        url.searchParams.set("t", Number.isFinite(numericVersion) ? String(numericVersion) : String(Date.now()));
      }
      return url.toString();
    }

    // Unsplash supports dynamic optimization params
    if (url.hostname.includes("images.unsplash.com")) {
      url.searchParams.set("auto", "format");
      url.searchParams.set("fit", "max");
      url.searchParams.set("w", String(width));
      url.searchParams.set("q", String(quality));
      return url.toString();
    }

    // Googleusercontent images often accept width directives.
    if (url.hostname.includes("googleusercontent.com")) {
      if (!url.searchParams.has("w")) url.searchParams.set("w", String(width));
      return url.toString();
    }

    return src;
  } catch {
    return src;
  }
}
