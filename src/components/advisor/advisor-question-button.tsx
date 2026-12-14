"use client";

import type { ReactNode } from "react";

import { openAdvisor } from "./advisor-events";

/** Botón que abre el Beauty Advisor y, si se indica, le envía una pregunta (Home). */
export function AdvisorQuestionButton({
  question,
  className,
  children,
}: {
  question?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button type="button" onClick={() => openAdvisor({ question })} className={className}>
      {children}
    </button>
  );
}
