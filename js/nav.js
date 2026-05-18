// ========================================
// nav.js — Навігація, пошук, модальне вікно авторизації, JWT (Lab4)
// ========================================

// ========== ДОМ ЕЛЕМЕНТИ ==========
const navLinks = document.querySelectorAll('.topbar__nav-link');
const authModal = document.getElementById('auth-modal');
const authBtn = document.getElementById('auth-btn');
const authClose = document.getElementById('auth-modal-close');
const authOverlay = document.getElementById('auth-modal');

// Таби
const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const panelLogin = document.getElementById('panel-login');
const panelRegister = document.getElementById('panel-register');

// Форми
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');

// Алерт-повідомлення
const loginGlobalErr = document.getElementById('login-global-err');
const regGlobalErr = document.getElementById('register-global-err');
const regGlobalSuccess = document.getElementById('register-global-success');

// Пошук
const searchInput = document.getElementById('search-input');

// ========== СТАН АВТОРИЗАЦІЇ ==========
let currentUser = null;

const checkAuth = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
        setUnauthState();
        return;
    }
    
    try {
        const res = await fetch('/api/me', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
            currentUser = await res.json();
            setAuthState(currentUser);
        } else {
            localStorage.removeItem('token');
            setUnauthState();
        }
    } catch (e) {
        console.error("Auth check failed:", e);
        setUnauthState();
    }
};

const setAuthState = (user) => {
    authBtn.innerHTML = `👤 Профіль (${user.name})`;
    authBtn.onclick = () => {
        // У майбутньому тут відкриватиметься особистий кабінет
        if(confirm('Вийти з акаунту?')) {
            localStorage.removeItem('token');
            currentUser = null;
            setUnauthState();
            location.reload();
        }
    };
    // Dispatch подію для інших скриптів
    document.dispatchEvent(new CustomEvent('authStateChanged', { detail: { user } }));
};

const setUnauthState = () => {
    authBtn.innerHTML = `👤 Увійти`;
    authBtn.onclick = openAuthModal;
    document.dispatchEvent(new CustomEvent('authStateChanged', { detail: { user: null } }));
};

// ========== ПЛАВНА ПРОКРУТКА & АКТИВНИЙ ПУНКТ ==========
navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = link.getAttribute('href');
        if (targetId === '#') return;
        
        const targetSection = document.querySelector(targetId);
        if (targetSection) {
            const topbarHeight = document.getElementById('topbar').offsetHeight;
            const targetPosition = targetSection.getBoundingClientRect().top + window.scrollY - topbarHeight;
            window.scrollTo({ top: targetPosition, behavior: 'smooth' });
        }
    });
});

const sections = document.querySelectorAll('.section');
const observerOptions = { root: null, rootMargin: '-80px 0px -50% 0px', threshold: 0 };
const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            navLinks.forEach(link => link.classList.remove('active'));
            const id = entry.target.getAttribute('id');
            const activeLink = document.querySelector(`.topbar__nav-link[href="#${id}"]`);
            if (activeLink) activeLink.classList.add('active');
        }
    });
}, observerOptions);
sections.forEach(section => sectionObserver.observe(section));

// ========== МОДАЛЬНЕ ВІКНО АВТОРИЗАЦІЇ ==========
const openAuthModal = () => {
    authModal.hidden = false;
    document.body.style.overflow = 'hidden';
    loginGlobalErr.hidden = true;
    regGlobalErr.hidden = true;
    regGlobalSuccess.hidden = true;
};

const closeAuthModal = () => {
    authModal.hidden = true;
    document.body.style.overflow = '';
};

authClose.addEventListener('click', closeAuthModal);
authOverlay.addEventListener('click', (e) => {
    if (e.target === authOverlay) closeAuthModal();
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !authModal.hidden) closeAuthModal();
});

// ========== ТАБИ АВТОРИЗАЦІЇ ==========
const switchTab = (tabToActivate, panelToShow, tabToDeactivate, panelToHide) => {
    tabToActivate.classList.add('auth-tab--active');
    tabToActivate.setAttribute('aria-selected', 'true');
    panelToShow.hidden = false;

    tabToDeactivate.classList.remove('auth-tab--active');
    tabToDeactivate.setAttribute('aria-selected', 'false');
    panelToHide.hidden = true;
};

tabLogin.addEventListener('click', () => switchTab(tabLogin, panelLogin, tabRegister, panelRegister));
tabRegister.addEventListener('click', () => switchTab(tabRegister, panelRegister, tabLogin, panelLogin));

// ========== ВАЛІДАЦІЯ ТА ВІДПРАВКА ФОРМ ==========
const showError = (inputEl, errorElId, message) => {
    const errEl = document.getElementById(errorElId);
    errEl.textContent = message;
    inputEl.style.borderColor = 'var(--error)';
};

const clearError = (inputEl, errorElId) => {
    const errEl = document.getElementById(errorElId);
    errEl.textContent = '';
    inputEl.style.borderColor = '';
};

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginGlobalErr.hidden = true;
    
    const emailInput = document.getElementById('login-email');
    const passInput = document.getElementById('login-password');
    let isValid = true;
    
    if (!emailInput.value) { showError(emailInput, 'login-email-err', 'Введіть логін'); isValid = false; }
    else { clearError(emailInput, 'login-email-err'); }
    
    if (!passInput.value) { showError(passInput, 'login-pass-err', 'Введіть пароль'); isValid = false; }
    else { clearError(passInput, 'login-pass-err'); }
    
    if (!isValid) return;
    
    try {
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: emailInput.value, password: passInput.value })
        });
        
        if (res.ok) {
            const data = await res.json();
            localStorage.setItem('token', data.access_token);
            closeAuthModal();
            loginForm.reset();
            checkAuth();
            
            // Інформаційне повідомлення про успіх (можна тостом, тут alert для простоти)
            alert(`Успішний вхід! Вітаємо, ${data.user.name}`);
            location.reload(); // Перезавантажимо сторінку для відображення адмін-панелі
        } else {
            // Приховуємо конкретні деталі (вимога)
            loginGlobalErr.textContent = 'Помилка авторизації. Перевірте email та пароль.';
            loginGlobalErr.hidden = false;
        }
    } catch (err) {
        loginGlobalErr.textContent = 'Помилка з\'єднання з сервером.';
        loginGlobalErr.hidden = false;
    }
});

registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    regGlobalErr.hidden = true;
    regGlobalSuccess.hidden = true;
    
    const nameInput = document.getElementById('reg-name');
    const emailInput = document.getElementById('reg-email');
    const passInput = document.getElementById('reg-password');
    const passConfirmInput = document.getElementById('reg-password-confirm');
    
    let isValid = true;
    
    // Custom Validation (вимога бачити які неточності допущено)
    if (!nameInput.validity.valid) {
        showError(nameInput, 'reg-name-err', 'Введіть ім\'я (мінімум 2 символи).');
        isValid = false;
    } else clearError(nameInput, 'reg-name-err');
    
    if (!emailInput.validity.valid) {
        showError(emailInput, 'reg-email-err', 'Введіть коректний логін.');
        isValid = false;
    } else clearError(emailInput, 'reg-email-err');
    
    if (!passInput.validity.valid) {
        showError(passInput, 'reg-pass-err', passInput.title); // Беремо повідомлення з title
        isValid = false;
    } else clearError(passInput, 'reg-pass-err');
    
    if (passInput.value !== passConfirmInput.value) {
        showError(passConfirmInput, 'reg-pass-confirm-err', 'Паролі не збігаються.');
        isValid = false;
    } else {
        clearError(passConfirmInput, 'reg-pass-confirm-err');
    }
    
    if (!isValid) return;
    
    try {
        const res = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: nameInput.value, email: emailInput.value, password: passInput.value })
        });
        
        if (res.ok) {
            regGlobalSuccess.hidden = false;
            registerForm.reset();
            // Перемикаємо на таб логіну через 2 сек
            setTimeout(() => {
                switchTab(tabLogin, panelLogin, tabRegister, panelRegister);
            }, 2000);
        } else {
            const errData = await res.json();
            regGlobalErr.textContent = errData.detail || 'Помилка реєстрації.';
            regGlobalErr.hidden = false;
        }
    } catch (err) {
        regGlobalErr.textContent = 'Помилка з\'єднання з сервером.';
        regGlobalErr.hidden = false;
    }
});

// Видаляємо помилки при вводі (Real-time фідбек)
document.querySelectorAll('.form-field__input').forEach(input => {
    input.addEventListener('input', () => {
        const errId = input.id + '-err';
        const errEl = document.getElementById(errId);
        if (errEl) {
            errEl.textContent = '';
            input.style.borderColor = '';
        }
    });
});

// ========== ПОШУК ==========
searchInput.addEventListener('input', (e) => {
    const query = e.target.value;
    document.dispatchEvent(new CustomEvent('searchProducts', { detail: { query } }));
});

// Ініціалізація
document.addEventListener('DOMContentLoaded', checkAuth);

export { openAuthModal, closeAuthModal, currentUser };
