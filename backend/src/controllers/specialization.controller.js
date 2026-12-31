import { listActiveSpecializations } from "../services/specialization.service.js";

export async function listSpecializationsController(_request, response) {
  const specializations = await listActiveSpecializations();
  response.json({ specializations });
}
