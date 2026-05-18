// ========================================
// cart.js — Логіка кошика (Drawer)
// ========================================
import { PRODUCTS } from './data.js';

// DOM Елементи
const cartBtn = document.getElementById('cart-btn');
const cartBadge = document.getElementById('cart-badge');
const cartDrawer = document.getElementById('cart-drawer');
const cartClose = document.getElementById('cart-drawer-close');
const cartOverlay = document.getElementById('cart-overlay');

const cartEmptyEl = document.getElementById('cart-empty');
const cartListEl = document.getElementById('cart-list');
const cartFooter = document.getElementById('cart-footer');
const cartTotalEl = document.getElementById('cart-total');
const catalogGrid = document.getElementById('products-grid'); // Делегування подій для кнопок "В кошик"

// Стан кошика (завантажуємо з localStorage)
let cart = JSON.parse(localStorage.getItem('cart')) || [];

const saveCart = () => {
    localStorage.setItem('cart', JSON.stringify(cart));
};

// ========== UI КОШИКА (ВІДКРИТТЯ/ЗАКРИТТЯ) ==========
const openCart = () => {
    cartDrawer.classList.add('cart-drawer--open');
    cartDrawer.setAttribute('aria-hidden', 'false');
    cartOverlay.hidden = false;
    document.body.style.overflow = 'hidden';
};

const closeCart = () => {
    cartDrawer.classList.remove('cart-drawer--open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    cartOverlay.hidden = true;
    document.body.style.overflow = '';
};

// Відкриття при кліку
cartBtn.addEventListener('click', openCart);
cartClose.addEventListener('click', closeCart);
cartOverlay.addEventListener('click', closeCart);

// ========== Drag and Drop (Lab3) ==========
cartBtn.addEventListener('dragover', (e) => {
    e.preventDefault(); // Дозволяє скидання
    e.dataTransfer.dropEffect = 'copy';
    cartBtn.classList.add('drag-over');
});

cartBtn.addEventListener('dragleave', () => {
    cartBtn.classList.remove('drag-over');
});

cartBtn.addEventListener('drop', (e) => {
    e.preventDefault();
    cartBtn.classList.remove('drag-over');
    const productId = parseInt(e.dataTransfer.getData('text/plain'), 10);
    if (!isNaN(productId)) {
        addToCart(productId);
        
        // Візуальний зворотний зв'язок (анімація бейджа)
        cartBadge.style.transform = 'scale(1.5)';
        setTimeout(() => cartBadge.style.transform = 'scale(1)', 200);
    }
});

// Закриття клавішею Escape
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !cartDrawer.getAttribute('aria-hidden') === 'true') {
        closeCart();
    }
});

// ========== ЛОГІКА ДОДАВАННЯ ==========
// Делегування: слухаємо кліки на контейнері каталогу
catalogGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-to-cart-btn');
    if (!btn) return;
    
    const id = parseInt(btn.dataset.id, 10);
    addToCart(id);
    openCart(); // Відкриваємо кошик після додавання
});

const addToCart = (id) => {
    const existing = cart.find(item => item.id === id);
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({ id, quantity: 1 });
    }
    saveCart();
    updateCartUI();
};

const removeFromCart = (id) => {
    cart = cart.filter(item => item.id !== id);
    saveCart();
    updateCartUI();
};

const updateQuantity = (id, delta) => {
    const item = cart.find(i => i.id === id);
    if (item) {
        item.quantity += delta;
        if (item.quantity <= 0) {
            removeFromCart(id);
        } else {
            saveCart();
            updateCartUI();
        }
    }
};

// ========== РЕНДЕР КОШИКА ==========
const updateCartUI = () => {
    // 1. Оновлення бейджа
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    if (totalItems > 0) {
        cartBadge.hidden = false;
        cartBadge.textContent = totalItems > 99 ? '99+' : totalItems;
    } else {
        cartBadge.hidden = true;
        cartBadge.textContent = '0';
    }

    // 2. Рендер списку
    cartListEl.innerHTML = '';
    let totalPrice = 0;

    if (cart.length === 0) {
        cartEmptyEl.hidden = false;
        cartFooter.hidden = true;
    } else {
        cartEmptyEl.hidden = true;
        cartFooter.hidden = false;

        const fragment = document.createDocumentFragment();

        cart.forEach(cartItem => {
            const product = PRODUCTS.find(p => p.id === cartItem.id);
            if (!product) return;

            totalPrice += product.price * cartItem.quantity;

            const li = document.createElement('li');
            li.className = 'cart-item';
            li.innerHTML = `
                <img class="cart-item__img" src="${product.image}" alt="${product.name}" onerror="this.src=''; this.style.backgroundColor='#1a1a2e'">
                <div class="cart-item__info">
                    <h4 class="cart-item__title">${product.name}</h4>
                    <span class="cart-item__price mono">${product.price} ₴</span>
                </div>
                <div class="cart-item__controls">
                    <button class="cart-item__btn cart-item__btn--dec" data-id="${product.id}" aria-label="Зменшити">-</button>
                    <span class="cart-item__qty mono">${cartItem.quantity}</span>
                    <button class="cart-item__btn cart-item__btn--inc" data-id="${product.id}" aria-label="Збільшити">+</button>
                </div>
                <button class="cart-item__remove" data-id="${product.id}" aria-label="Видалити" title="Видалити товар">🗑️</button>
            `;
            fragment.appendChild(li);
        });
        cartListEl.appendChild(fragment);
    }

    // 3. Оновлення суми
    cartTotalEl.textContent = `${totalPrice} ₴`;
};

// Обробники для кнопок всередині кошика
cartListEl.addEventListener('click', (e) => {
    const target = e.target;
    if (target.classList.contains('cart-item__btn--inc')) {
        updateQuantity(parseInt(target.dataset.id, 10), 1);
    } else if (target.classList.contains('cart-item__btn--dec')) {
        updateQuantity(parseInt(target.dataset.id, 10), -1);
    } else if (target.classList.contains('cart-item__remove')) {
        removeFromCart(parseInt(target.dataset.id, 10));
    }
});

// Кнопка оформлення
document.getElementById('cart-checkout-btn').addEventListener('click', () => {
    alert('Дякуємо за замовлення! Ця функція знаходиться у розробці (lab3/4).');
    cart = [];
    saveCart();
    updateCartUI();
    closeCart();
});

// Ініціалізація UI кошика при завантаженні (для бейджа)
document.addEventListener('DOMContentLoaded', updateCartUI);
