import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  id: string;
  title: string;
  children?: ReactNode;
  className?: string;
};

/** Titular de sección (h2) con entradilla opcional. El `id` enlaza el título con su <section>. */
export function SectionHeading({ id, title, children, className }: SectionHeadingProps) {
  return (
    <div className={cn("reveal max-w-2xl", className)}>
      <h2 id={id} className="text-title">
        {title}
      </h2>
      {children ? <div className="text-lede mt-5 text-current/80">{children}</div> : null}
    </div>
  );
}
