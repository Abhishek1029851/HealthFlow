import Appointment from "../models/Appointment.js";
import Availability from "../models/Availability.js";
import Doctor from "../models/Doctor.js";
import Specialization from "../models/Specialization.js";
import User from "../models/User.js";
import { AppError } from "../utils/app-error.js";

const UPCOMING_STATUSES = ["pending", "confirmed"];
const ALLOWED_APPOINTMENT_STATUSES = [
  "pending",
  "confirmed",
  "rejected",
  "cancelled",
  "completed",
  "no_show",
];

function serializeDoctorProfile(profile) {
  return {
    id: profile._id.toString(),
    specializations: (profile.specializations || []).map((specialization) => ({
      id: specialization._id.toString(),
      name: specialization.name,
      slug: specialization.slug,
    })),
    qualifications: profile.qualifications,
    yearsExperience: profile.yearsExperience,
    consultationFeeCents: profile.consultationFeeCents,
    currency: profile.currency,
    bio: profile.bio,
    location: profile.location,
    timeZone: profile.timeZone,
    registrationStatus: profile.registrationStatus,
    reviewedAt: profile.reviewedAt,
    rejectionReason: profile.rejectionReason,
  };
}

async function findActiveDoctorUser(userId) {
  const user = await User.findOne({
    _id: userId,
    role: "doctor",
    accountStatus: "active",
  }).select("_id");
  if (!user) {
    throw new AppError(404, "DOCTOR_ACCOUNT_NOT_FOUND", "Doctor account was not found.");
  }
  return user;
}

async function findDoctorProfile(userId) {
  return Doctor.findOne({ userId });
}

async function requireDoctorProfile(userId) {
  const doctor = await findDoctorProfile(userId);
  if (!doctor) {
    throw new AppError(
      409,
      "DOCTOR_PROFILE_REQUIRED",
      "Complete your professional profile before managing this feature.",
    );
  }
  return doctor;
}

export async function getDoctorProfile(userId) {
  await findActiveDoctorUser(userId);
  const profile = await Doctor.findOne({ userId }).populate({
    path: "specializations",
    select: "name slug",
  });
  return profile ? serializeDoctorProfile(profile) : null;
}

export async function updateDoctorProfile(userId, input) {
  const user = await findActiveDoctorUser(userId);
  const specializations = await Specialization.find({
    _id: { $in: input.specializationIds },
    isActive: true,
  }).select("_id");

  if (specializations.length !== input.specializationIds.length) {
    throw new AppError(
      400,
      "INVALID_SPECIALIZATION",
      "Choose active specializations from the available list.",
    );
  }

  const profileValues = {
    specializations: specializations.map((specialization) => specialization._id),
    qualifications: input.qualifications,
    yearsExperience: input.yearsExperience,
    consultationFeeCents: input.consultationFeeCents,
    currency: input.currency,
    bio: input.bio,
    location: input.location,
    timeZone: input.timeZone,
    registrationStatus: "pending",
    reviewedBy: null,
    reviewedAt: null,
    rejectionReason: "",
  };

  let profile = await findDoctorProfile(user._id);
  if (profile) {
    profile.set(profileValues);
    await profile.save();
  } else {
    profile = await Doctor.create({ userId: user._id, ...profileValues });
  }

  await profile.populate({ path: "specializations", select: "name slug" });
  return serializeDoctorProfile(profile);
}

export async function getWeeklyAvailability(userId) {
  const doctor = await requireDoctorProfile(userId);
  const schedules = await Availability.find({
    doctorId: doctor._id,
    kind: "weekly",
  })
    .select("weekday slots")
    .sort({ weekday: 1 })
    .lean();

  return schedules.map((schedule) => ({
    weekday: schedule.weekday,
    slots: schedule.slots,
  }));
}

export async function saveWeeklyAvailability(userId, input) {
  const doctor = await requireDoctorProfile(userId);
  let schedule = await Availability.findOne({
    doctorId: doctor._id,
    kind: "weekly",
    weekday: input.weekday,
  });

  if (schedule) {
    schedule.slots = input.slots;
    await schedule.save();
  } else {
    schedule = await Availability.create({
      doctorId: doctor._id,
      kind: "weekly",
      weekday: input.weekday,
      slots: input.slots,
    });
  }

  return {
    weekday: schedule.weekday,
    slots: schedule.slots,
  };
}

function serializeDoctorAppointment(appointment) {
  const patient = appointment.patientId;
  return {
    id: appointment._id.toString(),
    appointmentCode: appointment.appointmentCode,
    status: appointment.status,
    startAt: appointment.startAt,
    endAt: appointment.endAt,
    timeZone: appointment.timeZone,
    consultationFeeCents: appointment.consultationFeeCents,
    currency: appointment.currency,
    reason: appointment.reason || "",
    patient: patient
      ? {
          firstName: patient.firstName,
          lastName: patient.lastName,
        }
      : null,
  };
}

function appointmentListQuery(doctorId, status) {
  const query = { doctorId };
  if (status) query.status = status;

  return Appointment.find(query)
    .select(
      "appointmentCode status startAt endAt timeZone consultationFeeCents currency patientId +reason",
    )
    .populate({ path: "patientId", select: "firstName lastName" })
    .sort({ startAt: -1 })
    .limit(50)
    .lean();
}

export async function getDoctorAppointments(userId, status) {
  if (status && !ALLOWED_APPOINTMENT_STATUSES.includes(status)) {
    throw new AppError(400, "INVALID_APPOINTMENT_STATUS", "The requested appointment status is invalid.");
  }

  const doctor = await requireDoctorProfile(userId);
  const appointments = await appointmentListQuery(doctor._id, status);
  return appointments.map(serializeDoctorAppointment);
}

export async function respondToDoctorAppointment(userId, appointmentId, decision) {
  const doctor = await requireDoctorProfile(userId);
  if (!["accept", "reject"].includes(decision)) {
    throw new AppError(400, "INVALID_APPOINTMENT_DECISION", "Choose accept or reject.");
  }
  if (!/^[a-f\d]{24}$/i.test(appointmentId)) {
    throw new AppError(404, "APPOINTMENT_NOT_FOUND", "Appointment was not found.");
  }

  const now = new Date();
  const nextStatus = decision === "accept" ? "confirmed" : "rejected";
  const update =
    decision === "accept"
      ? { $set: { status: nextStatus } }
      : {
          $set: { status: nextStatus },
          $unset: { reservationKey: 1 },
        };
  const appointment = await Appointment.findOneAndUpdate(
    {
      _id: appointmentId,
      doctorId: doctor._id,
      status: "pending",
      startAt: { $gt: now },
    },
    update,
    { new: true, runValidators: true },
  );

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
      "APPOINTMENT_NOT_ACTIONABLE",
      "Only pending future appointments can be accepted or rejected.",
    );
  }

  await appointment.populate({ path: "patientId", select: "firstName lastName" });
  return serializeDoctorAppointment(appointment);
}

export async function getDoctorPatientDetails(userId, appointmentId) {
  const doctor = await requireDoctorProfile(userId);
  const appointment = await Appointment.findOne({
    _id: appointmentId,
    doctorId: doctor._id,
  })
    .select("appointmentCode startAt endAt timeZone patientId")
    .populate({ path: "patientId", select: "firstName lastName phoneNumber" })
    .lean();

  if (!appointment) {
    throw new AppError(404, "APPOINTMENT_NOT_FOUND", "Appointment was not found.");
  }

  const patient = appointment.patientId;
  if (!patient) {
    throw new AppError(404, "PATIENT_NOT_FOUND", "Patient account was not found.");
  }

  return {
    appointment: {
      id: appointment._id.toString(),
      appointmentCode: appointment.appointmentCode,
      startAt: appointment.startAt,
      endAt: appointment.endAt,
      timeZone: appointment.timeZone,
    },
    patient: {
      firstName: patient.firstName,
      lastName: patient.lastName,
      phoneNumber: patient.phoneNumber || "",
    },
  };
}

export async function getDoctorDashboard(userId) {
  await findActiveDoctorUser(userId);
  const doctor = await findDoctorProfile(userId);
  if (!doctor) {
    return {
      profileStatus: "not_started",
      pendingCount: 0,
      confirmedCount: 0,
      completedCount: 0,
      nextAppointments: [],
    };
  }

  const now = new Date();
  const upcomingFilter = {
    doctorId: doctor._id,
    status: { $in: UPCOMING_STATUSES },
    startAt: { $gte: now },
  };
  const [pendingCount, confirmedCount, completedCount, appointments] =
    await Promise.all([
      Appointment.countDocuments({ ...upcomingFilter, status: "pending" }),
      Appointment.countDocuments({ ...upcomingFilter, status: "confirmed" }),
      Appointment.countDocuments({ doctorId: doctor._id, status: "completed" }),
      Appointment.find(upcomingFilter)
        .select(
          "appointmentCode status startAt endAt timeZone consultationFeeCents currency patientId",
        )
        .populate({ path: "patientId", select: "firstName lastName" })
        .sort({ startAt: 1 })
        .limit(5)
        .lean(),
    ]);

  return {
    profileStatus: doctor.registrationStatus,
    pendingCount,
    confirmedCount,
    completedCount,
    nextAppointments: appointments.map(serializeDoctorAppointment),
  };
}
