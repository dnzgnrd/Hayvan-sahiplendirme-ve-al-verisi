import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../api'
import { useTickingNow } from '../hooks/useTickingNow'
import type { Clinic, ClinicsResponse } from '../types'
import {
  getClinicStatus,
  isClinicOpenNow,
} from '../utils/clinicStatus'
import Button from './Button'
import ClinicStatusBadge from './ClinicStatusBadge'

function phoneHref(phone: string): string {
  return `tel:${phone.replaceAll(/\s+/g, '')}`
}

export default function OpenClinicsBox() {
  const now = useTickingNow()
  const [clinics, setClinics] = useState<Clinic[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [locationNote, setLocationNote] = useState('')
  const [locating, setLocating] = useState(false)

  const load = useCallback(async (lat?: number, lng?: number) => {
    setLoading(true)
    setError('')
    try {
      const query =
        lat !== undefined && lng !== undefined
          ? `?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}`
          : ''
      const data = await api<ClinicsResponse>(`/api/clinics${query}`)
      setClinics(data.clinics)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Klinikler alınamadı.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const withStatus = useMemo(
    () =>
      clinics.map((clinic) => ({
        clinic,
        status: getClinicStatus(clinic.open_hours, clinic.is_24h, now),
      })),
    [clinics, now],
  )

  const openOnes = useMemo(
    () => withStatus.filter((row) => isClinicOpenNow(row.status)),
    [withStatus],
  )

  const alwaysOpen = useMemo(
    () => withStatus.filter((row) => row.status.state === '24h'),
    [withStatus],
  )

  const nearestOpen = openOnes.slice(0, 3)
  const openCount = openOnes.length

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setLocationNote(
        'Tarayıcın konum desteklemiyor, klinikleri varsayılan sırayla gösteriyoruz.',
      )
      void load()
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationNote('klinikler sana yakınlığa göre sıralandı.')
        setLocating(false)
        void load(pos.coords.latitude, pos.coords.longitude)
      },
      () => {
        setLocationNote(
          'Konum izni verilmedi, klinikleri varsayılan sırayla gösteriyoruz.',
        )
        setLocating(false)
        void load()
      },
      { enableHighAccuracy: false, timeout: 8000 },
    )
  }

  const title =
    openCount > 0
      ? `Evet, şu an ${openCount} klinik açık`
      : 'Şu an açık klinik görünmüyor'

  return (
    <section className="mx-auto max-w-6xl px-4 py-6">
      <div className="overflow-hidden rounded-[28px] border-3 border-night bg-white shadow-sticker">
        <div className="border-b-3 border-night bg-mint/30 px-4 py-5 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-2">
              <p className="text-sm font-semibold text-night/70">
                şu an açık klinik var mı?
              </p>
              <h2 className="font-display text-2xl leading-tight text-night sm:text-3xl">
                {loading ? 'klinikler kontrol ediliyor…' : title}
              </h2>
              {alwaysOpen.length > 0 && (
                <p className="inline-flex items-center gap-2 rounded-full border-3 border-night bg-sunny px-3 py-1 text-xs font-bold">
                  7/24 açık klinikler · acil için hazır
                </p>
              )}
            </div>
            <Button
              variant="sky"
              onClick={requestLocation}
              disabled={locating || loading}
              className="shrink-0"
            >
              {locating ? 'konum alınıyor…' : 'konumumu kullan'}
            </Button>
          </div>
          {locationNote && (
            <p className="mt-3 text-sm font-semibold text-night/70" role="status">
              {locationNote}
            </p>
          )}
        </div>

        <div className="space-y-4 px-4 py-5 sm:px-6">
          {loading && (
            <div className="space-y-3" aria-busy="true" aria-label="yükleniyor">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-2xl border-3 border-night/20 bg-lilac"
                />
              ))}
            </div>
          )}

          {!loading && error && (
            <div
              className="rounded-2xl border-3 border-night bg-blush/20 px-4 py-4"
              role="alert"
            >
              <p className="font-semibold">{error}</p>
              <Button
                variant="night"
                className="mt-3"
                onClick={() => void load()}
              >
                tekrar dene
              </Button>
            </div>
          )}

          {!loading && !error && nearestOpen.length > 0 && (
            <ul className="space-y-3">
              {nearestOpen.map(({ clinic, status }) => (
                <li
                  key={clinic.id}
                  className="flex flex-col gap-3 rounded-2xl border-3 border-night bg-lilac/50 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-2">
                    <p className="font-display text-xl">{clinic.name}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <ClinicStatusBadge status={status} size="sm" />
                      {clinic.distance_km !== null &&
                        clinic.distance_km !== undefined && (
                          <span className="text-sm font-semibold text-night/60">
                            ≈ {clinic.distance_km.toLocaleString('tr-TR')} km
                          </span>
                        )}
                    </div>
                  </div>
                  <a href={phoneHref(clinic.phone)} className="shrink-0">
                    <Button
                      variant={status.state === '24h' ? 'blush' : 'mint'}
                      fullWidth
                      className="sm:w-auto"
                    >
                      ara · {clinic.phone}
                    </Button>
                  </a>
                </li>
              ))}
            </ul>
          )}

          {!loading && !error && nearestOpen.length === 0 && (
            <div className="space-y-4">
              {alwaysOpen.length > 0 ? (
                <ul className="space-y-3">
                  {alwaysOpen.slice(0, 3).map(({ clinic, status }) => (
                    <li
                      key={clinic.id}
                      className="flex flex-col gap-3 rounded-2xl border-3 border-mint bg-mint/15 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-2">
                        <p className="font-display text-xl">{clinic.name}</p>
                        <ClinicStatusBadge status={status} size="sm" />
                      </div>
                      <a href={phoneHref(clinic.phone)} className="shrink-0">
                        <Button variant="blush" fullWidth className="sm:w-auto">
                          acil ara · {clinic.phone}
                        </Button>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="rounded-2xl border-3 border-night bg-lilac px-4 py-5">
                  <p className="mb-3 font-semibold text-night/80">
                    şu an listede açık klinik yok. haritadan yakın veteriner
                    arayabilirsin.
                  </p>
                  <a
                    href="https://www.google.com/maps/search/?api=1&query=veteriner"
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Button variant="sky">haritada yakın veteriner ara</Button>
                  </a>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-night/60 sm:text-sm">
              çalışma saatleri değişebilir. gitmeden önce aramanı öneririz.
            </p>
            <Link to="/klinikler" className="text-sm font-bold underline">
              tüm klinikler
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
