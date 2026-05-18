// ========================================
// cart.js — Логіка кошика (Drawer, Lab4)
// ========================================
import { getProducts } from './catalog.js';
import { openAuthModal, currentUser } from './nav.js';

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
const catalogGrid = document.getElementById('products-grid');

let cart = JSON.parse(localStorage.getItem('cart')) || [];

const saveCart = () => localStorage.setItem('cart', JSON.stringify(cart));

// ========== UI КОШИКА ==========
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

cartBtn.addEventListener('click', openCart);
cartClose.addEventListener('click', closeCart);
cartOverlay.addEventListener('click', closeCart);

// Drag and drop
cartBtn.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    cartBtn.classList.add('drag-over');
});
cartBtn.addEventListener('dragleave', () => cartBtn.classList.remove('drag-over'));
cartBtn.addEventListener('drop', (e) => {
    e.preventDefault();
    cartBtn.classList.remove('drag-over');
    const productId = parseInt(e.dataTransfer.getData('text/plain'), 10);
    if (!isNaN(productId)) {
        addToCart(productId);
        cartBadge.style.transform = 'scale(1.5)';
        setTimeout(() => cartBadge.style.transform = 'scale(1)', 200);
    }
});

// ========== ДОДАВАННЯ ==========
catalogGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-to-cart-btn');
    if (!btn) return;
    const id = parseInt(btn.dataset.id, 10);
    addToCart(id);
    openCart();
});

const addToCart = (id) => {
    const existing = cart.find(item => item.id === id);
    if (existing) existing.quantity += 1;
    else cart.push({ id, quantity: 1 });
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
        if (item.quantity <= 0) removeFromCart(id);
        else { saveCart(); updateCartUI(); }
    }
};

// ========== РЕНДЕР ==========
const updateCartUI = () => {
    const PRODUCTS = getProducts();
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    
    if (totalItems > 0) {
        cartBadge.hidden = false;
        cartBadge.textContent = totalItems > 99 ? '99+' : totalItems;
    } else {
        cartBadge.hidden = true;
        cartBadge.textContent = '0';
    }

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
                <img class="cart-item__img" src="${product.image}" alt="${product.name}" onerror="this.style.display='none'">
                <div class="cart-item__info">
                    <h4 class="cart-item__title">${product.name}</h4>
                    <span class="cart-item__price mono">${product.price} ₴</span>
                </div>
                <div class="cart-item__controls">
                    <button class="cart-item__btn cart-item__btn--dec" data-id="${product.id}">-</button>
                    <span class="cart-item__qty mono">${cartItem.quantity}</span>
                    <button class="cart-item__btn cart-item__btn--inc" data-id="${product.id}">+</button>
                </div>
                <button class="cart-item__remove" data-id="${product.id}">🗑️</button>
            `;
            fragment.appendChild(li);
        });
        cartListEl.appendChild(fragment);
    }
    cartTotalEl.textContent = `${totalPrice} ₴`;
};

cartListEl.addEventListener('click', (e) => {
    const target = e.target;
    if (target.classList.contains('cart-item__btn--inc')) updateQuantity(parseInt(target.dataset.id, 10), 1);
    else if (target.classList.contains('cart-item__btn--dec')) updateQuantity(parseInt(target.dataset.id, 10), -1);
    else if (target.classList.contains('cart-item__remove')) removeFromCart(parseInt(target.dataset.id, 10));
});

// ========== ОФОРМЛЕННЯ (АВТОРИЗАЦІЯ) ==========
document.getElementById('cart-checkout-btn').addEventListener('click', async () => {
    if (!currentUser) {
        alert('Будь ласка, увійдіть або зареєструйтесь для оформлення замовлення!');
        closeCart();
        openAuthModal();
        return;
    }
    
    // Відправляємо на API
    try {
        const token = localStorage.getItem('token');
        const items = cart.map(item => ({ id: item.id, qty: item.quantity }));
        const res = await fetch('/api/orders', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(items)
        });
        
        if (res.ok) {
            alert('Замовлення успішно оформлено! Очікуйте на дзвінок менеджера.');
            cart = [];
            saveCart();
            updateCartUI();
            closeCart();
            // Оновлюємо продукти (щоб оновилась популярність на графіках)
            // (можна було б просто перезавантажити сторінку)
            location.reload();
        } else {
            alert('Помилка при створенні замовлення');
        }
    } catch (e) {
        console.error(e);
        alert('Мережева помилка');
    }
});

// Слухаємо коли завантажиться каталог, щоб рендернути кошик (щоб були відомі PRODUCTS)
document.addEventListener('productsLoaded', updateCartUI);
