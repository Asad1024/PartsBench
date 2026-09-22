type ProductImageProps = {
  src: string;
  alt: string;
  className?: string;
  size?: "sm" | "md" | "lg";
};

const sizes = {
  sm: "h-16 w-24",
  md: "h-20 w-28",
  lg: "h-52 w-full max-w-[280px]",
};

export function ProductImage({ src, alt, className = "", size = "md" }: ProductImageProps) {
  return (
    // Regular img: local SVG/JPG/PNG all render. next/image was collapsing placeholders.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={`${sizes[size]} rounded-lg border border-line bg-white object-contain p-1 ${className}`}
    />
  );
}