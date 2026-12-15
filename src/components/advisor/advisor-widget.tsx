"use client";

import { ArrowUp, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";

import { ADVISOR_NAME, advisorNotice, advisorSuggestions, advisorWelcome } from "@/content/advisor";
import { cn } from "@/lib/utils";
import {
  ADVISOR_MAX_HISTORY,
  ADVISOR_MAX_QUESTION_CHARS,
  type AdvisorLink,
  type AdvisorMode,
  type AdvisorResponse,
} from "@/modules/advisor/advisor-api";

import { useHeroActionsVisible } from "@/components/layout/use-hero-actions-visible";

import { ADVISOR_OPEN_EVENT, type AdvisorOpenDetail } from "./advisor-events";

type ChatMessage = { id: number; role: "user" | "assistant"; text: string; links?: AdvisorLink[] };

type ChatError = { message: string; retry: boolean };

const WELCOME: ChatMessage = { id: 0, role: "assistant", text: advisorWelcome };

const STATUS_TEXT: Record<"ai" | "fallback" | "offline" | "idle", string> = {
  idle: "Asistente virtual",
  ai: "En línea · con IA",
  fallback: "Modo básico",
  offline: "Sin conexión",
};

/**
 * Beauty Advisor (Fase 7, E-029): sello «EI» con la etiqueta «Elvorea IA», abajo a la izquierda (la reserva flotante va a la
 * derecha) que abre una conversación. El historial vive solo en memoria: al recargar se pierde y el
 * servidor no lo guarda. Accesible: diálogo no modal con nombre, registro de mensajes que se anuncia,
 * Escape para cerrar y foco de vuelta al botón.
 */
export function AdvisorWidget() {
  const [open, setOpen] = useState(false);
  const heroActionsVisible = useHeroActionsVisible();
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ChatError | null>(null);
  const [mode, setMode] = useState<AdvisorMode | null>(null);
  const [online, setOnline] = useState(true);
  const nextId = useRef(1);
  // Devolver el foco al botón tras cerrar (cuando ya vuelve a estar visible en móvil).
  const restoreFocus = useRef(false);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const panelId = useId();
  const noticeId = useId();

  const status = !online ? "offline" : (mode ?? "idle");

  const close = useCallback(() => {
    restoreFocus.current = true;
    setOpen(false);
  }, []);

  const send = useCallback(
    async (text: string, history: ChatMessage[]) => {
      const question = text.trim().slice(0, ADVISOR_MAX_QUESTION_CHARS);
      if (!question || pending) return;
      const userMessage: ChatMessage = { id: nextId.current++, role: "user", text: question };
      const conversation = [...history, userMessage];
      setMessages(conversation);
      setInput("");
      setError(null);
      setPending(true);
      try {
        const response = await fetch("/api/advisor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            // El saludo es local: no se envía. Solo los mensajes recientes.
            messages: conversation
              .filter((message) => message.id !== WELCOME.id)
              .slice(-ADVISOR_MAX_HISTORY)
              .map(({ role, text: body }) => ({ role, text: body })),
          }),
        });
        const data = (await response.json()) as AdvisorResponse;
        if (data.status === "success") {
          setMode(data.mode);
          setMessages((current) => [
            ...current,
            { id: nextId.current++, role: "assistant", text: data.reply, links: data.links },
          ]);
        } else if (data.status === "rateLimited") {
          const minutes = Math.max(1, Math.ceil((data.retryAfter ?? 60) / 60));
          setError({
            message: `Has hecho muchas preguntas seguidas. Vuelve a intentarlo en ${minutes} ${minutes === 1 ? "minuto" : "minutos"}.`,
            retry: false,
          });
        } else {
          setError({
            message: "No he podido responder a ese mensaje. Prueba a escribirlo de otra forma.",
            retry: false,
          });
        }
      } catch {
        setError({
          message: "No hay conexión con el asistente. Comprueba tu conexión e inténtalo de nuevo.",
          retry: true,
        });
        // Se devuelve la pregunta al campo para no perderla.
        setMessages(history);
        setInput(question);
      } finally {
        setPending(false);
        // Las sugerencias desaparecen al usarlas: el foco vuelve al campo de texto.
        inputRef.current?.focus({ preventScroll: true });
      }
    },
    [pending],
  );

  // Abrir (y preguntar) desde otras partes de la web.
  useEffect(() => {
    function onOpen(event: Event) {
      const { question } = (event as CustomEvent<AdvisorOpenDetail>).detail ?? {};
      setOpen(true);
      if (question) void send(question, messages);
    }
    window.addEventListener(ADVISOR_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(ADVISOR_OPEN_EVENT, onOpen);
  }, [messages, send]);

  // Estado de conexión del navegador.
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  // Al abrir, foco en el campo de texto; al cerrar, de vuelta al botón.
  useEffect(() => {
    if (open) {
      inputRef.current?.focus({ preventScroll: true });
    } else if (restoreFocus.current) {
      restoreFocus.current = false;
      launcherRef.current?.focus();
    }
  }, [open]);

  // Cada mensaje nuevo (o el indicador de escritura) se ve sin desplazar a mano.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, pending, error]);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void send(input, messages);
  }

  const showSuggestions = messages.length === 1 && !pending;

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => (open ? close() : setOpen(true))}
        className={cn(
          "advisor-launcher group fixed bottom-3 left-3 z-40 flex flex-col items-center gap-1.5 rounded-full transition-[opacity,visibility] duration-300 sm:bottom-5 sm:left-5",
          open && "max-sm:hidden",
          // En móvil, oculto mientras se ven los botones del hero, para no taparlos (E-031).
          heroActionsVisible && !open && "max-sm:invisible max-sm:opacity-0",
        )}
      >
        {/* Sello «EI»: mismo lenguaje que el sello del hero (disco crema, aro fino y monograma en oro). */}
        <span
          aria-hidden="true"
          className="advisor-disc border-champagne/80 bg-cream relative flex size-16 items-center justify-center rounded-full border shadow-[0_14px_34px_-14px_rgb(25_24_23/0.55)] transition-[scale,border-color] duration-300 group-hover:scale-105 group-hover:border-[#c9a24f]"
        >
          <span className="border-champagne/60 absolute inset-[11%] rounded-full border" />
          {open ? (
            <X className="text-bronze relative size-6" strokeWidth={1.6} />
          ) : (
            <span className="font-display wordmark-gold relative pr-[0.06em] text-[1.625rem] leading-none font-medium italic">
              EI
            </span>
          )}
        </span>
        <span
          aria-hidden="true"
          className="border-champagne/70 bg-cream/95 text-ink group-hover:bg-champagne group-focus-visible:bg-champagne rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-medium tracking-[0.04em] whitespace-nowrap shadow-[0_6px_16px_-10px_rgb(25_24_23/0.5)] transition-colors duration-300"
        >
          Elvorea IA
        </span>
        <span className="sr-only">
          {open ? `Cerrar el ${ADVISOR_NAME}` : `Abrir el ${ADVISOR_NAME}`}
        </span>
      </button>

      {open ? (
        <section
          id={panelId}
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          onKeyDown={(event) => {
            if (event.key === "Escape") close();
          }}
          className="advisor-panel border-sand bg-cream fixed inset-x-2 bottom-2 z-50 flex h-[min(38rem,calc(100dvh-1rem))] flex-col overflow-hidden rounded-2xl border shadow-[0_24px_70px_-24px_rgba(25,24,23,0.55)] sm:inset-x-auto sm:bottom-32 sm:left-5 sm:h-[min(38rem,calc(100dvh-10rem))] sm:w-[25rem]"
        >
          <header className="bg-ink text-cream theme-dark flex items-center gap-3 px-5 py-4">
            <span
              aria-hidden="true"
              className="border-champagne/60 font-display wordmark-gold flex size-10 shrink-0 items-center justify-center rounded-full border text-[1.125rem] italic"
            >
              EI
            </span>
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="font-display text-[1.25rem] leading-tight">
                {ADVISOR_NAME}
              </h2>
              <p className="text-cream/75 flex items-center gap-2 text-[0.8125rem]">
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2 rounded-full",
                    status === "ai" && "bg-champagne advisor-pulse",
                    status === "fallback" && "bg-sand",
                    status === "offline" && "bg-error",
                    status === "idle" && "bg-champagne",
                  )}
                />
                <span aria-live="polite">{STATUS_TEXT[status]}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={close}
              className="gold-pill hover:text-ink inline-flex size-10 items-center justify-center"
            >
              <X aria-hidden="true" className="size-5" strokeWidth={1.6} />
              <span className="sr-only">Cerrar</span>
            </button>
          </header>

          <div
            ref={logRef}
            role="log"
            aria-live="polite"
            aria-label="Conversación"
            className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-5"
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "advisor-message flex flex-col",
                  message.role === "user" ? "items-end" : "items-start",
                )}
              >
                <p className="sr-only">{message.role === "user" ? "Tú:" : `${ADVISOR_NAME}:`}</p>
                <p
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-2.5 text-[0.9375rem] leading-relaxed whitespace-pre-line",
                    message.role === "user"
                      ? "bg-ink text-cream rounded-br-sm"
                      : "bg-cream-deep text-ink rounded-bl-sm",
                  )}
                >
                  {message.text}
                </p>
                {message.links && message.links.length > 0 ? (
                  <ul className="mt-2 flex max-w-[85%] flex-wrap gap-2">
                    {message.links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          onClick={() => setOpen(false)}
                          className="gold-pill border-bronze/50 text-bronze hover:text-ink inline-flex min-h-9 items-center border px-3.5 text-sm font-medium hover:border-transparent"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}

            {pending ? (
              <div className="flex items-start">
                <p className="bg-cream-deep inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm px-4 py-3.5">
                  <span className="advisor-dot bg-ink-soft size-1.5 rounded-full" />
                  <span className="advisor-dot bg-ink-soft size-1.5 rounded-full [animation-delay:0.15s]" />
                  <span className="advisor-dot bg-ink-soft size-1.5 rounded-full [animation-delay:0.3s]" />
                  <span className="sr-only">El asistente está escribiendo…</span>
                </p>
              </div>
            ) : null}

            {error ? (
              <div
                role="alert"
                className="border-error/40 text-error rounded-xl border bg-white/60 px-4 py-3 text-sm"
              >
                <p>{error.message}</p>
                {error.retry ? (
                  <button
                    type="button"
                    onClick={() => void send(input, messages)}
                    className="gold-pill text-pill hover:text-ink mt-2 inline-flex items-center gap-1.5 font-medium"
                  >
                    <RotateCcw aria-hidden="true" className="size-3.5" />
                    Reintentar
                  </button>
                ) : null}
              </div>
            ) : null}

            {showSuggestions ? (
              <ul aria-label="Preguntas sugeridas" className="flex flex-wrap gap-2 pt-1">
                {advisorSuggestions.map((suggestion) => (
                  <li key={suggestion}>
                    <button
                      type="button"
                      onClick={() => void send(suggestion, messages)}
                      className="gold-pill border-sand hover:text-ink rounded-full border px-3.5 py-2 text-left text-sm hover:border-transparent"
                    >
                      {suggestion}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <form onSubmit={onSubmit} className="border-sand border-t px-4 pt-3 pb-3">
            <div className="flex items-end gap-2">
              <label htmlFor={`${panelId}-input`} className="sr-only">
                Escribe tu pregunta
              </label>
              <textarea
                id={`${panelId}-input`}
                ref={inputRef}
                rows={1}
                value={input}
                maxLength={ADVISOR_MAX_QUESTION_CHARS}
                aria-describedby={noticeId}
                placeholder="Escribe tu pregunta…"
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void send(input, messages);
                  }
                }}
                className="border-sand focus-visible:border-bronze max-h-32 min-h-11 flex-1 resize-none rounded-xl border bg-white px-3.5 py-2.5 text-[0.9375rem] outline-none"
              />
              <button
                type="submit"
                disabled={pending || input.trim().length === 0}
                className="gold-pill bg-ink text-cream hover:text-ink focus-visible:text-ink inline-flex size-11 shrink-0 items-center justify-center disabled:opacity-40"
              >
                <ArrowUp aria-hidden="true" className="size-5" strokeWidth={1.8} />
                <span className="sr-only">Enviar</span>
              </button>
            </div>
            <p id={noticeId} className="text-ink-soft mt-2 text-[0.75rem] leading-snug">
              {advisorNotice}
            </p>
          </form>
        </section>
      ) : null}
    </>
  );
}
