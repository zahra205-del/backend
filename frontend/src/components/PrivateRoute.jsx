import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PrivateRoute = ({
  children,
  allowedRoles = [],
  enrollmentRedirectPath = '/register',
}) => {
  const { token, user, pendingFaceEnrollment } = useAuth();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (pendingFaceEnrollment) {
    return <Navigate to={enrollmentRedirectPath} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default PrivateRoute;
