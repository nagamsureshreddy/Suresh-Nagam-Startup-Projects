import { Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import MenuPage from './pages/MenuPage.jsx';
import RegisterRestaurantPage from './pages/RegisterRestaurantPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import SignInPage from './pages/SignInPage.jsx';
import SignUpPage from './pages/SignUpPage.jsx';
import OwnerOrderPingStack from './components/OwnerOrderPingStack.jsx';

function App() {
  return (
    <>
      <OwnerOrderPingStack />
      <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/register-restaurant" element={<RegisterRestaurantPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/signin" element={<SignInPage />} />
      <Route path="/signup" element={<SignUpPage />} />
      <Route path="/menu/:restaurantId" element={<MenuPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
