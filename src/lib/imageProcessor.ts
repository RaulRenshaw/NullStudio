/**
 * imageProcessor.ts — Pipeline de processamento de imagens no lado cliente
 *
 * Funcionalidades:
 * - Converter imagens para WebP
 * - Comprimir (qualidade 75–85%)
 * - Remover metadados EXIF
 * - Redimensionar por tipo (produto, thumbnail, categoria, banner)
 * - Gerar múltiplas versões (original, medium, thumb)
 */

export type ImageType = "product" | "thumbnail" | "category" | "banner";

export interface ImageDimensions {
  width: number;
  height: number;
}

export interface ProcessedImages {
  original: Blob; // tamanho original do tipo
  medium: Blob;   // 600x600 ou proporcional
  thumb: Blob;    // 200x200 ou proporcional
  originalName: string;
}

// Dimensões por tipo conforme spec
const DIMENSIONS: Record<ImageType, ImageDimensions> = {
  product: { width: 1200, height: 1200 },
  thumbnail: { width: 400, height: 400 },
  category: { width: 800, height: 800 },
  banner: { width: 1920, height: 1080 },
};

const MEDIUM_SIZE = 600;
const THUMB_SIZE = 200;
const QUALITY = 0.80; // 80% — dentro do range 75–85%

/**
 * Redimensiona e converte uma imagem para WebP usando Canvas
 * Remove metadados EXIF automaticamente (canvas não preserva EXIF)
 */
async function resizeAndConvert(
  source: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
  quality: number = QUALITY,
  fit: "cover" | "contain" = "cover"
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d")!;

  // Fundo preto para imagens com transparência (evita artefatos)
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, targetWidth, targetHeight);

  const srcAspect = source.naturalWidth / source.naturalHeight;
  const dstAspect = targetWidth / targetHeight;

  let sx = 0, sy = 0, sw = source.naturalWidth, sh = source.naturalHeight;

  if (fit === "cover") {
    // Crop para cobrir o destino mantendo proporção
    if (srcAspect > dstAspect) {
      sw = source.naturalHeight * dstAspect;
      sx = (source.naturalWidth - sw) / 2;
    } else {
      sh = source.naturalWidth / dstAspect;
      sy = (source.naturalHeight - sh) / 2;
    }
  }

  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Canvas toBlob retornou null"));
      },
      "image/webp",
      quality
    );
  });
}

/**
 * Carrega um File/Blob como HTMLImageElement
 */
function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Falha ao carregar imagem")); };
    img.src = url;
  });
}

/**
 * Pipeline completo: recebe um File, retorna 3 versões WebP otimizadas
 */
export async function processImage(
  file: File,
  type: ImageType = "product"
): Promise<ProcessedImages> {
  const img = await loadImage(file);
  const dims = DIMENSIONS[type];
  const baseName = file.name.replace(/\.[^.]+$/, "");

  // Versão "original" — dimensões máximas do tipo
  const original = await resizeAndConvert(img, dims.width, dims.height, QUALITY);

  // Versão "medium" — metade do original ou 600px
  const medW = Math.min(dims.width, MEDIUM_SIZE);
  const medH = type === "banner" ? Math.round(medW * (dims.height / dims.width)) : medW;
  const medium = await resizeAndConvert(img, medW, medH, QUALITY);

  // Versão "thumb" — 200x200
  const thumb = await resizeAndConvert(img, THUMB_SIZE, THUMB_SIZE, 0.75);

  return { original, medium, thumb, originalName: baseName };
}

/**
 * Helper: converte Blob para File com nome WebP
 */
export function blobToFile(blob: Blob, name: string): File {
  return new File([blob], `${name}.webp`, { type: "image/webp" });
}

/**
 * Formata o tamanho de um Blob em KB/MB legível
 */
export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Calcula a economia de compressão
 */
export function compressionStats(original: number, compressed: number): string {
  const pct = ((original - compressed) / original * 100).toFixed(1);
  return `${formatSize(original)} → ${formatSize(compressed)} (−${pct}%)`;
}
