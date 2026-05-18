// ========================================
// catalog.js — Логіка каталогу товарів, фільтри, сортування
// ========================================
import { PRODUCTS } from './data.js';

// DOM Елементи
const gridEl = document.getElementById('products-grid');
const countEl = document.getElementById('catalog-count');
const emptyMsgEl = document.getElementById('catalog-empty');

// Фільтри та сортування
const filterBtns = document.querySelectorAll('.filter-btn');
const sortSelect = document.getElementById('sort-select');
const priceMinInput = document.getElementById('price-min');
const priceMaxInput = document.getElementById('price-max');
const priceApplyBtn = document.getElementById('price-apply-btn');

// Стан каталогу
let state = {
    category: 'all',
    search: '',
    sortBy: 'name-asc', // 'name-asc', 'name-desc', 'price-asc', 'price-desc', 'rating'
    priceMin: 0,
    priceMax: Infinity
};

// Зірочки рейтингу
const renderStars = (rating) => {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        if (i <= rating) stars += '<span class="star full">★</span>';
        else if (i - 0.5 <= rating) stars += '<span class="star half">★</span>';
        else stars += '<span class="star empty">☆</span>';
    }
    return stars;
};

const renderProducts = (productsToRender) => {
    // Якщо немає результатів
    if (productsToRender.length === 0) {
        gridEl.innerHTML = '';
        emptyMsgEl.hidden = false;
        countEl.textContent = 'Знайдено: 0';
        return;
    }

    emptyMsgEl.hidden = true;
    countEl.textContent = `Знайдено: ${productsToRender.length}`;
    
    // Використовуємо DocumentFragment для продуктивності (менше reflow/repaint)
    const fragment = document.createDocumentFragment();

    productsToRender.forEach(p => {
        const article = document.createElement('article');
        article.className = 'product-card';
        article.draggable = true; // Дозволяємо перетягування (Lab3)
        // Анімація появи
        article.style.animation = 'slideDown 0.4s ease-out forwards';
        
        // Обробник Drag Start (Lab3)
        article.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', p.id);
            e.dataTransfer.effectAllowed = 'copy';
            setTimeout(() => article.classList.add('dragging'), 0);
        });

        article.addEventListener('dragend', () => {
            article.classList.remove('dragging');
        });
        
        // Розрахунок знижки, якщо є стара ціна
        let priceHtml = '';
        let badgeHtml = '';
        if (p.oldPrice && p.oldPrice > p.price) {
            const discountPercent = Math.round((1 - p.price / p.oldPrice) * 100);
            badgeHtml = `<div class="product-card__badge">-${discountPercent}%</div>`;
            priceHtml = `
                <div class="product-card__price-old">${p.oldPrice} ₴</div>
                <div class="product-card__price">${p.price} ₴</div>
            `;
        } else {
            priceHtml = `<div class="product-card__price">${p.price} ₴</div>`;
        }

        // Рендер зірочок рейтингу
        const renderStars = (rating) => {
            let stars = '';
            for (let i = 1; i <= 5; i++) {
                if (i <= rating) stars += '<span class="star full">★</span>';
                else if (i - 0.5 <= rating) stars += '<span class="star half">★</span>';
                else stars += '<span class="star empty">☆</span>';
            }
            return stars;
        };

        article.innerHTML = `
            <div class="product-card__image-wrapper">
                ${badgeHtml}
                <div class="product-card__image-fallback">🎲</div>
                <img class="product-card__image" src="${p.image}" alt="${p.name}" loading="lazy" onerror="this.style.display='none'">
            </div>
            <div class="product-card__body">
                <h3 class="product-card__title">${p.name}</h3>
                <div class="product-card__meta">
                    <span>⏳ ${p.playTime}</span>
                    <span>👥 ${p.players}</span>
                </div>
                <p class="product-card__desc">${p.description}</p>
                <div class="product-card__footer">
                    <div class="product-card__rating" aria-label="Рейтинг: ${p.rating} з 5">
                        ${renderStars(p.rating)}
                    </div>
                    <div class="product-card__pricing">
                        ${priceHtml}
                    </div>
                </div>
                <button class="btn btn--primary add-to-cart-btn" data-id="${p.id}" type="button">🛒 В кошик</button>
            </div>
        `;
        fragment.appendChild(article);
    });

    // Очищаємо контейнер і вставляємо всі елементи за один раз
    gridEl.innerHTML = '';
    gridEl.appendChild(fragment);
};

// Головна функція фільтрації та рендеру
const applyFiltersAndRender = () => {
    let filtered = [...PRODUCTS];

    // 1. Пошук
    if (state.search) {
        const query = state.search.toLowerCase();
        filtered = filtered.filter(p => 
            p.name.toLowerCase().includes(query) ||
            p.description.toLowerCase().includes(query) ||
            p.tags.some(t => t.toLowerCase().includes(query))
        );
    }

    // 2. Категорія
    if (state.category !== 'all') {
        filtered = filtered.filter(p => p.type === state.category);
    }

    // Фільтр по ціні (безпечний парсинг)
    if (state.priceMin !== null) {
        filtered = filtered.filter(p => p.price >= state.priceMin);
    }
    if (state.priceMax !== null) {
        filtered = filtered.filter(p => p.price <= state.priceMax);
    }

    // 4. Сортування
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
    
    // Генеруємо кастомну подію для оновлення графіків (Lab3)
    document.dispatchEvent(new CustomEvent('filtersChanged', { detail: { filtered } }));
};

// Обробники подій

// Кліки по категоріях
filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        // Оновлюємо UI кнопок
        filterBtns.forEach(b => b.classList.remove('filter-btn--active'));
        btn.classList.add('filter-btn--active');
        
        // Оновлюємо стан
        state.category = btn.dataset.filter;
        applyFiltersAndRender();
    });
});

// Зміна сортування
sortSelect.addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    applyFiltersAndRender();
});

// Ціновий діапазон
document.getElementById('price-apply-btn').addEventListener('click', () => {
    const minInput = document.getElementById('price-min').value;
    const maxInput = document.getElementById('price-max').value;
    
    // Кращий парсинг пустих значень
    state.priceMin = minInput === '' ? null : Math.max(0, parseFloat(minInput) || 0);
    state.priceMax = maxInput === '' ? null : Math.max(0, parseFloat(maxInput) || Infinity);
    
    applyFiltersAndRender();
});

// Глобальний пошук (отримуємо подію з nav.js)
document.addEventListener('searchProducts', (e) => {
    state.search = e.detail.query;
    applyFiltersAndRender();
});

// Ініціалізація
document.addEventListener('DOMContentLoaded', applyFiltersAndRender);
