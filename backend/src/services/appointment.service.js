import Appointment from "../models/Appointment.js";
import Availability from "../models/Availability.js";
import Doctor from "../models/Doctor.js";
import User from "../models/User.js";
import { AppError } from "../utils/app-error.js";
import {
  createLocalDateTimeResolver,
  getLocalDateString,
} from "../utils/time-zone.js";

const RESERVED_STATUSES = ["pending", "confirmed"];
const APPOINTMENT_FIELDS =
  "appointmentCode status doctorId startAt endAt timeZone consultationFeeCents currency";

function requireObjectId(value, resourceName) {
  if (!/^[a-f\d]{24}$/i.test(value)) {
    throw new AppError(404, `${resourceName.toUpperCase()}_NOT_FOUND`, `${resourceName} was not found.`);
  }
}

function serializeAppointment(appointment) {
  const doctor = appointment.doctorId;
  const doctorUser = doctor?.userId;
  return {
    id: appointment._id.toString(),
    appointmentCode: appointment.appointmentCode,
    status: appointment.status,
    startAt: appointment.startAt,
    endAt: appointment.endAt,
    timeZone: appointment.timeZone,
    consultationFeeCents: appointment.consultationFeeCents,
    currency: appointment.currency,
    doctor:
      doctor && doctorUser
        ? {
            id: doctor._id.toString(),
            name: `${doctorUser.firstName} ${doctorUser.lastName}`,
            specializations: (doctor.specializations || []).map((specialization) => ({
              name: specialization.name,
              slug: specialization.slug,
            })),
          }
        : null,
  };
}

function appointmentByPatientQuery(appointmentId, patientId) {
  return Appointment.findOne({ _id: appointmentId, patientId })
    .select(APPOINTMENT_FIELDS)
    .populate({
      path: "doctorId",
      select: "userId specializations",
      populate: [
        { path: "userId", select: "firstName lastName" },
        { path: "specializations", select: "name slug" },
      ],
    })
    .lean();
}

async function findActivePatient(patientId) {
  const patient = await User.findOne({
    _id: patientId,
    role: "patient",
    accountStatus: "active",
  }).select("_id timeZone");
  if (!patient) {
    throw new AppError(404, "PATIENT_NOT_FOUND", "Patient account was not found.");
  }
  return patient;
}

async function findApprovedDoctor(doctorId) {
  requireObjectId(doctorId, "Doctor");
  const doctor = await Doctor.findOne({
    _id: doctorId,
    registrationStatus: "approved",
  }).select("_id userId timeZone consultationFeeCents currency");
  if (!doctor) {
    throw new AppError(404, "DOCTOR_NOT_FOUND", "Approved doctor profile was not found.");
  }

  const activeUser = await User.exists({
    _id: doctor.userId,
    role: "doctor",
    accountStatus: "active",
  });
  if (!activeUser) {
    throw new AppError(404, "DOCTOR_NOT_FOUND", "Approved doctor profile was not found.");
  }
  return doctor;
}

function minuteOfDay(value) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function timeOfDay(value) {
  const hours = Math.floor(value / 60);
  const minutes = value % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

async function findDateSchedule(doctorId, date) {
  const dateOverride = await Availability.findOne({
    doctorId,
    kind: "date",
    localDate: date,
  })
    .select("slots")
    .lean();
  if (dateOverride) return dateOverride.slots;

  const weekday = new Date(`${date}T00:00:00.000Z`).getUTCDay();
  const weeklySchedule = await Availability.findOne({
    doctorId,
    kind: "weekly",
    weekday,
  })
    .select("slots")
    .lean();
  return weeklySchedule?.slots || [];
}

async function listAvailableSlots(doctor, date, excludeAppointmentId = null) {
  const today = getLocalDateString(new Date(), doctor.timeZone);
  if (date < today) {
    throw new AppError(400, "APPOINTMENT_DATE_PAST", "Choose a future date.");
  }

  const schedule = await findDateSchedule(doctor._id, date);
  const now = new Date();
  const resolveLocalTime = createLocalDateTimeResolver(date, doctor.timeZone);
  const candidates = [];
  for (const range of schedule) {
    if (!range.isAvailable) continue;
    const rangeStart = minuteOfDay(range.startTime);
    const rangeEnd = minuteOfDay(range.endTime);
    for (
      let startMinute = rangeStart;
      startMinute + range.slotDurationMinutes <= rangeEnd;
      startMinute += range.slotDurationMinutes
    ) {
      const startTime = timeOfDay(startMinute);
      const endTime = timeOfDay(startMinute + range.slotDurationMinutes);
      const startAt = resolveLocalTime(startTime);
      const endAt = resolveLocalTime(endTime);
      if (
        !startAt ||
        !endAt ||
        endAt.getTime() - startAt.getTime() !== range.slotDurationMinutes * 60000 ||
        startAt <= now
      ) {
        continue;
      }
      candidates.push({
        startTime,
        endTime,
        startAt,
        endAt,
        durationMinutes: range.slotDurationMinutes,
      });
    }
  }

  if (!candidates.length) return [];

  const busyQuery = {
    doctorId: doctor._id,
    status: { $in: RESERVED_STATUSES },
    startAt: {
      $lt: candidates.reduce(
        (latest, slot) => (slot.endAt > latest ? slot.endAt : latest),
        candidates[0].endAt,
      ),
    },
    endAt: {
      $gt: candidates.reduce(
        (earliest, slot) => (slot.startAt < earliest ? slot.startAt : earliest),
        candidates[0].startAt,
      ),
    },
  };
  if (excludeAppointmentId) busyQuery._id = { $ne: excludeAppointmentId };
  const busyAppointments = await Appointment.find(busyQuery)
    .select("startAt endAt")
    .lean();
  return candidates
    .filter(
      (slot) =>
        !busyAppointments.some(
          (appointment) =>
            slot.startAt < appointment.endAt &&
            slot.endAt > appointment.startAt,
        ),
    )
    .map((slot) => ({
      startTime: slot.startTime,
      endTime: slot.endTime,
      startAt: slot.startAt,
      endAt: slot.endAt,
      durationMinutes: slot.durationMinutes,
    }));
}

function reservationKey(doctorId, startAt) {
  return `${doctorId.toString()}:${startAt.toISOString()}`;
}

function throwOnReservationConflict(error) {
  if (
    error?.code === 11000 &&
    (error.keyPattern?.reservationKey || error.keyValue?.reservationKey)
  ) {
    throw new AppError(
      409,
      "APPOINTMENT_SLOT_TAKEN",
      "That appointment time was just booked. Choose another available time.",
    );
  }
  throw error;
}

async function loadAppointmentForPatient(appointmentId, patientId) {
  const appointment = await appointmentByPatientQuery(appointmentId, patientId);
  if (!appointment) {
    throw new AppError(404, "APPOINTMENT_NOT_FOUND", "Appointment was not found.");
  }
  return serializeAppointment(appointment);
}

export async function getBookingAvailability(patientId, input) {
  await findActivePatient(patientId);
  const doctor = await findApprovedDoctor(input.doctorId);
  const slots = await listAvailableSlots(doctor, input.date);
  return {
    doctorId: doctor._id.toString(),
    date: input.date,
    timeZone: doctor.timeZone,
    slots,
  };
}

export async function createPatientAppointment(patientId, input) {
  await findActivePatient(patientId);
  const doctor = await findApprovedDoctor(input.doctorId);
  const slots = await listAvailableSlots(doctor, input.date);
  const selectedSlot = slots.find((slot) => slot.startTime === input.startTime);
  if (!selectedSlot) {
    throw new AppError(
      409,
      "APPOINTMENT_SLOT_UNAVAILABLE",
      "That time is no longer available. Refresh the schedule and choose another time.",
    );
  }

  let appointment;
  try {
    appointment = await Appointment.create({
      patientId,
      doctorId: doctor._id,
      startAt: selectedSlot.startAt,
      endAt: selectedSlot.endAt,
      timeZone: doctor.timeZone,
      consultationFeeCents: doctor.consultationFeeCents,
      currency: doctor.currency,
      reason: input.reason,
      status: "pending",
    });
  } catch (error) {
    throwOnReservationConflict(error);
  }

  return loadAppointmentForPatient(appointment._id, patientId);
}

export async function getPatientAppointments(patientId, query) {
  const patient = await findActivePatient(patientId);
  const filter = { patientId };
  if (query.status) filter.status = query.status;
  const skip = (query.page - 1) * query.limit;
  const [appointments, total] = await Promise.all([
    Appointment.find(filter)
      .select(APPOINTMENT_FIELDS)
      .populate({
        path: "doctorId",
        select: "userId specializations",
        populate: [
          { path: "userId", select: "firstName lastName" },
          { path: "specializations", select: "name slug" },
        ],
      })
      .sort({ startAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    Appointment.countDocuments(filter),
  ]);
  return {
    appointments: appointments.map(serializeAppointment),
    timeZone: patient.timeZone,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
}

export async function getPatientAppointment(patientId, appointmentId) {
  await findActivePatient(patientId);
  requireObjectId(appointmentId, "Appointment");
  return loadAppointmentForPatient(appointmentId, patientId);
}

export async function cancelPatientAppointment(patientId, appointmentId) {
  await findActivePatient(patientId);
  requireObjectId(appointmentId, "Appointment");
  const now = new Date();
  const cancelled = await Appointment.findOneAndUpdate(
    {
      _id: appointmentId,
      patientId,
      status: { $in: RESERVED_STATUSES },
      startAt: { $gt: now },
    },
    {
      $set: { status: "cancelled" },
      $unset: { reservationKey: 1 },
    },
    { new: true, runValidators: true },
  )
    .select("_id")
    .lean();

  if (!cancelled) {
    const exists = await Appointment.exists({ _id: appointmentId, patientId });
    if (!exists) {
      throw new AppError(404, "APPOINTMENT_NOT_FOUND", "Appointment was not found.");
    }
    throw new AppError(
      409,
      "APPOINTMENT_NOT_CANCELLABLE",
      "This appointment can no longer be cancelled.",
    );
  }
  return loadAppointmentForPatient(appointmentId, patientId);
}

export async function reschedulePatientAppointment(
  patientId,
  appointmentId,
  input,
) {
  await findActivePatient(patientId);
  requireObjectId(appointmentId, "Appointment");
  const now = new Date();
  const existing = await Appointment.findOne({
    _id: appointmentId,
    patientId,
  }).select("doctorId status startAt");
  if (!existing) {
    throw new AppError(404, "APPOINTMENT_NOT_FOUND", "Appointment was not found.");
  }
  if (
    !RESERVED_STATUSES.includes(existing.status) ||
    existing.startAt <= now
  ) {
    throw new AppError(
      409,
      "APPOINTMENT_NOT_RESCHEDULABLE",
      "This appointment can no longer be rescheduled.",
    );
  }

  const doctor = await findApprovedDoctor(existing.doctorId.toString());
  const slots = await listAvailableSlots(
    doctor,
    input.date,
    existing._id,
  );
  const selectedSlot = slots.find((slot) => slot.startTime === input.startTime);
  if (!selectedSlot) {
    throw new AppError(
      409,
      "APPOINTMENT_SLOT_UNAVAILABLE",
      "That time is no longer available. Refresh the schedule and choose another time.",
    );
  }

  let updated;
  try {
    updated = await Appointment.findOneAndUpdate(
      {
        _id: existing._id,
        patientId,
        status: existing.status,
        startAt: { $gt: now, $eq: existing.startAt },
      },
      {
        $set: {
          startAt: selectedSlot.startAt,
          endAt: selectedSlot.endAt,
          timeZone: doctor.timeZone,
          consultationFeeCents: doctor.consultationFeeCents,
          currency: doctor.currency,
          status: "pending",
          reservationKey: reservationKey(doctor._id, selectedSlot.startAt),
        },
      },
      { new: true, runValidators: true },
    )
      .select("_id")
      .lean();
  } catch (error) {
    throwOnReservationConflict(error);
  }

  if (!updated) {
    throw new AppError(
      409,
      "APPOINTMENT_NOT_RESCHEDULABLE",
      "This appointment changed and can no longer be rescheduled.",
    );
  }
  return loadAppointmentForPatient(appointmentId, patientId);
}
