import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it } from "vitest";

import { getGalleryCategories, getGalleryEntries } from "@/modules/gallery/gallery-repository";

import { GalleryBrowser } from "./gallery-browser";

// jsdom no implementa <dialog>.showModal()/close(): se simulan con el atributo `open`.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

const entries = getGalleryEntries();

describe("GalleryBrowser", () => {
  it("filtra por categoría y anuncia el número de imágenes", async () => {
    const user = userEvent.setup();
    render(<GalleryBrowser entries={entries} categories={getGalleryCategories()} />);

    expect(screen.getAllByRole("button", { name: /^Ampliar/ })).toHaveLength(entries.length);

    await user.click(screen.getByRole("button", { name: "Cortes" }));
    const cuts = entries.filter((entry) => entry.category === "cortes");
    expect(cuts.length).toBeGreaterThan(1);
    expect(screen.getAllByRole("button", { name: /^Ampliar/ })).toHaveLength(cuts.length);
    expect(screen.getByRole("button", { name: "Cortes" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(`${cuts.length} imágenes de cortes`)).toBeInTheDocument();
  });

  it("abre la vista ampliada y pasa a la siguiente imagen", async () => {
    const user = userEvent.setup();
    render(<GalleryBrowser entries={entries} categories={getGalleryCategories()} />);

    await user.click(screen.getAllByRole("button", { name: /^Ampliar/ })[0]!);
    const dialog = screen.getByRole("dialog", { name: "Imagen ampliada" });
    expect(within(dialog).getByText(entries[0]!.caption)).toBeInTheDocument();
    expect(within(dialog).getByText(`1 de ${entries.length}`)).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Imagen siguiente" }));
    expect(within(dialog).getByText(entries[1]!.caption)).toBeInTheDocument();
  });
});
