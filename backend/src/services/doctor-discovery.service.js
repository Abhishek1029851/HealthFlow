import Availability from "../models/Availability.js";
import Doctor from "../models/Doctor.js";
import Review from "../models/Review.js";
import Specialization from "../models/Specialization.js";
import { AppError } from "../utils/app-error.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildDirectoryStages(query, specializationId) {
  const doctorMatch = { registrationStatus: "approved" };
  if (specializationId) doctorMatch.specializations = specializationId;

  const feeRange = {};
  if (query.minFeeCents !== undefined) feeRange.$gte = query.minFeeCents;
  if (query.maxFeeCents !== undefined) feeRange.$lte = query.maxFeeCents;
  if (Object.keys(feeRange).length) doctorMatch.consultationFeeCents = feeRange;

  if (query.location) {
    const locationRegex = new RegExp(escapeRegex(query.location), "i");
    doctorMatch.$or = [
      { "location.city": locationRegex },
      { "location.region": locationRegex },
      { "location.country": locationRegex },
    ];
  }

  const stages = [
    { $match: doctorMatch },
    {
      $lookup: {
        from: "users",
        localField: "userId",
        foreignField: "_id",
        as: "user",
      },
    },
    { $unwind: "$user" },
    { $match: { "user.role": "doctor", "user.accountStatus": "active" } },
    {
      $lookup: {
        from: "specializations",
        localField: "specializations",
        foreignField: "_id",
        as: "specializationDocs",
      },
    },
    { $match: { "specializationDocs.isActive": true } },
  ];

  if (query.q) {
    const queryRegex = new RegExp(escapeRegex(query.q), "i");
    stages.push({
      $addFields: {
        providerFullName: {
          $concat: ["Dr. ", "$user.firstName", " ", "$user.lastName"],
        },
      },
    });
    stages.push({
      $match: {
        $or: [
          { providerFullName: queryRegex },
          { "user.firstName": queryRegex },
          { "user.lastName": queryRegex },
          { "specializationDocs.name": queryRegex },
          { "location.city": queryRegex },
          { "location.region": queryRegex },
          { "location.country": queryRegex },
        ],
      },
    });
  }

  return stages;
}

export async function searchApprovedDoctors(query) {
  let specializationId;
  if (query.specialization) {
    const specialization = await Specialization.findOne({
      slug: query.specialization,
      isActive: true,
    })
      .select("_id")
      .lean();
    if (!specialization) {
      return {
        doctors: [],
        pagination: {
          page: query.page,
          limit: query.limit,
          total: 0,
          pages: 0,
        },
      };
    }
    specializationId = specialization._id;
  }

  const stages = buildDirectoryStages(query, specializationId);
  const skip = (query.page - 1) * query.limit;
  const [results, countResult] = await Promise.all([
    Doctor.aggregate([
      ...stages,
      {
        $lookup: {
          from: "reviews",
          let: { doctorId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$doctorId", "$$doctorId"] },
                    { $eq: ["$status", "published"] },
                  ],
                },
              },
            },
            {
              $group: {
                _id: null,
                averageRating: { $avg: "$rating" },
                reviewCount: { $sum: 1 },
              },
            },
          ],
          as: "reviewSummary",
        },
      },
      {
        $addFields: {
          averageRating: {
            $ifNull: [{ $arrayElemAt: ["$reviewSummary.averageRating", 0] }, null],
          },
          reviewCount: {
            $ifNull: [{ $arrayElemAt: ["$reviewSummary.reviewCount", 0] }, 0],
          },
        },
      },
      { $sort: { averageRating: -1, createdAt: -1, _id: 1 } },
      {
        $project: {
          id: { $toString: "$_id" },
          firstName: "$user.firstName",
          lastName: "$user.lastName",
          specializations: {
            $map: {
              input: {
                $filter: {
                  input: "$specializationDocs",
                  as: "specialization",
                  cond: { $eq: ["$$specialization.isActive", true] },
                },
              },
              as: "specialization",
              in: {
                id: "$$specialization._id",
                name: "$$specialization.name",
                slug: "$$specialization.slug",
              },
            },
          },
          qualifications: 1,
          yearsExperience: 1,
          consultationFeeCents: 1,
          currency: 1,
          location: 1,
          timeZone: 1,
          averageRating: 1,
          reviewCount: 1,
        },
      },
      { $skip: skip },
      { $limit: query.limit },
    ]),
    Doctor.aggregate([...stages, { $count: "total" }]),
  ]);
  const total = countResult[0]?.total || 0;

  return {
    doctors: results,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
}

export async function getPublicDoctorProfile(doctorId) {
  if (!/^[a-f\d]{24}$/i.test(doctorId)) {
    throw new AppError(404, "DOCTOR_NOT_FOUND", "Approved doctor profile was not found.");
  }

  const doctor = await Doctor.findOne({
    _id: doctorId,
    registrationStatus: "approved",
  })
    .populate({
      path: "userId",
      match: { role: "doctor", accountStatus: "active" },
      select: "firstName lastName",
    })
    .populate({ path: "specializations", match: { isActive: true }, select: "name slug" });

  if (!doctor || !doctor.userId || !doctor.specializations.length) {
    throw new AppError(404, "DOCTOR_NOT_FOUND", "Approved doctor profile was not found.");
  }

  const [schedules, ratingSummary, reviews] = await Promise.all([
    Availability.find({ doctorId: doctor._id, kind: "weekly" })
      .select("weekday slots")
      .sort({ weekday: 1 })
      .lean(),
    Review.aggregate([
      { $match: { doctorId: doctor._id, status: "published" } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: "$rating" },
          reviewCount: { $sum: 1 },
        },
      },
    ]),
    Review.find({ doctorId: doctor._id, status: "published" })
      .select("rating comment createdAt")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  return {
    id: doctor._id.toString(),
    firstName: doctor.userId.firstName,
    lastName: doctor.userId.lastName,
    specializations: doctor.specializations.map((specialization) => ({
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
    averageRating: ratingSummary[0]?.averageRating ?? null,
    reviewCount: ratingSummary[0]?.reviewCount ?? 0,
    availability: schedules.map((schedule) => ({
      weekday: schedule.weekday,
      slots: schedule.slots,
    })),
    reviews: reviews.map((review) => ({
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
    })),
  };
}
