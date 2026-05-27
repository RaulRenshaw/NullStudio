export function optimizeImageUrl(src: string, width = 1200, quality = 70): string {
  if (!src) return src;
  try {
    const url = new URL(src);

    // Supabase Storage transform endpoint
    if (url.hostname.endsWith(".supabase.co") && url.pathname.includes("/storage/v1/object/public/")) {
      const marker = "/storage/v1/object/public/";
      const idx = url.pathname.indexOf(marker);
      const suffix = url.pathname.slice(idx + marker.length);
      const [bucket, ...rest] = suffix.split("/");
      if (!bucket || rest.length === 0) return src;
      const objectPath = rest.join("/");
      const transformed = new URL(`${url.origin}/storage/v1/render/image/public/${bucket}/${objectPath}`);
      transformed.searchParams.set("width", String(width));
      transformed.searchParams.set("quality", String(quality));
      transformed.searchParams.set("format", "webp");
      return transformed.toString();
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

