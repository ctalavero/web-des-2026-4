// ========================================
// catalog.js — Каталог товарів з API, Адмін-кнопки
// ========================================
import { fetchProducts } from './data.js';

let PRODUCTS = [];
let currentUser = null;

const gridEl = document.getElementById('products-grid');
const countEl = document.getElementById('catalog-count');
const emptyMsgEl = document.getElementById('catalog-empty');

const filterBtns = document.querySelectorAll('.filter-btn');
const sortSelect = document.getElementById('sort-select');

// Модалка
const prodModal = document.getElementById('product-modal');
const prodForm = document.getElementById('product-form');
const prodModalClose = document.getElementById('product-modal-close');
const prodModalTitle = document.getElementById('product-modal-title');

let state = {
    category: 'all', search: '', sortBy: 'name-asc', priceMin: 0, priceMax: Infinity
};

const openProdModal = (product = null) => {
    prodModal.hidden = false;
    document.body.style.overflow = 'hidden';
    prodForm.reset();
    if (product) {
        prodModalTitle.textContent = 'Редагувати гру';
        document.getElementById('prod-id').value = product.id;
        document.getElementById('prod-name').value = product.name;
        document.getElementById('prod-type').value = product.type;
        document.getElementById('prod-price').value = product.price;
        document.getElementById('prod-desc').value = product.description;
        document.getElementById('prod-img').value = product.image;
    } else {
        prodModalTitle.textContent = 'Додати гру';
        document.getElementById('prod-id').value = '';
    }
};

const closeProdModal = () => {
    prodModal.hidden = true;
    document.body.style.overflow = '';
};

if(prodModalClose) prodModalClose.addEventListener('click', closeProdModal);

if(prodForm) {
    prodForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('prod-id').value;
        const payload = {
            name: document.getElementById('prod-name').value,
            type: document.getElementById('prod-type').value,
            price: parseInt(document.getElementById('prod-price').value, 10),
            description: document.getElementById('prod-desc').value,
            image: document.getElementById('prod-img').value,
            tags: "",
            rating: 5.0,
            players: "2-4",
            playTime: "30-60 хв"
        };

        const token = localStorage.getItem('token');
        const url = id ? `/api/products/${id}` : '/api/products';
        const method = id ? 'PUT' : 'POST';

        try {
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                closeProdModal();
                loadProducts(); // Перезавантажити список
            } else alert('Помилка збереження товару');
        } catch (err) {
            console.error(err);
        }
    });
}

// Глобальна функція для видалення
window.deleteProduct = async (id) => {
    if (!confirm('Ви впевнені, що хочете видалити цей товар?')) return;
    const token = localStorage.getItem('token');
    try {
        const res = await fetch(`/api/products/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) loadProducts();
        else alert('Помилка видалення товару');
    } catch (err) {
        console.error(err);
    }
};

// Відкриття редагування
window.editProduct = (id) => {
    const product = PRODUCTS.find(p => p.id === id);
    if (product) openProdModal(product);
};

const renderProducts = (productsToRender) => {
    if (productsToRender.length === 0) {
        gridEl.innerHTML = '';
        emptyMsgEl.hidden = false;
        countEl.textContent = 'Знайдено: 0';
        return;
    }

    emptyMsgEl.hidden = true;
    countEl.textContent = `Знайдено: ${productsToRender.length}`;
    
    const fragment = document.createDocumentFragment();

    if (currentUser?.role === 'admin') {
        const addCard = document.createElement('article');
        addCard.className = 'product-card add-new-card';
        addCard.style.display = 'flex';
        addCard.style.alignItems = 'center';
        addCard.style.justifyContent = 'center';
        addCard.style.cursor = 'pointer';
        addCard.innerHTML = `
            <div style="text-align:center;">
                <div style="font-size:3rem; color:var(--accent);">+</div>
                <h3>Додати гру</h3>
            </div>
        `;
        addCard.addEventListener('click', () => openProdModal());
        fragment.appendChild(addCard);
    }

    productsToRender.forEach(p => {
        const article = document.createElement('article');
        article.className = 'product-card';
        article.draggable = true; 
        article.style.animation = 'slideDown 0.4s ease-out forwards';
        
        article.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', p.id);
            e.dataTransfer.effectAllowed = 'copy';
            setTimeout(() => article.classList.add('dragging'), 0);
        });

        article.addEventListener('dragend', () => article.classList.remove('dragging'));
        
        let priceHtml = '';
        if (p.oldPrice && p.oldPrice > p.price) {
            priceHtml = `
                <div class="product-card__price-old">${p.oldPrice} ₴</div>
                <div class="product-card__price">${p.price} ₴</div>
            `;
        } else {
            priceHtml = `<div class="product-card__price">${p.price} ₴</div>`;
        }

        const renderStars = (rating) => {
            let stars = '';
            for (let i = 1; i <= 5; i++) {
                if (i <= rating) stars += '<span class="star full">★</span>';
                else if (i - 0.5 <= rating) stars += '<span class="star half">★</span>';
                else stars += '<span class="star empty">☆</span>';
            }
            return stars;
        };

        let adminBtns = '';
        if (currentUser?.role === 'admin') {
            adminBtns = `
                <div class="admin-actions" style="margin-top:0.5rem; display:flex; gap:0.5rem;">
                    <button class="btn btn--sm btn--ghost" onclick="window.editProduct(${p.id})">✏️ Ред</button>
                    <button class="btn btn--sm" style="background:var(--error);" onclick="window.deleteProduct(${p.id})">🗑️ Видалити</button>
                </div>
            `;
        }

        article.innerHTML = `
            <div class="product-card__image-wrapper">
                <div class="product-card__image-fallback">🎲</div>
                ${p.image ? `<img class="product-card__image" src="${p.image}" alt="${p.name}" loading="lazy" onerror="this.style.display='none'">` : ''}
            </div>
            <div class="product-card__body">
                <h3 class="product-card__title">${p.name}</h3>
                <div class="product-card__meta">
                    <span>⏳ ${p.playTime}</span>
                    <span>👥 ${p.players}</span>
                </div>
                <p class="product-card__desc">${p.description}</p>
                <div class="product-card__footer">
                    <div class="product-card__rating">
                        ${renderStars(p.rating)}
                    </div>
                    <div class="product-card__pricing">
                        ${priceHtml}
                    </div>
                </div>
                <button class="btn btn--primary add-to-cart-btn" data-id="${p.id}" type="button">🛒 В кошик</button>
                ${adminBtns}
            </div>
        `;
        fragment.appendChild(article);
    });

    gridEl.innerHTML = '';
    gridEl.appendChild(fragment);
};

const applyFiltersAndRender = () => {
    let filtered = [...PRODUCTS];

    if (state.search) {
        const query = state.search.toLowerCase();
        filtered = filtered.filter(p => {
            const tags = Array.isArray(p.tags) ? p.tags : (p.tags ? p.tags.split(',') : []);
            return p.name.toLowerCase().includes(query) ||
                   p.description.toLowerCase().includes(query) ||
                   tags.some(t => t.toLowerCase().includes(query));
        });
    }

    if (state.category !== 'all') {
        filtered = filtered.filter(p => p.type === state.category);
    }

    if (state.priceMin !== null) filtered = filtered.filter(p => p.price >= state.priceMin);
    if (state.priceMax !== null) filtered = filtered.filter(p => p.price <= state.priceMax);

    filtered.sort((a, b) => {
        switch (state.sortBy) {
            case 'name-asc': return a.name.localeCompare(b.name, 'uk');
            case 'name-desc': return b.name.localeCompare(a.name, 'uk');
            case 'price-asc': return a.price - b.price;
            case 'price-desc': return b.price - a.price;
            case 'rating': return b.rating - a.rating;
            default: return 0;
        }
    });

    renderProducts(filtered);
    document.dispatchEvent(new CustomEvent('filtersChanged', { detail: { filtered } }));
};

const loadProducts = async () => {
    PRODUCTS = await fetchProducts();
    applyFiltersAndRender();
    document.dispatchEvent(new CustomEvent('productsLoaded'));
};

filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('filter-btn--active'));
        btn.classList.add('filter-btn--active');
        state.category = btn.dataset.filter;
        applyFiltersAndRender();
    });
});

sortSelect.addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    applyFiltersAndRender();
});

document.getElementById('price-apply-btn').addEventListener('click', () => {
    const minInput = document.getElementById('price-min').value;
    const maxInput = document.getElementById('price-max').value;
    state.priceMin = minInput === '' ? null : Math.max(0, parseFloat(minInput) || 0);
    state.priceMax = maxInput === '' ? null : Math.max(0, parseFloat(maxInput) || Infinity);
    applyFiltersAndRender();
});

document.addEventListener('searchProducts', (e) => {
    state.search = e.detail.query;
    applyFiltersAndRender();
});

document.addEventListener('authStateChanged', (e) => {
    currentUser = e.detail.user;
    applyFiltersAndRender();
});

document.addEventListener('DOMContentLoaded', loadProducts);

export const getProducts = () => PRODUCTS;
