const avatarColors = ["lavender", "mint", "peach", "sky"];

export function formatConsultationFee(feeCents, currency = "USD") {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(feeCents / 100);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return `${currency} ${(feeCents / 100).toFixed(2)}`;
  }
}

export function toDoctorCard(doctor) {
  const firstName = doctor.firstName || "";
  const lastName = doctor.lastName || "";
  const name = `Dr. ${firstName} ${lastName}`.trim();
  const id = doctor.id || doctor._id;
  const location = doctor.location
    ? [doctor.location.city, doctor.location.region, doctor.location.country]
        .filter(Boolean)
        .join(", ")
    : "";
  const seed = [...String(id)].reduce(
    (total, character) => total + character.charCodeAt(0),
    0,
  );

  return {
    ...doctor,
    id,
    name,
    initials: `${firstName[0] || ""}${lastName[0] || ""}`.toUpperCase(),
    color: avatarColors[seed % avatarColors.length],
    specialty:
      doctor.specializations?.map((specialization) => specialization.name).join(", ") ||
      "Specialty not listed",
    credentials:
      doctor.qualifications?.length > 0
        ? doctor.qualifications.join(", ")
        : "Qualifications not listed",
    experience: doctor.yearsExperience,
    rating: doctor.averageRating,
    reviewCount: doctor.reviewCount || 0,
    fee: doctor.consultationFeeCents / 100,
    currency: doctor.currency || "USD",
    location: location || "Location not listed",
  };
}
