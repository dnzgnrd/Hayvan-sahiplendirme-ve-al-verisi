-- SQLite (yerel): server/patili.sqlite
-- Klinik open_hours alanını gün bazlı (pazartesi…pazar) forma taşır.
-- Not: api.php içindeki migrateClinicOpenHours() aynı dönüşümü otomatik uygular.
-- Supabase URL: yok (bu proje yerel SQLite kullanır)

UPDATE clinics
SET open_hours = json_object(
  'pazartesi', '09:00-19:00',
  'sali', '09:00-19:00',
  'carsamba', '09:00-19:00',
  'persembe', '09:00-19:00',
  'cuma', '09:00-19:00',
  'cumartesi', '10:00-16:00',
  'pazar', 'kapalı'
)
WHERE name = 'Minik Pati Veteriner'
  AND (open_hours LIKE '%hafta_ici%' OR open_hours LIKE '%pazartesi_cuma%' OR open_hours LIKE '%her_gun%');

UPDATE clinics
SET open_hours = json_object(
  'pazartesi', '08:30-18:30',
  'sali', '08:30-18:30',
  'carsamba', '08:30-18:30',
  'persembe', '08:30-18:30',
  'cuma', '08:30-18:30',
  'cumartesi', '09:00-14:00',
  'pazar', 'kapalı'
)
WHERE name = 'Sevgi Klinik'
  AND (open_hours LIKE '%hafta_ici%' OR open_hours LIKE '%pazartesi_cuma%' OR open_hours LIKE '%her_gun%');

UPDATE clinics
SET open_hours = json_object(
  'pazartesi', '09:00-20:00',
  'sali', '09:00-20:00',
  'carsamba', '09:00-20:00',
  'persembe', '09:00-20:00',
  'cuma', '09:00-20:00',
  'cumartesi', '09:00-20:00',
  'pazar', 'kapalı'
)
WHERE name = 'Ege Dost Veteriner'
  AND (open_hours LIKE '%hafta_ici%' OR open_hours LIKE '%pazartesi_cuma%' OR open_hours LIKE '%her_gun%');

UPDATE clinics
SET open_hours = json_object(
  'pazartesi', '08:00-17:00',
  'sali', '08:00-17:00',
  'carsamba', '08:00-17:00',
  'persembe', '08:00-17:00',
  'cuma', '08:00-17:00',
  'cumartesi', '09:00-13:00',
  'pazar', 'kapalı'
)
WHERE name = 'Karadeniz Hayvan Hastanesi'
  AND (open_hours LIKE '%hafta_ici%' OR open_hours LIKE '%pazartesi_cuma%' OR open_hours LIKE '%her_gun%');

UPDATE clinics
SET open_hours = json_object(
  'pazartesi', '00:00-24:00',
  'sali', '00:00-24:00',
  'carsamba', '00:00-24:00',
  'persembe', '00:00-24:00',
  'cuma', '00:00-24:00',
  'cumartesi', '00:00-24:00',
  'pazar', '00:00-24:00'
)
WHERE name = 'Patili Acil Klinik'
  AND (open_hours LIKE '%hafta_ici%' OR open_hours LIKE '%pazartesi_cuma%' OR open_hours LIKE '%her_gun%');
