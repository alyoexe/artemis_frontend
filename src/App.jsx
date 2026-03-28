import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import { Login } from './views/Login';
import { Signup } from './views/Signup';
import { Dashboard } from './views/Dashboard';
import { UploadForm } from './views/UploadForm';
import { UsersManagement } from './views/UsersManagement';
import { LookupsManagement } from './views/LookupsManagement';
import { ROLES } from './constants/roles';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          
          {/* All users can see the dashboard */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
          </Route>

          {/* Only Admins and Stewards can see upload */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.SYSTEM_ADMINISTRATOR, ROLES.DATA_STEWARD]} />}>
            <Route path="/upload" element={<UploadForm />} />
          </Route>

          {/* Only Admin can manage lookups */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.SYSTEM_ADMINISTRATOR]} />}>
            <Route path="/lookups" element={<LookupsManagement />} />
          </Route>

          {/* Only Admin can manage users */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.SYSTEM_ADMINISTRATOR]} />}>
            <Route path="/users" element={<UsersManagement />} />
          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
