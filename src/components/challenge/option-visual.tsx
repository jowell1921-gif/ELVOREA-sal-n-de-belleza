import { ImageView } from "@/components/media/image-view";
import { cn } from "@/lib/utils";
import type { ChallengeOptionVisualView } from "@/modules/challenge/challenge-view";

type OptionVisualProps = {
  visual: ChallengeOptionVisualView;
  sizes: string;
  className?: string;
};

/**
 * Visual de una respuesta, dentro de un espejo en arco: la foto o una muestra de colores en franjas.
 * Es decorativo: el texto de la respuesta ya da el nombre accesible al botón.
 */
export function OptionVisual({ visual, sizes, className }: OptionVisualProps) {
  if (visual.kind === "swatch") {
    return (
      <div
        aria-hidden="true"
        className={cn("arch border-sand flex aspect-[4/5] border", className)}
      >
        {visual.colors.map((color) => (
          <span key={color} className="h-full flex-1" style={{ backgroundColor: color }} />
        ))}
      </div>
    );
  }
  return (
    <ImageView
      image={{ ...visual.image, alt: "" }}
      sizes={sizes}
      className={cn("arch", className)}
      imageClassName="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
    />
  );
}
