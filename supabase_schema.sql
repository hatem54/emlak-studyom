-- ========================================================
-- EMLAKSTÜDYOM - SUPABASE VERİTABANI ŞEMASI VE GÜNCELLEMELERİ
-- Bu SQL kodlarını Supabase SQL Editor'de çalıştırabilirsiniz.
-- ========================================================

-- 1. PROFILES TABLOSUNA YENİ ALANLAR
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS subscription_plan TEXT DEFAULT 'pro',
ADD COLUMN IF NOT EXISTS subscription_expires_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS is_banned BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS banned_reason TEXT,
ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ DEFAULT NOW();

-- Varsayılan planı 'pro' olarak güncelle
ALTER TABLE public.profiles ALTER COLUMN subscription_plan SET DEFAULT 'pro';

-- 2. LİSANS / ABONELİK KODLARI TABLOSU
CREATE TABLE IF NOT EXISTS public.license_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,
    duration_days INTEGER NOT NULL DEFAULT 30,
    duration_label TEXT NOT NULL DEFAULT '1 Aylık Pro',
    status TEXT NOT NULL DEFAULT 'active', -- 'active', 'used', 'revoked'
    note TEXT,
    created_by UUID REFERENCES auth.users(id),
    used_by UUID REFERENCES auth.users(id),
    used_by_email TEXT,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexler
CREATE INDEX IF NOT EXISTS idx_license_codes_code ON public.license_codes(code);
CREATE INDEX IF NOT EXISTS idx_license_codes_status ON public.license_codes(status);
CREATE INDEX IF NOT EXISTS idx_profiles_subscription ON public.profiles(subscription_expires_at);

-- 3. GÜVENLİK (ROW LEVEL SECURITY - RLS)
ALTER TABLE public.license_codes ENABLE ROW LEVEL SECURITY;

-- 3.1 Admin kontrol fonksiyonu (Sonsuz özyinelemeyi önler)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
    );
$$;

-- Güvenlik politikaları
DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Admins can do all on license_codes" ON public.license_codes;
    DROP POLICY IF EXISTS "Users can check and redeem active codes" ON public.license_codes;
    DROP POLICY IF EXISTS "Users can update code to used" ON public.license_codes;
    DROP POLICY IF EXISTS "Users can view only their own redeemed codes" ON public.license_codes;
END $$;

CREATE POLICY "Admins can do all on license_codes" ON public.license_codes
    FOR ALL
    TO authenticated
    USING (public.is_admin());

-- 🛡️ KULLANICILAR ASLA AKTİF KODLARI LİSTELEYEMEZ VEYA DÜZENLEYEMEZ!
-- Kod yükleme işlemi sadece aşağıdaki atomik redeem_license_code RPC fonksiyonu ile yapılır.
CREATE POLICY "Users can view only their own redeemed codes" ON public.license_codes
    FOR SELECT
    TO authenticated
    USING (used_by = auth.uid());

-- 4. KOD KULLANMA RPC FONKSİYONU (GÜVENLİ VE ATOMİK)
CREATE OR REPLACE FUNCTION public.redeem_license_code(target_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
    v_user_email TEXT;
    v_code_row RECORD;
    v_current_expires TIMESTAMPTZ;
    v_new_expires TIMESTAMPTZ;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Oturum açmanız gerekiyor.');
    END IF;

    -- Kullanıcı profilini al
    SELECT email, subscription_expires_at INTO v_user_email, v_current_expires
    FROM public.profiles WHERE id = v_user_id;

    -- Kodu bul ve kilitle
    SELECT * INTO v_code_row 
    FROM public.license_codes 
    WHERE code = target_code AND status = 'active'
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Geçersiz veya daha önce kullanılmış lisans kodu.');
    END IF;

    -- Yeni bitiş tarihini hesapla
    IF v_current_expires IS NOT NULL AND v_current_expires > NOW() THEN
        v_new_expires := v_current_expires + (v_code_row.duration_days || ' days')::INTERVAL;
    ELSE
        v_new_expires := NOW() + (v_code_row.duration_days || ' days')::INTERVAL;
    END IF;

    -- Kodu kullanıldı olarak işaretle
    UPDATE public.license_codes
    SET status = 'used',
        used_by = v_user_id,
        used_by_email = v_user_email,
        used_at = NOW()
    WHERE id = v_code_row.id;

    -- Tetikleyiciye yalnızca bu işlem süresince lisans planı güncelleme yetkisi ver
    PERFORM set_config('app.redeeming_license', 'on', true);

    -- Kullanıcı profilini Pro yap ve süresini uzat
    UPDATE public.profiles
    SET subscription_plan = 'pro',
        subscription_expires_at = v_new_expires
    WHERE id = v_user_id;

    RETURN jsonb_build_object(
        'success', true, 
        'message', 'Tebrikler! ' || v_code_row.duration_label || ' hesabınıza tanımlandı.',
        'expires_at', v_new_expires,
        'duration_label', v_code_row.duration_label
    );
END;
$$;

-- 5. PROFILES RLS (GÜVENLİK POLİTİKALARI)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Admins can view and update all profiles" ON public.profiles;
    DROP POLICY IF EXISTS "Users can view and update their own profile" ON public.profiles;
    DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
    DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
END $$;

-- 5.1 Adminler tüm profilleri görebilir ve yönetebilir
CREATE POLICY "Admins can view and update all profiles" ON public.profiles
    FOR ALL
    TO authenticated
    USING (public.is_admin());

-- 5.2 Kullanıcılar sadece kendi profillerini görebilir
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT
    TO authenticated
    USING (auth.uid() = id);

-- 5.3 Kullanıcılar sadece kendi profillerini güncelleyebilir
CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- 5.4 🛡️ HASSAS ALAN KORUMA TETİKLEYİCİSİ (Role, Plan, Ban durumunun kullanıcı tarafından değiştirilmesini engeller)
CREATE OR REPLACE FUNCTION public.protect_profile_roles()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Eğer işlemi yapan admin değilse, rol, abonelik ve yasaklama alanlarını eski değerde kilitle
    -- (Yalnızca redeem_license_code RPC'si işlem-içi GUC ile abonelik alanını güncelleyebilir)
    IF NOT public.is_admin() THEN
        NEW.role := OLD.role;
        NEW.is_banned := OLD.is_banned;
        NEW.banned_reason := OLD.banned_reason;
        IF current_setting('app.redeeming_license', true) IS DISTINCT FROM 'on' THEN
            NEW.subscription_plan := OLD.subscription_plan;
            NEW.subscription_expires_at := OLD.subscription_expires_at;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_roles ON public.profiles;
CREATE TRIGGER trg_protect_profile_roles
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.protect_profile_roles();

-- 6. LANSMAN DÖNEMİ: YENİ KAYITLARA OTOMATİK PRO ABONELİK VE TOPLU GÜNCELLEME
-- 6.1. Mevcut tüm kayıtlı kullanıcıları tek seferde Pro yapmak için:
UPDATE public.profiles 
SET subscription_plan = 'pro', 
    subscription_expires_at = NULL 
WHERE role != 'admin' AND (subscription_plan IS NULL OR subscription_plan = 'demo');

-- 6.2. Yeni kayıt olan kullanıcılara otomatik Pro atayan trigger fonksiyonu:
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role, subscription_plan, subscription_expires_at, created_at)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', 'Yeni Kullanıcı'),
        'user',
        'pro', -- Lansman aşamasında otomatik Pro
        NULL,
        NOW()
    )
    ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = COALESCE(EXCLUDED.full_name, profiles.full_name),
        subscription_plan = 'pro';
    RETURN NEW;
END;
$$;

-- Trigger'ı auth.users tablosuna bağla (Yeni kayıt olduğunda otomatik çalışır):
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_profile();

-- ========================================================
-- 7. 🚨 SİSTEM HATALARI VE CANLI ARIZA TAKİP TABLOSU (ERROR LOGS)
-- ========================================================
CREATE TABLE IF NOT EXISTS public.error_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message TEXT NOT NULL,
    stack TEXT,
    source TEXT,
    lineno INTEGER,
    colno INTEGER,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    user_email TEXT,
    user_agent TEXT,
    screen_width INTEGER,
    screen_height INTEGER,
    url TEXT,
    is_resolved BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Hızlı sorgulama için indexler
CREATE INDEX IF NOT EXISTS idx_error_logs_created ON public.error_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_error_logs_resolved ON public.error_logs(is_resolved);

-- RLS (Güvenlik Politikaları)
ALTER TABLE public.error_logs ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Anyone can insert error logs" ON public.error_logs;
    DROP POLICY IF EXISTS "Admins can view and manage error logs" ON public.error_logs;
END $$;

-- 🛡️ Tüm ziyaretçiler ve kullanıcılar kendi tarayıcılarındaki hatayı sessizce raporlayabilir:
CREATE POLICY "Anyone can insert error logs" ON public.error_logs
    FOR INSERT
    TO public
    WITH CHECK (true);

-- 🛡️ Sadece yöneticiler hataları görebilir, filtreleyebilir ve çözüldü olarak işaretleyebilir:
CREATE POLICY "Admins can view and manage error logs" ON public.error_logs
    FOR ALL
    TO authenticated
    USING (public.is_admin());




-- ========================================================
-- 8. 🛡️ YAYIN ÖNCESİ SERTLEŞTİRME (11 Kasım 2026)
-- Bu bölüm tek başına, defalarca çalıştırılabilir (idempotent).
-- Supabase → SQL Editor → bu bölümü yapıştır → Run.
-- ========================================================

-- 8.1. error_logs: alan uzunluk sınırları (mevcut kayıtları kontrol etmez: NOT VALID)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'error_logs_len_chk') THEN
        ALTER TABLE public.error_logs ADD CONSTRAINT error_logs_len_chk CHECK (
            length(message) <= 1000
            AND (stack IS NULL OR length(stack) <= 3000)
            AND (source IS NULL OR length(source) <= 500)
            AND (user_agent IS NULL OR length(user_agent) <= 500)
            AND (url IS NULL OR length(url) <= 500)
            AND (user_email IS NULL OR length(user_email) <= 320)
        ) NOT VALID;
    END IF;
END $$;

-- 8.2. error_logs: kötüye kullanım / sel koruması + 90 gün otomatik temizlik
-- Kural aşılırsa kayıt SESSİZCE atlanır (istemciye hata dönmez, uygulama etkilenmez).
CREATE OR REPLACE FUNCTION public.error_logs_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_recent_min INTEGER;
    v_recent_day INTEGER;
    v_total_est  BIGINT;
BEGIN
    -- a) Aynı tarayıcıdan aynı mesaj son 1 dakikada geldiyse atla (tekilleştirme)
    IF EXISTS (
        SELECT 1 FROM public.error_logs
        WHERE created_at > NOW() - INTERVAL '1 minute'
          AND message = NEW.message
          AND COALESCE(user_agent, '') = COALESCE(NEW.user_agent, '')
    ) THEN
        RETURN NULL;
    END IF;

    -- b) Tüm sistemde dakikada en fazla 60 kayıt
    SELECT COUNT(*) INTO v_recent_min FROM public.error_logs WHERE created_at > NOW() - INTERVAL '1 minute';
    IF v_recent_min >= 60 THEN
        RETURN NULL;
    END IF;

    -- c) Günde en fazla 5.000 kayıt
    SELECT COUNT(*) INTO v_recent_day FROM public.error_logs WHERE created_at > NOW() - INTERVAL '1 day';
    IF v_recent_day >= 5000 THEN
        RETURN NULL;
    END IF;

    -- d) Tabloda toplam ~50.000 kayıt tavanı (hızlı tahmini sayım)
    SELECT reltuples::BIGINT INTO v_total_est FROM pg_class WHERE oid = 'public.error_logs'::regclass;
    IF v_total_est >= 50000 THEN
        RETURN NULL;
    END IF;

    -- e) Ara sıra (yaklaşık her 200 kayıtta bir) 90 günden eski kayıtları temizle
    IF random() < 0.005 THEN
        DELETE FROM public.error_logs WHERE created_at < NOW() - INTERVAL '90 days';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_error_logs_guard ON public.error_logs;
CREATE TRIGGER trg_error_logs_guard
    BEFORE INSERT ON public.error_logs
    FOR EACH ROW EXECUTE FUNCTION public.error_logs_guard();

-- 8.3. feedback (geri bildirim) tablosu: yoksa oluştur, RLS'yi AÇ
CREATE TABLE IF NOT EXISTS public.feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    user_email TEXT,
    message TEXT NOT NULL,
    rating INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "Anyone can insert feedback" ON public.feedback;
    DROP POLICY IF EXISTS "Admins can manage feedback" ON public.feedback;
END $$;

-- Herkes (giriş yapmamış ziyaretçi dahil) geri bildirim GÖNDEREBİLİR
CREATE POLICY "Anyone can insert feedback" ON public.feedback
    FOR INSERT
    TO public
    WITH CHECK (true);

-- Sadece admin OKUYABİLİR / DÜZENLEYEBİLİR / SİLEBİLİR
CREATE POLICY "Admins can manage feedback" ON public.feedback
    FOR ALL
    TO authenticated
    USING (public.is_admin());

-- feedback: puan 1-5 ve mesaj uzunluğu sınırı (sütunlar varsa; mevcut kayıtları kontrol etmez)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='feedback' AND column_name='rating')
       AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_rating_chk') THEN
        ALTER TABLE public.feedback ADD CONSTRAINT feedback_rating_chk CHECK (rating IS NULL OR rating BETWEEN 1 AND 5) NOT VALID;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='feedback' AND column_name='message')
       AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_message_len_chk') THEN
        ALTER TABLE public.feedback ADD CONSTRAINT feedback_message_len_chk CHECK (length(message) <= 5000) NOT VALID;
    END IF;
END $$;

-- 8.4. Fonksiyonları güvenli hale getirme ve search_path sabitleme (Supabase Security Advisor)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
    );
$$;

-- Hassas alan koruma fonksiyonu (rol ve plan sahteciliğini engeller)
CREATE OR REPLACE FUNCTION public.protect_profile_roles()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT public.is_admin() THEN
        NEW.role := OLD.role;
        NEW.is_banned := OLD.is_banned;
        NEW.banned_reason := OLD.banned_reason;
        IF current_setting('app.redeeming_license', true) IS DISTINCT FROM 'on' THEN
            NEW.subscription_plan := OLD.subscription_plan;
            NEW.subscription_expires_at := OLD.subscription_expires_at;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='profiles') THEN
        DROP TRIGGER IF EXISTS trg_protect_profile_roles ON public.profiles;
        CREATE TRIGGER trg_protect_profile_roles
            BEFORE UPDATE ON public.profiles
            FOR EACH ROW EXECUTE FUNCTION public.protect_profile_roles();
    END IF;
END $$;

-- Varsa diğer fonksiyonların search_path değerini güvenliğe al (yoksa hata vermez)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'redeem_license_code') THEN
        EXECUTE 'ALTER FUNCTION public.redeem_license_code(TEXT) SET search_path = public';
    END IF;
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'handle_new_user_profile') THEN
        EXECUTE 'ALTER FUNCTION public.handle_new_user_profile() SET search_path = public';
    END IF;
END $$;

-- ========================================================
-- 9. 🛡️ GÜVENLİK & PERFORMANS SERTLEŞTİRMESİ (10 Aralık 2026)
-- Canlı Supabase veritabanında migration (`security_performance_hardening_v2`) ile uygulandı.
-- ========================================================

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = (select auth.uid()) AND role = 'admin'
    );
$$;

REVOKE ALL ON FUNCTION private.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.protect_profile_roles()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
BEGIN
    IF NOT private.is_admin() THEN
        NEW.role := OLD.role;
        NEW.is_banned := OLD.is_banned;
        NEW.banned_reason := OLD.banned_reason;
        IF current_setting('app.redeeming_license', true) IS DISTINCT FROM 'on' THEN
            NEW.subscription_plan := OLD.subscription_plan;
            NEW.subscription_expires_at := OLD.subscription_expires_at;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.error_logs_guard() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user_profile() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_profile_roles() FROM PUBLIC, anon, authenticated;

ALTER FUNCTION public.redeem_license_code(text) SET search_path = public, pg_temp;
REVOKE ALL ON FUNCTION public.redeem_license_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_license_code(text) TO authenticated;

-- Mükerrer politikaları tekilleştirme & (select auth.uid()) optimizasyonu
DROP POLICY IF EXISTS "Admins can view and update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Kullanicilar kendi profilini olusturabilir" ON public.profiles;
DROP POLICY IF EXISTS "Adminler tum profilleri gorebilir" ON public.profiles;
DROP POLICY IF EXISTS "Kullanicilar kendi profilini gorebilir" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Kullanicilar kendi profilini guncelleyebilir" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "profiles_select_own_or_admin" ON public.profiles FOR SELECT TO authenticated USING ((select auth.uid()) = id OR private.is_admin());
CREATE POLICY "profiles_insert_own_or_admin" ON public.profiles FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = id OR private.is_admin());
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles FOR UPDATE TO authenticated USING ((select auth.uid()) = id OR private.is_admin()) WITH CHECK ((select auth.uid()) = id OR private.is_admin());
CREATE POLICY "profiles_delete_admin" ON public.profiles FOR DELETE TO authenticated USING (private.is_admin());

DROP POLICY IF EXISTS "Admins can do all on license_codes" ON public.license_codes;
DROP POLICY IF EXISTS "Users can view only their own redeemed codes" ON public.license_codes;
CREATE POLICY "license_codes_select_own_or_admin" ON public.license_codes FOR SELECT TO authenticated USING (used_by = (select auth.uid()) OR private.is_admin());
CREATE POLICY "license_codes_insert_admin" ON public.license_codes FOR INSERT TO authenticated WITH CHECK (private.is_admin());
CREATE POLICY "license_codes_update_admin" ON public.license_codes FOR UPDATE TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());
CREATE POLICY "license_codes_delete_admin" ON public.license_codes FOR DELETE TO authenticated USING (private.is_admin());

DROP POLICY IF EXISTS "Admins can manage feedback" ON public.feedback;
DROP POLICY IF EXISTS "Anyone can insert feedback" ON public.feedback;
DROP POLICY IF EXISTS "Herkes feedback gonderebilir" ON public.feedback;
DROP POLICY IF EXISTS "Adminler tum feedbackleri gorebilir" ON public.feedback;
DROP POLICY IF EXISTS "Admins can view feedback" ON public.feedback;
DROP POLICY IF EXISTS "Admins can update feedback" ON public.feedback;
CREATE POLICY "feedback_insert_public" ON public.feedback FOR INSERT TO anon, authenticated WITH CHECK (length(trim(message)) > 0);
CREATE POLICY "feedback_select_admin" ON public.feedback FOR SELECT TO authenticated USING (private.is_admin());
CREATE POLICY "feedback_update_admin" ON public.feedback FOR UPDATE TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());
CREATE POLICY "feedback_delete_admin" ON public.feedback FOR DELETE TO authenticated USING (private.is_admin());

DROP POLICY IF EXISTS "Admins can view and manage error logs" ON public.error_logs;
DROP POLICY IF EXISTS "Anyone can insert error logs" ON public.error_logs;
CREATE POLICY "error_logs_insert_public" ON public.error_logs FOR INSERT TO anon, authenticated WITH CHECK (length(trim(message)) > 0);
CREATE POLICY "error_logs_select_admin" ON public.error_logs FOR SELECT TO authenticated USING (private.is_admin());
CREATE POLICY "error_logs_update_admin" ON public.error_logs FOR UPDATE TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());
CREATE POLICY "error_logs_delete_admin" ON public.error_logs FOR DELETE TO authenticated USING (private.is_admin());

DROP POLICY IF EXISTS "Herkes waitlist'e kayit olabilir" ON public.waitlist;
DROP POLICY IF EXISTS "Adminler waitlist gorebilir" ON public.waitlist;
CREATE POLICY "waitlist_insert_public" ON public.waitlist FOR INSERT TO anon, authenticated WITH CHECK (length(trim(email)) > 0);
CREATE POLICY "waitlist_select_admin" ON public.waitlist FOR SELECT TO authenticated USING (private.is_admin());
CREATE POLICY "waitlist_update_admin" ON public.waitlist FOR UPDATE TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());
CREATE POLICY "waitlist_delete_admin" ON public.waitlist FOR DELETE TO authenticated USING (private.is_admin());

DROP FUNCTION IF EXISTS public.is_admin();
DROP FUNCTION IF EXISTS public.get_my_role();

CREATE INDEX IF NOT EXISTS idx_error_logs_user_id ON public.error_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_user_id ON public.feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_license_codes_created_by ON public.license_codes(created_by);
CREATE INDEX IF NOT EXISTS idx_license_codes_used_by ON public.license_codes(used_by);
DROP INDEX IF EXISTS public.idx_license_codes_code;

-- ========================================================
-- 10. 📊 ANONİM ZİYARETÇİ VE SAYFA TRAFİĞİ TABLOSU (VISITOR LOGS)
-- KVKK uyumlu: IP, e-posta veya kişisel kimlik tutmaz; yalnızca
-- geçici oturum kodu, sayfa yolu, yönlendiren alan adı ve cihaz türü kaydedilir.
-- ========================================================
CREATE TABLE IF NOT EXISTS public.visitor_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    session_id TEXT NOT NULL,
    page_path TEXT NOT NULL,
    page_label TEXT,
    referrer_host TEXT DEFAULT 'direct',
    site_host TEXT,
    device_type TEXT NOT NULL DEFAULT 'desktop',
    screen_width INTEGER,
    is_member BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT visitor_logs_len_chk CHECK (
        length(trim(session_id)) BETWEEN 4 AND 64
        AND length(trim(page_path)) BETWEEN 1 AND 120
        AND (page_label IS NULL OR length(page_label) <= 80)
        AND (referrer_host IS NULL OR length(referrer_host) <= 120)
        AND (site_host IS NULL OR length(site_host) <= 120)
        AND device_type IN ('mobile', 'desktop')
        AND (screen_width IS NULL OR (screen_width >= 100 AND screen_width <= 16000))
    )
);

CREATE INDEX IF NOT EXISTS idx_visitor_logs_created_at ON public.visitor_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visitor_logs_session_page ON public.visitor_logs (session_id, page_path, created_at DESC);

CREATE OR REPLACE FUNCTION public.visitor_logs_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_recent_min INTEGER;
    v_recent_day INTEGER;
    v_total_est  BIGINT;
BEGIN
    IF EXISTS (
        SELECT 1 FROM public.visitor_logs
        WHERE created_at > NOW() - INTERVAL '30 minutes'
          AND session_id = NEW.session_id
          AND page_path = NEW.page_path
    ) THEN
        RETURN NULL;
    END IF;

    SELECT COUNT(*) INTO v_recent_min FROM public.visitor_logs WHERE created_at > NOW() - INTERVAL '1 minute';
    IF v_recent_min >= 120 THEN
        RETURN NULL;
    END IF;

    SELECT COUNT(*) INTO v_recent_day FROM public.visitor_logs WHERE created_at > NOW() - INTERVAL '1 day';
    IF v_recent_day >= 10000 THEN
        RETURN NULL;
    END IF;

    SELECT reltuples::BIGINT INTO v_total_est FROM pg_class WHERE oid = 'public.visitor_logs'::regclass;
    IF v_total_est >= 100000 THEN
        RETURN NULL;
    END IF;

    IF random() < 0.005 THEN
        DELETE FROM public.visitor_logs WHERE created_at < NOW() - INTERVAL '90 days';
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.visitor_logs_guard() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_visitor_logs_guard ON public.visitor_logs;
CREATE TRIGGER trg_visitor_logs_guard
    BEFORE INSERT ON public.visitor_logs
    FOR EACH ROW EXECUTE FUNCTION public.visitor_logs_guard();

ALTER TABLE public.visitor_logs ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON public.visitor_logs TO anon, authenticated;
GRANT SELECT, DELETE ON public.visitor_logs TO authenticated;

DROP POLICY IF EXISTS "visitor_logs_insert_public" ON public.visitor_logs;
DROP POLICY IF EXISTS "visitor_logs_select_admin" ON public.visitor_logs;
DROP POLICY IF EXISTS "visitor_logs_delete_admin" ON public.visitor_logs;

CREATE POLICY "visitor_logs_insert_public" ON public.visitor_logs
    FOR INSERT TO anon, authenticated
    WITH CHECK (length(trim(session_id)) >= 4 AND length(trim(page_path)) >= 1);

CREATE POLICY "visitor_logs_select_admin" ON public.visitor_logs
    FOR SELECT TO authenticated
    USING (private.is_admin());

CREATE POLICY "visitor_logs_delete_admin" ON public.visitor_logs
    FOR DELETE TO authenticated
    USING (private.is_admin());

-- ========================================================
-- 11. 📜 KVKK KAYIT ONAYI DENETİM KAYDI (13 Aralık 2026)
-- ========================================================
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS consent_accepted_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS consent_version TEXT;

CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $fn$
DECLARE
    v_consent_at TIMESTAMPTZ;
    v_consent_ver TEXT;
BEGIN
    v_consent_ver := NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'consent_version', '')), '');
    BEGIN
        v_consent_at := (NEW.raw_user_meta_data->>'consent_accepted_at')::TIMESTAMPTZ;
    EXCEPTION WHEN OTHERS THEN
        v_consent_at := NULL;
    END;
    IF v_consent_ver IS NOT NULL AND v_consent_at IS NULL THEN
        v_consent_at := NOW();
    END IF;

    INSERT INTO public.profiles (id, email, full_name, role, subscription_plan, subscription_expires_at, consent_accepted_at, consent_version, created_at)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', 'Yeni Kullanıcı'),
        'user',
        'pro',
        NULL,
        v_consent_at,
        v_consent_ver,
        NOW()
    )
    ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = COALESCE(EXCLUDED.full_name, profiles.full_name),
        subscription_plan = 'pro',
        consent_accepted_at = COALESCE(profiles.consent_accepted_at, EXCLUDED.consent_accepted_at),
        consent_version = COALESCE(profiles.consent_version, EXCLUDED.consent_version);
    RETURN NEW;
END;
$fn$;

CREATE OR REPLACE FUNCTION public.protect_profile_roles()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $prot$
BEGIN
    IF NOT private.is_admin() THEN
        NEW.role := OLD.role;
        NEW.is_banned := OLD.is_banned;
        NEW.banned_reason := OLD.banned_reason;
        IF OLD.consent_accepted_at IS NOT NULL THEN
            NEW.consent_accepted_at := OLD.consent_accepted_at;
            NEW.consent_version := OLD.consent_version;
        END IF;
        IF current_setting('app.redeeming_license', true) IS DISTINCT FROM 'on' THEN
            NEW.subscription_plan := OLD.subscription_plan;
            NEW.subscription_expires_at := OLD.subscription_expires_at;
        END IF;
    END IF;
    RETURN NEW;
END;
$prot$;
