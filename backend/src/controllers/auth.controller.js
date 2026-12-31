import {
  getCurrentUser,
  login,
  refreshSession,
  registerDoctor,
  registerPatient,
  revokeRefreshSession,
} from "../services/auth.service.js";
import {
  clearAuthCookies,
  REFRESH_COOKIE,
  setAuthCookies,
} from "../utils/auth-cookies.js";

function serializeUser(user) {
  return {
    id: user._id.toString(),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    accountStatus: user.accountStatus,
  };
}

function sendAuthenticatedResponse(response, result, statusCode = 200) {
  setAuthCookies(response, result.tokens);
  response.status(statusCode).json({
    user: serializeUser(result.user),
    ...(result.profileSetupRequired ? { profileSetupRequired: true } : {}),
  });
}

export async function registerPatientController(request, response) {
  const result = await registerPatient(request.validatedBody);
  sendAuthenticatedResponse(response, result, 201);
}

export async function registerDoctorController(request, response) {
  const result = await registerDoctor(request.validatedBody);
  sendAuthenticatedResponse(response, result, 201);
}

export async function loginController(request, response) {
  const result = await login(request.validatedBody);
  sendAuthenticatedResponse(response, result);
}

export async function refreshController(request, response) {
  const result = await refreshSession(request.cookies?.[REFRESH_COOKIE]);
  sendAuthenticatedResponse(response, result);
}

export async function logoutController(request, response) {
  try {
    await revokeRefreshSession(request.cookies?.[REFRESH_COOKIE]);
  } finally {
    clearAuthCookies(response);
  }

  response.status(204).end();
}

export async function currentUserController(request, response) {
  const result = await getCurrentUser(request.auth.userId);
  response.json({
    user: serializeUser(result.user),
    doctorProfile: result.doctorProfile
      ? { registrationStatus: result.doctorProfile.registrationStatus }
      : null,
  });
}
