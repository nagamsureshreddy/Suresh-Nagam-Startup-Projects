import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import Home from './pages/Home';
import Signup from './pages/Signup';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ProfileCreate from './pages/ProfileCreate';
import ProfileEdit from './pages/ProfileEdit';
import MyProfile from './pages/MyProfile';
import Browse from './pages/Browse';
import ProfileDetails from './pages/ProfileDetails';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminProfiles from './pages/admin/AdminProfiles';
import AdminProfileDetail from './pages/admin/AdminProfileDetail';
import AdminCreateProfile from './pages/admin/AdminCreateProfile';
import About from './pages/About';
import Contact from './pages/Contact';
import './styles/global.css';
import './pages/ProfileDetails.css';

function AppLayout({ children }) {
  return (
    <div className="app-layout">
      <Navbar />
      <main>{children}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppLayout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/login" element={<Login />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/browse" element={<Browse />} />
            <Route path="/profiles/:id" element={<ProfileDetails />} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/profile/create" element={<ProtectedRoute><ProfileCreate /></ProtectedRoute>} />
            <Route path="/profile/edit" element={<ProtectedRoute><ProfileEdit /></ProtectedRoute>} />
            <Route path="/profile/me" element={<ProtectedRoute><MyProfile /></ProtectedRoute>} />
            <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
            <Route path="/admin/profiles" element={<AdminRoute><AdminProfiles /></AdminRoute>} />
            <Route path="/admin/profiles/:id" element={<AdminRoute><AdminProfileDetail /></AdminRoute>} />
            <Route path="/admin/create-profile" element={<AdminRoute><AdminCreateProfile /></AdminRoute>} />
          </Routes>
        </AppLayout>
      </BrowserRouter>
    </AuthProvider>
  );
}
