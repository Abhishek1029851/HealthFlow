import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import PublicLayout from "./layouts/PublicLayout.jsx";
import PortalLayout from "./layouts/PortalLayout.jsx";
import AboutPage from "./pages/public/AboutPage.jsx";
import AuthPage from "./pages/public/AuthPage.jsx";
import ContactPage from "./pages/public/ContactPage.jsx";
import DoctorDetailsPage from "./pages/public/DoctorDetailsPage.jsx";
import DoctorsPage from "./pages/public/DoctorsPage.jsx";
import HomePage from "./pages/public/HomePage.jsx";
import DoctorAppointmentsPage from "./pages/doctor/DoctorAppointmentsPage.jsx";
import DoctorAvailabilityPage from "./pages/doctor/DoctorAvailabilityPage.jsx";
import DoctorDashboardPage from "./pages/doctor/DoctorDashboardPage.jsx";
import DoctorConsultationPage from "./pages/doctor/DoctorConsultationPage.jsx";
import DoctorPatientDetailsPage from "./pages/doctor/DoctorPatientDetailsPage.jsx";
import DoctorProfilePage from "./pages/doctor/DoctorProfilePage.jsx";
import DoctorPrescriptionsPage from "./pages/doctor/DoctorPrescriptionsPage.jsx";
import AdminAppointmentsPage from "./pages/admin/AdminAppointmentsPage.jsx";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage.jsx";
import AdminDoctorsPage from "./pages/admin/AdminDoctorsPage.jsx";
import AdminPatientsPage from "./pages/admin/AdminPatientsPage.jsx";
import AdminSpecializationsPage from "./pages/admin/AdminSpecializationsPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import PatientDashboardPage from "./pages/patient/PatientDashboardPage.jsx";
import BookAppointmentPage from "./pages/patient/BookAppointmentPage.jsx";
import PatientAppointmentsPage from "./pages/patient/PatientAppointmentsPage.jsx";
import PatientConsultationPage from "./pages/patient/PatientConsultationPage.jsx";
import PatientProfilePage from "./pages/patient/PatientProfilePage.jsx";
import PortalPage from "./pages/PortalPage.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";

const portalRoutes = {
  patient: [
    ["", "Dashboard"],
    ["profile", "My profile"],
    ["book", "Book appointment"],
    ["appointments", "My appointments"],
    ["consultation", "Online consultation"],
    ["history", "Consultation history"],
  ],
  doctor: [
    ["", "Dashboard"],
    ["profile", "Doctor profile"],
    ["availability", "Manage availability"],
    ["appointments", "Appointments"],
    ["patients", "Patient details"],
    ["consultation", "Consultation room"],
    ["prescriptions", "Prescriptions"],
  ],
  admin: [
    ["", "Dashboard"],
    ["doctors", "Manage doctors"],
    ["patients", "Manage patients"],
    ["appointments", "Manage appointments"],
    ["specializations", "Specializations"],
  ],
};

function PortalRoutes({ role }) {
  return (
    <Route
      path={`/${role}`}
      element={
        <ProtectedRoute role={role}>
          <PortalLayout role={role} />
        </ProtectedRoute>
      }
    >
      {portalRoutes[role].map(([path]) => (
        <Route
          key={path || "dashboard"}
          index={!path}
          path={path || undefined}
          element={
            role === "doctor" && !path ? (
              <DoctorDashboardPage />
            ) : role === "doctor" && path === "profile" ? (
              <DoctorProfilePage />
            ) : role === "doctor" && path === "availability" ? (
              <DoctorAvailabilityPage />
            ) : role === "doctor" && path === "appointments" ? (
              <DoctorAppointmentsPage />
            ) : role === "doctor" && path === "consultation" ? (
              <DoctorConsultationPage />
            ) : role === "doctor" && path === "prescriptions" ? (
              <DoctorPrescriptionsPage />
            ) : role === "patient" && !path ? (
              <PatientDashboardPage />
            ) : role === "patient" && path === "book" ? (
              <BookAppointmentPage />
            ) : role === "patient" && path === "appointments" ? (
              <PatientAppointmentsPage />
            ) : role === "patient" && path === "profile" ? (
              <PatientProfilePage />
            ) : role === "patient" && path === "consultation" ? (
              <PatientConsultationPage />
            ) : role === "patient" && path === "history" ? (
              <PatientConsultationPage historyOnly />
            ) : role === "admin" && !path ? (
              <AdminDashboardPage />
            ) : role === "admin" && path === "doctors" ? (
              <AdminDoctorsPage />
            ) : role === "admin" && path === "patients" ? (
              <AdminPatientsPage />
            ) : role === "admin" && path === "appointments" ? (
              <AdminAppointmentsPage />
            ) : role === "admin" && path === "specializations" ? (
              <AdminSpecializationsPage />
            ) : (
              <PortalPage role={role} />
            )
          }
        />
      ))}
      {role === "doctor" && (
      <Route
        path="patients/:appointmentId"
        element={<DoctorPatientDetailsPage />}
      />
      )}
    </Route>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<HomePage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="doctors" element={<DoctorsPage />} />
            <Route path="doctors/:doctorId" element={<DoctorDetailsPage />} />
            <Route path="login" element={<AuthPage mode="login" />} />
            <Route
              path="register/patient"
              element={<AuthPage mode="patient" />}
            />
            <Route
              path="register/doctor"
              element={<AuthPage mode="doctor" />}
            />
            <Route path="contact" element={<ContactPage />} />
          </Route>
          {PortalRoutes({ role: "patient" })}
          {PortalRoutes({ role: "doctor" })}
          {PortalRoutes({ role: "admin" })}
          <Route path="/dashboard" element={<Navigate to="/patient" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
