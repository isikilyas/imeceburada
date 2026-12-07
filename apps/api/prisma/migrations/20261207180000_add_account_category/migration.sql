-- CreateEnum
CREATE TYPE "AccountCategory" AS ENUM ('ANA_FIRMA', 'BIREYSEL_IS_VEREN', 'TASERON', 'HAFRIYAT_NAKLIYE', 'PROJE_MUHENDISLIK', 'ISG_DENETIM', 'PEYZAJ', 'USTA_KALFA', 'TEKNIK_KADRO', 'TEDARIKCI');

-- AlterTable: her tabloya, o tablonun en genel/varsayılan kategorisini DEFAULT
-- olarak veren bir NOT NULL kolon ekleniyor. Böylece (a) mevcut satırlar anında
-- geçerli bir değer alır, (b) henüz bu kayıt ekranı güncellenmeden önce eklenen
-- yeni satırlar da (ileride ayrı bir PR'da gelecek kayıt ekranı değişikliğine
-- kadar) kırılmadan bu varsayılanı alır.
ALTER TABLE "candidate_profiles" ADD COLUMN "accountCategory" "AccountCategory" NOT NULL DEFAULT 'USTA_KALFA';
ALTER TABLE "company_profiles" ADD COLUMN "accountCategory" "AccountCategory" NOT NULL DEFAULT 'ANA_FIRMA';
ALTER TABLE "supplier_profiles" ADD COLUMN "accountCategory" "AccountCategory" NOT NULL DEFAULT 'TEDARIKCI';
ALTER TABLE "subcontractor_profiles" ADD COLUMN "accountCategory" "AccountCategory" NOT NULL DEFAULT 'TASERON';

-- Backfill: mevcut satırlar için varsayılandan daha isabetli bir tahmin
-- mümkünse onunla değiştirilir. Bu kaba bir ilk tahmindir — kullanıcı daha
-- sonra Hesabım panelinden kendi üyelik türünü değiştirebilir.

-- company_profiles: zaten var olan (ama bugüne kadar kullanılmayan) accountType
-- alanı burada tam karşılığını buluyor.
UPDATE "company_profiles" SET "accountCategory" = 'BIREYSEL_IS_VEREN' WHERE "accountType" = 'INDIVIDUAL';

-- candidate_profiles: primaryTradeCategory bir meslek kodu (ör. "INSAAT_MUHENDISI",
-- "KALIP_USTASI") — beyaz yaka/teknik kadro meslek kodlarında ortak geçen
-- parçalarla eşleşenler TEKNIK_KADRO'ya, geri kalanı varsayılan USTA_KALFA'da kalır.
UPDATE "candidate_profiles" SET "accountCategory" = 'TEKNIK_KADRO'
WHERE "primaryTradeCategory" ILIKE '%MUHENDIS%'
   OR "primaryTradeCategory" ILIKE '%MIMAR%'
   OR "primaryTradeCategory" ILIKE '%TEKNIKER%'
   OR "primaryTradeCategory" ILIKE '%TEKNISYEN%'
   OR "primaryTradeCategory" ILIKE '%SANTIYE_SEFI%'
   OR "primaryTradeCategory" ILIKE '%SANTIYE_MUDURU%'
   OR "primaryTradeCategory" ILIKE '%SORUMLUSU%'
   OR "primaryTradeCategory" ILIKE '%UZMANI%'
   OR "primaryTradeCategory" ILIKE '%TOPOGRAF%'
   OR "primaryTradeCategory" ILIKE '%RESTORATOR%'
   OR "primaryTradeCategory" ILIKE '%FORMEN%'
   OR "primaryTradeCategory" ILIKE '%USTABASI%';

-- subcontractor_profiles: tradeCategories bir meslek kodu dizisi — en spesifik
-- eşleşmeden en genele doğru sırayla kontrol edilir, hiçbiri eşleşmezse
-- varsayılan TASERON'da kalır.
UPDATE "subcontractor_profiles" SET "accountCategory" = 'PEYZAJ'
WHERE EXISTS (
  SELECT 1 FROM unnest("tradeCategories") AS t(code)
  WHERE t.code ILIKE '%PEYZAJ%' OR t.code ILIKE '%BAHCE%' OR t.code ILIKE '%CIM_%' OR t.code ILIKE '%AGAC%'
);

UPDATE "subcontractor_profiles" SET "accountCategory" = 'ISG_DENETIM'
WHERE "accountCategory" = 'TASERON' AND EXISTS (
  SELECT 1 FROM unnest("tradeCategories") AS t(code)
  WHERE t.code ILIKE '%DENETIM%' OR t.code ILIKE '%ISG%' OR t.code ILIKE '%LABORATU%' OR t.code ILIKE '%KALITE_KONTROL%'
);

UPDATE "subcontractor_profiles" SET "accountCategory" = 'PROJE_MUHENDISLIK'
WHERE "accountCategory" = 'TASERON' AND EXISTS (
  SELECT 1 FROM unnest("tradeCategories") AS t(code)
  WHERE t.code ILIKE '%PROJE%' OR t.code ILIKE '%DANISMAN%' OR t.code ILIKE '%MUHENDIS%' OR t.code ILIKE '%MIMAR%'
     OR t.code ILIKE '%PLANLAMA%' OR t.code ILIKE '%METRAJ%' OR t.code ILIKE '%HAKEDIS%'
);

UPDATE "subcontractor_profiles" SET "accountCategory" = 'HAFRIYAT_NAKLIYE'
WHERE "accountCategory" = 'TASERON' AND EXISTS (
  SELECT 1 FROM unnest("tradeCategories") AS t(code)
  WHERE t.code ILIKE '%HAFRIYAT%' OR t.code ILIKE '%NAKLIYE%' OR t.code ILIKE '%KAMYON%' OR t.code ILIKE '%SOFORU%'
     OR t.code ILIKE '%OPERATORU%' OR t.code ILIKE '%VINC%' OR t.code ILIKE '%EKSKAVATOR%' OR t.code ILIKE '%DOZER%'
     OR t.code ILIKE '%LODER%' OR t.code ILIKE '%GREYDER%' OR t.code ILIKE '%FORKLIFT%'
);
