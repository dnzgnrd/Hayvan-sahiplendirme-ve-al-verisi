import { Link } from 'react-router-dom'
import Logo from './Logo'

export default function Footer() {
  return (
    <footer className="mt-8 border-t-3 border-night px-4 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] text-center">
      <div className="mb-3 flex justify-center">
        <Logo compact />
      </div>
      <p className="text-sm font-semibold text-night/70">
        Patili Dostlar · sahiplen, sor, bul.
      </p>
      <nav className="mt-3 flex flex-wrap items-center justify-center gap-3 text-sm font-bold">
        <Link to="/hakkimizda" className="underline">
          hakkımızda
        </Link>
        <Link to="/iletisim" className="underline">
          iletişim
        </Link>
        <Link to="/siparislerim" className="underline">
          siparişlerim
        </Link>
      </nav>
    </footer>
  )
}
