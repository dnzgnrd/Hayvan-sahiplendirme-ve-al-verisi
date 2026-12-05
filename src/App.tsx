import { Route, Routes } from 'react-router-dom'
import Footer from './components/Footer'
import MobileCartBar, {
  useMobileCartBarPadding,
} from './components/MobileCartBar'
import Navbar from './components/Navbar'
import { ToastProvider } from './components/Toast'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { CartQuoteProvider } from './context/CartQuoteContext'
import AboutPage from './pages/AboutPage'
import AdminPage from './pages/AdminPage'
import AuthPage from './pages/AuthPage'
import BundleDetailPage from './pages/BundleDetailPage'
import CartPage from './pages/CartPage'
import CheckoutPage from './pages/CheckoutPage'
import ClinicsPage from './pages/ClinicsPage'
import ContactPage from './pages/ContactPage'
import HomePage from './pages/HomePage'
import OrderConfirmPage from './pages/OrderConfirmPage'
import OrdersPage from './pages/OrdersPage'
import PetDetailPage from './pages/PetDetailPage'
import PetsPage from './pages/PetsPage'
import QuestionsPage from './pages/QuestionsPage'
import ShopPage from './pages/ShopPage'

function AppShell() {
  const barPad = useMobileCartBarPadding()

  return (
    <div
      className={`flex min-h-screen max-w-full flex-col overflow-x-clip bg-transparent ${barPad}`}
    >
      <Navbar />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/dostlar" element={<PetsPage />} />
          <Route path="/dostlar/:id" element={<PetDetailPage />} />
          <Route path="/sorular" element={<QuestionsPage />} />
          <Route path="/klinikler" element={<ClinicsPage />} />
          <Route path="/magaza" element={<ShopPage />} />
          <Route path="/paketler/:id" element={<BundleDetailPage />} />
          <Route path="/sepet" element={<CartPage />} />
          <Route path="/odeme" element={<CheckoutPage />} />
          <Route path="/siparis/:id" element={<OrderConfirmPage />} />
          <Route path="/siparislerim" element={<OrdersPage />} />
          <Route path="/hakkimizda" element={<AboutPage />} />
          <Route path="/iletisim" element={<ContactPage />} />
          <Route path="/yonetim" element={<AdminPage />} />
          <Route path="/giris" element={<AuthPage />} />
        </Routes>
      </div>
      <Footer />
      <MobileCartBar />
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <CartQuoteProvider>
          <ToastProvider>
            <AppShell />
          </ToastProvider>
        </CartQuoteProvider>
      </CartProvider>
    </AuthProvider>
  )
}
