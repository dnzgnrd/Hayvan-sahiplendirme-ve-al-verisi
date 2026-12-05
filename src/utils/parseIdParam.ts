/** Rota parametresinden pozitif tamsayı id çıkarır; geçersizse null. */
export function parseIdParam(raw: string | undefined): number | null {
  if (!raw || !/^\d{1,9}$/.test(raw)) return null
  const id = Number(raw)
  if (!Number.isInteger(id) || id < 1) return null
  return id
}
