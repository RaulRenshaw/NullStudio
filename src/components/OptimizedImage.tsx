/**
 * OptimizedImage — Componente de imagem com:
 * - loading="lazy" e decoding="async" por padrão
 * - Skeleton loading enquanto carrega
 * - Blur placeholder → transição suave ao carregar
 * - fetchpriority="high" para imagens above-the-fold (LCP)
 * - Fallback em caso de erro
 */
import React, { useState, useCallback, memo } from "react";
import { optimizeImageUrl } from "../lib/image";

interface OptimizedImageProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean; // true = above-the-fold (hero), false = lazy
  width?: number;
  height?: number;
  objectFit?: "cover" | "contain" | "fill";
  onClick?: () => void;
  style?: React.CSSProperties;
  skeletonClassName?: string;
  sizes?: string;
}

export const OptimizedImage: React.FC<OptimizedImageProps> = memo(({
  src,
  alt,
  className = "",
  priority = false,
  width,
  height,
  objectFit = "cover",
  onClick,
  style,
  skeletonClassName = "",
  sizes,
}) => {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const optimizedSrc = optimizeImageUrl(src, priority ? 1400 : 900, priority ? 72 : 68);

  const handleLoad = useCallback(() => {
    setLoaded(true);
  }, []);

  const handleError = useCallback(() => {
    setError(true);
    setLoaded(true);
  }, []);

  return (
    <div
      className={`relative overflow-hidden ${skeletonClassName}`}
      style={width && height ? { width, height } : undefined}
    >
      {/* Skeleton enquanto carrega */}
      {!loaded && (
        <div
          className="absolute inset-0 skeleton"
          aria-hidden="true"
        />
      )}

      {error ? (
        /* Fallback para imagens quebradas */
        <div
          className="absolute inset-0 flex items-center justify-center bg-surface-container text-outline text-xs font-mono"
          aria-label={`Imagem indisponível: ${alt}`}
        >
          <span>⚠</span>
        </div>
      ) : (
        <picture>
          <source srcSet={optimizedSrc} type="image/webp" />
          <img
            src={optimizedSrc}
            alt={alt}
            width={width}
            height={height}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            fetchPriority={priority ? "high" : "low"}
            sizes={sizes}
            onLoad={handleLoad}
            onError={handleError}
            onClick={onClick}
            className={`
              transition-opacity duration-300
              ${loaded ? "opacity-100" : "opacity-0"}
              ${objectFit === "cover" ? "object-cover" : objectFit === "contain" ? "object-contain" : "object-fill"}
              ${className}
            `}
            style={style}
          />
        </picture>
      )}
    </div>
  );
});

OptimizedImage.displayName = "OptimizedImage";
