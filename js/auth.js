// ============================================
// EmlakStüdyom - Kayıt/Giriş Sistemi
// ============================================

// Modal açma/kapama
function openModal(type) {
  const modal = document.getElementById('authModal');
  if (modal) {
    modal.classList.add('active');
    switchForm(type);
    document.body.style.overflow = 'hidden';
  }
}

function closeModal() {
  const modal = document.getElementById('authModal');
  if (modal) {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }
}

function switchForm(type) {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const forgotForm = document.getElementById('forgotPasswordForm');
  const resetForm = document.getElementById('resetPasswordForm');
  
  if (loginForm) loginForm.style.display = 'none';
  if (registerForm) registerForm.style.display = 'none';
  if (forgotForm) forgotForm.style.display = 'none';
  if (resetForm) resetForm.style.display = 'none';

  if (type === 'login') {
    if (loginForm) loginForm.style.display = 'block';
    initRememberMe();
  } else if (type === 'register') {
    if (registerForm) registerForm.style.display = 'block';
  } else if (type === 'forgot') {
    if (forgotForm) {
      forgotForm.style.display = 'block';
      const loginEmail = document.getElementById('loginEmail');
      const forgotEmail = document.getElementById('forgotEmail');
      if (loginEmail && forgotEmail && loginEmail.value.trim() && !forgotEmail.value.trim()) {
        forgotEmail.value = loginEmail.value.trim();
      }
    }
  } else if (type === 'reset') {
    if (resetForm) resetForm.style.display = 'block';
  }
}

// Beni Hatırla mekanizması
function initRememberMe() {
  try {
    const isRemember = localStorage.getItem('emlak_remember_me') === 'true';
    const savedEmail = localStorage.getItem('emlak_remember_email');
    const emailInput = document.getElementById('loginEmail');
    const rememberCheckbox = document.getElementById('rememberMe');
    if (rememberCheckbox) {
      rememberCheckbox.checked = isRemember;
    }
    if (isRemember && savedEmail && emailInput && !emailInput.value) {
      emailInput.value = savedEmail;
    }
  } catch (e) {
    console.warn('RememberMe load error:', e);
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRememberMe);
  } else {
    initRememberMe();
  }
}

// Toast bildirim göster
function showToast(message, type = 'info') {
  const existing = document.getElementById('authToast');
  if (existing) existing.remove();
  
  const toast = document.createElement('div');
  toast.id = 'authToast';
  toast.style.cssText = `
    position: fixed; top: 20px; right: 20px; z-index: 999999;
    padding: 16px 24px; border-radius: 8px; color: white;
    font-family: system-ui, -apple-system, sans-serif; font-size: 14px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3); max-width: 400px;
    background: ${type === 'error' ? '#dc2626' : type === 'success' ? '#16a34a' : '#2563eb'};
  `;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

// Zayıf ve yaygın şifre doğrulaması (yalnızca yeni kayıt ve şifre yenilemede kullanılır)
const COMMON_WEAK_PASSWORDS = new Set([
  '12345678', '123456789', '1234567890', '87654321', '00000000', '11111111',
  'password', 'password1', 'password123', 'qwerty123', 'qwertyui', 'abc12345',
  'emlak123', 'emlak1234', 'emlakstudyom', 'admin123', 'parola123', 'sifre123', 'şifre123'
]);

function validateStrongPassword(password, email) {
  if (!password || password.length < 8) {
    return 'Şifre en az 8 karakter olmalıdır';
  }
  const lower = password.toLowerCase();
  const isAllSameChar = /^(.)\1+$/.test(password);
  const isSequentialDigits = /^\d+$/.test(password) && ('01234567890123456789'.includes(password) || '98765432109876543210'.includes(password));
  const emailLocal = (email || '').split('@')[0].trim().toLowerCase();
  if (COMMON_WEAK_PASSWORDS.has(lower) || isAllSameChar || isSequentialDigits || (emailLocal.length >= 4 && lower === emailLocal)) {
    return 'Bu şifre çok yaygın veya tahmin edilebilir. Lütfen daha güçlü bir şifre seçin';
  }
  if (!/[a-zA-ZçğıöşüÇĞİÖŞÜ]/.test(password) || !/\d/.test(password)) {
    return 'Şifre en az 1 harf ve 1 rakam içermelidir';
  }
  return '';
}

// KAYIT İŞLEMİ
async function handleRegister(event) {
  if (event && event.preventDefault) event.preventDefault();
  
  const nameInput = document.getElementById('registerName') || document.querySelector('#registerForm input[type="text"]');
  const emailInput = document.getElementById('registerEmail') || document.querySelector('#registerForm input[type="email"]');
  const passwordInput = document.getElementById('registerPassword') || document.querySelector('#registerForm input[type="password"], #registerForm input[type="text"]:not(#registerName)');
  
  const fullName = nameInput ? nameInput.value.trim() : '';
  const email = emailInput ? emailInput.value.trim() : '';
  const password = passwordInput ? passwordInput.value : '';
  
  if (!fullName || !email || !password) {
    showToast('Lütfen tüm alanları doldurun', 'error');
    return;
  }
  
  const passErr = validateStrongPassword(password, email);
  if (passErr) {
    showToast(passErr, 'error');
    return;
  }

  const consentBox = document.getElementById('registerConsentCheckbox');
  if (consentBox && !consentBox.checked) {
    showToast('Lütfen Kullanım Şartları ve Gizlilik/KVKK onay kutusunu işaretleyin.', 'error');
    consentBox.focus();
    return;
  }
  
  const form = document.getElementById('registerForm');
  const btn = form ? form.querySelector('.btn-submit') : null;
  const originalText = btn ? btn.textContent : 'Ücretsiz Başla';
  if (btn) {
    btn.textContent = 'Kayıt yapılıyor...';
    btn.disabled = true;
  }
  
  try {
    const client = window.supabaseClient || (typeof initSupabase === 'function' ? initSupabase() : null);
    if (!client) throw new Error('Veritabanı bağlantısı kurulamadı. Lütfen sayfayı yenileyin.');

    const redirectUrl = window.location.origin + window.location.pathname.replace(/index\.html$/, '') + 'app.html?mode=pro';

    const { data, error } = await client.auth.signUp({
      email: email,
      password: password,
      options: {
        emailRedirectTo: redirectUrl,
        data: { 
          full_name: fullName,
          subscription_plan: 'pro',
          consent_version: '2026-12-13',
          consent_accepted_at: new Date().toISOString()
        }
      }
    });
    
    if (error) throw error;

    // Supabase e-posta onayı açıkken mevcut e-posta ile tekrar kayıt denemelerinde hata döndürmez, identities boş gelir
    if (data && data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      showToast('Bu e-posta adresi zaten kayıtlı! Giriş yapabilir veya şifrenizi sıfırlayabilirsiniz.', 'warning');
      setTimeout(() => {
        if (typeof openModal === 'function') openModal('login');
      }, 900);
      return;
    }

    showEmailVerificationModal(email);
    
  } catch (error) {
    console.error('Kayıt hatası:', error);
    let msg = 'Kayıt sırasında hata oluştu';
    if (error.message && error.message.includes('already registered')) msg = 'Bu e-posta zaten kayıtlı';
    if (error.message && error.message.includes('valid email')) msg = 'Geçerli bir e-posta girin';
    showToast(msg, 'error');
  } finally {
    if (btn) {
      btn.textContent = originalText;
      btn.disabled = false;
    }
  }
}

// GİRİŞ İŞLEMİ
async function handleLogin(event) {
  if (event && event.preventDefault) event.preventDefault();
  
  const emailInput = document.getElementById('loginEmail') || document.querySelector('#loginForm input[type="email"]');
  const passwordInput = document.getElementById('loginPassword') || document.querySelector('#loginForm input[type="password"], #loginForm input[type="text"]');
  
  const email = emailInput ? emailInput.value.trim() : '';
  const password = passwordInput ? passwordInput.value : '';
  
  if (!email || !password) {
    showToast('Lütfen e-posta ve şifrenizi girin', 'error');
    return;
  }
  
  const form = document.getElementById('loginForm');
  const btn = form ? form.querySelector('.btn-submit') : null;
  const originalText = btn ? btn.textContent : 'Giriş Yap';
  if (btn) {
    btn.textContent = 'Giriş yapılıyor...';
    btn.disabled = true;
  }
  
  try {
    const client = window.supabaseClient || (typeof initSupabase === 'function' ? initSupabase() : null);
    if (!client) throw new Error('Veritabanı bağlantısı kurulamadı. Lütfen sayfayı yenileyin.');

    const { data, error } = await client.auth.signInWithPassword({
      email: email,
      password: password
    });
    
    if (error) throw error;
    
    // Beni Hatırla durumunu kaydet
    const rememberCheckbox = document.getElementById('rememberMe');
    const isRemember = rememberCheckbox ? rememberCheckbox.checked : false;
    if (isRemember) {
      localStorage.setItem('emlak_remember_me', 'true');
      localStorage.setItem('emlak_remember_email', email);
    } else {
      localStorage.removeItem('emlak_remember_me');
      localStorage.removeItem('emlak_remember_email');
    }
    localStorage.removeItem('emlak_auth_intent');
    sessionStorage.setItem('emlak_tab_session', 'active');
    
    showToast('✅ Giriş başarılı! Yönlendiriliyorsunuz...', 'success');
    setTimeout(() => {
      window.location.href = 'app.html?mode=pro';
    }, 350);
    
  } catch (error) {
    console.error('Giriş hatası:', error);
    let msg = error.message || 'Giriş sırasında hata oluştu';
    if (msg.includes('Invalid login') || msg.includes('invalid_credentials')) {
      msg = 'E-posta veya şifre hatalı. Eğer hesabınızı Google ile açtıysanız lütfen "Google ile Giriş Yap" butonunu kullanın.';
    } else if (msg.includes('Email not confirmed')) {
      showEmailNotConfirmedModal(email);
      return;
    }
    showToast(msg, 'error');
  } finally {
    if (btn) {
      btn.textContent = originalText;
      btn.disabled = false;
    }
  }
}

// SOSYAL MEDYA İLE GİRİŞ / KAYIT (Google, Apple, Facebook)
// mode: 'login' (Giriş Yap) veya 'register' (Kayıt Ol)
async function handleSocialLogin(provider, mode = 'login') {
  if (mode === 'register') {
    const consentBox = document.getElementById('registerConsentCheckbox');
    if (consentBox && !consentBox.checked) {
      showToast('Lütfen kayıt öncesinde Kullanım Şartları ve Gizlilik/KVKK onay kutusunu işaretleyin.', 'error');
      consentBox.focus();
      return;
    }
  }
  const client = window.supabaseClient || (typeof initSupabase === 'function' ? initSupabase() : null);
  if (!client) {
    showToast('Veritabanı bağlantısı kurulamadı. Lütfen sayfayı yenileyin.', 'error');
    return;
  }

  const providerNames = {
    google: 'Google',
    facebook: 'Facebook',
    apple: 'Apple'
  };
  const providerName = providerNames[provider] || provider;

  try {
    showToast(`${providerName} ile bağlantı kuruluyor...`, 'info');
    
    // Kullanıcının eylemini (Giriş mi yoksa Kayıt mı?) ve KVKK onayını sakla
    localStorage.setItem('emlak_auth_intent', mode);
    localStorage.setItem('emlak_auth_intent_ts', String(Date.now()));
    sessionStorage.setItem('emlak_oauth_pending', mode);
    if (mode === 'register') {
      localStorage.setItem('emlak_pending_consent', JSON.stringify({
        version: '2026-12-13',
        accepted_at: new Date().toISOString()
      }));
    }
    localStorage.setItem('emlak_remember_me', 'true');
    sessionStorage.setItem('emlak_tab_session', 'active');

    // Çift slash (//app.html) riskini önleyen temiz yönlendirme adresi
    const basePath = window.location.pathname.replace(/\/index\.html$/, '').replace(/\/+$/, '');
    const redirectUrl = window.location.origin + (basePath ? basePath : '') + '/app.html';

    const { data, error } = await client.auth.signInWithOAuth({
      provider: provider,
      options: {
        redirectTo: redirectUrl
      }
    });

    if (error) throw error;

  } catch (error) {
    localStorage.removeItem('emlak_auth_intent');
    localStorage.removeItem('emlak_auth_intent_ts');
    sessionStorage.removeItem('emlak_oauth_pending');
    console.error(`${providerName} ile giriş hatası:`, error);
    let msg = (error && error.message) ? error.message : '';
    if (msg.includes('provider is not enabled') || msg.includes('not configured') || msg.includes('Unsupported provider') || msg.includes('Validation failed') || msg.includes('not supported')) {
      if (typeof Swal !== 'undefined') {
        Swal.fire({
          icon: 'info',
          title: `ℹ️ ${providerName} ile Giriş`,
          html: `<div style="font-size:14px; line-height:1.6; color:#cbd5e1; text-align:left; margin-top:8px;">
            <b>${providerName}</b> ile giriş entegrasyonu sistem yöneticisi tarafından henüz aktifleştirilmedi.<br><br>
            Lütfen e-posta ve şifrenizle giriş yapın veya <b>Demo Modu</b> ile hemen kullanmaya başlayın.
          </div>`,
          background: '#1e293b',
          color: '#fff',
          confirmButtonText: 'Tamam, Anladım',
          confirmButtonColor: '#6366f1'
        });
      } else {
        showToast(`${providerName} ile giriş henüz aktif değil. Lütfen e-posta ile giriş yapın.`, 'error');
      }
    } else {
      showToast(`${providerName} ile giriş yapılamadı: ` + msg, 'error');
    }
  }
}
window.handleSocialLogin = handleSocialLogin;

// ŞİFREMİ UNUTTUM (SIFIRLAMA BAĞLANTISI GÖNDER)
async function handleForgotPassword(event) {
  if (event && event.preventDefault) event.preventDefault();
  
  const emailInput = document.getElementById('forgotEmail');
  const email = emailInput ? emailInput.value.trim() : '';
  
  if (!email) {
    showToast('Lütfen e-posta adresinizi girin', 'error');
    return;
  }
  
  const form = document.getElementById('forgotPasswordForm');
  const btn = form ? form.querySelector('.btn-submit') : null;
  const origText = btn ? btn.textContent : 'Sıfırlama Bağlantısı Gönder';
  if (btn) {
    btn.textContent = 'Gönderiliyor...';
    btn.disabled = true;
  }
  
  try {
    const client = window.supabaseClient || (typeof initSupabase === 'function' ? initSupabase() : null);
    if (!client) throw new Error('Veritabanı bağlantısı kurulamadı. Lütfen sayfayı yenileyin.');
    
    const currentUrl = window.location.href.split('#')[0].split('?')[0];
    const { data, error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: currentUrl
    });
    
    if (error) throw error;
    
    showToast('📧 Şifre sıfırlama bağlantısı e-postanıza gönderildi! Lütfen gelen ve spam kutunuzu kontrol edin.', 'success');
    
    setTimeout(() => {
      switchForm('login');
    }, 4000);
    
  } catch (error) {
    console.error('Şifre sıfırlama hatası:', error);
    let msg = error.message || 'Sıfırlama bağlantısı gönderilemedi';
    if (msg.includes('rate limit')) msg = 'Çok fazla istek gönderildi. Lütfen biraz bekleyin.';
    showToast(msg, 'error');
  } finally {
    if (btn) {
      btn.textContent = origText;
      btn.disabled = false;
    }
  }
}

// YENİ ŞİFRE BELİRLEME (RECOVERY SONRASI)
async function handleUpdatePassword(event) {
  if (event && event.preventDefault) event.preventDefault();
  
  const newPassInput = document.getElementById('newPassword');
  const newPassConfirmInput = document.getElementById('newPasswordConfirm');
  
  const newPass = newPassInput ? newPassInput.value : '';
  const newPassConfirm = newPassConfirmInput ? newPassConfirmInput.value : '';
  
  const passErr = validateStrongPassword(newPass);
  if (passErr) {
    showToast(passErr, 'error');
    return;
  }
  if (newPass !== newPassConfirm) {
    showToast('Girdiğiniz şifreler birbiriyle eşleşmiyor', 'error');
    return;
  }
  
  const form = document.getElementById('resetPasswordForm');
  const btn = form ? form.querySelector('.btn-submit') : null;
  const origText = btn ? btn.textContent : 'Şifreyi Güncelle ve Giriş Yap';
  if (btn) {
    btn.textContent = 'Güncelleniyor...';
    btn.disabled = true;
  }
  
  try {
    const client = window.supabaseClient || (typeof initSupabase === 'function' ? initSupabase() : null);
    if (!client) throw new Error('Veritabanı bağlantısı kurulamadı.');
    
    const { data, error } = await client.auth.updateUser({
      password: newPass
    });
    
    if (error) throw error;
    
    showToast('🎉 Şifreniz başarıyla güncellendi! Yönlendiriliyorsunuz...', 'success');
    setTimeout(() => {
      window.location.href = 'app.html?mode=pro';
    }, 1500);
    
  } catch (error) {
    console.error('Şifre güncelleme hatası:', error);
    showToast(error.message || 'Şifre güncellenemedi', 'error');
  } finally {
    if (btn) {
      btn.textContent = origText;
      btn.disabled = false;
    }
  }
}

// Demo moduna git
function goToDemo() {
  window.location.href = 'app.html?mode=demo';
}

// Global erişim
window.openModal = openModal;
window.closeModal = closeModal;
window.switchForm = switchForm;
window.handleRegister = handleRegister;
window.handleLogin = handleLogin;
window.handleForgotPassword = handleForgotPassword;
window.handleUpdatePassword = handleUpdatePassword;
window.goToDemo = goToDemo;

// Recovery, OAuth bağlantısı ve oturum durumu dinleyicisi
window.addEventListener('DOMContentLoaded', async () => {
  const client = window.supabaseClient || (typeof initSupabase === 'function' ? initSupabase() : null);
  const initialHash = (typeof window.__INITIAL_AUTH_HASH__ === 'string' && window.__INITIAL_AUTH_HASH__)
    ? window.__INITIAL_AUTH_HASH__
    : (window.location.hash || '');
  const initialSearch = (typeof window.__INITIAL_AUTH_SEARCH__ === 'string' && window.__INITIAL_AUTH_SEARCH__)
    ? window.__INITIAL_AUTH_SEARCH__
    : (window.location.search || '');
  const urlParams = new URLSearchParams(initialSearch);
  const hashParams = new URLSearchParams(initialHash.replace(/^#/, ''));
  const isRecoveryFlow = initialHash.includes('type=recovery') || initialSearch.includes('type=recovery');

  // 0. OAuth dönüş hatası varsa temizle ve kullanıcıyı bilgilendir
  const oauthErr = urlParams.get('error') || hashParams.get('error');
  const oauthErrDesc = urlParams.get('error_description') || hashParams.get('error_description');
  if (oauthErr || oauthErrDesc) {
    localStorage.removeItem('emlak_auth_intent');
    localStorage.removeItem('emlak_auth_intent_ts');
    sessionStorage.removeItem('emlak_oauth_pending');
    showToast('Google ile giriş tamamlanamadı: ' + (oauthErrDesc || oauthErr), 'error');
    window.history.replaceState({}, document.title, window.location.pathname);
  }

  // 1. Kayıt olmadan "Google ile Giriş Yap" diyenlerin yakalanması
  if (urlParams.get('auth_error') === 'not_registered') {
    window.history.replaceState({}, document.title, window.location.pathname);
    setTimeout(() => {
      if (typeof Swal !== 'undefined') {
        Swal.fire({
          icon: 'warning',
          title: 'Kayıtlı Hesap Bulunamadı',
          html: `<div style="font-size:14px; line-height:1.6; color:#cbd5e1; text-align:left; margin-top:8px;">
            Bu Google hesabıyla sistemimizde kayıtlı bir kullanıcı bulunamadı.<br><br>
            Uygulamayı kullanabilmek için lütfen önce <b>Kayıt Ol</b> bölümünden ücretsiz hesabınızı oluşturun.
          </div>`,
          background: '#1e293b',
          color: '#fff',
          confirmButtonText: 'Ücretsiz Kayıt Ol',
          confirmButtonColor: '#00CEC9'
        }).then(() => {
          if (typeof openModal === 'function') openModal('register');
        });
      } else {
        showToast('Kayıtlı hesap bulunamadı! Lütfen önce ücretsiz kayıt olun.', 'error');
        if (typeof openModal === 'function') openModal('register');
      }
    }, 300);
    return;
  }

  function completeOAuthRedirectIfNeeded(session) {
    if (!session || !session.user || isRecoveryFlow) return false;
    const hasOAuthCallback = initialHash.includes('access_token=') ||
      initialHash.includes('id_token=') ||
      /[?&]code=/.test(initialSearch);
    const intentTs = parseInt(localStorage.getItem('emlak_auth_intent_ts') || '0', 10);
    const hasFreshIntent = Boolean(sessionStorage.getItem('emlak_oauth_pending')) ||
      (Boolean(localStorage.getItem('emlak_auth_intent')) && intentTs > 0 && (Date.now() - intentTs) < 300000);

    if (!hasOAuthCallback && !hasFreshIntent) return false;
    if (window._emlakOAuthRedirectStarted) return true;
    window._emlakOAuthRedirectStarted = true;

    sessionStorage.removeItem('emlak_oauth_pending');
    localStorage.removeItem('emlak_auth_intent_ts');

    const createdAt = new Date(session.user.created_at).getTime();
    const isNewlyCreated = !isNaN(createdAt) && (Date.now() - createdAt) < 180000;
    if (isNewlyCreated) {
      localStorage.setItem('emlak_oauth_new_user', 'true');
    }

    closeModal();
    showToast('Giriş başarılı, stüdyoya yönlendiriliyorsunuz...', 'success');
    setTimeout(() => {
      window.location.replace('app.html?mode=pro');
    }, 150);
    return true;
  }

  if (client) {
    // 2. Mevcut oturumu denetle: OAuth dönüşüyse hemen app.html'e geçir, değilse Navbar'ı güncelle
    try {
      const { data: { session } } = await client.auth.getSession();
      if (session && session.user) {
        if (completeOAuthRedirectIfNeeded(session)) {
          return;
        }
        // Navbar'daki Giriş Yap butonlarını "Stüdyoya Git" yap
        const loginBtns = document.querySelectorAll('button[onclick*="openModal(\'login\')"]');
        loginBtns.forEach(btn => {
          btn.innerHTML = '<i class="fas fa-arrow-right"></i> Stüdyoya Git';
          btn.onclick = () => { window.location.href = 'app.html?mode=pro'; };
        });
      }
    } catch(e) {}

    // 3. Auth State Dinleyicisi
    client.auth.onAuthStateChange(async (event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        openModal('reset');
      } else if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session && session.user) {
        completeOAuthRedirectIfNeeded(session);
      }
    });
  }

  // Sadece şifre sıfırlama (recovery) linkiyle gelindiyse reset modalını aç:
  if (isRecoveryFlow) {
    setTimeout(() => {
      openModal('reset');
    }, 400);
  }
});

console.log('✅ Auth sistemi yüklendi');

function showEmailVerificationModal(email) {
    // Önce mevcut kayıt modalını kapat
    closeModal();
    
    // Zaten açıksa kaldır
    const existing = document.getElementById('emailVerifyModal');
    if (existing) existing.remove();
    
    // Email domain'ine göre hızlı erişim linki
    const domain = email.split('@')[1]?.toLowerCase() || '';
    let quickAccess = '';
    
    if (domain.includes('gmail')) {
        quickAccess = 'https://mail.google.com';
    } else if (domain.includes('outlook') || domain.includes('hotmail') || domain.includes('live')) {
        quickAccess = 'https://outlook.live.com';
    } else if (domain.includes('yahoo')) {
        quickAccess = 'https://mail.yahoo.com';
    } else if (domain.includes('yandex')) {
        quickAccess = 'https://mail.yandex.com';
    } else if (domain.includes('icloud')) {
        quickAccess = 'https://www.icloud.com/mail';
    }
    
    const overlay = document.createElement('div');
    overlay.id = 'emailVerifyModal';
    overlay.style.cssText = `
        position: fixed; inset: 0; background: rgba(0,0,0,0.8);
        display: flex; align-items: center; justify-content: center;
        z-index: 999999; padding: 20px;
        animation: fadeIn 0.3s ease;
    `;
    
    const modal = document.createElement('div');
    modal.style.cssText = `
        background: linear-gradient(135deg, #1e293b, #0f172a);
        border-radius: 20px; padding: 32px; max-width: 500px; width: 100%;
        box-shadow: 0 20px 60px rgba(0,0,0,0.5);
        border: 2px solid #10b981;
        font-family: system-ui, -apple-system, sans-serif;
        color: white; text-align: center;
        max-height: 90vh; overflow-y: auto;
    `;
    
    modal.innerHTML = `
        <div style="font-size: 64px; margin-bottom: 12px;">📧</div>
        
        <h2 style="margin: 0 0 8px 0; font-size: 26px; color: #10b981;">
            Kayıt Başarılı!
        </h2>
        
        <p style="color: #94a3b8; font-size: 14px; margin: 0 0 20px 0;">
            Email adresinize doğrulama linki gönderdik:
        </p>
        
        <div style="background: rgba(16,185,129,0.1); border: 1px solid rgba(16,185,129,0.3);
                    padding: 12px; border-radius: 10px; margin-bottom: 20px;
                    font-family: monospace; font-size: 14px; color: #6ee7b7; word-break: break-all;">
            ✉️ ${email}
        </div>
        
        <div style="background: rgba(245,158,11,0.1); border-left: 4px solid #f59e0b;
                    padding: 14px 16px; border-radius: 8px; margin-bottom: 20px;
                    text-align: left;">
            <div style="font-weight: 700; color: #fbbf24; margin-bottom: 8px;">
                ⚠️ ÖNEMLİ
            </div>
            <div style="color: #fde68a; font-size: 13px; line-height: 1.5;">
                Giriş yapmadan önce email adresinizi <strong>mutlaka doğrulamanız</strong> 
                gerekiyor. Aksi halde giriş yapamazsınız.
            </div>
        </div>
        
        <div style="text-align: left; margin-bottom: 20px;">
            <div style="font-weight: 700; color: #e2e8f0; margin-bottom: 10px; font-size: 14px;">
                📌 Yapmanız Gerekenler:
            </div>
            <ol style="color: #cbd5e1; font-size: 13px; line-height: 1.7; padding-left: 20px; margin: 0;">
                <li>Email kutunuzu (gelen kutusu) kontrol edin</li>
                <li><strong style="color:#fbbf24;">Spam / Junk / İstenmeyen</strong> klasörünü de kontrol edin</li>
                <li>Emailde bulunan doğrulama linkine tıklayın</li>
                <li>Sonra giriş yapabilirsiniz</li>
            </ol>
        </div>
        
        ${quickAccess ? `
        <div style="margin-bottom: 20px;">
            <div style="color: #94a3b8; font-size: 12px; margin-bottom: 8px;">
                Hızlı erişim:
            </div>
            <a href="${quickAccess}" target="_blank" 
               style="display: inline-block; padding: 10px 20px; 
                      background: linear-gradient(135deg, #3b82f6, #2563eb);
                      color: white; text-decoration: none; border-radius: 8px;
                      font-weight: 600; font-size: 13px;">
                📧 Email Kutuma Git →
            </a>
        </div>
        ` : ''}
        
        <div style="display: flex; gap: 10px;">
            <button onclick="closeEmailVerifyModal()" style="
                flex: 1; padding: 14px; border-radius: 10px; border: none;
                background: linear-gradient(135deg, #10b981, #059669);
                color: white; font-weight: 700; cursor: pointer; font-size: 15px;
                box-shadow: 0 4px 12px rgba(16,185,129,0.3);
            ">
                ✅ Anladım, Kontrol Ediyorum
            </button>
        </div>
        
        <div style="margin-top: 16px; color: #64748b; font-size: 12px;">
            💡 Doğrulama emaili gelmedi mi? Spam klasörünü kontrol edin veya 
            birkaç dakika bekleyin.
        </div>
    `;
    
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
}

function closeEmailVerifyModal() {
    const modal = document.getElementById('emailVerifyModal');
    if (modal) modal.remove();
    // Sonrasında login modalını aç
    setTimeout(() => {
        switchForm('login');
        openModal('login');
    }, 300);
}

window.showEmailVerificationModal = showEmailVerificationModal;
window.closeEmailVerifyModal = closeEmailVerifyModal;

function showEmailNotConfirmedModal(email) {
    const domain = email.split('@')[1]?.toLowerCase() || '';
    let quickAccess = '';
    if (domain.includes('gmail')) quickAccess = 'https://mail.google.com';
    else if (domain.includes('outlook') || domain.includes('hotmail')) quickAccess = 'https://outlook.live.com';
    else if (domain.includes('yahoo')) quickAccess = 'https://mail.yahoo.com';
    else if (domain.includes('yandex')) quickAccess = 'https://mail.yandex.com';
    
    const existing = document.getElementById('emailVerifyModal');
    if (existing) existing.remove();
    
    const overlay = document.createElement('div');
    overlay.id = 'emailVerifyModal';
    overlay.style.cssText = `
        position: fixed; inset: 0; background: rgba(0,0,0,0.8);
        display: flex; align-items: center; justify-content: center;
        z-index: 999999; padding: 20px;
    `;
    
    const modal = document.createElement('div');
    modal.style.cssText = `
        background: linear-gradient(135deg, #1e293b, #0f172a);
        border-radius: 20px; padding: 32px; max-width: 480px; width: 100%;
        border: 2px solid #f59e0b; color: white; text-align: center;
        font-family: system-ui, sans-serif;
    `;
    
    modal.innerHTML = `
        <div style="font-size: 56px; margin-bottom: 12px;">⚠️</div>
        <h2 style="margin: 0 0 12px 0; color: #f59e0b; font-size: 24px;">
            Email Doğrulanmamış
        </h2>
        <p style="color: #cbd5e1; margin-bottom: 16px;">
            <strong>${email}</strong> adresinize gönderdiğimiz doğrulama linkine 
            henüz tıklamamışsınız.
        </p>
        <div style="background: rgba(245,158,11,0.1); padding: 14px; border-radius: 8px;
                    text-align: left; margin-bottom: 20px;">
            <strong style="color: #fbbf24;">📌 Şimdi Yapın:</strong>
            <ol style="color: #fde68a; margin: 8px 0 0 20px; padding: 0; font-size: 13px; line-height: 1.7;">
                <li>Email kutunuzu açın</li>
                <li>Spam klasörünü de kontrol edin</li>
                <li>Doğrulama linkine tıklayın</li>
                <li>Sonra tekrar giriş yapmayı deneyin</li>
            </ol>
        </div>
        ${quickAccess ? `
            <a href="${quickAccess}" target="_blank" style="
                display: inline-block; padding: 12px 24px; margin-bottom: 12px;
                background: linear-gradient(135deg, #3b82f6, #2563eb);
                color: white; text-decoration: none; border-radius: 8px; font-weight: 600;
            ">📧 Email Kutuma Git →</a>
        ` : ''}
        <div>
            <button onclick="document.getElementById('emailVerifyModal').remove()" style="
                padding: 12px 24px; background: transparent; border: 1px solid #475569;
                color: #cbd5e1; border-radius: 8px; cursor: pointer; font-weight: 600;
                margin-top: 8px;
            ">Kapat</button>
        </div>
    `;
    
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
}

// Şifre göster/gizle
function togglePasswordVisibility(btn, event) {
    if (event) {
        if (typeof event.preventDefault === 'function') event.preventDefault();
        if (typeof event.stopPropagation === 'function') event.stopPropagation();
    }
    const wrapper = btn ? btn.parentElement : null;
    if (!wrapper) return;
    const input = wrapper.querySelector('input');
    if (!input) return;
    
    const val = input.value;
    const isPassword = (input.type === 'password');
    input.type = isPassword ? 'text' : 'password';
    input.value = val;
    
    btn.textContent = isPassword ? '🙈' : '👁️';
    btn.setAttribute('aria-label', isPassword ? 'Şifreyi gizle' : 'Şifreyi göster');
}

window.togglePasswordVisibility = togglePasswordVisibility;
