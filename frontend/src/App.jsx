import { Suspense, lazy, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import PrivateRoute from './components/PrivateRoute';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import { getDashboardPathByRole, getWorkspacePathByRole } from './utils/auth';
import LanguageSwitcherBar from './components/LanguageSwitcherBar';
import { useLanguage } from './context/LanguageContext';

const FaceLoginPage = lazy(() => import('./pages/FaceLoginPage'));
const QrSessionPage = lazy(() => import('./pages/QrSessionPage'));
const QrClaimPage = lazy(() => import('./pages/QrClaimPage'));
const preloadHospitalNavigationPage = () => import('./pages/HospitalNavigationPage');
const HospitalNavigationPage = lazy(preloadHospitalNavigationPage);
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const MedecinDashboard = lazy(() => import('./pages/dashboards/MedecinDashboard'));
const InfirmiereDashboard = lazy(() => import('./pages/dashboards/InfirmiereDashboard'));
const PatientDashboard = lazy(() => import('./pages/dashboards/PatientDashboard'));
const ReceptionnisteDashboard = lazy(() => import('./pages/dashboards/ReceptionnisteDashboard'));
const UsersManagement = lazy(() => import('./pages/admin/UsersManagement'));
const RolesManagement = lazy(() => import('./pages/admin/RolesManagement'));
const AuditLogs = lazy(() => import('./pages/admin/AuditLogs'));
const NotificationsAdmin = lazy(() => import('./pages/admin/NotificationsAdmin'));
const DirectorDashboard = lazy(() => import('./pages/directeur/DirectorDashboard'));
const ModuleNotificationsPage = lazy(() => import('./pages/shared/ModuleNotificationsPage'));
const PatientsList = lazy(() => import('./pages/doctor/PatientsList'));
const PatientDetails = lazy(() => import('./pages/doctor/PatientDetails'));
const ConsultationForm = lazy(() => import('./pages/doctor/ConsultationForm'));
const Appointments = lazy(() => import('./pages/doctor/Appointments'));
const AdmissionForm = lazy(() => import('./pages/doctor/AdmissionForm'));
const MedicalRecordForm = lazy(() => import('./pages/doctor/MedicalRecordForm'));
const OrientationManagement = lazy(() => import('./pages/reception/OrientationManagement'));
const ReceptionPatientsNew = lazy(() => import('./pages/reception/ReceptionPatientsNew'));
const ReceptionPatientsSearch = lazy(() => import('./pages/reception/ReceptionPatientsSearch'));
const ReceptionPatientEdit = lazy(() => import('./pages/reception/ReceptionPatientEdit'));
const ReceptionAdmissionsNew = lazy(() => import('./pages/reception/ReceptionAdmissionsNew'));
const ReceptionAppointments = lazy(() => import('./pages/reception/ReceptionAppointments'));
const ReceptionAdmissionsAssignBed = lazy(() => import('./pages/reception/ReceptionAdmissionsAssignBed'));
const NurseServiceDashboard = lazy(() => import('./pages/nurse/NurseServiceDashboard'));
const NurseRoomDetails = lazy(() => import('./pages/nurse/NurseRoomDetails'));
const AdminHospitalizationSetup = lazy(() => import('./pages/admin/AdminHospitalizationSetup'));
const AdminPharmacyStock = lazy(() => import('./pages/admin/AdminPharmacyStock'));
const AdminOrdonnances = lazy(() => import('./pages/admin/AdminOrdonnances'));
const PharmacienDashboard = lazy(() => import('./pages/pharmacien/PharmacienDashboard'));
const PharmacienWorkspace3D = lazy(() => import('./pages/pharmacien/PharmacienWorkspace3D'));
const PharmacienOrdonnances = lazy(() => import('./pages/pharmacien/PharmacienOrdonnances'));
const PharmacienOrdonnanceDetails = lazy(() => import('./pages/pharmacien/PharmacienOrdonnanceDetails'));
const PharmacienStockFlows = lazy(() => import('./pages/pharmacien/PharmacienStockFlows'));
const SecureMessagingPage = lazy(() => import('./pages/shared/SecureMessagingPage'));

const AdminWorkspace3D = lazy(() => import('./components/threeD/workspaces/AdminWorkspace3D'));
const DirectorWorkspace3D = lazy(() => import('./components/threeD/workspaces/DirectorWorkspace3D'));
const DoctorWorkspace3D = lazy(() => import('./components/threeD/workspaces/DoctorWorkspace3D'));
const NurseWorkspace3D = lazy(() => import('./components/threeD/workspaces/NurseWorkspace3D'));
const ReceptionWorkspace3D = lazy(() => import('./components/threeD/workspaces/ReceptionWorkspace3D'));
const PatientWorkspace3D = lazy(() => import('./components/threeD/workspaces/PatientWorkspace3D'));

const parseStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};

const SceneLoading = () => (
  <SceneLoadingContent />
);

const PageLoading = () => (
  <PageLoadingContent />
);

const PageLoadingContent = () => {
  const { lang } = useLanguage();

  const loadingByLanguage = {
    fr: 'Chargement de la page... ',
    en: 'Loading page... ',
    ar: 'جار تحميل الصفحة... ',
  };

  return (
    <div className="app-page px-4 py-10 sm:px-8">
      <div className="app-panel-strong mx-auto max-w-xl p-6 text-center text-sm font-semibold text-slate-600">
        {loadingByLanguage[lang] || loadingByLanguage.fr}
      </div>
    </div>
  );
};

const SceneLoadingContent = () => {
  const { lang } = useLanguage();

  const loadingByLanguage = {
    fr: 'Chargement de l espace 3D...',
    en: 'Loading 3D workspace...',
    ar: 'جار تحميل المساحة ثلاثية الابعاد...',
  };

  return (
    <div className="app-page px-4 py-10 sm:px-8">
      <div className="app-panel-strong mx-auto max-w-xl p-6 text-center text-sm font-semibold text-slate-600">
        {loadingByLanguage[lang] || loadingByLanguage.fr}
      </div>
    </div>
  );
};

const PublicHospitalInteriorRoute = () => {
  const token = localStorage.getItem('token');
  const user = parseStoredUser();

  if (token && user?.role) {
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  return <HospitalNavigationPage />;
};

const RoleWorkspaceRedirect = () => {
  const user = parseStoredUser();
  return <Navigate to={getWorkspacePathByRole(user?.role)} replace />;
};

const App = () => {
  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    let canceled = false;

    const preloadNavigationRoute = () => {
      if (canceled) {
        return;
      }

      const connection = navigator?.connection || navigator?.mozConnection || navigator?.webkitConnection;
      const saveDataEnabled = Boolean(connection?.saveData);
      const slowNetwork = String(connection?.effectiveType || '').includes('2g');

      if (saveDataEnabled || slowNetwork) {
        return;
      }

      preloadHospitalNavigationPage();
    };

    let idleHandle;
    let timeoutHandle;

    if (typeof window.requestIdleCallback === 'function') {
      idleHandle = window.requestIdleCallback(preloadNavigationRoute, { timeout: 1800 });
    } else {
      timeoutHandle = window.setTimeout(preloadNavigationRoute, 1200);
    }

    return () => {
      canceled = true;

      if (typeof window.cancelIdleCallback === 'function' && idleHandle !== undefined) {
        window.cancelIdleCallback(idleHandle);
      }

      if (timeoutHandle !== undefined) {
        window.clearTimeout(timeoutHandle);
      }
    };
  }, []);

  return (
    <>
      <LanguageSwitcherBar />
      <Suspense fallback={<PageLoading />}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/auth/face-login" element={<FaceLoginPage />} />
        <Route path="/auth/qr-session" element={<QrSessionPage />} />
        <Route path="/auth/qr-claim" element={<QrClaimPage />} />
        <Route path="/hospital/navigation" element={<PublicHospitalInteriorRoute />} />
        <Route
          path="/espace-3d"
          element={
            <PrivateRoute allowedRoles={['admin', 'directeur', 'medecin', 'infirmiere', 'infirmier', 'receptionniste', 'patient', 'pharmacien']}>
              <RoleWorkspaceRedirect />
            </PrivateRoute>
          }
        />
        <Route
          path="/admin/espace-3d"
          element={
            <PrivateRoute allowedRoles={['admin']}>
              <Suspense fallback={<SceneLoading />}>
                <AdminWorkspace3D />
              </Suspense>
            </PrivateRoute>
          }
        />
        <Route
          path="/directeur/espace-3d"
          element={
            <PrivateRoute allowedRoles={['directeur']}>
              <Suspense fallback={<SceneLoading />}>
                <DirectorWorkspace3D />
              </Suspense>
            </PrivateRoute>
          }
        />
        <Route
          path="/medecin/espace-3d"
          element={
            <PrivateRoute allowedRoles={['medecin']}>
              <Suspense fallback={<SceneLoading />}>
                <DoctorWorkspace3D />
              </Suspense>
            </PrivateRoute>
          }
        />
        <Route
          path="/infirmiere/espace-3d"
          element={
            <PrivateRoute allowedRoles={['infirmiere', 'infirmier']}>
              <Suspense fallback={<SceneLoading />}>
                <NurseWorkspace3D />
              </Suspense>
            </PrivateRoute>
          }
        />
        <Route
          path="/receptionniste/espace-3d"
          element={
            <PrivateRoute allowedRoles={['receptionniste']}>
              <Suspense fallback={<SceneLoading />}>
                <ReceptionWorkspace3D />
              </Suspense>
            </PrivateRoute>
          }
        />
        <Route
          path="/patient/espace-3d"
          element={
            <PrivateRoute allowedRoles={['patient']}>
              <Suspense fallback={<SceneLoading />}>
                <PatientWorkspace3D />
              </Suspense>
            </PrivateRoute>
          }
        />
        <Route
          path="/pharmacien/espace-3d"
          element={
            <PrivateRoute allowedRoles={['pharmacien']}>
              <Suspense fallback={<SceneLoading />}>
                <PharmacienWorkspace3D />
              </Suspense>
            </PrivateRoute>
          }
        />

      <Route
        path="/admin"
        element={
          <PrivateRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <PrivateRoute allowedRoles={['admin']}>
            <UsersManagement />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/roles"
        element={
          <PrivateRoute allowedRoles={['admin']}>
            <RolesManagement />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/logs"
        element={
          <PrivateRoute allowedRoles={['admin']}>
            <AuditLogs />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/notifications"
        element={
          <PrivateRoute allowedRoles={['admin']}>
            <NotificationsAdmin />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/hospitalization"
        element={
          <PrivateRoute allowedRoles={['admin']}>
            <AdminHospitalizationSetup />
          </PrivateRoute>
        }
      />
      <Route
        path="/directeur"
        element={
          <PrivateRoute allowedRoles={['directeur']}>
            <DirectorDashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/directeur/notifications"
        element={
          <PrivateRoute allowedRoles={['directeur']}>
            <ModuleNotificationsPage role="directeur" title="Notifications direction" subtitle="Suivi des alertes et communications de pilotage." />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/pharmacy"
        element={
          <PrivateRoute allowedRoles={['admin']}>
            <AdminPharmacyStock />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/ordonnances"
        element={
          <PrivateRoute allowedRoles={['admin']}>
            <AdminOrdonnances />
          </PrivateRoute>
        }
      />
      <Route
        path="/medecin"
        element={
          <PrivateRoute allowedRoles={['medecin']}>
            <MedecinDashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/medecin/notifications"
        element={
          <PrivateRoute allowedRoles={['medecin']}>
            <ModuleNotificationsPage role="medecin" title="Notifications medecin" subtitle="Alertes cliniques, rendez-vous et consultations." />
          </PrivateRoute>
        }
      />
      <Route
        path="/medecin/patients"
        element={
          <PrivateRoute allowedRoles={['medecin', 'admin']}>
            <PatientsList />
          </PrivateRoute>
        }
      />
      <Route
        path="/medecin/patients/:id"
        element={
          <PrivateRoute allowedRoles={['medecin', 'admin']}>
            <PatientDetails />
          </PrivateRoute>
        }
      />
      <Route
        path="/medecin/consultations/new"
        element={
          <PrivateRoute allowedRoles={['medecin', 'admin']}>
            <ConsultationForm />
          </PrivateRoute>
        }
      />
      <Route
        path="/medecin/admissions/new"
        element={
          <PrivateRoute allowedRoles={['medecin', 'admin']}>
            <AdmissionForm />
          </PrivateRoute>
        }
      />
      <Route
        path="/medecin/medical-record/edit"
        element={
          <PrivateRoute allowedRoles={['medecin', 'admin']}>
            <MedicalRecordForm />
          </PrivateRoute>
        }
      />
      <Route
        path="/medecin/appointments"
        element={
          <PrivateRoute allowedRoles={['medecin', 'admin']}>
            <Appointments />
          </PrivateRoute>
        }
      />
      <Route
        path="/infirmiere"
        element={
          <PrivateRoute allowedRoles={['infirmiere', 'infirmier']}>
            <InfirmiereDashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/infirmiere/notifications"
        element={
          <PrivateRoute allowedRoles={['infirmiere', 'infirmier']}>
            <ModuleNotificationsPage role="infirmiere" title="Notifications infirmiere" subtitle="Messages et alertes du service de soins." />
          </PrivateRoute>
        }
      />
      <Route
        path="/infirmiere/messages"
        element={
          <PrivateRoute allowedRoles={['infirmiere', 'infirmier']}>
            <SecureMessagingPage />
          </PrivateRoute>
        }
      />
      <Route
        path="/infirmiere/services"
        element={
          <PrivateRoute allowedRoles={['infirmiere', 'infirmier']}>
            <NurseServiceDashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/infirmiere/rooms"
        element={
          <PrivateRoute allowedRoles={['infirmiere', 'infirmier']}>
            <NurseRoomDetails />
          </PrivateRoute>
        }
      />
      <Route
        path="/receptionniste"
        element={
          <PrivateRoute allowedRoles={['receptionniste']}>
            <ReceptionnisteDashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/receptionniste/notifications"
        element={
          <PrivateRoute allowedRoles={['receptionniste']}>
            <ModuleNotificationsPage role="receptionniste" title="Notifications reception" subtitle="Alertes d'accueil, admission et orientation." />
          </PrivateRoute>
        }
      />
      <Route
        path="/receptionniste/messages"
        element={
          <PrivateRoute allowedRoles={['receptionniste']}>
            <SecureMessagingPage />
          </PrivateRoute>
        }
      />
      <Route
        path="/receptionniste/patients/new"
        element={
          <PrivateRoute allowedRoles={['receptionniste']}>
            <ReceptionPatientsNew />
          </PrivateRoute>
        }
      />
      <Route
        path="/receptionniste/patients/search"
        element={
          <PrivateRoute allowedRoles={['receptionniste']}>
            <ReceptionPatientsSearch />
          </PrivateRoute>
        }
      />
      <Route
        path="/receptionniste/patients/:id/edit"
        element={
          <PrivateRoute allowedRoles={['receptionniste']}>
            <ReceptionPatientEdit />
          </PrivateRoute>
        }
      />
      <Route
        path="/receptionniste/admissions/new"
        element={
          <PrivateRoute allowedRoles={['receptionniste']}>
            <ReceptionAdmissionsAssignBed />
          </PrivateRoute>
        }
      />
      <Route
        path="/receptionniste/admissions/list"
        element={
          <PrivateRoute allowedRoles={['receptionniste']}>
            <ReceptionAdmissionsNew />
          </PrivateRoute>
        }
      />
      <Route
        path="/receptionniste/appointments"
        element={
          <PrivateRoute allowedRoles={['receptionniste']}>
            <ReceptionAppointments />
          </PrivateRoute>
        }
      />
      <Route
        path="/receptionniste/availability"
        element={
          <PrivateRoute allowedRoles={['receptionniste']}>
            <OrientationManagement />
          </PrivateRoute>
        }
      />
      <Route
        path="/receptionniste/orientations"
        element={
          <PrivateRoute allowedRoles={['receptionniste']}>
            <OrientationManagement />
          </PrivateRoute>
        }
      />
      <Route
        path="/patient"
        element={
          <PrivateRoute allowedRoles={['patient']}>
            <PatientDashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/patient/messages"
        element={
          <PrivateRoute allowedRoles={['patient']}>
            <SecureMessagingPage />
          </PrivateRoute>
        }
      />

      <Route
        path="/pharmacien"
        element={
          <PrivateRoute allowedRoles={['pharmacien']}>
            <PharmacienDashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/pharmacien/messages"
        element={
          <PrivateRoute allowedRoles={['pharmacien']}>
            <SecureMessagingPage />
          </PrivateRoute>
        }
      />
      <Route
        path="/pharmacien/ordonnances"
        element={
          <PrivateRoute allowedRoles={['pharmacien']}>
            <PharmacienOrdonnances />
          </PrivateRoute>
        }
      />
      <Route
        path="/pharmacien/ordonnances/:id"
        element={
          <PrivateRoute allowedRoles={['pharmacien']}>
            <PharmacienOrdonnanceDetails />
          </PrivateRoute>
        }
      />
      <Route
        path="/pharmacien/stock"
        element={
          <PrivateRoute allowedRoles={['pharmacien']}>
            <PharmacienStockFlows />
          </PrivateRoute>
        }
      />
      <Route
        path="/pharmacien/products/expired"
        element={
          <PrivateRoute allowedRoles={['pharmacien']}>
            <PharmacienStockFlows />
          </PrivateRoute>
        }
      />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </>
  );
};

export default App;
