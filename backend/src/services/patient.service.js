import Appointment from "../models/Appointment.js";
import User from "../models/User.js";
import { AppError } from "../utils/app-error.js";

const UPCOMING_STATUSES = ["pending", "confirmed"];
const HISTORY_STATUSES = ["completed", "cancelled", "rejected", "no_show"];

function serializeProfile(user) {
  return {
    id: user._id.toString(),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phoneNumber: user.phoneNumber || "",
    timeZone: user.timeZone,
  };
}

async function findPatient(userId) {
  const patient = await User.findOne({
    _id: userId,
    role: "patient",
    accountStatus: "active",
  });
  if (!patient) {
    throw new AppError(404, "PATIENT_NOT_FOUND", "Patient account was not found.");
  }
  return patient;
}

export async function getPatientProfile(userId) {
  const patient = await findPatient(userId);
  return serializeProfile(patient);
}

export async function updatePatientProfile(userId, changes) {
  const profileUpdates = { ...changes };
  if (profileUpdates.phoneNumber === "") profileUpdates.phoneNumber = null;

  const patient = await User.findOneAndUpdate(
    {
      _id: userId,
      role: "patient",
      accountStatus: "active",
    },
    { $set: profileUpdates },
    { new: true, runValidators: true },
  );

  if (!patient) {
    throw new AppError(404, "PATIENT_NOT_FOUND", "Patient account was not found.");
  }
  return serializeProfile(patient);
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
    doctor: doctor && doctorUser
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

function appointmentQuery(patientId, filter) {
  return Appointment.find({ patientId, ...filter })
    .select(
      "appointmentCode doctorId startAt endAt timeZone consultationFeeCents currency status",
    )
    .populate({
      path: "doctorId",
      select: "userId specializations",
      populate: [
        { path: "userId", select: "firstName lastName" },
        { path: "specializations", select: "name slug" },
      ],
    })
    .sort({ startAt: filter.startAt?.$gte ? 1 : -1 })
    .limit(5)
    .lean();
}

export async function getPatientDashboard(userId) {
  const patient = await findPatient(userId);
  const now = new Date();
  const upcomingFilter = {
    status: { $in: UPCOMING_STATUSES },
    startAt: { $gte: now },
  };
  const historyFilter = {
    status: { $in: HISTORY_STATUSES },
    startAt: { $lt: now },
  };

  const [upcomingCount, historyCount, upcoming, history] = await Promise.all([
    Appointment.countDocuments({ patientId: userId, ...upcomingFilter }),
    Appointment.countDocuments({ patientId: userId, ...historyFilter }),
    appointmentQuery(userId, upcomingFilter),
    appointmentQuery(userId, historyFilter),
  ]);

  return {
    timeZone: patient.timeZone,
    upcomingCount,
    historyCount,
    upcomingAppointments: upcoming.map(serializeAppointment),
    recentHistory: history.map(serializeAppointment),
  };
}
