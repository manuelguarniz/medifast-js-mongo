/**
 * Datos de prueba equivalentes a docs/sql/02_datos_prueba.sql de medifast. BORRA las colecciones antes de cargar.
 * Fechas relativas al día de ejecución. Contraseña de todas las cuentas: Medifast2026.
 *   Médicos:   DNI 10000001 … 10000009 (7 especialidades)
 *   Pacientes: DNI 70000001 … 70000025 · CE 001000026 … 001000030
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import PDFDocument from 'pdfkit';
import { conectar, desconectar } from '../shared/infrastructure/config/db.js';
import env from '../shared/infrastructure/config/env.js';
import Consultorio from '../catalogs/domain/model/consultorio.model.js';
import Usuario from '../users/domain/model/usuario.model.js';
import Cita from '../appointments/domain/model/cita.model.js';
import Contador from '../shared/infrastructure/persistence/contador.repository.js';
import { ESTADOS_ACTIVOS, TIPOS_CITA } from '../appointments/domain/model/estados.js';
import { ROLES } from '../users/domain/model/rol.js';
import { diaSemana, fechaLima, horaAMinutos, instante, minutosAHora, sumarDias } from '../shared/domain/model/fechas.js';
import logger from '../shared/infrastructure/logging/logger.js';

const CONTRASENA = 'Medifast2026';

const PACIENTES = [
  ['DNI', '70000001', 'Lucía', 'Ramírez Torres', '1985-03-12'],
  ['DNI', '70000002', 'Carlos', 'Mendoza Ríos', '1979-07-25'],
  ['DNI', '70000003', 'María', 'Quispe Huamán', '1992-11-03'],
  ['DNI', '70000004', 'Jorge', 'Castillo Vega', '1968-01-19'],
  ['DNI', '70000005', 'Rosa', 'Paredes León', '1975-05-30'],
  ['DNI', '70000006', 'Luis', 'Gutiérrez Salazar', '1988-09-14'],
  ['DNI', '70000007', 'Ana', 'Flores Chávez', '1995-12-08'],
  ['DNI', '70000008', 'Pedro', 'Vásquez Rojas', '1960-04-22'],
  ['DNI', '70000009', 'Carmen', 'Díaz Morales', '1983-06-17'],
  ['DNI', '70000010', 'Miguel', 'Sánchez Ortiz', '1990-02-28'],
  ['DNI', '70000011', 'Patricia', 'Reyes Campos', '1972-10-05'],
  ['DNI', '70000012', 'José', 'Herrera Núñez', '1986-08-11'],
  ['DNI', '70000013', 'Elena', 'Cruz Medina', '1999-03-27'],
  ['DNI', '70000014', 'Raúl', 'Romero Aguilar', '1965-12-30'],
  ['DNI', '70000015', 'Sofía', 'Alvarado Pinto', '2001-07-09'],
  ['DNI', '70000016', 'Andrés', 'Navarro Silva', '1981-05-16'],
  ['DNI', '70000017', 'Gabriela', 'Ponce Ibáñez', '1993-01-23'],
  ['DNI', '70000018', 'Fernando', 'Cáceres Lozano', '1977-11-02'],
  ['DNI', '70000019', 'Valeria', 'Espinoza Ruiz', '1997-09-19'],
  ['DNI', '70000020', 'Ricardo', 'Benites Cárdenas', '1970-06-06'],
  ['DNI', '70000021', 'Isabel', 'Zavaleta Arana', '1984-04-14'],
  ['DNI', '70000022', 'Óscar', 'Luján Polo', '1962-02-10'],
  ['DNI', '70000023', 'Daniela', 'Rodríguez Plasencia', '1994-08-29'],
  ['DNI', '70000024', 'Héctor', 'Valverde Otiniano', '1958-10-21'],
  ['DNI', '70000025', 'Claudia', 'Mostacero Ávila', '1989-12-15'],
  ['CE', '001000026', 'Gabriel', 'Pérez Hernández', '1987-03-04'],
  ['CE', '001000027', 'Mariana', 'González Rivas', '1991-07-18'],
  ['CE', '001000028', 'Alejandro', 'Martínez Lugo', '1974-11-26'],
  ['CE', '001000029', 'Daniel', 'Contreras Mora', '1998-05-01'],
  ['CE', '001000030', 'Andreína', 'Salas Bermúdez', '1983-09-09'],
];

const L = 1, MA = 2, MI = 3, J = 4, V = 5, S = 6;
const tramo = (dias, horaInicio, horaFin) => dias.map((diaSemana) => ({ diaSemana, horaInicio, horaFin }));
const tarifas = (nuevo, control) => [
  { tipoCita: TIPOS_CITA.NUEVO, duracionMin: nuevo[0], precio: nuevo[1] },
  { tipoCita: TIPOS_CITA.CONTROL, duracionMin: control[0], precio: control[1] },
];

/**
 * Médicos: horarios y tarifas distintos para probar la reserva por especialidad. Las tarifas son
 * [duración en min, precio]. Los bloqueos usan el n-ésimo día hábil del médico (relativo a hoy).
 */
const MEDICOS = [
  { dni: '10000001', nombres: 'Moisés', apellidos: 'Barrantes Cabrera', cmp: '000001', especialidad: 'Medicina Interna y Reumatología',
    horario: tramo([L, MA, MI, J, V, S], '09:00', '13:00'), tarifas: tarifas([60, 150], [30, 80]) },
  { dni: '10000002', nombres: 'Carmen Rosa', apellidos: 'Villanueva Paredes', cmp: '000002', especialidad: 'Cardiología',
    horario: tramo([L, MI, V], '15:00', '19:00'), tarifas: tarifas([60, 180], [30, 100]) },
  { dni: '10000003', nombres: 'Jorge Luis', apellidos: 'Alvarado Sánchez', cmp: '000003', especialidad: 'Cardiología',
    horario: [...tramo([MA, J], '08:00', '12:00'), ...tramo([S], '08:00', '11:00')], tarifas: tarifas([60, 170], [30, 90]) },
  { dni: '10000004', nombres: 'Patricia', apellidos: 'Rojas Mendoza', cmp: '000004', especialidad: 'Pediatría',
    horario: tramo([L, MA, MI, J, V], '08:00', '12:00'), tarifas: tarifas([30, 120], [30, 70]) },
  { dni: '10000005', nombres: 'Ricardo', apellidos: 'Salazar Quiroz', cmp: '000005', especialidad: 'Dermatología',
    horario: [...tramo([MA, J], '14:00', '18:00'), ...tramo([S], '09:00', '12:00')], tarifas: tarifas([45, 140], [30, 80]) },
  { dni: '10000006', nombres: 'Lucía', apellidos: 'Fernández Castro', cmp: '000006', especialidad: 'Ginecología y Obstetricia',
    horario: tramo([L, MA, MI, J], '14:00', '18:00'), tarifas: tarifas([60, 160], [30, 90]),
    bloqueos: [{ diaHabil: 3, motivo: 'Congreso de la especialidad' }] },
  { dni: '10000007', nombres: 'Andrés', apellidos: 'Paredes Ugaz', cmp: '000007', especialidad: 'Traumatología',
    horario: tramo([L, MI, V], '09:00', '13:00'), tarifas: tarifas([60, 150], [30, 85]) },
  { dni: '10000008', nombres: 'Elena', apellidos: 'Gutiérrez Lozano', cmp: '000008', especialidad: 'Medicina General',
    horario: [...tramo([L, MA, MI, J, V, S], '08:00', '13:00'), ...tramo([L, MA, MI, J, V], '16:00', '19:00')],
    tarifas: tarifas([30, 80], [30, 50]),
    bloqueos: [{ diaHabil: 2, horaInicio: '10:00', horaFin: '11:00', motivo: 'Reunión administrativa' }] },
  { dni: '10000009', nombres: 'Víctor', apellidos: 'Chávez Ríos', cmp: '000009', especialidad: 'Medicina General',
    horario: tramo([L, MA, MI, J, V], '14:00', '20:00'), tarifas: tarifas([30, 70], [30, 45]) },
];

// [documento, día hábil del médico (negativo = pasado), hora, estado, estado del pago, cancelada por, observación, DNI del médico]
// RN-09: cada paciente tiene como máximo una cita activa (PENDIENTE_PAGO o PROGRAMADA) en total.
const CITAS = [
  ['70000001', -20, '09:00', 'ATENDIDA', 'VALIDADO'],
  ['70000002', -20, '10:00', 'ATENDIDA', 'VALIDADO'],
  ['70000003', -19, '09:00', 'ATENDIDA', 'VALIDADO'],
  ['70000004', -19, '11:00', 'ATENDIDA', 'VALIDADO'],
  ['70000005', -18, '09:00', 'ATENDIDA', 'VALIDADO'],
  ['70000006', -18, '10:00', 'ATENDIDA', 'VALIDADO'],
  ['70000007', -17, '09:00', 'ATENDIDA', 'VALIDADO'],
  ['70000008', -17, '11:00', 'ATENDIDA', 'VALIDADO'],
  ['70000009', -16, '09:00', 'ATENDIDA', 'VALIDADO'],
  ['70000010', -16, '10:00', 'ATENDIDA', 'VALIDADO'],
  ['70000011', -15, '09:00', 'NO_ASISTIO', 'VALIDADO'],
  ['70000012', -14, '10:00', 'NO_ASISTIO', 'VALIDADO'],
  ['70000013', -13, '09:00', 'CANCELADA', null, 'SISTEMA', 'Tiempo de reserva vencido'],
  ['70000014', -12, '10:00', 'CANCELADA', null, 'SISTEMA', 'Tiempo de reserva vencido'],
  ['70000015', -11, '11:00', 'CANCELADA', null, 'SISTEMA', 'Tiempo de reserva vencido'],
  ['70000001', -10, '09:00', 'ATENDIDA', 'VALIDADO'],
  ['70000002', -10, '10:00', 'ATENDIDA', 'VALIDADO'],
  ['70000003', -9, '09:00', 'ATENDIDA', 'VALIDADO'],
  ['70000004', -8, '11:00', 'NO_ASISTIO', 'VALIDADO'],
  ['70000016', -7, '09:00', 'CANCELADA', 'POR_VALIDAR', 'MEDICO', 'El médico no atenderá ese día por congreso'],
  ['70000018', -6, '09:00', 'CANCELADA', 'RECHAZADO', 'MEDICO', 'Pago rechazado: constancia ilegible'],
  ['001000027', 1, '11:00', 'PENDIENTE_PAGO', null],
  ['70000001', 1, '09:00', 'PROGRAMADA', 'VALIDADO'],
  ['70000005', 2, '09:00', 'PROGRAMADA', 'VALIDADO'],
  ['70000019', 2, '11:00', 'CANCELADA', 'RECHAZADO', 'MEDICO', 'Pago rechazado: el monto no coincide con la tarifa'],
  ['70000002', 3, '09:00', 'PROGRAMADA', 'POR_VALIDAR'],
  ['70000017', 3, '10:00', 'CANCELADA', null, 'MEDICO', 'Reserva duplicada por error del paciente'],
  ['70000020', 4, '09:00', 'PROGRAMADA', 'VALIDADO'],
  ['70000021', 5, '10:00', 'PROGRAMADA', 'VALIDADO'],
  ['70000022', 6, '11:00', 'PROGRAMADA', 'VALIDADO'],
  ['70000023', 7, '09:00', 'PROGRAMADA', 'POR_VALIDAR'],
  ['70000024', 8, '10:00', 'PROGRAMADA', 'POR_VALIDAR'],
  ['70000025', 9, '11:00', 'PROGRAMADA', 'POR_VALIDAR'],
  ['001000026', 10, '09:00', 'PROGRAMADA', 'POR_VALIDAR'],
  // Otros médicos
  ['70000011', -9, '15:00', 'ATENDIDA', 'VALIDADO', null, null, '10000002'],
  ['70000006', 2, '16:00', 'PROGRAMADA', 'VALIDADO', null, null, '10000002'],
  ['70000007', 3, '15:00', 'PROGRAMADA', 'POR_VALIDAR', null, null, '10000002'],
  ['70000012', -5, '09:00', 'ATENDIDA', 'VALIDADO', null, null, '10000004'],
  ['70000008', 1, '08:00', 'PROGRAMADA', 'VALIDADO', null, null, '10000004'],
  ['70000009', 2, '14:00', 'PROGRAMADA', 'POR_VALIDAR', null, null, '10000005'],
  ['70000013', -4, '09:00', 'ATENDIDA', 'VALIDADO', null, null, '10000008'],
  ['70000010', 1, '08:30', 'PROGRAMADA', 'VALIDADO', null, null, '10000008'],
  ['70000014', -3, '09:00', 'NO_ASISTIO', 'VALIDADO', null, null, '10000007'],
];

/** n-ésimo día con horario contando desde hoy (positivo = futuro, negativo = pasado). */
function diaHabil(n, horarioSemanal, hoy) {
  const dias = new Set(horarioSemanal.map((t) => t.diaSemana));
  const paso = n > 0 ? 1 : -1;
  let fecha = hoy;
  let encontrados = 0;
  while (encontrados < Math.abs(n)) {
    fecha = sumarDias(fecha, paso);
    if (dias.has(diaSemana(fecha))) encontrados++;
  }
  return fecha;
}

/** Constancia de ejemplo en PDF para que "Ver constancia" funcione con los datos de prueba. */
function constanciaEjemplo(numero, monto) {
  return new Promise((resolve) => {
    const doc = new PDFDocument({ size: 'A6', margin: 24 });
    const partes = [];
    doc.on('data', (p) => partes.push(p));
    doc.on('end', () => resolve(Buffer.concat(partes)));
    doc.fontSize(16).fillColor('#742284').text('¡Yapeaste!');
    doc.moveDown().fontSize(22).fillColor('black').text(`S/ ${monto.toFixed(2)}`);
    doc.moveDown().fontSize(9).fillColor('#64748b').text(`Constancia de ejemplo · cita ${String(numero).padStart(6, '0')}`);
    doc.text('Datos de prueba: no corresponde a un pago real.');
    doc.end();
  });
}

async function seed() {
  await conectar();
  await Promise.all([Cita.deleteMany({}), Usuario.deleteMany({}), Consultorio.deleteMany({}), Contador.deleteMany({})]);
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));

  const hash = await bcrypt.hash(CONTRASENA, 10);
  const consultorio = await Consultorio.create({
    nombre: 'Medifast',
    direccion: 'Trujillo, La Libertad',
    diasAnticipacionMin: 1,
    diasAnticipacionMax: 30,
    minutosBloque: 30,
    minutosApartado: 15,
  });

  const hoyInicial = fechaLima();
  const medicos = await Usuario.insertMany(
    MEDICOS.map((m) => ({
      tipoDocumento: 'DNI',
      numeroDocumento: m.dni,
      passwordHash: hash,
      rol: ROLES.MEDICO,
      nombres: m.nombres,
      apellidos: m.apellidos,
      perfilMedico: {
        consultorioId: consultorio._id,
        cmp: m.cmp,
        especialidad: m.especialidad,
        tarifas: m.tarifas,
        horarioSemanal: m.horario,
        bloqueos: (m.bloqueos ?? []).map(({ diaHabil: n, horaInicio = null, horaFin = null, motivo }) => ({
          fecha: diaHabil(n, m.horario, hoyInicial),
          horaInicio,
          horaFin,
          motivo,
        })),
      },
    })),
  );
  const medicoPorDni = new Map(medicos.map((m) => [m.numeroDocumento, m]));

  const pacientes = await Usuario.insertMany(
    PACIENTES.map(([tipoDocumento, numeroDocumento, nombres, apellidos, nacimiento], i) => ({
      tipoDocumento,
      numeroDocumento,
      passwordHash: hash,
      rol: ROLES.PACIENTE,
      nombres,
      apellidos,
      perfilPaciente: {
        fechaNacimiento: new Date(`${nacimiento}T00:00:00Z`),
        celular: `987${String(i + 1).padStart(6, '0')}`,
        correo: `${nombres}.${apellidos.split(' ')[0]}@correo.test`
          .normalize('NFD')
          .replace(/[̀-ͯ]/g, '')
          .toLowerCase(),
      },
    })),
  );
  const porDocumento = new Map(pacientes.map((p) => [p.numeroDocumento, p]));

  const carpeta = path.resolve(env.uploadsDir);
  await fs.mkdir(carpeta, { recursive: true });
  const ahora = new Date();
  const hoy = fechaLima(ahora);
  const atendidos = new Set();

  const citas = CITAS.map(([documento, dia, hora, estado, estadoPago, canceladaPor = null, observacion = null, dniMedico = '10000001']) => {
    const medico = medicoPorDni.get(dniMedico);
    return { documento, dia, hora, estado, estadoPago, canceladaPor, observacion, medico, fecha: diaHabil(dia, medico.perfilMedico.horarioSemanal, hoy) };
  });
  // RN-02 depende del orden: se procesan en orden cronológico.
  citas.sort((a, b) => `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`));

  for (const [i, { documento, hora, estado, estadoPago, canceladaPor, observacion, medico, fecha }] of citas.entries()) {
    const numero = i + 1;
    const paciente = porDocumento.get(documento);
    const claveAtencion = `${documento}:${medico.numeroDocumento}`;
    const tipo = atendidos.has(claveAtencion) ? TIPOS_CITA.CONTROL : TIPOS_CITA.NUEVO;
    const { duracionMin, precio } = medico.perfilMedico.tarifas.find((t) => t.tipoCita === tipo);
    // Igual que la reserva: la cita ocupa bloques completos (45 min = 2 bloques de 30).
    const cantidad = Math.ceil(duracionMin / consultorio.minutosBloque);
    const horaFin = minutosAHora(horaAMinutos(hora) + cantidad * consultorio.minutosBloque);
    const slots = [];
    for (let m = horaAMinutos(hora); m < horaAMinutos(horaFin); m += consultorio.minutosBloque) {
      slots.push(instante(fecha, minutosAHora(m)));
    }
    const creado =
      estado === 'PENDIENTE_PAGO'
        ? ahora
        : new Date(Math.min(instante(sumarDias(fecha, -2), '18:00').getTime(), ahora.getTime() - 3_600_000));

    let pago;
    if (estadoPago) {
      const pdf = await constanciaEjemplo(numero, precio);
      const ruta = path.join(carpeta, `${randomUUID()}.pdf`);
      await fs.writeFile(ruta, pdf);
      pago = {
        monto: precio,
        nroOperacion: numero % 3 === 0 ? null : String(numero * 7919).padStart(8, '0'),
        comprobanteRuta: path.relative(process.cwd(), ruta).split(path.sep).join('/'),
        comprobanteTipo: 'application/pdf',
        estado: estadoPago,
        fechaPago: new Date(creado.getTime() + 10 * 60_000),
        validadoEn:
          estadoPago === 'POR_VALIDAR'
            ? null
            : new Date(Math.min(creado.getTime() + 3 * 3_600_000, ahora.getTime() - 30 * 60_000)),
      };
    }

    const cita = new Cita({
      numero,
      pacienteId: paciente._id,
      medicoId: medico._id,
      tipoCita: tipo,
      estado,
      fecha,
      horaInicio: hora,
      horaFin,
      inicio: slots[0],
      slots,
      expiraEn: estado === 'PENDIENTE_PAGO' ? new Date(ahora.getTime() + consultorio.minutosApartado * 60_000) : null,
      observacion,
      canceladaPor,
      paciente: { nombres: paciente.nombres, apellidos: paciente.apellidos, tipoDocumento: paciente.tipoDocumento, numeroDocumento: paciente.numeroDocumento },
      medico: { nombres: medico.nombres, apellidos: medico.apellidos, especialidad: medico.perfilMedico.especialidad },
      pago,
    });
    cita.activa = ESTADOS_ACTIVOS.includes(estado);
    cita.createdAt = creado;
    cita.updatedAt = pago?.validadoEn ?? pago?.fechaPago ?? creado;
    await cita.save({ timestamps: false });
    if (estado === 'ATENDIDA') atendidos.add(claveAtencion);
  }
  await Contador.create({ _id: 'cita', valor: citas.length });

  logger.info(
    `Seed listo: 1 consultorio, ${medicos.length} médicos, ${pacientes.length} pacientes, ${citas.length} citas. Contraseña: ${CONTRASENA}`,
  );
}

seed()
  .catch((error) => {
    logger.error(`Seed falló: ${error.message}`, error.stack);
    process.exitCode = 1;
  })
  .finally(() => desconectar());
