import { z } from "zod";

import { professionalSchema } from "./schemas";

/** Equipo FICTICIO de la demo (E-002). Las fotografías se generarán con IA (IMAGE_ASSETS.md). */
export const professionals = z.array(professionalSchema).parse([
  {
    slug: "lucia-ferrer",
    name: "Lucía Ferrer",
    specialty: "Color y corte",
    bio: "Trabaja el color a partir del tono natural de cada persona: mechas, balayage y correcciones que crecen bien.",
    yearsOfExperience: 12,
    imageKey: "team.lucia-ferrer",
  },
  {
    slug: "marco-alonso",
    name: "Marco Alonso",
    specialty: "Barbería y corte masculino",
    bio: "Degradados limpios, arreglo de barba a navaja y cortes que se peinan solos en casa.",
    yearsOfExperience: 9,
    imageKey: "team.marco-alonso",
  },
  {
    slug: "dani-ruiz",
    name: "Dani Ruiz",
    specialty: "Corte unisex y cuidado capilar",
    bio: "Cortes sin género asignado y tratamientos para recuperar el cabello castigado por el calor o el color.",
    yearsOfExperience: 7,
    imageKey: "team.dani-ruiz",
  },
  {
    slug: "ines-navarro",
    name: "Inés Navarro",
    specialty: "Estética facial y maquillaje",
    bio: "Limpiezas faciales, cejas y maquillaje para eventos, con productos elegidos según tu piel.",
    yearsOfExperience: 10,
    imageKey: "team.ines-navarro",
  },
  {
    slug: "sara-molina",
    name: "Sara Molina",
    specialty: "Manicura y pedicura",
    bio: "Manicura semipermanente, uñas naturales cuidadas y pedicura completa sin prisas.",
    yearsOfExperience: 6,
    imageKey: "team.sara-molina",
  },
]);
