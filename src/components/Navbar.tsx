import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useCartQuote } from '../hooks/useCartQuote'
import { formatKurus } from '../utils/money'
import Button from './Button'
import CartIcon from './CartIcon'
import Logo from './Logo'
import MiniCart from './MiniCart'

type NavTone = 'sunny' | 'mint' | 'blush' | 'sky' | 'lavender' | 'apricot'

const links: { to: string; label: string; tone: NavTone }[] = [
  { to: '/dostlar', label: 'dostlar', tone: 'sunny' },
  { to: '/sorular', label: 'sorular', tone: 'mint' },
  { to: '/klinikler', label: 'klinikler', tone: 'blush' },
  { to: '/magaza', label: 'mağaza', tone: 'sky' },
  { to: '/hakkimizda', label: 'hakkımızda', tone: 'lavender' },
  { to: '/iletisim', label: 'iletişim', tone: 'apricot' },
]

export default function Navbar() {
  const { user, logout } = useAuth()
  const { count, bounce } = useCart()
  const { quote } = useCartQuote()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [headerH, setHeaderH] = useState(72)
  const panelId = useId()
  const cartBtnRef = useRef<HTMLButtonElement>(null)
  const headerRef = useRef<HTMLElement>(null)

  const onCartCheckoutPage =
    pathname === '/sepet' ||
    pathname === '/odeme' ||
    pathname.startsWith('/siparis/')

  useEffect(() => {
    const el = headerRef.current
    if (!el) return
    const measure = () => setHeaderH(el.getBoundingClientRect().height)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [menuOpen])

  useEffect(() => {
    setCartOpen(false)
    setMenuOpen(false)
  }, [pathname])

  const totalLabel =
    count > 0 && quote ? formatKurus(quote.total_kurus) : null

  const onCartClick = () => {
    setMenuOpen(false)
    if (onCartCheckoutPage) {
      navigate('/sepet')
      return
    }
    setCartOpen((v) => !v)
  }

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b-[5px] border-night bg-lilac/95 pt-[env(safe-area-inset-top)] backdrop-blur"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-3 sm:gap-3 sm:px-4">
        <div className="min-w-0 flex-1">
          <Logo onNavigate={() => setMenuOpen(false)} />
        </div>

        <nav className="hidden items-center gap-2 xl:flex" aria-label="Ana menü">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={`nav-link nav-link--${link.tone}`}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            ref={cartBtnRef}
            type="button"
            onClick={onCartClick}
            aria-label={
              count > 0
                ? `Sepet, ${count} ürün${totalLabel ? `, ${totalLabel}` : ''}`
                : 'Sepet'
            }
            aria-expanded={cartOpen}
            aria-haspopup="dialog"
            className={[
              'relative inline-flex min-h-11 min-w-11 shrink-0 items-center gap-1.5 rounded-2xl border-3 border-night bg-white px-2.5 py-1.5 shadow-sticker-sm sm:gap-2 sm:px-3',
              'transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-1 active:shadow-none',
              'motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0',
              bounce ? 'cart-btn-bounce' : '',
            ].join(' ')}
          >
            <span className="relative inline-flex h-7 w-7 items-center justify-center">
              <CartIcon className="h-5 w-5" />
              {count > 0 && (
                <span
                  className={[
                    'absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-night bg-blush px-1 text-[10px] font-bold leading-none text-white',
                    bounce ? 'cart-badge-bounce' : '',
                  ].join(' ')}
                >
                  {count > 99 ? '99+' : count}
                </span>
              )}
            </span>
            <span className="hidden font-display text-sm font-semibold sm:inline">
              Sepet
            </span>
            {totalLabel && (
              <span className="max-w-[5.5rem] truncate text-xs font-bold sm:max-w-none sm:text-sm">
                {totalLabel}
              </span>
            )}
          </button>

          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <>
                <span className="hidden max-w-[9rem] truncate text-sm font-semibold xl:inline">
                  merhaba, {user.name}
                </span>
                <Button
                  variant="white"
                  className="!min-h-11 !py-2 text-sm"
                  onClick={() => void logout()}
                >
                  çıkış
                </Button>
              </>
            ) : (
              <Link to="/giris">
                <Button variant="mint" className="!min-h-11 !py-2 text-sm">
                  giriş
                </Button>
              </Link>
            )}
          </div>
          <button
            type="button"
            className={[
              'inline-flex h-11 min-w-11 items-center justify-center rounded-2xl border-3 border-night bg-white px-3 font-display shadow-sticker-sm xl:hidden',
              'transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-1 active:shadow-none',
              'motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0',
            ].join(' ')}
            aria-expanded={menuOpen}
            aria-controls={panelId}
            aria-label={menuOpen ? 'Menüyü kapat' : 'Menüyü aç'}
            onClick={() => setMenuOpen((value) => !value)}
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {menuOpen &&
        createPortal(
          <>
            <div
              className="fixed inset-0 z-40 bg-night/40 xl:hidden"
              role="presentation"
              onClick={() => setMenuOpen(false)}
            />
            <div
              id={panelId}
              className="fixed right-0 z-50 flex w-[min(20rem,88vw)] flex-col border-l-3 border-night bg-lilac shadow-sticker xl:hidden"
              style={{
                top: headerH,
                bottom: 0,
              }}
            >
              <div className="flex items-center justify-between border-b-3 border-night px-4 py-3">
                <p className="font-display text-lg">menü</p>
                <button
                  type="button"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border-3 border-night bg-white"
                  aria-label="Menüyü kapat"
                  onClick={() => setMenuOpen(false)}
                >
                  ✕
                </button>
              </div>
              <nav
                className="flex flex-1 flex-col gap-2 overflow-y-auto px-3 py-4"
                aria-label="Mobil menü"
              >
                {links.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    className={`nav-link-panel nav-link-panel--${link.tone}`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {link.label}
                  </NavLink>
                ))}
                <Link
                  to="/sepet"
                  className="flex min-h-11 items-center rounded-2xl border-3 border-night bg-white px-4 py-3 font-semibold shadow-sticker-sm"
                  onClick={() => setMenuOpen(false)}
                >
                  sepet ({count})
                </Link>
                <Link
                  to="/siparislerim"
                  className="flex min-h-11 items-center rounded-2xl border-3 border-night bg-white px-4 py-3 font-semibold shadow-sticker-sm"
                  onClick={() => setMenuOpen(false)}
                >
                  siparişlerim
                </Link>
                <div className="mt-3 border-t-3 border-night/20 pt-3 md:hidden">
                  {user ? (
                    <button
                      type="button"
                      className="flex min-h-11 w-full items-center rounded-2xl border-3 border-night bg-white px-4 py-3 text-left font-semibold shadow-sticker-sm"
                      onClick={() => {
                        setMenuOpen(false)
                        void logout()
                      }}
                    >
                      çıkış ({user.name})
                    </button>
                  ) : (
                    <Link
                      to="/giris"
                      className="flex min-h-11 items-center rounded-2xl border-3 border-night bg-mint px-4 py-3 font-semibold shadow-sticker-sm"
                      onClick={() => setMenuOpen(false)}
                    >
                      giriş / kayıt
                    </Link>
                  )}
                </div>
              </nav>
            </div>
          </>,
          document.body,
        )}

      <MiniCart
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        returnFocusRef={cartBtnRef}
      />
    </header>
  )
}
