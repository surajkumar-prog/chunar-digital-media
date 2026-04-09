import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { ReleaseForm } from './pages/ReleaseForm';
import { AllReleases } from './pages/AllReleases';
import { YTSolution } from './pages/YTSolution';
import { MCN } from './pages/MCN';
import { Payment } from './pages/Payment';
import { Account } from './pages/Account';
import { AdminUsers } from './pages/AdminUsers';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/release" element={<ReleaseForm />} />
              <Route path="/all-releases" element={<AllReleases />} />
              <Route path="/yt-solution" element={<YTSolution />} />
              <Route path="/mcn" element={<MCN />} />
              <Route path="/payment" element={<Payment />} />
              <Route path="/account" element={<Account />} />
            </Route>

            <Route element={<ProtectedRoute requireAdmin={true} />}>
              <Route path="/admin/users" element={<AdminUsers />} />
            </Route>
          </Routes>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}
