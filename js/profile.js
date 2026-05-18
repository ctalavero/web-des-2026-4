// ========================================
// profile.js — Логіка сторінки профілю
// ========================================

const token = localStorage.getItem('token');
if (!token) {
    window.location.href = 'index.html'; // Якщо не авторизований, кидаємо на головну
}

const logoutBtn = document.getElementById('logout-btn');
const profileForm = document.getElementById('profile-form');
const passwordForm = document.getElementById('password-form');
const ordersList = document.getElementById('orders-list');

// Завантаження даних профілю
const loadProfile = async () => {
    try {
        const res = await fetch('/api/me', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) throw new Error('Помилка авторизації');
        
        const user = await res.json();
        document.getElementById('prof-name').value = user.name;
        document.getElementById('prof-email').value = user.sub; // В JWT ми зберегли логін в sub
    } catch (e) {
        console.error(e);
        localStorage.removeItem('token');
        window.location.href = 'index.html';
    }
};

// Завантаження замовлень
const loadOrders = async () => {
    try {
        const res = await fetch('/api/orders/me', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) throw new Error('Помилка завантаження замовлень');
        
        const orders = await res.json();
        if (orders.length === 0) {
            ordersList.innerHTML = '<p>У вас ще немає замовлень.</p>';
            return;
        }

        ordersList.innerHTML = orders.map(o => `
            <div class="order-item">
                <header>
                    <strong>Замовлення #${o.id}</strong>
                    <span class="status">Статус: ${o.status === 'pending' ? 'В обробці' : o.status}</span>
                </header>
                <div style="font-size: 0.9rem; color: var(--text-muted);">
                    <p>Сума: <strong>${o.total_price} ₴</strong></p>
                    <p>Дата: ${new Date(o.created_at).toLocaleString('uk-UA')}</p>
                </div>
            </div>
        `).join('');
    } catch (e) {
        console.error(e);
        ordersList.innerHTML = '<p>Не вдалося завантажити замовлення.</p>';
    }
};

// Оновлення профілю
profileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('prof-name').value;
    const email = document.getElementById('prof-email').value;

    try {
        const res = await fetch('/api/users/me', {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({ name, email })
        });
        if (res.ok) {
            const successAlert = document.getElementById('profile-success');
            successAlert.hidden = false;
            setTimeout(() => successAlert.hidden = true, 3000);
            
            // Оскільки ми змінили email, бажано б оновити токен, 
            // але для простоти лаби ми просимо користувача перелогінитись, якщо він змінив логін.
            // Ми не будемо автоматично його викидати.
        }
    } catch (err) {
        console.error(err);
        alert('Помилка оновлення профілю');
    }
});

// Зміна паролю
passwordForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const old_password = document.getElementById('prof-old-pass').value;
    const new_password = document.getElementById('prof-new-pass').value;
    const errorAlert = document.getElementById('password-error');
    const successAlert = document.getElementById('password-success');

    errorAlert.hidden = true;
    successAlert.hidden = true;

    try {
        const res = await fetch('/api/users/me/password', {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({ old_password, new_password })
        });
        if (res.ok) {
            successAlert.hidden = false;
            passwordForm.reset();
            setTimeout(() => successAlert.hidden = true, 3000);
        } else {
            const errData = await res.json();
            errorAlert.textContent = errData.detail || 'Помилка зміни паролю';
            errorAlert.hidden = false;
        }
    } catch (err) {
        console.error(err);
        errorAlert.textContent = 'Мережева помилка';
        errorAlert.hidden = false;
    }
});

logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('token');
    window.location.href = 'index.html';
});

// Ініціалізація
document.addEventListener('DOMContentLoaded', () => {
    loadProfile();
    loadOrders();
});
