import Appointment from "../models/Appointment.js";
import Doctor from "../models/Doctor.js";
import RefreshSession from "../models/RefreshSession.js";
import Specialization from "../models/Specialization.js";
import User from "../models/User.js";
import { AppError } from "../utils/app-error.js";

function requireObjectId(value, resourceName) {
  if (!/^[a-f\d]{24}$/i.test(value)) {
    throw new AppError(404, `${resourceName.toUpperCase()}_NOT_FOUND`, `${resourceName} was not found.`);
  }
}

function serializeUser(user) {
  return {
    id: user._id.toString(),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phoneNumber: user.phoneNumber,
    timeZone: user.timeZone,
    accountStatus: user.accountStatus,
    createdAt: user.createdAt,
  };
}

function serializeDoctor(doctor) {
  const user = doctor.userId;
  return {
    id: doctor._id.toString(),
    user: user ? serializeUser(user) : null,
    specializations: (doctor.specializations || []).map((specialization) => ({
      id: specialization._id.toString(),
      name: specialization.name,
      slug: specialization.slug,
    })),
    qualifications: doctor.qualifications,
    yearsExperience: doctor.yearsExperience,
    consultationFeeCents: doctor.consultationFeeCents,
    currency: doctor.currency,
    bio: doctor.bio,
    location: doctor.location,
    timeZone: doctor.timeZone,
    registrationStatus: doctor.registrationStatus,
    reviewedAt: doctor.reviewedAt,
    rejectionReason: doctor.rejectionReason,
    createdAt: doctor.createdAt,
  };
}

function serializeAppointment(appointment) {
  const doctorUser = appointment.doctorId?.userId;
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
    patient: patient
      ? {
          name: `${patient.firstName} ${patient.lastName}`,
        }
      : null,
    doctor: doctorUser
      ? {
          name: `${doctorUser.firstName} ${doctorUser.lastName}`,
          specializations: (appointment.doctorId.specializations || []).map(
            (specialization) => specialization.name,
          ),
        }
      : null,
  };
}

function pagination(page, limit, total) {
  return {
    page,
    limit,
    total,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

function escapedSearch(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function getAdminDashboard() {
  const [
    totalPatients,
    totalDoctorProfiles,
    totalAppointments,
    pendingDoctorApprovals,
    pendingAppointments,
    totalSpecializations,
  ] = await Promise.all([
    User.countDocuments({ role: "patient" }),
    Doctor.countDocuments(),
    Appointment.countDocuments(),
    Doctor.countDocuments({ registrationStatus: "pending" }),
    Appointment.countDocuments({ status: "pending" }),
    Specialization.countDocuments(),
  ]);
  return {
    totalPatients,
    totalDoctors: totalDoctorProfiles,
    totalAppointments,
    pendingDoctorApprovals,
    pendingAppointments,
    totalSpecializations,
  };
}

export async function listAdminDoctors({ registrationStatus, page, limit }) {
  const filter = registrationStatus ? { registrationStatus } : {};
  const [total, doctors] = await Promise.all([
    Doctor.countDocuments(filter),
    Doctor.find(filter)
      .populate({
        path: "userId",
        select: "firstName lastName email phoneNumber timeZone accountStatus createdAt",
      })
      .populate({ path: "specializations", select: "name slug" })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);
  return {
    doctors: doctors.map(serializeDoctor),
    pagination: pagination(page, limit, total),
  };
}

export async function reviewAdminDoctor(adminId, doctorId, input) {
  requireObjectId(doctorId, "Doctor");
  const doctor = await Doctor.findById(doctorId);
  if (!doctor) {
    throw new AppError(404, "DOCTOR_NOT_FOUND", "Doctor profile was not found.");
  }

  doctor.registrationStatus = input.decision === "approve" ? "approved" : "rejected";
  doctor.reviewedBy = adminId;
  doctor.reviewedAt = new Date();
  doctor.rejectionReason =
    input.decision === "reject" ? input.rejectionReason : "";
  await doctor.save();
  await doctor.populate([
    {
      path: "userId",
      select: "firstName lastName email phoneNumber timeZone accountStatus createdAt",
    },
    { path: "specializations", select: "name slug" },
  ]);
  return serializeDoctor(doctor);
}

async function updateAccountStatus(user, accountStatus) {
  if (user.accountStatus !== accountStatus) {
    await RefreshSession.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    const updatedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        role: user.role,
        accountStatus: user.accountStatus,
      },
      { $set: { accountStatus } },
      { new: true, runValidators: true },
    ).select("firstName lastName email phoneNumber timeZone accountStatus createdAt");
    if (!updatedUser) {
      throw new AppError(
        409,
        "ACCOUNT_STATUS_CHANGED",
        "This account status changed elsewhere. Reload and try again.",
      );
    }
    return serializeUser(updatedUser);
  }
  return serializeUser(user);
}

export async function setAdminDoctorAccountStatus(doctorId, accountStatus) {
  requireObjectId(doctorId, "Doctor");
  const doctor = await Doctor.findById(doctorId).select("userId");
  if (!doctor) {
    throw new AppError(404, "DOCTOR_NOT_FOUND", "Doctor profile was not found.");
  }
  const user = await User.findOne({ _id: doctor.userId, role: "doctor" });
  if (!user) {
    throw new AppError(404, "DOCTOR_NOT_FOUND", "Doctor account was not found.");
  }
  return updateAccountStatus(user, accountStatus);
}

export async function listAdminPatients({ accountStatus, q, page, limit }) {
  const filter = { role: "patient" };
  if (accountStatus) filter.accountStatus = accountStatus;
  if (q) {
    filter.$and = q.split(/\s+/).map((term) => {
      const search = new RegExp(escapedSearch(term), "i");
      return {
        $or: [
          { firstName: search },
          { lastName: search },
          { email: search },
        ],
      };
    });
  }
  const [total, patients] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .select("firstName lastName email phoneNumber timeZone accountStatus createdAt")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);
  return {
    patients: patients.map(serializeUser),
    pagination: pagination(page, limit, total),
  };
}

export async function setAdminPatientAccountStatus(patientId, accountStatus) {
  requireObjectId(patientId, "Patient");
  const user = await User.findOne({ _id: patientId, role: "patient" });
  if (!user) {
    throw new AppError(404, "PATIENT_NOT_FOUND", "Patient account was not found.");
  }
  return updateAccountStatus(user, accountStatus);
}

export async function listAdminAppointments({ status, q, page, limit }) {
  const filter = {};
  if (status) filter.status = status;
  if (q) filter.appointmentCode = new RegExp(escapedSearch(q), "i");
  const [total, appointments] = await Promise.all([
    Appointment.countDocuments(filter),
    Appointment.find(filter)
      .select(
        "appointmentCode status startAt endAt timeZone consultationFeeCents currency patientId doctorId",
      )
      .populate({ path: "patientId", select: "firstName lastName" })
      .populate({
        path: "doctorId",
        select: "userId specializations",
        populate: [
          { path: "userId", select: "firstName lastName" },
          { path: "specializations", select: "name" },
        ],
      })
      .sort({ startAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);
  return {
    appointments: appointments.map(serializeAppointment),
    pagination: pagination(page, limit, total),
  };
}

export async function listAdminSpecializations() {
  return Specialization.find()
    .select("name slug description isActive createdAt updatedAt")
    .sort({ name: 1 })
    .lean();
}

function serializeSpecialization(specialization) {
  return {
    _id: specialization._id.toString(),
    name: specialization.name,
    slug: specialization.slug,
    description: specialization.description,
    isActive: specialization.isActive,
    createdAt: specialization.createdAt,
    updatedAt: specialization.updatedAt,
  };
}

export async function createAdminSpecialization(input) {
  const specialization = await Specialization.create(input);
  return serializeSpecialization(specialization);
}

export async function updateAdminSpecialization(specializationId, input) {
  requireObjectId(specializationId, "Specialization");
  const specialization = await Specialization.findById(specializationId);
  if (!specialization) {
    throw new AppError(404, "SPECIALIZATION_NOT_FOUND", "Specialization was not found.");
  }
  specialization.set(input);
  await specialization.save();
  return serializeSpecialization(specialization);
}
