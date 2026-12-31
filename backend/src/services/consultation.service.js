import Appointment from "../models/Appointment.js";
import Consultation from "../models/Consultation.js";
import Doctor from "../models/Doctor.js";
import Prescription from "../models/Prescription.js";
import User from "../models/User.js";
import { AppError } from "../utils/app-error.js";
import { isConsultationStartAllowed } from "../utils/consultation-window.js";

const CONSULTATION_APPOINTMENT_STATUSES = ["confirmed", "completed"];

function requireAppointmentId(appointmentId) {
  if (!/^[a-f\d]{24}$/i.test(appointmentId)) {
    throw new AppError(404, "APPOINTMENT_NOT_FOUND", "Appointment was not found.");
  }
}

async function findDoctor(userId) {
  const doctor = await Doctor.findOne({ userId }).select("_id");
  if (!doctor) {
    throw new AppError(409, "DOCTOR_PROFILE_REQUIRED", "Complete your doctor profile first.");
  }
  return doctor;
}

async function findPatient(userId) {
  const patient = await User.findOne({
    _id: userId,
    role: "patient",
    accountStatus: "active",
  }).select("_id");
  if (!patient) {
    throw new AppError(404, "PATIENT_NOT_FOUND", "Patient account was not found.");
  }
  return patient;
}

function consultationSummary(consultation) {
  if (!consultation) return null;
  return {
    id: consultation._id.toString(),
    status: consultation.status,
    startedAt: consultation.startedAt,
    completedAt: consultation.completedAt,
  };
}

function serializePrescription(prescription) {
  return {
    id: prescription._id.toString(),
    issuedAt: prescription.issuedAt,
    notes: prescription.notes || "",
    items: (prescription.items || []).map((item) => ({
      medication: item.medication,
      dosage: item.dosage,
      route: item.route,
      frequency: item.frequency,
      duration: item.duration,
      instructions: item.instructions,
    })),
  };
}

function serializeConsultationAppointment(appointment, consultation) {
  return {
    id: appointment._id.toString(),
    appointmentCode: appointment.appointmentCode,
    appointmentStatus: appointment.status,
    startAt: appointment.startAt,
    endAt: appointment.endAt,
    timeZone: appointment.timeZone,
    doctorName: appointment.doctorId?.userId
      ? `${appointment.doctorId.userId.firstName} ${appointment.doctorId.userId.lastName}`
      : "",
    patientName: appointment.patientId
      ? `${appointment.patientId.firstName} ${appointment.patientId.lastName}`
      : "",
    consultation: consultationSummary(consultation),
  };
}

async function listConsultationAppointments(filter, roleId) {
  const appointments = await Appointment.find({
    ...filter,
    status: { $in: CONSULTATION_APPOINTMENT_STATUSES },
  })
    .select("appointmentCode status startAt endAt timeZone doctorId patientId")
    .populate({
      path: "doctorId",
      select: "userId",
      populate: { path: "userId", select: "firstName lastName" },
    })
    .populate({ path: "patientId", select: "firstName lastName" })
    .sort({ startAt: -1 })
    .limit(100)
    .lean();
  if (!appointments.length) return [];

  const appointmentIds = appointments.map((appointment) => appointment._id);
  const consultationFilter = { appointmentId: { $in: appointmentIds } };
  if (filter.doctorId) consultationFilter.doctorId = roleId;
  if (filter.patientId) consultationFilter.patientId = roleId;
  const consultations = await Consultation.find(consultationFilter)
    .select("appointmentId status startedAt completedAt")
    .lean();
  const consultationByAppointment = new Map(
    consultations.map((consultation) => [
      consultation.appointmentId.toString(),
      consultation,
    ]),
  );
  return appointments.map((appointment) =>
    serializeConsultationAppointment(
      appointment,
      consultationByAppointment.get(appointment._id.toString()),
    ),
  );
}

async function loadAppointmentDetails(appointmentId, role, roleId) {
  requireAppointmentId(appointmentId);
  const filter = { _id: appointmentId };
  if (role === "doctor") filter.doctorId = roleId;
  else filter.patientId = roleId;

  const appointment = await Appointment.findOne(filter)
    .select("appointmentCode status startAt endAt timeZone doctorId patientId")
    .populate({
      path: "doctorId",
      select: "userId",
      populate: { path: "userId", select: "firstName lastName" },
    })
    .populate({ path: "patientId", select: "firstName lastName" })
    .lean();
  if (!appointment) {
    throw new AppError(404, "APPOINTMENT_NOT_FOUND", "Appointment was not found.");
  }

  const consultation = await Consultation.findOne({
    appointmentId: appointment._id,
    doctorId: appointment.doctorId._id,
    patientId: appointment.patientId._id,
  })
    .select("+clinicalNotes")
    .lean();
  const prescriptions = consultation
    ? await Prescription.find({
        consultationId: consultation._id,
        doctorId: appointment.doctorId._id,
        patientId: appointment.patientId._id,
      })
        .select("+items +notes")
        .sort({ issuedAt: -1 })
        .lean()
    : [];
  const doctorUser = appointment.doctorId.userId;
  const patientUser = appointment.patientId;
  const patientCanViewClinicalRecord =
    role === "doctor" || consultation?.status === "completed";

  return {
    appointment: {
      id: appointment._id.toString(),
      appointmentCode: appointment.appointmentCode,
      status: appointment.status,
      startAt: appointment.startAt,
      endAt: appointment.endAt,
      timeZone: appointment.timeZone,
      doctor: doctorUser
        ? {
            name: `${doctorUser.firstName} ${doctorUser.lastName}`,
          }
        : null,
      patient: patientUser
        ? {
            name: `${patientUser.firstName} ${patientUser.lastName}`,
          }
        : null,
    },
    consultation: consultation
      ? {
          ...consultationSummary(consultation),
          clinicalNotes: patientCanViewClinicalRecord
            ? consultation.clinicalNotes || ""
            : "",
        }
      : null,
    prescriptions:
      patientCanViewClinicalRecord || role === "doctor"
        ? prescriptions.map(serializePrescription)
        : [],
  };
}

export async function getDoctorConsultationAppointments(userId) {
  const doctor = await findDoctor(userId);
  return listConsultationAppointments({ doctorId: doctor._id }, doctor._id);
}

export async function getPatientConsultationAppointments(userId) {
  await findPatient(userId);
  return listConsultationAppointments({ patientId: userId }, userId);
}

export async function getDoctorConsultation(userId, appointmentId) {
  const doctor = await findDoctor(userId);
  return loadAppointmentDetails(appointmentId, "doctor", doctor._id);
}

export async function getPatientConsultation(userId, appointmentId) {
  await findPatient(userId);
  return loadAppointmentDetails(appointmentId, "patient", userId);
}

export async function startDoctorConsultation(userId, appointmentId) {
  const doctor = await findDoctor(userId);
  requireAppointmentId(appointmentId);
  const appointment = await Appointment.findOne({
    _id: appointmentId,
    doctorId: doctor._id,
    status: "confirmed",
  }).select("_id patientId startAt endAt");
  if (!appointment) {
    const assignedAppointment = await Appointment.exists({
      _id: appointmentId,
      doctorId: doctor._id,
    });
    if (!assignedAppointment) {
      throw new AppError(404, "APPOINTMENT_NOT_FOUND", "Appointment was not found.");
    }
    throw new AppError(
      409,
      "CONSULTATION_NOT_STARTABLE",
      "Only confirmed appointments can start a consultation.",
    );
  }

  let consultation = await Consultation.findOne({ appointmentId: appointment._id });
  if (consultation) {
    if (consultation.status === "in_progress") {
      return loadAppointmentDetails(appointmentId, "doctor", doctor._id);
    }
    if (consultation.status !== "scheduled") {
      throw new AppError(
        409,
        "CONSULTATION_NOT_STARTABLE",
        "This consultation has already ended or was cancelled.",
      );
    }
  }
  if (!isConsultationStartAllowed(appointment.startAt, appointment.endAt)) {
    throw new AppError(
      409,
      "CONSULTATION_OUTSIDE_WINDOW",
      "A consultation record can be started from 15 minutes before the appointment until 24 hours after its scheduled end.",
    );
  }
  if (consultation) {
    consultation.status = "in_progress";
    consultation.startedAt = new Date();
    await consultation.save();
    return loadAppointmentDetails(appointmentId, "doctor", doctor._id);
  }

  try {
    await Consultation.create({
      appointmentId: appointment._id,
      patientId: appointment.patientId,
      doctorId: doctor._id,
      status: "in_progress",
      startedAt: new Date(),
    });
  } catch (error) {
    if (error?.code !== 11000) throw error;
    consultation = await Consultation.findOne({ appointmentId: appointment._id });
    if (!consultation || consultation.status !== "in_progress") {
      throw new AppError(
        409,
        "CONSULTATION_NOT_STARTABLE",
        "This consultation changed while it was being started. Reload and try again.",
      );
    }
  }
  return loadAppointmentDetails(appointmentId, "doctor", doctor._id);
}

export async function updateDoctorClinicalNotes(userId, appointmentId, notes) {
  const doctor = await findDoctor(userId);
  requireAppointmentId(appointmentId);
  const consultation = await Consultation.findOne({
    appointmentId,
    doctorId: doctor._id,
    status: "in_progress",
  }).select("+clinicalNotes");
  if (!consultation) {
    const assignedConsultation = await Consultation.exists({
      appointmentId,
      doctorId: doctor._id,
    });
    if (!assignedConsultation) {
      throw new AppError(404, "CONSULTATION_NOT_FOUND", "Consultation was not found.");
    }
    throw new AppError(
      409,
      "CONSULTATION_NOT_ACTIVE",
      "Clinical notes can only be updated during an active consultation.",
    );
  }
  consultation.clinicalNotes = notes;
  await consultation.save();
  return loadAppointmentDetails(appointmentId, "doctor", doctor._id);
}

export async function createDoctorPrescription(userId, appointmentId, input) {
  const doctor = await findDoctor(userId);
  requireAppointmentId(appointmentId);
  const consultation = await Consultation.findOne({
    appointmentId,
    doctorId: doctor._id,
    status: "in_progress",
  });
  if (!consultation) {
    const assignedConsultation = await Consultation.exists({
      appointmentId,
      doctorId: doctor._id,
    });
    if (!assignedConsultation) {
      throw new AppError(404, "CONSULTATION_NOT_FOUND", "Consultation was not found.");
    }
    throw new AppError(
      409,
      "CONSULTATION_NOT_ACTIVE",
      "Prescriptions can only be issued during an active consultation.",
    );
  }

  await Prescription.create({
    consultationId: consultation._id,
    patientId: consultation.patientId,
    doctorId: doctor._id,
    items: input.items,
    notes: input.notes,
  });
  return loadAppointmentDetails(appointmentId, "doctor", doctor._id);
}

export async function completeDoctorConsultation(userId, appointmentId) {
  const doctor = await findDoctor(userId);
  requireAppointmentId(appointmentId);
  const consultation = await Consultation.findOne({
    appointmentId,
    doctorId: doctor._id,
  }).select("+clinicalNotes");
  if (!consultation) {
    throw new AppError(404, "CONSULTATION_NOT_FOUND", "Consultation was not found.");
  }
  if (consultation.status === "completed") {
    return loadAppointmentDetails(appointmentId, "doctor", doctor._id);
  }
  if (consultation.status !== "in_progress") {
    throw new AppError(
      409,
      "CONSULTATION_NOT_ACTIVE",
      "Only an active consultation can be completed.",
    );
  }

  const completedAppointment = await Appointment.findOneAndUpdate(
    {
      _id: appointmentId,
      doctorId: doctor._id,
      status: "confirmed",
    },
    {
      $set: { status: "completed" },
      $unset: { reservationKey: 1 },
    },
    { new: true, runValidators: true },
  );
  if (
    !completedAppointment &&
    !(await Appointment.exists({
      _id: appointmentId,
      doctorId: doctor._id,
      status: "completed",
    }))
  ) {
    throw new AppError(
      409,
      "APPOINTMENT_NOT_COMPLETABLE",
      "The appointment changed and could not be completed.",
    );
  }

  consultation.status = "completed";
  consultation.completedAt = new Date();
  await consultation.save();
  return loadAppointmentDetails(appointmentId, "doctor", doctor._id);
}

export async function listDoctorPrescriptions(userId) {
  const doctor = await findDoctor(userId);
  const prescriptions = await Prescription.find({ doctorId: doctor._id })
    .select("+items +notes")
    .sort({ issuedAt: -1 })
    .limit(100)
    .lean();
  if (!prescriptions.length) return [];

  const consultations = await Consultation.find({
    _id: { $in: prescriptions.map((prescription) => prescription.consultationId) },
    doctorId: doctor._id,
  })
    .select("appointmentId")
    .lean();
  const appointmentIds = consultations.map((consultation) => consultation.appointmentId);
  const appointments = await Appointment.find({
    _id: { $in: appointmentIds },
    doctorId: doctor._id,
  })
    .select("appointmentCode patientId")
    .populate({ path: "patientId", select: "firstName lastName" })
    .lean();
  const consultationById = new Map(
    consultations.map((consultation) => [
      consultation._id.toString(),
      consultation,
    ]),
  );
  const appointmentById = new Map(
    appointments.map((appointment) => [appointment._id.toString(), appointment]),
  );

  return prescriptions.map((prescription) => {
    const consultation = consultationById.get(prescription.consultationId.toString());
    const appointment = consultation
      ? appointmentById.get(consultation.appointmentId.toString())
      : null;
    return {
      ...serializePrescription(prescription),
      appointmentId: appointment?._id.toString() || "",
      appointmentCode: appointment?.appointmentCode || "",
      patient: appointment?.patientId
        ? {
            firstName: appointment.patientId.firstName,
            lastName: appointment.patientId.lastName,
          }
        : null,
    };
  });
}
