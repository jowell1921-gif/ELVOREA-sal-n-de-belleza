import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect } from "react";
import { describe, expect, it, vi } from "vitest";

import type { TurnstileProps } from "@/components/ui/turnstile";
import type { ContactResponseStatus } from "@/modules/contact/contact-api";

import { ContactForm } from "./contact-form";

/** Sustituto de Turnstile: entrega un token al montarse (o ninguno). */
function fakeCaptcha(token: string | null) {
  return function FakeCaptcha({ onToken }: TurnstileProps) {
    useEffect(() => {
      onToken(token);
    }, [onToken]);
    return null;
  };
}

function renderForm(status: ContactResponseStatus = "success", token: string | null = "tok") {
  const submit = vi.fn(async () => status);
  render(<ContactForm submit={submit} captcha={fakeCaptcha(token)} />);
  return { submit, user: userEvent.setup() };
}

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Nombre"), "Ana López");
  await user.type(screen.getByLabelText("Correo electrónico"), "ana@correo.es");
  await user.type(screen.getByLabelText("Mensaje"), "Quería información sobre el balayage.");
  await user.click(screen.getByRole("checkbox", { name: /política de privacidad/ }));
}

describe("ContactForm", () => {
  it("muestra los errores en español al enviar vacío y no envía nada", async () => {
    const { submit, user } = renderForm();
    await user.click(screen.getByRole("button", { name: "Enviar mensaje" }));

    expect(await screen.findByText(/Escribe tu nombre/)).toBeInTheDocument();
    expect(screen.getByText(/correo electrónico válido/)).toBeInTheDocument();
    expect(screen.getByText(/Debes aceptar la política de privacidad/)).toBeInTheDocument();
    expect(screen.getByLabelText("Nombre")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Nombre")).toHaveAttribute(
      "aria-describedby",
      "contacto-name-error",
    );
    expect(submit).not.toHaveBeenCalled();
  });

  it("envía los datos con el token anti-bots, confirma y vacía el formulario", async () => {
    const { submit, user } = renderForm("success");
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "Enviar mensaje" }));

    expect(await screen.findByText("Mensaje enviado.")).toBeInTheDocument();
    expect(submit).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Ana López", email: "ana@correo.es", privacy: true }),
      "tok",
    );
    expect(screen.getByLabelText("Nombre")).toHaveValue("");
  });

  it("si el servidor limita los envíos, lo explica y conserva lo escrito", async () => {
    const { user } = renderForm("rateLimited");
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "Enviar mensaje" }));

    expect(await screen.findByText(/varios mensajes seguidos/)).toBeInTheDocument();
    expect(screen.getByLabelText("Nombre")).toHaveValue("Ana López");
  });

  it("sin verificación anti-bots todavía, pide esperar y no envía", async () => {
    const { submit, user } = renderForm("success", null);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "Enviar mensaje" }));

    expect(await screen.findByText(/comprobando que no eres un robot/)).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
  });
});
