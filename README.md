# MEDIFAST MEAN — Sistema de Gestión de Citas para Consultorios Médicos

Proyecto Fin de Curso **JavaScript Avanzado** (UTP, marzo 2025).

Reescritura de [MEDIFAST](../medifast) (Java 21 + Spring Boot + Thymeleaf + MySQL) con:

- **Frontend:** Angular + Angular Material (responsive, standalone components, signals).
- **Backend:** Node.js + Express (API REST, JWT, express-validator, manejo de errores centralizado).
- **Base de datos:** MongoDB Atlas (Mongoose).

La primera etapa **convierte la aplicación tal como está** (mismas pantallas P0–P10, mismos RF01–RF16 y reglas RN-01–RN-14). Lo que pide el PDF del curso y medifast no cubre queda registrado como trabajo pendiente en la [sección 3](#3-requerimientos-del-curso-cobertura-y-pendientes).

---

## Índice

1. [Bitácora de cambios](#1-bitácora-de-cambios)
2. [Estado de la conversión](#2-estado-de-la-conversión)
3. [Requerimientos del curso: cobertura y pendientes](#3-requerimientos-del-curso-cobertura-y-pendientes)
4. [Arquitectura](#4-arquitectura)
5. [Stack](#5-stack)
6. [Modelo de datos: de relacional a documentos](#6-modelo-de-datos-de-relacional-a-documentos)
7. [Reglas de negocio y cómo se garantizan](#7-reglas-de-negocio-y-cómo-se-garantizan)
8. [API REST](#8-api-rest)
9. [Diagramas de secuencia](#9-diagramas-de-secuencia)
10. [Estructura del proyecto](#10-estructura-del-proyecto)
11. [Configuración y ejecución](#11-configuración-y-ejecución)
12. [Datos de prueba](#12-datos-de-prueba)
13. [Pruebas](#13-pruebas)

---

## 1. Bitácora de cambios

| Fecha      | Cambio                                                                                                                                                                                                                                                                |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-27 | Análisis del PDF del curso y de medifast (README, esquema SQL `01_schema.sql`, servicios Java). Decisiones de modelado MongoDB ([sección 6.1](#61-decisiones-de-diseño)). Alcance de la etapa 1: conversión 1:1 de medifast; extras del PDF pendientes; notificaciones por definir.                    |
| 2026-11-27 | Backend Express (`backend/`): conexión a MongoDB Atlas con `DB_USER`, `DB_PASSWORD`, `DB_HOST` y `DB_NAME`; modelos Mongoose con índices únicos parciales (RN-01, RN-09); JWT + bcrypt + bloqueo tras 5 intentos; reserva, pago con constancia, gestión del médico, reportes con Excel, PDF de confirmación; job de vencimiento (RF16); seed equivalente a `02_datos_prueba.sql` (34 citas). |
| 2026-11-27 | Pruebas Jest + Supertest del backend (23 en verde). Prueba manual de punta a punta del API con curl: RN-01, RN-09, rango de fechas, constancia inválida, acceso a la constancia, transiciones condicionales, liberación del bloque al cancelar, reportes y Excel. |
| 2026-11-27 | Frontend Angular 22 + Material (`frontend/`): P0–P10, guards por rol, interceptor JWT, layout responsive (barra en escritorio, menú lateral en móvil), paginador en español. Recorrido en navegador headless (paciente y médico, escritorio y móvil) sin errores de consola. |
| 2026-11-27 | Refactor del modelo `usuarios`: los subdocumentos `paciente` y `medico` pasan a `perfilPaciente` y `perfilMedico` (decisión D1b). El modelo valida un perfil por rol. Índices renombrados (`perfilPaciente.correo`, `perfilMedico.cmp`), seed recargado. Nuevas pruebas del modelo: 28 pruebas en verde. Sin cambios en `citas` ni en el frontend (recibe DTOs planos). |
| 2026-11-27 | Varios médicos y reserva por especialidad. Seed con 9 médicos en 7 especialidades, cada uno con su horario, tarifas y bloqueos, y 43 citas. P2 ahora pide especialidad → médico → tipo → fecha → horario, con la selección en la URL. Nuevos endpoints `GET /api/especialidades` y `GET /api/medicos`; `medicoId` obligatorio en disponibilidad y reserva. Corregido: el pago y el historial usaban la tarifa del primer médico, ahora usan la del médico de la cita. 30 pruebas en verde. |
| 2026-11-27 | Refactor a arquitectura hexagonal simplificada por módulo (`auth`, `users`, `catalogs`, `appointments`, `payments`, `reports`, `shared`), con capas `domain` / `application` / `infrastructure` (y `ui` en el frontend), como el API de referencia `mono-movilidad-colaborativa`. Repositorios en `infrastructure/persistence`; validación de constancia, reglas de agenda y DTO en `domain`; almacenamiento, PDF, Excel, JWT y job como adaptadores. Pruebas reorganizadas por módulo: 33 en verde. Corregido: el datepicker no aceptaba fechas escritas como dd/mm/aaaa (nuevo `FechaAdapter`). |

> Convención: cada cambio relevante agrega una fila con fecha (AAAA-MM-DD) y una línea de qué se hizo.

---

## 2. Estado de la conversión

Leyenda: ✅ convertido · 🟡 convertido con cambios (ver nota) · ⏳ pendiente

### 2.1 Pantallas

| #   | Pantalla              | Rol      | Ruta Angular                 | Estado |
| --- | --------------------- | -------- | ---------------------------- | ------ |
| P0  | Login                 | Ambos    | `/login`                     | ✅      |
| P1  | Registro              | Paciente | `/registro`                  | ✅      |
| P2  | Reservar cita         | Paciente | `/paciente/reservar`         | ✅      |
| P3  | Pago Yape (simulado)  | Paciente | `/paciente/pago/:id`         | ✅      |
| P4  | Confirmación          | Paciente | `/paciente/confirmacion/:id` | ✅      |
| P5  | Mis citas             | Paciente | `/paciente/citas`            | ✅      |
| P6  | Mi perfil             | Paciente | `/paciente/perfil`           | ✅      |
| P7  | Agenda                | Médico   | `/medico/agenda`             | ✅      |
| P8  | Detalle de cita       | Médico   | `/medico/citas/:id`          | ✅      |
| P9  | Reporte de citas      | Médico   | `/medico/reportes/citas`     | ✅      |
| P10 | Reporte de pagos      | Médico   | `/medico/reportes/pagos`     | ✅      |

### 2.2 Requerimientos funcionales de medifast

| ID   | Requerimiento                                                         | Estado | Nota                                                                                       |
| ---- | --------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------ |
| RF01 | Reservar con apartado de 15 min                                       | ✅      |                                                                                            |
| RF02 | Registro de paciente (DNI/CE)                                         | ✅      | Validación en Angular (reactive forms) y en Express (express-validator)                    |
| RF03 | Pago Yape simulado con constancia                                     | ✅      | Multer + validación por firma de bytes (JPG/PNG/PDF, 5 MB)                                 |
| RF04 | Agenda con filtros día/semana/estado                                  | ✅      |                                                                                            |
| RF05 | Horarios disponibles según duración                                   | 🟡      | Ahora por médico, tras elegir especialidad y médico ([sección 3.1](#31-reserva-por-especialidad-y-médico)). Se calculan al vuelo desde `horarioSemanal` ([sección 6.1](#61-decisiones-de-diseño))                                         |
| RF06 | Generar bloques desde el horario semanal                              | 🟡      | Ya no se generan ni guardan bloques: la disponibilidad se deriva ([sección 6.1](#61-decisiones-de-diseño), decisión D3)        |
| RF07 | Login/logout por documento con acceso por rol                         | 🟡      | JWT (30 min) en lugar de sesión HTTP; guards de Angular + middleware `requireRol`          |
| RF08 | Atendida / no asistió                                                 | ✅      |                                                                                            |
| RF09 | Reportes de citas y pagos con exportación .xlsx                       | ✅      | ExcelJS en lugar de Apache POI                                                             |
| RF10 | Historial del paciente                                                | ✅      |                                                                                            |
| RF11 | Actualizar datos y contraseña                                         | ✅      |                                                                                            |
| RF12 | Ver constancia (solo dueño y médico)                                  | ✅      |                                                                                            |
| RF13 | Validar / rechazar pago                                               | ✅      |                                                                                            |
| RF14 | Cancelar con observación                                              | ✅      |                                                                                            |
| RF15 | Confirmación en pantalla y PDF                                        | ✅      | PDFKit en lugar de OpenPDF                                                                 |
| RF16 | Vencimiento automático de reservas a los 15 min                       | 🟡      | Job de Node (`setInterval` cada 60 s) en lugar del evento MySQL `ev_vencer_reservas`        |

### 2.3 Equivalencias técnicas Java → JavaScript

| medifast (Java)                                   | MEDIFAST MEAN (JS)                                            |
| ------------------------------------------------- | ------------------------------------------------------------- |
| Spring MVC `@Controller` + Thymeleaf              | Express `Router` (JSON) + componentes Angular                 |
| Spring Security (sesión, CSRF, form login)        | JWT `Authorization: Bearer`, middleware `auth` y `requireRol` |
| Bean Validation (`@Pattern`, `@Past`, …)          | express-validator + `Validators` de Angular                   |
| `ManejadorErrores` (`@ControllerAdvice`)          | Middleware de errores centralizado (`errorHandler`)           |
| `NegocioException` y subclases                    | `AppError` y subclases (`HttpError`)                          |
| Spring Data JPA + DAO                             | Modelos Mongoose (`domain/model`) + repositorios (`infrastructure/persistence`) |
| Constraints MySQL (`UNIQUE`, columnas generadas) | Índices únicos parciales de MongoDB                           |
| Guava `Cache` (intentos de login)                 | `Map` con expiración en memoria (`intentosLogin.js`)          |
| Apache POI                                        | ExcelJS                                                       |
| OpenPDF                                           | PDFKit                                                        |
| Logback                                           | Logger propio sobre `console` + morgan, con enmascarado       |
| Evento MySQL `ev_vencer_reservas`                 | `jobs/vencimientoReservas.js`                                 |
| `GeneracionHorarioJob`                            | No se necesita (disponibilidad derivada)                      |
| JUnit + Mockito                                   | Jest + Supertest (backend); pruebas del frontend pendientes   |

---

## 3. Requerimientos del curso: cobertura y pendientes

| RF del PDF | Requerimiento                                               | Estado | Situación                                                                                                   |
| ---------- | ----------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------- |
| 1          | Registro y autenticación (pacientes, médicos, administradores) | 🟡   | Pacientes y médicos. **Pendiente:** rol ADMIN                                                               |
| 2          | Reserva según disponibilidad                                | ✅      |                                                                                                             |
| 3          | Cancelación o reprogramación con notificación automática    | 🟡      | Cancela el médico (RN-13). **Pendiente:** cancelación/reprogramación por el paciente y notificación         |
| 4          | Historial de citas y diagnósticos previos                   | 🟡      | Historial ✅. **Pendiente:** diagnósticos (medifast no guarda información clínica, RN-10)                  |
| 5          | Gestión de disponibilidad (días y horarios)                 | 🟡      | Se configura en la BD (seed). **Pendiente:** pantalla de edición                                            |
| 6          | Notificación por correo o pantalla                          | ⏳      | **Por definir** el canal                                                                                    |
| 7          | Dashboard administrativo con métricas                       | 🟡      | Agenda con indicadores + reportes P9/P10. **Pendiente:** dashboard ADMIN                                     |
| 8          | Control de acceso por roles                                 | ✅      | PACIENTE y MEDICO (ADMIN pendiente)                                                                         |
| 9          | Gestión de usuarios (alta, baja, modificación)              | ⏳      | **Pendiente** (depende del rol ADMIN)                                                                       |

### 3.1 Reserva por especialidad y médico

Medifast operaba con un solo médico ("la interfaz opera con un médico"). Ahora el consultorio tiene varios médicos y el paciente reserva así (P2):

1. **Especialidad**: lista de especialidades con al menos un médico activo.
2. **Médico**: médicos de esa especialidad, con su CMP, su horario semanal y sus tarifas. Si hay un solo médico, se elige automáticamente.
3. **Tipo de cita, fecha y horario**: igual que antes, pero con los datos del médico elegido. La fecha inicial es el primer día en que ese médico atiende.

Reglas que cambian o se precisan:

| Regla | Con varios médicos |
| ----- | ------------------ |
| RN-02 | NUEVO / CONTROL se detecta **por médico**: un paciente atendido en Cardiología es NUEVO en Pediatría |
| RN-03 | La tarifa y la duración son **del médico** (p. ej. Pediatría: nueva consulta de 30 min; Dermatología: 45 min = 2 bloques) |
| RN-08 | Cada médico tiene su horario semanal (mañana, tarde o dos tramos) y sus bloqueos |
| RN-09 | **Sin cambios**: un paciente tiene **una sola cita activa en total**, no una por médico. Se mantiene la regla de medifast; si se quisiera una por médico, el índice pasaría a `{ pacienteId, medicoId }` |

La selección queda en la URL (`/paciente/reservar?especialidad=Cardiología&medico=<id>&fecha=AAAA-MM-DD`), así que recargar o volver atrás no la pierde.

| Requerimiento técnico del PDF                         | Estado |
| ----------------------------------------------------- | ------ |
| Angular + Angular Material, responsive                | ✅      |
| Node.js + Express, REST                               | ✅      |
| Rutas protegidas con JWT                              | ✅      |
| Manejo de errores centralizado                        | ✅      |
| Validación con express-validator                      | ✅      |
| MongoDB                                               | ✅      |
| bcrypt, RBAC, validación front y back, CORS           | ✅      |
| Endpoints de ejemplo (`/api/auth/*`, `/api/citas`)    | ✅ (ver [sección 8](#8-api-rest); `GET /api/usuarios` pendiente con el rol ADMIN) |
| Extras: Docker, pruebas, PDF, deploy                  | 🟡 PDF de confirmación ✅, pruebas Jest del backend ✅, pruebas del frontend, Docker y deploy ⏳ |

---

## 4. Arquitectura

Arquitectura **hexagonal simplificada por módulo funcional**, con la misma organización que el API de referencia [`mono-movilidad-colaborativa`](https://github.com/manuelguarniz/mono-movilidad-colaborativa/tree/main/app-movilidad-colaborativa-api). Cada módulo tiene tres capas:

| Capa | Contiene | Backend (ejemplo) | Frontend (ejemplo) |
| ---- | -------- | ----------------- | ------------------ |
| `domain/` | Modelos, DTO, reglas y validaciones del negocio | `appointments/domain/model/disponibilidad.js`, `cita.model.js`, `domain/dto/cita.dto.js` | `appointments/domain/model/cita.ts`, `etiquetas.ts` |
| `application/` | Casos de uso (servicios) | `appointments/application/reserva.service.js` | `appointments/application/reserva.service.ts` |
| `infrastructure/` | Adaptadores: persistencia, web, seguridad, almacenamiento, exportación, jobs | `infrastructure/persistence/cita.repository.js`, `infrastructure/web/citas.routes.js` | `infrastructure/http/citas.api.ts`, guards, interceptor |
| `ui/` *(solo frontend)* | Páginas y componentes Angular | — | `appointments/ui/reservar/reservar.ts` |

**Módulos:** `auth` (login, registro, JWT), `users` (perfil), `catalogs` (consultorio, especialidades, médicos), `appointments` (reserva, historial, agenda, vencimiento), `payments` (pago y constancia), `reports` (reportes y Excel) y `shared` (errores, fechas, paginación, configuración, logging, router y middlewares comunes).

**Reglas de dependencia (simplificadas, sin puertos ni interfaces):**

- `infrastructure/web` (o `ui`) → `application` → `domain`.
- `application` usa los repositorios de `infrastructure/persistence` directamente (como los `*Repository` de Spring Data en la referencia). Ningún caso de uso consulta los modelos de Mongoose.
- `domain` no depende de Express ni de Angular. Los esquemas Mongoose viven en `domain/model`, como los `@Document` de la referencia.
- Un módulo puede usar la capa `application` o `domain` de otro (p. ej. `payments` usa `appointments/application/historial.service.js`).
- En el frontend, solo `infrastructure` usa `HttpClient` y conoce las URL de `/api`.

```mermaid
flowchart LR
    subgraph FE["frontend/src/app/&lt;módulo&gt;"]
        UI["ui/<br/>páginas y componentes"] --> FAPP["application/<br/>servicios"]
        FAPP --> FINF["infrastructure/<br/>http · guards · interceptor · storage"]
        UI -.-> FDOM["domain/<br/>modelos · etiquetas · reglas"]
        FAPP -.-> FDOM
    end
    FINF -->|"HTTP + JWT"| WEB
    subgraph BE["backend/src/&lt;módulo&gt;"]
        WEB["infrastructure/web<br/>rutas Express + express-validator"] --> APP["application/<br/>casos de uso"]
        APP --> PER["infrastructure/persistence<br/>repositorios"]
        APP --> OTR["infrastructure/<br/>storage · pdf · export · security"]
        APP -.-> DOM["domain/<br/>model · dto · validation"]
        PER -.-> DOM
        JOB["infrastructure/scheduling<br/>job de vencimiento"] --> APP
    end
    PER --> DB[("MongoDB Atlas")]
    OTR --> FS[("uploads/comprobantes")]
```

## 5. Stack

| Componente      | Tecnología                                                       |
| --------------- | ---------------------------------------------------------------- |
| Frontend        | Angular 22, Angular Material 22, RxJS, signals                   |
| Backend         | Node.js 22, Express 5                                            |
| Base de datos   | MongoDB Atlas, Mongoose 8                                        |
| Seguridad       | jsonwebtoken, bcryptjs, helmet, cors                             |
| Validación      | express-validator (back), Reactive Forms (front)                 |
| Archivos        | multer (memoria) + validación por firma de bytes                 |
| PDF / Excel     | PDFKit / ExcelJS                                                 |
| Pruebas         | Jest + Supertest                                                 |
| Diagramas       | Mermaid                                                          |

---

## 6. Modelo de datos: de relacional a documentos

### 6.1 Decisiones de diseño

| #  | Decisión                                                                                                                                                                                                          | Motivo                                                                                                                                       |
| -- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| D1 | **Una colección `usuarios`** con los datos de login y un perfil embebido según el rol: `perfilPaciente` o `perfilMedico` (en SQL: `usuario`, `paciente`, `medico`)                                                               | El login y el perfil se leen juntos; la relación es 1:1 y el subdocumento nunca crece sin límite                                            |
| D1b | **Nombres `perfilPaciente` / `perfilMedico`** (antes `paciente` / `medico`). El esquema exige el perfil de su rol y rechaza el del otro rol                                                          | Evita la lectura redundante `medico.medico.tarifas` y deja explícito qué perfil (y qué resultado esperado) corresponde a cada rol |
| D2 | **`perfilMedico` embebe** `tarifas`, `horarioSemanal` y `bloqueos` (en SQL: `tarifa`, `horario_semanal`, `horario.bloqueado`)                                                                                         | Son pocos elementos, siempre se leen con el médico y no se consultan por separado                                                           |
| D3 | **No hay colección de bloques** (en SQL: `horario` + `cita_horario`). La disponibilidad se calcula como *horario semanal − bloqueos − slots de citas activas*                                                     | Evita generar y sincronizar miles de documentos (RF06). El cálculo es por día y médico: 8 bloques como máximo con el horario por defecto    |
| D4 | **La cita guarda `slots`**: un array con el instante de inicio (Date UTC) de cada bloque de 30 min que ocupa (1 = CONTROL, 2 = NUEVO)                                                                             | Permite garantizar RN-01 con un índice único multikey ([sección 7](#7-reglas-de-negocio-y-cómo-se-garantizan))                                                                                  |
| D5 | **Campo `activa`** (true si `PENDIENTE_PAGO` o `PROGRAMADA`), mantenido por el servicio en cada cambio de estado                                                                                                 | Reemplaza las columnas generadas `paciente_activo` y `horario_activo`; los índices únicos parciales filtran por `activa: true`              |
| D6 | **El pago va embebido** en la cita (`cita.pago`, en SQL tabla `pago` 1:1). Se crea al adjuntar la constancia                                                                                                     | Relación 1:1; validar o rechazar es una sola escritura atómica del documento, sin transacción multi-documento                               |
| D7 | **Snapshot de paciente y médico en la cita** (`paciente: {nombres, apellidos, tipoDocumento, numeroDocumento}`, `medico: {nombres, apellidos, especialidad}`)                                                    | Reemplaza la vista `v_cita`: agenda, historial y reportes salen de una sola colección, sin `$lookup`. Al editar el perfil se actualizan las citas del paciente |
| D8 | **`fecha` (`AAAA-MM-DD`) y `horaInicio`/`horaFin` (`HH:mm`) como texto** en zona America/Lima, además de `inicio` (Date)                                                                                         | Filtros por día/semana y ordenamiento simples, sin conversión de zona en cada consulta                                                      |
| D9 | **`numero` correlativo** de la cita (colección `contadores`)                                                                                                                                                     | Conserva el "N.º 000123" que muestran la confirmación y el PDF (en SQL era `id_cita`)                                                       |
| D10 | `tipoCita` y `pago.monto` se guardan al reservar/pagar (igual que en SQL)                                                                                                                                       | Conservan la tarifa vigente en ese momento                                                                                                  |
| D11 | Constancias en disco local `uploads/comprobantes/` con nombre UUID; la cita guarda ruta y tipo MIME                                                                                                             | Igual que medifast (RNF06)                                                                                                                  |
| D12 | Auditoría: `timestamps` de Mongoose (`createdAt`, `updatedAt`) en todas las colecciones                                                                                                                          | Equivale a `creado_en` / `actualizado_en` (RNF13)                                                                                           |

### 6.2 Correspondencia de tablas

| Tabla MySQL        | Destino MongoDB                                         |
| ------------------ | ------------------------------------------------------- |
| `consultorio`      | colección `consultorios`                                |
| `usuario`          | colección `usuarios` (raíz)                             |
| `paciente`         | `usuarios.perfilPaciente` (subdocumento)                |
| `medico`           | `usuarios.perfilMedico` (subdocumento)                  |
| `tarifa`           | `usuarios.perfilMedico.tarifas[]`                           |
| `horario_semanal`  | `usuarios.perfilMedico.horarioSemanal[]`                      |
| `horario`          | — (derivado). `bloqueado` → `usuarios.perfilMedico.bloqueos[]` |
| `cita`             | colección `citas`                                       |
| `cita_horario`     | `citas.slots[]` + `citas.activa`                        |
| `pago`             | `citas.pago` (subdocumento)                             |
| vista `v_cita`     | snapshot `citas.paciente` / `citas.medico` (D7)         |
| evento `ev_vencer_reservas` | job de Node `vencimientoReservas`             |

### 6.3 Diagrama

```mermaid
erDiagram
    CONSULTORIOS ||--o{ USUARIOS : "medico.consultorioId"
    USUARIOS ||--o{ CITAS : "pacienteId"
    USUARIOS ||--o{ CITAS : "medicoId"

    CONSULTORIOS {
        ObjectId _id
        string nombre "único"
        string direccion
        int diasAnticipacionMin "1"
        int diasAnticipacionMax "30"
        int minutosBloque "30"
        int minutosApartado "15"
        bool activo
    }
    USUARIOS {
        ObjectId _id
        string tipoDocumento "DNI | CE"
        string numeroDocumento "único"
        string passwordHash "bcrypt"
        string rol "PACIENTE | MEDICO"
        bool activo
        string nombres
        string apellidos
        object perfilPaciente "fechaNacimiento, celular, correo (único)"
        object perfilMedico "consultorioId, cmp (único), especialidad, tarifas[], horarioSemanal[], bloqueos[]"
    }
    CITAS {
        ObjectId _id
        int numero "único, correlativo"
        ObjectId pacienteId
        ObjectId medicoId
        string tipoCita "NUEVO | CONTROL"
        string estado "PENDIENTE_PAGO | PROGRAMADA | ATENDIDA | NO_ASISTIO | CANCELADA"
        bool activa
        string fecha "AAAA-MM-DD"
        string horaInicio "HH:mm"
        string horaFin "HH:mm"
        date inicio
        date[] slots "RN-01"
        date expiraEn
        string observacion
        string canceladaPor "SISTEMA | MEDICO"
        object paciente "snapshot"
        object medico "snapshot"
        object pago "monto, nroOperacion, comprobanteRuta, comprobanteTipo, estado, fechaPago, validadoEn"
    }
```

### 6.4 Documentos de ejemplo

```js
// usuarios (médico)
{
  _id: ObjectId("..."),
  tipoDocumento: "DNI", numeroDocumento: "10000001",
  passwordHash: "$2a$10$...", rol: "MEDICO", activo: true,
  nombres: "Moisés", apellidos: "Barrantes Cabrera",
  perfilMedico: {
    consultorioId: ObjectId("..."), cmp: "000001",
    especialidad: "Medicina Interna y Reumatología",
    tarifas: [
      { tipoCita: "NUEVO",   duracionMin: 60, precio: 150 },
      { tipoCita: "CONTROL", duracionMin: 30, precio: 80 }
    ],
    horarioSemanal: [ { diaSemana: 1, horaInicio: "09:00", horaFin: "13:00" }, /* … 2–6 */ ],
    bloqueos: [ { fecha: "2026-12-25", horaInicio: null, horaFin: null, motivo: "Feriado" } ]
  },
  createdAt: ISODate("..."), updatedAt: ISODate("...")
}

// usuarios (paciente)
{
  tipoDocumento: "DNI", numeroDocumento: "70000001", passwordHash: "...", rol: "PACIENTE", activo: true,
  nombres: "Lucía", apellidos: "Ramírez Torres",
  perfilPaciente: { fechaNacimiento: ISODate("1985-03-12"), celular: "987000001", correo: "lucia.ramirez@correo.test" }
}

// citas
{
  numero: 42,
  pacienteId: ObjectId("..."), medicoId: ObjectId("..."),
  tipoCita: "NUEVO", estado: "PROGRAMADA", activa: true,
  fecha: "2026-12-02", horaInicio: "09:00", horaFin: "10:00",
  inicio: ISODate("2026-12-02T14:00:00Z"),
  slots: [ ISODate("2026-12-02T14:00:00Z"), ISODate("2026-12-02T14:30:00Z") ],
  expiraEn: ISODate("..."), observacion: null, canceladaPor: null,
  paciente: { nombres: "Lucía", apellidos: "Ramírez Torres", tipoDocumento: "DNI", numeroDocumento: "70000001" },
  medico:   { nombres: "Moisés", apellidos: "Barrantes Cabrera", especialidad: "Medicina Interna y Reumatología" },
  pago: {
    metodo: "YAPE_SIMULADO", monto: 150, nroOperacion: "123456",
    comprobanteRuta: "uploads/comprobantes/6f1c….png", comprobanteTipo: "image/png",
    estado: "POR_VALIDAR", fechaPago: ISODate("..."), validadoEn: null
  }
}
```

### 6.5 Índices

| Colección      | Índice                                         | Opciones                                   | Para                                   |
| -------------- | ---------------------------------------------- | ------------------------------------------ | -------------------------------------- |
| `usuarios`     | `{ numeroDocumento: 1 }`                       | `unique`                                   | RN-12, login                           |
| `usuarios`     | `{ "perfilPaciente.correo": 1 }`               | `unique`, parcial `perfilPaciente.correo` existe | RN-12                                  |
| `usuarios`     | `{ "perfilMedico.cmp": 1 }`                    | `unique`, parcial `perfilMedico.cmp` existe | CMP único                              |
| `consultorios` | `{ nombre: 1 }`                                | `unique`                                   |                                        |
| `citas`        | `{ numero: 1 }`                                | `unique`                                   | N.º de cita                            |
| `citas`        | `{ medicoId: 1, slots: 1 }`                    | `unique`, parcial `{ activa: true }`       | **RN-01** un bloque, una cita activa   |
| `citas`        | `{ pacienteId: 1 }`                            | `unique`, parcial `{ activa: true }`       | **RN-09** una cita activa por paciente |
| `citas`        | `{ medicoId: 1, fecha: 1, horaInicio: 1 }`     |                                            | Agenda, reporte de citas (RNF08)       |
| `citas`        | `{ pacienteId: 1, inicio: -1 }`                |                                            | Historial del paciente                 |
| `citas`        | `{ estado: 1, expiraEn: 1 }`                   |                                            | Job de vencimiento (RF16)              |
| `citas`        | `{ medicoId: 1, "pago.estado": 1, "pago.validadoEn": 1 }` |                                 | Reporte de pagos                       |
| `citas`        | `{ pacienteId: 1, medicoId: 1, estado: 1 }`    |                                            | Detección NUEVO/CONTROL (RN-02)        |

---

## 7. Reglas de negocio y cómo se garantizan

Las reglas son las de medifast (ver la [sección 5 de su README](../medifast/README.md#5-reglas-de-negocio)). Cambia solo el mecanismo:

| Regla | Mecanismo en MongoDB / Node                                                                                                                                                       |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN-01 | Índice único parcial `{medicoId, slots}` con `activa: true`. Si dos pacientes reservan el mismo bloque a la vez, el segundo `insert` falla con `E11000` → "Horario no disponible" |
| RN-02 | Al reservar: `CONTROL` si existe una cita `ATENDIDA` del paciente con ese médico; si no, `NUEVO`                                                                                 |
| RN-03 | `medico.tarifas[]`                                                                                                                                                                |
| RN-04 | Job cada 60 s: `updateMany({estado: PENDIENTE_PAGO, expiraEn < ahora})` → `CANCELADA`, `activa: false`, `canceladaPor: SISTEMA`, observación "Tiempo de reserva vencido"        |
| RN-05 | Transiciones como actualizaciones condicionales (`findOneAndUpdate` con el estado de origen en el filtro); si no coincide → 409 "La cita ya no admite esta acción"                |
| RN-06 | `consultorio.diasAnticipacionMin/Max`                                                                                                                                             |
| RN-07 | `atendida` exige `pago.estado = VALIDADO`; rechazar = `pago.estado RECHAZADO` + cita `CANCELADA` en una sola escritura                                                          |
| RN-08 | Los slots salen de `medico.horarioSemanal` en pasos de `consultorio.minutosBloque`; la cita debe caber en un tramo continuo                                                      |
| RN-09 | Índice único parcial `{pacienteId}` con `activa: true`                                                                                                                            |
| RN-10 | Sin datos clínicos                                                                                                                                                                |
| RN-11 | multer (límite 10 MB) + validación de 5 MB y de la firma real del archivo                                                                                                        |
| RN-12 | Índices únicos en `numeroDocumento` y `perfilPaciente.correo`; el documento no se expone en el `PUT` de perfil                                                                          |
| RN-13 | Solo `PATCH /api/medico/citas/:id/cancelar` (rol MEDICO) cancela; la observación es obligatoria                                                                                   |
| RN-14 | `atendida` / `no-asistio` exigen `inicio <= ahora`                                                                                                                                |

La carrera "el paciente adjunta la constancia justo cuando vence" se resuelve con una sola actualización condicional: `findOneAndUpdate({_id, estado: PENDIENTE_PAGO, expiraEn > ahora}, …)`. Si el job ganó, el filtro no coincide y el paciente ve "Tu reserva venció".

Estados (sin cambios respecto de medifast):

```mermaid
stateDiagram-v2
    [*] --> PENDIENTE_PAGO: Paciente elige horario (aparta 15 min)
    PENDIENTE_PAGO --> PROGRAMADA: Paciente adjunta constancia
    PENDIENTE_PAGO --> CANCELADA: Vencen 15 min (Sistema) / Médico cancela
    PROGRAMADA --> ATENDIDA: Médico atiende (pago VALIDADO)
    PROGRAMADA --> NO_ASISTIO: Médico marca no asistió
    PROGRAMADA --> CANCELADA: Médico cancela o rechaza el pago
    ATENDIDA --> [*]
    NO_ASISTIO --> [*]
    CANCELADA --> [*]
```

---

## 8. API REST

Base: `/api`. Las respuestas de error tienen la forma `{ "message": "…", "errors": { "campo": "mensaje" } }`.

| Método | Ruta                                       | Rol      | Descripción                                                  | RF          |
| ------ | ------------------------------------------ | -------- | ------------------------------------------------------------ | ----------- |
| POST   | `/auth/login`                              | —        | Login por n.º de documento; devuelve `{ token, usuario }`    | RF07        |
| POST   | `/auth/register`                           | —        | Registro de paciente                                         | RF02        |
| GET    | `/auth/me`                                 | Ambos    | Usuario autenticado                                          | RF07        |
| GET    | `/consultorio`                             | Ambos    | Datos del consultorio                                        |             |
| GET    | `/especialidades`                          | Ambos    | Especialidades con médicos activos y cuántos hay             | RF05        |
| GET    | `/medicos?especialidad=`                   | Ambos    | Médicos activos (CMP, horario semanal, tarifas)              | RF05        |
| GET    | `/paciente/disponibilidad?medicoId=&fecha=` | PACIENTE | Tipo, tarifa, rango de fechas, inicios y bloques del médico  | RF05        |
| POST   | `/citas`                                   | PACIENTE | Reservar `{ medicoId, fecha, horaInicio }`                   | RF01        |
| GET    | `/citas?pagina=`                           | PACIENTE | Próxima cita + historial paginado                            | RF10        |
| GET    | `/citas/:id`                               | PACIENTE | Detalle de su cita (P3/P4)                                   | RF15        |
| POST   | `/citas/:id/pago`                          | PACIENTE | `multipart`: `comprobante`, `nroOperacion`                   | RF03        |
| GET    | `/citas/:id/pdf`                           | PACIENTE | Confirmación en PDF                                          | RF15        |
| GET    | `/citas/:id/constancia`                    | Ambos    | Archivo de la constancia (dueño o médico)                    | RF12        |
| GET    | `/paciente/perfil`                         | PACIENTE | Datos del perfil                                             | RF11        |
| PUT    | `/paciente/perfil`                         | PACIENTE | Actualizar datos                                             | RF11        |
| PUT    | `/paciente/contrasena`                     | PACIENTE | Cambiar contraseña                                           | RF11        |
| GET    | `/medico/agenda?vista=&fecha=&estado=`     | MEDICO   | Agenda del día o semana con indicadores                      | RF04        |
| GET    | `/medico/citas/:id`                        | MEDICO   | Detalle de la cita                                           | RF12        |
| PATCH  | `/medico/citas/:id/validar`                | MEDICO   | Validar pago                                                 | RF13        |
| PATCH  | `/medico/citas/:id/rechazar`               | MEDICO   | Rechazar pago `{ observacion }`                              | RF13        |
| PATCH  | `/medico/citas/:id/atendida`               | MEDICO   | Marcar atendida                                              | RF08        |
| PATCH  | `/medico/citas/:id/no-asistio`             | MEDICO   | Marcar no asistió                                            | RF08        |
| PATCH  | `/medico/citas/:id/cancelar`               | MEDICO   | Cancelar `{ observacion }`                                   | RF14        |
| GET    | `/medico/reportes/citas?desde=&hasta=&estado=&pagina=` | MEDICO | Reporte de citas                                  | RF09        |
| GET    | `/medico/reportes/citas.xlsx?…`            | MEDICO   | Exportar a Excel                                             | RF09        |
| GET    | `/medico/reportes/pagos?desde=&hasta=&pagina=` | MEDICO | Reporte de pagos validados                                 | RF09        |
| GET    | `/medico/reportes/pagos.xlsx?…`            | MEDICO   | Exportar a Excel                                             | RF09        |

**Diferencia con el PDF:** el PDF sugiere `DELETE /api/citas/:id` para cancelar. En medifast cancelar no borra la cita (queda en el historial con su observación) y solo lo hace el médico, por eso es `PATCH /api/medico/citas/:id/cancelar`. Se agregará `DELETE /api/citas/:id` cuando se implemente la cancelación por el paciente ([sección 3](#3-requerimientos-del-curso-cobertura-y-pendientes)).

---

## 9. Diagramas de secuencia

### Iniciar sesión (RF07)

```mermaid
sequenceDiagram
    actor U as Usuario
    participant A as Angular (LoginPage)
    participant E as Express /api/auth/login
    participant I as intentosLogin
    participant DB as MongoDB
    U->>A: documento + contraseña
    A->>E: POST /api/auth/login
    E->>I: ¿bloqueado(documento)?
    alt 5 fallos en 15 min
        E-->>A: 429 "Cuenta bloqueada 15 min"
    else
        E->>DB: usuarios.findOne({numeroDocumento})
        E->>E: bcrypt.compare
        alt incorrecto
            E->>I: registrarFallo
            E-->>A: 401 "Documento o contraseña incorrectos"
        else correcto
            E->>I: reiniciar
            E-->>A: 200 {token (30 min), usuario}
            A->>A: guarda token, redirige por rol (P2 / P7)
        end
    end
```

### Reservar cita y adjuntar constancia (RF01, RF03)

```mermaid
sequenceDiagram
    actor P as Paciente
    participant A as Angular
    participant E as Express
    participant DB as MongoDB
    P->>A: elige especialidad
    A->>E: GET /api/medicos?especialidad=
    E-->>A: médicos (horario, tarifas)
    P->>A: elige médico y fecha
    A->>E: GET /api/paciente/disponibilidad?medicoId=&fecha=
    E->>DB: médico + consultorio + citas activas del día
    E-->>A: tipo, tarifa, inicios libres
    P->>A: elige inicio
    A->>E: POST /api/citas {medicoId, fecha, horaInicio}
    E->>DB: insert cita {estado: PENDIENTE_PAGO, activa: true, slots, expiraEn: +15 min}
    alt E11000 en {pacienteId}
        E-->>A: 409 "Ya tienes una cita activa"
    else E11000 en {medicoId, slots}
        E-->>A: 409 "Horario no disponible, elija otro"
    else ok
        E-->>A: 201 {id}
        A->>A: navega a P3 (contador 15 min)
        P->>A: adjunta constancia
        A->>E: POST /api/citas/:id/pago (multipart)
        E->>E: valida tamaño y firma de bytes
        E->>DB: findOneAndUpdate({_id, estado: PENDIENTE_PAGO, expiraEn > ahora}, {estado: PROGRAMADA, pago})
        E-->>A: 200 → P4 confirmación
    end
```

### Vencimiento de reservas (RF16)

```mermaid
sequenceDiagram
    participant J as Job (cada 60 s)
    participant DB as MongoDB
    J->>DB: updateMany({estado: PENDIENTE_PAGO, expiraEn < ahora}, {estado: CANCELADA, activa: false, canceladaPor: SISTEMA, observacion})
    Note over DB: activa = false saca la cita de los índices parciales:<br/>los bloques y el paciente quedan libres
```

---

## 10. Estructura del proyecto

```text
pc3-js-avanzado/
├── README.md
├── backend/
│   ├── package.json · .env.example
│   ├── src/
│   │   ├── server.js · app.js                 # arranque (conexión, índices, job) y Express
│   │   ├── auth/
│   │   │   ├── application/                   # auth.service (login), registro.service, intentos-login.service
│   │   │   ├── domain/{dto,validation}/       # usuario-sesion.dto, auth.validation
│   │   │   └── infrastructure/{security,web}/ # jwt.service, auth.routes
│   │   ├── users/
│   │   │   ├── application/                   # perfil.service
│   │   │   ├── domain/{dto,model,validation}/ # perfil.dto · usuario.model, rol, normalizacion, errores-usuario · usuario.validation
│   │   │   └── infrastructure/{persistence,web}/ # usuario.repository · perfil.routes
│   │   ├── catalogs/
│   │   │   ├── application/                   # catalogo.service (especialidades, médicos, contexto del médico)
│   │   │   ├── domain/{dto,model}/            # medico-resumen.dto · consultorio.model
│   │   │   └── infrastructure/{persistence,web}/ # consultorio.repository · catalogo.routes
│   │   ├── appointments/
│   │   │   ├── application/                   # reserva, historial, gestion-cita, confirmacion, vencimiento
│   │   │   ├── domain/{dto,model,validation}/ # cita.dto · cita.model, estados, disponibilidad, etiquetas · cita.validation
│   │   │   └── infrastructure/
│   │   │       ├── persistence/               # cita.repository
│   │   │       ├── pdf/                       # confirmacion.pdf (PDFKit)
│   │   │       ├── scheduling/                # vencimiento-reservas.job
│   │   │       └── web/                       # citas.routes (paciente), agenda.routes (médico)
│   │   ├── payments/
│   │   │   ├── application/                   # pago.service, constancia.service
│   │   │   ├── domain/{model,validation}/     # pago.model · comprobante.validation
│   │   │   └── infrastructure/{storage,web}/  # almacenamiento-local · pago.routes, upload (multer)
│   │   ├── reports/
│   │   │   ├── application/                   # reporte.service (+ exportación)
│   │   │   └── infrastructure/{export,web}/   # excel.exporter (ExcelJS) · reportes.routes
│   │   ├── shared/
│   │   │   ├── domain/{dto,exception,model}/  # paginacion · errores (AppError) · fechas
│   │   │   └── infrastructure/
│   │   │       ├── config/                    # env, db
│   │   │       ├── logging/                   # logger, enmascarar
│   │   │       ├── persistence/               # contador.repository
│   │   │       └── web/                       # router, auth.middleware, validate, error-handler
│   │   └── seed/seed.js
│   └── tests/<módulo>/                        # Jest + Supertest, una carpeta por módulo
└── frontend/
    └── src/app/
        ├── app.ts · app.config.ts · app.routes.ts
        ├── auth/        domain/model · application · infrastructure/{http,storage,web} · ui/{login,registro}
        ├── users/       domain/model · application · infrastructure/http · ui/perfil
        ├── catalogs/    domain/model · application · infrastructure/http · ui (ícono de especialidad)
        ├── appointments/ domain/model · application (reserva, agenda) · infrastructure/http ·
        │                ui/{reservar,mis-citas,confirmacion,agenda,detalle-cita,estado-chip,motivo-dialog}
        ├── payments/    domain/{model,validation} · application · infrastructure/http · ui/pago
        ├── reports/     domain/model · application · infrastructure/http · ui/{reporte-citas,reporte-pagos,rango-fechas}
        └── shared/      domain/model (fechas, formato, paginación, errores) · infrastructure/http (errores, descargas) ·
                         ui (shell, paginador en español, validadores de formularios, adaptador de fechas)
```

## 11. Configuración y ejecución

### Variables de entorno (backend)

| Variable          | Obligatoria | Descripción                                              | Por defecto              |
| ----------------- | ----------- | -------------------------------------------------------- | ------------------------ |
| `DB_USER`         | Sí          | Usuario de MongoDB Atlas                                 |                          |
| `DB_PASSWORD`     | Sí          | Contraseña                                               |                          |
| `DB_HOST`         | Sí          | Host del clúster (p. ej. `cluster0.xxxx.mongodb.net`)    |                          |
| `DB_NAME`         | Sí          | Nombre de la base                                        |                          |
| `JWT_SECRET`      | Sí en prod. | Secreto para firmar los JWT                              | valor de desarrollo      |
| `JWT_EXPIRES_IN`  | No          | Vigencia del token                                       | `30m`                    |
| `PORT`            | No          | Puerto del API                                           | `3000`                   |
| `CORS_ORIGIN`     | No          | Origen permitido (frontend)                              | `http://localhost:4200`  |
| `UPLOADS_DIR`     | No          | Carpeta de constancias                                   | `uploads/comprobantes`   |
| `YAPE_NUMERO`     | No          | Número de Yape de ejemplo (P3)                           | `999 888 777`            |

> Si las variables `DB_*` están definidas solo en el perfil interactivo de zsh (`~/.zshrc`), ejecuta los comandos desde una terminal interactiva o con `zsh -ic 'npm run dev'`.

La cadena de conexión se arma como `mongodb+srv://DB_USER:DB_PASSWORD@DB_HOST/DB_NAME?retryWrites=true&w=majority` (usuario y contraseña codificados con `encodeURIComponent`). Si existe `backend/.env`, se carga con dotenv; las variables del sistema tienen prioridad.

### Ejecución

```bash
# Backend
cd backend
npm install
npm run seed        # crea consultorio, médico, 30 pacientes y citas de ejemplo (borra los datos previos)
npm run dev         # http://localhost:3000/api

# Frontend (otra terminal)
cd frontend
npm install
npm start           # http://localhost:4200 (proxy /api → :3000)
```

---

## 12. Datos de prueba

Contraseña de todas las cuentas: **`Medifast2026`**

| Rol      | Documento                     |
| -------- | ----------------------------- |
| Médicos  | DNI `10000001` … `10000009`   |
| Paciente | DNI `70000001` … `70000025`   |
| Paciente | CE `001000026` … `001000030`  |

| DNI        | Médico                          | Especialidad                    | Horario                                        | Nuevo          | Control        |
| ---------- | ------------------------------- | ------------------------------- | ---------------------------------------------- | -------------- | -------------- |
| `10000001` | Moisés Barrantes Cabrera        | Medicina Interna y Reumatología | Lun a Sáb 09:00–13:00                          | 60 min · S/ 150 | 30 min · S/ 80 |
| `10000002` | Carmen Rosa Villanueva Paredes  | Cardiología                     | Lun, Mié, Vie 15:00–19:00                      | 60 min · S/ 180 | 30 min · S/ 100 |
| `10000003` | Jorge Luis Alvarado Sánchez     | Cardiología                     | Mar, Jue 08:00–12:00 · Sáb 08:00–11:00         | 60 min · S/ 170 | 30 min · S/ 90 |
| `10000004` | Patricia Rojas Mendoza          | Pediatría                       | Lun a Vie 08:00–12:00                          | 30 min · S/ 120 | 30 min · S/ 70 |
| `10000005` | Ricardo Salazar Quiroz          | Dermatología                    | Mar, Jue 14:00–18:00 · Sáb 09:00–12:00         | 45 min · S/ 140 | 30 min · S/ 80 |
| `10000006` | Lucía Fernández Castro          | Ginecología y Obstetricia       | Lun a Jue 14:00–18:00 (un día bloqueado)       | 60 min · S/ 160 | 30 min · S/ 90 |
| `10000007` | Andrés Paredes Ugaz             | Traumatología                   | Lun, Mié, Vie 09:00–13:00                      | 60 min · S/ 150 | 30 min · S/ 85 |
| `10000008` | Elena Gutiérrez Lozano          | Medicina General                | Lun a Sáb 08:00–13:00 · Lun a Vie 16:00–19:00 (un tramo bloqueado) | 30 min · S/ 80 | 30 min · S/ 50 |
| `10000009` | Víctor Chávez Ríos              | Medicina General                | Lun a Vie 14:00–20:00                          | 30 min · S/ 70 | 30 min · S/ 45 |

El seed crea citas pasadas (atendidas, no asistió, canceladas con pago validado o rechazado) y futuras (programadas con pago por validar o validado) con fechas relativas al día de ejecución, como `02_datos_prueba.sql` de medifast. Las 34 citas originales son con el Dr. Barrantes; se agregan 9 con otros médicos (Cardiología, Pediatría, Dermatología, Medicina General y Traumatología). Los bloqueos se calculan relativos al día de ejecución.

---

## 13. Pruebas

```bash
cd backend && npm test
```

Las pruebas están en `backend/tests/<módulo>/` (`appointments`, `auth`, `payments`, `shared`, `users`).

- Modelo `Usuario`: cada rol exige su perfil (`perfilPaciente` / `perfilMedico`) y rechaza el del otro rol.
- Unitarias de reglas puras: cálculo de slots e inicios disponibles (RN-08, RF05), rango reservable y primer día de atención (RN-06), detección de firma de archivo (RN-11), fechas en zona Lima, paginación, validadores de registro (RF02).
- Integración con Supertest (sin base de datos): validación de login, registro y reserva (400), rutas protegidas sin token o con token inválido (401), rol incorrecto (403) y ruta inexistente (404).

**Pendiente:** pruebas automatizadas del frontend y pruebas de integración del backend contra una base de datos de prueba (p. ej. `mongodb-memory-server`). Las reglas que dependen de la BD (RN-01, RN-09, vencimiento) se verificaron a mano contra Atlas ([sección 1](#1-bitácora-de-cambios)).
