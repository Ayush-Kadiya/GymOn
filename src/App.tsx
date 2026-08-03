import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { handleGoogleRedirect } from './lib/googleAuth';
import Nav from './components/Nav';
import Footer from './components/Footer';
import GymBot from './components/GymBot';
import ProtectedRoute, { AdminRoute } from './components/ProtectedRoute';
import AdminLayout from './components/AdminLayout';
import Home from './pages/Home';
import Login from './pages/Login';
import Equipment from './pages/Equipment';
import Members from './pages/Members';
import Diet from './pages/Diet';
import Arena from './pages/Arena';
import Snaps from './pages/Snaps';
import Leaderboard from './pages/Leaderboard';
import MyLocker from './pages/MyLocker';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminMembers from './pages/admin/AdminMembers';
import AdminEquipment from './pages/admin/AdminEquipment';
import AdminDiet from './pages/admin/AdminDiet';
import AdminArena from './pages/admin/AdminArena';
import AdminSnaps from './pages/admin/AdminSnaps';
import AdminChat from './pages/admin/AdminChat';

handleGoogleRedirect();

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Admin lives outside the public chrome */}
          <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
            <Route index element={<AdminDashboard />} />
            <Route path="members" element={<AdminMembers />} />
            <Route path="equipment" element={<AdminEquipment />} />
            <Route path="diet" element={<AdminDiet />} />
            <Route path="arena" element={<AdminArena />} />
            <Route path="snaps" element={<AdminSnaps />} />
            <Route path="chat" element={<AdminChat />} />
          </Route>

          {/* Public site */}
          <Route path="*" element={
            <div className="flex min-h-screen flex-col">
              <Nav />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/equipment" element={<Equipment />} />
                  <Route path="/members" element={<Members />} />
                  <Route path="/diet" element={<Diet />} />
                  <Route path="/arena" element={<Arena />} />
                  <Route path="/snaps" element={<Snaps />} />
                  <Route path="/leaderboard" element={<Leaderboard />} />
                  <Route path="/me" element={<ProtectedRoute><MyLocker /></ProtectedRoute>} />
                </Routes>
              </main>
              <Footer />
              <GymBot />
            </div>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
