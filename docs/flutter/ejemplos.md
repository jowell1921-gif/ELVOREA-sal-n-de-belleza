# Ejemplos reales de la API v1

> Generado por la prueba de consumidor (`WRITE_API_EXAMPLES=1 npx playwright test api-v1 --project=desktop`)
> con respuestas reales del servidor de pruebas. Tokens, correos e identificadores están enmascarados.
> Las respuestas largas se recortan; el esquema completo está en `docs/api/openapi.json`.

## getSalon → 200

```http
GET /api/v1/salon
```

Respuesta:

```json
{
  "name": "ELVOREA",
  "isDemo": true,
  "demoNotice": "ELVOREA no es un salón real: precios, equipo, opiniones y datos de contacto son ficticios.",
  "timezone": "Europe/Madrid",
  "address": {
    "street": "Calle del Ejemplo, 12",
    "postalCode": "28000",
    "city": "Madrid",
    "region": "Comunidad de Madrid",
    "country": "España"
  },
  "geo": {
    "latitude": 40.4168,
    "longitude": -3.7038
  },
  "contact": {
    "phone": "+34 900 000 000",
    "whatsapp": "+34 600 000 000",
    "email": "hola@elvorea.example"
  },
  "openingHours": [
    {
      "weekday": 1,
      "ranges": []
    },
    {
      "weekday": 2,
      "ranges": [
        {
          "opens": "10:00",
          "closes": "20:00"
        }
      ]
    },
    {
      "weekday": 3,
      "ranges": [
        {
          "opens": "10:00",
          "closes": "20:00"
        }
      ]
    },
    {
      "weekday": 4,
      "ranges": [
        {
          "opens": "10:00",
          "closes": "21:00"
        }
      ]
    },
    {
      "weekday": 5,
      "ranges": [
        {
          "opens": "10:00",
          "closes": "21:00"
        }
  …
```

## listServices → 200

```http
GET /api/v1/services
```

Respuesta:

```json
{
  "categories": [
    {
      "slug": "peluqueria-femenina",
      "name": "Peluquería femenina",
      "description": "Cortes, peinados y recogidos adaptados a tu tipo de cabello y a tu rutina.",
      "image": null,
      "services": [
        {
          "slug": "corte-y-peinado",
          "name": "Corte y peinado",
          "description": "Consulta, lavado, corte y peinado final.",
          "durationMinutes": 60,
          "priceCents": 3800,
          "priceFrom": true,
          "featured": true,
          "professionalSlugs": [
            "lucia-ferrer",
            "dani-ruiz"
          ]
        },
        {
          "slug": "peinado-de-evento",
          "name": "Peinado de evento",
          "description": "Ondas, recogidos o semirrecogidos para bodas y celebraciones.",
          "durationMinutes": 75,
          "priceCents": 5500,
          "priceFrom": true,
          "featured": false,
          "professionalSlugs": [
            "lucia-ferrer"
          ]
        }
      ]
    },
    {
      "slug": "peluqueria-masculina",
      "name": "Peluquería masculina",
      "description": "Cortes clásicos y actuales, con lavado y acabado incluidos.",
      "image": null,
      "services": [
        {
          "slug": "corte-masculino",
          "name": "Corte masculino",
          "description": "Corte a tijera o máquina, lavado y acabado.",
          "durationMinutes": 40,
          "priceCents": 2200,
          "priceFrom": false,
          "featured": true,
          "professionalSlugs": [
            "marco-alonso",
            "dani-ruiz"
          ]
        },
        {
          "slug": "corte-infantil",
          "name": "Corte infantil",
          "description": "Para menores de 12 años, con calma y sin prisas.",
          "durationMinutes": 30,
          "priceCents": 1600,
  …
```

## listProfessionals → 200

```http
GET /api/v1/professionals
```

Respuesta:

```json
{
  "professionals": [
    {
      "slug": "lucia-ferrer",
      "name": "Lucía Ferrer",
      "specialty": "Color y corte",
      "bio": "Trabaja el color a partir del tono natural de cada persona: mechas, balayage y correcciones que crecen bien.",
      "yearsOfExperience": 12,
      "serviceSlugs": [
        "corte-y-peinado",
        "peinado-de-evento",
        "tinte-raiz",
        "balayage",
        "ritual-hidratacion"
      ],
      "image": null
    },
    {
      "slug": "marco-alonso",
      "name": "Marco Alonso",
      "specialty": "Barbería y corte masculino",
      "bio": "Degradados limpios, arreglo de barba a navaja y cortes que se peinan solos en casa.",
      "yearsOfExperience": 9,
      "serviceSlugs": [
        "corte-masculino",
        "corte-infantil",
        "arreglo-de-barba",
        "afeitado-clasico"
      ],
      "image": null
    },
    {
      "slug": "dani-ruiz",
      "name": "Dani Ruiz",
      "specialty": "Corte unisex y cuidado capilar",
      "bio": "Cortes sin género asignado y tratamientos para recuperar el cabello castigado por el calor o el color.",
      "yearsOfExperience": 7,
      "serviceSlugs": [
        "corte-y-peinado",
        "corte-masculino",
        "corte-infantil",
        "ritual-hidratacion",
        "reconstruccion-capilar"
      ],
      "image": null
    },
    {
      "slug": "ines-navarro",
      "name": "Inés Navarro",
      "specialty": "Estética facial y maquillaje",
      "bio": "Limpiezas faciales, cejas y maquillaje para eventos, con productos elegidos según tu piel.",
      "yearsOfExperience": 10,
      "serviceSlugs": [
        "limpieza-facial",
        "diseno-de-cejas",
        "maquillaje-de-evento",
        "lifting-de-pestanas"
      ],
      "image": null
    },
  …
```

## getGallery → 200

```http
GET /api/v1/gallery
```

Respuesta:

```json
{
  "categories": [
    {
      "slug": "peinados",
      "label": "Peinados"
    },
    {
      "slug": "cortes",
      "label": "Cortes"
    },
    {
      "slug": "coloraciones",
      "label": "Coloraciones"
    },
    {
      "slug": "tratamientos",
      "label": "Tratamientos"
    }
  ],
  "items": [
    {
      "id": "gallery.01",
      "category": "coloraciones",
      "caption": "Mechas rubias sobre melena al hombro",
      "image": {
        "url": "http://localhost:3200/images/gallery/gallery-01.webp",
        "width": 1200,
        "height": 1500,
        "alt": "Melena a la altura del hombro con mechas rubias, vista de espaldas"
      }
    },
    {
      "id": "gallery.02",
      "category": "cortes",
      "caption": "Degradado bajo con barba perfilada",
      "image": {
        "url": "http://localhost:3200/images/gallery/gallery-02.webp",
        "width": 1200,
        "height": 1200,
        "alt": "Degradado masculino con barba perfilada"
      }
    },
    {
      "id": "gallery.03",
      "category": "peinados",
      "caption": "Melena larga con ondas y mucho brillo",
      "image": {
        "url": "http://localhost:3200/images/gallery/gallery-melena-ondas.webp",
        "width": 1200,
        "height": 1500,
        "alt": "Clienta de perfil con melena larga, oscura y ondulada, sentada en el salón"
      }
    },
    {
      "id": "gallery.04",
      "category": "tratamientos",
      "caption": "Lavado con masaje capilar",
      "image": {
        "url": "http://localhost:3200/images/gallery/gallery-04.webp",
        "width": 1800,
  …
```

## getClubProgram → 200

```http
GET /api/v1/club
```

Respuesta:

```json
{
  "active": true,
  "windowMonths": 12,
  "tiers": [
    {
      "code": "ESSENTIAL",
      "name": "Essential",
      "description": "Desde tu primera visita. Novedades del salón, promociones para miembros y un detalle en tu cumpleaños.",
      "minVisits": 1,
      "benefits": []
    },
    {
      "code": "PREMIUM",
      "name": "Premium",
      "description": "Al alcanzar las visitas necesarias. Acceso anticipado a promociones y ventajas en tratamientos seleccionados.",
      "minVisits": 4,
      "benefits": []
    },
    {
      "code": "VIP",
      "name": "VIP",
      "description": "Para quien vuelve con constancia. Atención preferente, experiencias exclusivas e invitaciones a eventos del salón.",
      "minVisits": 8,
      "benefits": []
    }
  ]
}
```

## getMe → 401

```http
GET /api/v1/me
```

Respuesta:

```json
{
  "error": {
    "code": "UNAUTHENTICATED",
    "message": "Falta el token de sesión.",
    "requestId": "<request-id>"
  }
}
```

## requestLoginCode → 202

```http
POST /api/v1/auth/code
```

```json
{
  "email": "lucia@correo.es"
}
```

Respuesta:

```json
{
  "sent": true,
  "expiresInMinutes": 10
}
```

## requestLoginCode → 429

```http
POST /api/v1/auth/code
```

```json
{
  "email": "lucia@correo.es"
}
```

Respuesta:

```json
{
  "error": {
    "code": "RATE_LIMITED",
    "message": "Demasiadas peticiones seguidas.",
    "requestId": "<request-id>"
  }
}
```

## verifyLoginCode → 422

```http
POST /api/v1/auth/verify
```

```json
{
  "email": "lucia@correo.es",
  "code": "123456"
}
```

Respuesta:

```json
{
  "error": {
    "code": "WRONG_CODE",
    "message": "El código no es correcto.",
    "requestId": "<request-id>"
  }
}
```

## verifyLoginCode → 200

```http
POST /api/v1/auth/verify
```

```json
{
  "email": "lucia@correo.es",
  "code": "123456"
}
```

Respuesta:

```json
{
  "token": "<token>",
  "expiresAt": "2027-01-06T18:57:24.561Z",
  "email": "lucia@correo.es"
}
```

## getMe → 200

```http
GET /api/v1/me
Authorization: Bearer <token>
```

Respuesta:

```json
{
  "email": "lucia@correo.es",
  "profile": null,
  "upcoming": [],
  "history": [],
  "cancellationHours": 24,
  "club": null
}
```

## joinClub → 409

```http
POST /api/v1/me/club
Authorization: Bearer <token>
```

```json
{
  "acceptTerms": true
}
```

Respuesta:

```json
{
  "error": {
    "code": "NO_CUSTOMER_PROFILE",
    "message": "Este correo todavía no tiene ninguna reserva.",
    "requestId": "<request-id>"
  }
}
```

## getAvailability → 422

```http
GET /api/v1/availability?service=corte-y-peinado&from=ayer&days=7
```

Respuesta:

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Hay campos no válidos.",
    "details": {
      "issues": [
        {
          "path": "from",
          "message": "Fecha no válida"
        }
      ]
    },
    "requestId": "<request-id>"
  }
}
```

## getAvailability → 200

```http
GET /api/v1/availability?service=corte-y-peinado&from=2026-12-27&days=14
```

Respuesta:

```json
{
  "window": {
    "first": "2026-12-07",
    "last": "2027-02-05"
  },
  "days": {
    "2026-12-27": [],
    "2026-12-28": [],
    "2026-12-29": [
      "10:00",
      "10:15",
      "10:30",
      "10:45",
      "11:00",
      "11:15",
      "11:30",
      "11:45",
      "12:00",
      "12:15",
      "12:30",
      "12:45",
      "13:00",
      "13:15",
      "13:30",
      "13:45",
      "14:00",
      "14:15",
      "14:30",
      "14:45",
      "15:00",
      "15:15",
      "15:30",
      "15:45",
      "16:00",
      "16:15",
      "16:30",
      "16:45",
      "17:00",
      "17:15",
      "17:30",
      "17:45",
      "18:00",
      "18:15",
      "18:30",
      "18:45",
      "19:00"
    ],
    "2026-12-30": [
      "10:00",
      "10:15",
      "10:30",
      "10:45",
      "11:00",
      "11:15",
      "11:30",
      "11:45",
      "12:00",
      "12:15",
      "12:30",
      "12:45",
  …
```

## createBooking → 400

```http
POST /api/v1/bookings
Authorization: Bearer <token>
```

```json
{
  "firstName": "Lucía",
  "lastName": "Martín",
  "phone": "600111222",
  "privacy": true,
  "serviceSlug": "corte-y-peinado",
  "professionalSlug": null,
  "date": "2027-01-09",
  "time": "14:00"
}
```

Respuesta:

```json
{
  "error": {
    "code": "IDEMPOTENCY_KEY_REQUIRED",
    "message": "Falta la cabecera Idempotency-Key (UUID).",
    "requestId": "<request-id>"
  }
}
```

## createBooking → 201

```http
POST /api/v1/bookings
Authorization: Bearer <token>
```

```json
{
  "firstName": "Lucía",
  "lastName": "Martín",
  "phone": "600111222",
  "privacy": true,
  "serviceSlug": "corte-y-peinado",
  "professionalSlug": null,
  "date": "2027-01-09",
  "time": "14:00"
}
```

Respuesta:

```json
{
  "booking": {
    "reference": "62179BE5",
    "serviceName": "Corte y peinado",
    "professionalName": "Lucía Ferrer",
    "date": "2027-01-09",
    "time": "14:00",
    "durationMinutes": 60,
    "priceCents": 3800,
    "priceFrom": true
  }
}
```

## updateMe → 422

```http
PATCH /api/v1/me
Authorization: Bearer <token>
```

```json
{
  "firstName": "L",
  "lastName": "Martín",
  "phone": "600111222"
}
```

Respuesta:

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Hay campos no válidos.",
    "details": {
      "issues": [
        {
          "path": "firstName",
          "message": "Escribe tu nombre (al menos 2 caracteres)."
        }
      ]
    },
    "requestId": "<request-id>"
  }
}
```

## updateMe → 200

```http
PATCH /api/v1/me
Authorization: Bearer <token>
```

```json
{
  "firstName": "Lucía",
  "lastName": "Martín Gil",
  "phone": "600333444",
  "birthDate": "1994-05-12"
}
```

Respuesta:

```json
{
  "email": "lucia@correo.es",
  "profile": {
    "firstName": "Lucía",
    "lastName": "Martín Gil",
    "phone": "600333444",
    "birthDate": "1994-05-12"
  },
  "upcoming": [
    {
      "id": "<uuid>",
      "reference": "62179BE5",
      "status": "PENDING",
      "serviceName": "Corte y peinado",
      "professionalName": "Lucía Ferrer",
      "startsAt": "2027-01-09T13:00:00.000Z",
      "date": "2027-01-09",
      "time": "14:00",
      "durationMinutes": 60,
      "priceCents": 3800,
      "priceFrom": true,
      "cancellable": true
    }
  ],
  "history": [],
  "cancellationHours": 24,
  "club": {
    "programActive": true,
    "member": false,
    "joinedAt": null,
    "windowMonths": 12,
    "visitsInWindow": 0,
    "tier": null,
    "next": {
      "code": "ESSENTIAL",
      "name": "Essential",
      "remainingVisits": 1,
      "progress": 0
    },
    "reviewDate": null,
    "tiers": [
      {
        "code": "ESSENTIAL",
        "name": "Essential",
        "description": "Desde tu primera visita. Novedades del salón, promociones para miembros y un detalle en tu cumpleaños.",
        "minVisits": 1
      },
      {
        "code": "PREMIUM",
        "name": "Premium",
        "description": "Al alcanzar las visitas necesarias. Acceso anticipado a promociones y ventajas en tratamientos seleccionados.",
        "minVisits": 4
      },
      {
        "code": "VIP",
        "name": "VIP",
        "description": "Para quien vuelve con constancia. Atención preferente, experiencias exclusivas e invitaciones a eventos del salón.",
        "minVisits": 8
      }
    ],
  …
```

## joinClub → 200

```http
POST /api/v1/me/club
Authorization: Bearer <token>
```

```json
{
  "acceptTerms": true
}
```

Respuesta:

```json
{
  "email": "lucia@correo.es",
  "profile": {
    "firstName": "Lucía",
    "lastName": "Martín Gil",
    "phone": "600333444",
    "birthDate": "1994-05-12"
  },
  "upcoming": [
    {
      "id": "<uuid>",
      "reference": "62179BE5",
      "status": "PENDING",
      "serviceName": "Corte y peinado",
      "professionalName": "Lucía Ferrer",
      "startsAt": "2027-01-09T13:00:00.000Z",
      "date": "2027-01-09",
      "time": "14:00",
      "durationMinutes": 60,
      "priceCents": 3800,
      "priceFrom": true,
      "cancellable": true
    }
  ],
  "history": [],
  "cancellationHours": 24,
  "club": {
    "programActive": true,
    "member": true,
    "joinedAt": "2026-12-07T18:57:25.228Z",
    "windowMonths": 12,
    "visitsInWindow": 0,
    "tier": null,
    "next": {
      "code": "ESSENTIAL",
      "name": "Essential",
      "remainingVisits": 1,
      "progress": 0
    },
    "reviewDate": null,
    "tiers": [
      {
        "code": "ESSENTIAL",
        "name": "Essential",
        "description": "Desde tu primera visita. Novedades del salón, promociones para miembros y un detalle en tu cumpleaños.",
        "minVisits": 1
      },
      {
        "code": "PREMIUM",
        "name": "Premium",
        "description": "Al alcanzar las visitas necesarias. Acceso anticipado a promociones y ventajas en tratamientos seleccionados.",
        "minVisits": 4
      },
      {
        "code": "VIP",
        "name": "VIP",
        "description": "Para quien vuelve con constancia. Atención preferente, experiencias exclusivas e invitaciones a eventos del salón.",
        "minVisits": 8
      }
    ],
  …
```

## leaveClub → 200

```http
DELETE /api/v1/me/club
Authorization: Bearer <token>
```

Respuesta:

```json
{
  "email": "lucia@correo.es",
  "profile": {
    "firstName": "Lucía",
    "lastName": "Martín Gil",
    "phone": "600333444",
    "birthDate": "1994-05-12"
  },
  "upcoming": [
    {
      "id": "<uuid>",
      "reference": "62179BE5",
      "status": "PENDING",
      "serviceName": "Corte y peinado",
      "professionalName": "Lucía Ferrer",
      "startsAt": "2027-01-09T13:00:00.000Z",
      "date": "2027-01-09",
      "time": "14:00",
      "durationMinutes": 60,
      "priceCents": 3800,
      "priceFrom": true,
      "cancellable": true
    }
  ],
  "history": [],
  "cancellationHours": 24,
  "club": {
    "programActive": true,
    "member": false,
    "joinedAt": null,
    "windowMonths": 12,
    "visitsInWindow": 0,
    "tier": null,
    "next": {
      "code": "ESSENTIAL",
      "name": "Essential",
      "remainingVisits": 1,
      "progress": 0
    },
    "reviewDate": null,
    "tiers": [
      {
        "code": "ESSENTIAL",
        "name": "Essential",
        "description": "Desde tu primera visita. Novedades del salón, promociones para miembros y un detalle en tu cumpleaños.",
        "minVisits": 1
      },
      {
        "code": "PREMIUM",
        "name": "Premium",
        "description": "Al alcanzar las visitas necesarias. Acceso anticipado a promociones y ventajas en tratamientos seleccionados.",
        "minVisits": 4
      },
      {
        "code": "VIP",
        "name": "VIP",
        "description": "Para quien vuelve con constancia. Atención preferente, experiencias exclusivas e invitaciones a eventos del salón.",
        "minVisits": 8
      }
    ],
  …
```

## cancelAppointment → 200

```http
POST /api/v1/me/appointments/<uuid>/cancel
Authorization: Bearer <token>
```

Respuesta:

```json
{
  "appointment": {
    "id": "<uuid>",
    "reference": "62179BE5",
    "status": "CANCELLED",
    "serviceName": "Corte y peinado",
    "professionalName": "Lucía Ferrer",
    "startsAt": "2027-01-09T13:00:00.000Z",
    "date": "2027-01-09",
    "time": "14:00",
    "durationMinutes": 60,
    "priceCents": 3800,
    "priceFrom": true,
    "cancellable": false
  }
}
```

## cancelAppointment → 409

```http
POST /api/v1/me/appointments/<uuid>/cancel
Authorization: Bearer <token>
```

Respuesta:

```json
{
  "error": {
    "code": "APPOINTMENT_NOT_ACTIVE",
    "message": "La cita ya no está activa.",
    "requestId": "<request-id>"
  }
}
```

## cancelAppointment → 404

```http
POST /api/v1/me/appointments/<uuid>/cancel
Authorization: Bearer <token>
```

Respuesta:

```json
{
  "error": {
    "code": "APPOINTMENT_NOT_FOUND",
    "message": "No existe esa cita.",
    "requestId": "<request-id>"
  }
}
```

## sendContactMessage → 202

```http
POST /api/v1/contact
```

```json
{
  "name": "Lucía Martín",
  "email": "lucia@correo.es",
  "phone": "",
  "topic": "beauty-club",
  "message": "¿Cuántas visitas hacen falta para el nivel Premium?",
  "privacy": true
}
```

Respuesta:

```json
{
  "received": true
}
```

## signOut → 204

```http
POST /api/v1/auth/sign-out
Authorization: Bearer <token>
```

## deleteMe → 204

```http
DELETE /api/v1/me
Authorization: Bearer <token>
```
