# Reglas de negocio (las decide el servidor)

La app **muestra** estas reglas pero no las aplica por su cuenta: el servidor es la única fuente.
Si un valor cambia en el panel del salón, la app lo recibe en la siguiente respuesta.

## Acceso

- Código de 6 cifras por correo, válido **10 minutos**, con **5 intentos**. Pedir otro anula el anterior.
- Un mismo correo solo puede pedir un código cada **60 segundos** (`RATE_LIMITED` con `Retry-After`).
- Sesión de **30 días**, sin renovación. Eliminar la cuenta cierra todas sus sesiones.

## Reservas

- Las horas libres las calcula el servidor (horario del salón, duración del servicio, citas y
  ausencias de cada profesional). `getAvailability` devuelve además la ventana reservable
  (`window.first` – `window.last`): no se puede reservar en el pasado ni más allá.
- Sin profesional elegido, el servidor asigna a quien esté libre.
- Máximo **3 citas futuras** pendientes o confirmadas por persona (`maxUpcomingAppointments` en
  `getSalon`; `BOOKING_LIMIT_REACHED`).
- Una persona no puede tener dos citas que se solapen (`CUSTOMER_OVERLAP`).
- Estados de una cita: `PENDING` (solicitada), `CONFIRMED`, `CANCELLED`, `COMPLETED`, `NO_SHOW`.
  Solo el salón confirma, completa o marca «no presentado».
- El cliente puede anular desde la app hasta **N horas antes** (`cancellationHours`, por defecto 24,
  configurable en el panel). El campo `cancellable` de cada cita ya lo tiene en cuenta.

## Beauty Club

- Programa **sin puntos ni cuotas**: el nivel depende de las **visitas completadas** dentro de una
  ventana móvil (`windowMonths`, por defecto 12 meses).
- Niveles: Essential, Premium y VIP, con umbrales configurables por el salón (`minVisits`).
- El nivel **se calcula en cada consulta**; nunca se guarda en el móvil ni se puede forzar desde él.
- Solo cuentan las visitas de quien se ha unido (`member: true`). Unirse guarda el consentimiento
  (política de privacidad vigente). Salir conserva el historial de visitas.
- `reviewDate`: día hasta el que se mantiene el nivel actual sin visitas nuevas.
- Solo se muestran los beneficios **aprobados** por el salón. Ningún beneficio es un descuento
  garantizado: la app no debe presentar importes ni promesas que no estén en la respuesta.

## Datos personales (RGPD)

- Reservar y escribir al salón exige aceptar la política de privacidad (`privacy: true`); la versión
  aceptada se guarda en el servidor.
- `deleteMe` anula las citas futuras, anonimiza la ficha y borra consentimientos y sesiones.
- La app no envía al servidor más datos de los que pide cada operación.

## Proyecto de demostración

Precios, equipo, opiniones y datos de contacto son ficticios (`isDemo`, `demoNotice`). Teléfono,
WhatsApp y dirección no deben abrir llamadas, chats ni mapas reales.
