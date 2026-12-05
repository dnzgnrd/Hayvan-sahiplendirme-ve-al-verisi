import { describe, expect, it } from 'vitest'
import {
  formatClinicStatusLine,
  getClinicStatus,
  normalizeOpenHours,
} from './clinicStatus'

/** İstanbul duvar saati → Date (TR UTC+3, DST yok). */
function istanbul(isoLocal: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(
    isoLocal,
  )
  if (!m) throw new Error(`Geçersiz isoLocal: ${isoLocal}`)
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  const h = Number(m[4])
  const mi = Number(m[5])
  const s = Number(m[6] ?? '0')
  return new Date(Date.UTC(y, mo - 1, d, h - 3, mi, s))
}

const weekdays = {
  pazartesi: '09:00-19:00',
  sali: '09:00-19:00',
  carsamba: '09:00-19:00',
  persembe: '09:00-19:00',
  cuma: '09:00-19:00',
  cumartesi: '10:00-16:00',
  pazar: 'kapalı',
}

describe('normalizeOpenHours', () => {
  it('hafta_ici anahtarını genişletir', () => {
    const week = normalizeOpenHours({
      hafta_ici: '08:30-18:30',
      cumartesi: '09:00-14:00',
      pazar: 'kapalı',
    })
    expect(week.pazartesi.closed).toBe(false)
    expect(week.pazartesi.openLabel).toBe('08:30')
    expect(week.cuma.closeLabel).toBe('18:30')
    expect(week.pazar.closed).toBe(true)
  })
})

describe('getClinicStatus', () => {
  it('7/24 klinikleri işaretler', () => {
    const status = getClinicStatus({}, true, istanbul('2026-03-15T03:00'))
    expect(status.state).toBe('24h')
    expect(status.label).toBe('7/24 açık')
    expect(formatClinicStatusLine(status)).toBe('7/24 açık')
  })

  it('normal açık saatte "Şimdi açık" döner', () => {
    // Pazar 15 Mart 2026 → pazar kapalı; pazartesi 16 Mart 14:00
    const status = getClinicStatus(
      weekdays,
      false,
      istanbul('2026-03-16T14:00'),
    )
    expect(status.state).toBe('open')
    expect(status.label).toBe('Şimdi açık')
    expect(status.detail).toBe("19:00'a kadar")
  })

  it('kapanışa 60 dk dan az kalınca closing-soon olur', () => {
    const status = getClinicStatus(
      weekdays,
      false,
      istanbul('2026-03-16T18:35'),
    )
    expect(status.state).toBe('closing-soon')
    expect(status.label).toBe('Kapanmak üzere')
    expect(status.detail).toBe('25 dk kaldı')
  })

  it('kapanış anında kapalıdır (19:00 dahil değil)', () => {
    const status = getClinicStatus(
      weekdays,
      false,
      istanbul('2026-03-16T19:00'),
    )
    expect(status.state).toBe('closed')
    expect(status.label).toBe('Kapalı')
  })

  it('pazar kapalıysa yarın açılışı gösterir', () => {
    // 15 Mart 2026 pazar
    const status = getClinicStatus(
      weekdays,
      false,
      istanbul('2026-03-15T12:00'),
    )
    expect(status.state).toBe('closed')
    expect(status.detail).toBe("yarın 09:00'da açılıyor")
  })

  it('bugün hâlâ açılacaksa "bugün" der', () => {
    const status = getClinicStatus(
      weekdays,
      false,
      istanbul('2026-03-16T07:30'),
    )
    expect(status.state).toBe('closed')
    expect(status.detail).toBe("bugün 09:00'da açılıyor")
  })

  it('gece yarısını geçen saatlerde açık kalır (00:30)', () => {
    const hours = {
      ...weekdays,
      cumartesi: '22:00-02:00',
    }
    // Cumartesi gece 23:00 → açık
    const late = getClinicStatus(hours, false, istanbul('2026-03-14T23:00'))
    expect(late.state).toBe('open')

    // Pazar 00:30 → cumartesi gecesinden sarkan pencere
    const afterMidnight = getClinicStatus(
      hours,
      false,
      istanbul('2026-03-15T00:30'),
    )
    expect(afterMidnight.state).toBe('open')
    expect(afterMidnight.label).toBe('Şimdi açık')

    // Pazar 02:00 → kapandı
    const closed = getClinicStatus(hours, false, istanbul('2026-03-15T02:00'))
    expect(closed.state).toBe('closed')
  })

  it('gece yarısını geçen pencerede kapanmak üzere hesaplar', () => {
    const hours = { her_gun: '22:00-02:00' }
    const status = getClinicStatus(hours, false, istanbul('2026-03-15T01:40'))
    expect(status.state).toBe('closing-soon')
    expect(status.detail).toBe('20 dk kaldı')
  })
})
