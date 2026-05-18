// ========================================
// gallery.js — Логіка галереї (API, CRUD) Lab4
// ========================================
import { fetchGallery } from './data.js';

const gridEl = document.getElementById('gallery-grid');
const moreBtn = document.getElementById('gallery-more-btn');

let currentCount = 0;
const INITIAL_COUNT = 4;
const LOAD_MORE_COUNT = 4;
let GALLERY_ITEMS = [];
let currentUser = null;

// Модалка
const galModal = document.getElementById('gallery-modal');
const galForm = document.getElementById('gallery-form');
const galModalClose = document.getElementById('gallery-modal-close');

const openGalModal = () => {
    galModal.hidden = false;
    document.body.style.overflow = 'hidden';
    galForm.reset();
};

const closeGalModal = () => {
    galModal.hidden = true;
    document.body.style.overflow = '';
};

if(galModalClose) galModalClose.addEventListener('click', closeGalModal);

if(galForm) {
    galForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
            title: document.getElementById('gal-title').value,
            image: document.getElementById('gal-img').value
        };

        const token = localStorage.getItem('token');
        try {
            const res = await fetch('/api/gallery', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                closeGalModal();
                initGallery();
            } else alert('Помилка збереження фото');
        } catch (err) {
            console.error(err);
        }
    });
}

window.deleteGalleryItem = async (id) => {
    if (!confirm('Видалити це фото?')) return;
    const token = localStorage.getItem('token');
    try {
        const res = await fetch(`/api/gallery/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) initGallery();
        else alert('Помилка видалення фото');
    } catch (err) {
        console.error(err);
    }
};

window.openGalModal = openGalModal;

const renderGalleryItems = (count, isInitial = false) => {
    if(isInitial) {
        gridEl.innerHTML = '';
        currentCount = 0;
        
        if (currentUser?.role === 'admin') {
            const addDiv = document.createElement('div');
            addDiv.className = 'gallery-item add-new-card';
            addDiv.style.display = 'flex';
            addDiv.style.alignItems = 'center';
            addDiv.style.justifyContent = 'center';
            addDiv.style.cursor = 'pointer';
            addDiv.style.minHeight = '200px';
            addDiv.innerHTML = `
                <div style="text-align:center;">
                    <div style="font-size:3rem; color:var(--accent);">+</div>
                    <h3>Додати фото</h3>
                </div>
            `;
            addDiv.addEventListener('click', openGalModal);
            gridEl.appendChild(addDiv);
        }
    }

    const itemsToRender = GALLERY_ITEMS.slice(currentCount, currentCount + count);
    const fragment = document.createDocumentFragment();

    itemsToRender.forEach(item => {
        const div = document.createElement('div');
        div.className = 'gallery-item';
        div.style.animation = 'slideDown 0.5s ease-out forwards';
        
        let adminBtn = '';
        if (currentUser?.role === 'admin') {
            adminBtn = `<button class="btn btn--sm" style="position:absolute; top:10px; right:10px; z-index:2; background:var(--error);" onclick="window.deleteGalleryItem(${item.id})">🗑️</button>`;
        }

        div.innerHTML = `
            ${adminBtn}
            <div class="gallery-item__fallback">📷</div>
            <img src="${item.image}" alt="${item.title}" class="gallery-item__img" loading="lazy" onerror="this.style.display='none'">
            <div class="gallery-item__overlay">
                <span class="gallery-item__title">${item.title}</span>
            </div>
        `;
        fragment.appendChild(div);
    });
    
    gridEl.appendChild(fragment);
    currentCount += itemsToRender.length;

    if (currentCount >= GALLERY_ITEMS.length) {
        if(moreBtn) moreBtn.style.display = 'none';
    } else {
        if(moreBtn) moreBtn.style.display = 'block';
    }
};

const initGallery = async () => {
    if (!gridEl) return;
    try {
        GALLERY_ITEMS = await fetchGallery();
        renderGalleryItems(INITIAL_COUNT, true);
    } catch(e) {
        console.error(e);
    }
};

if (moreBtn) {
    // Очищаємо старі лісенери, якщо вони були
    const newBtn = moreBtn.cloneNode(true);
    moreBtn.parentNode.replaceChild(newBtn, moreBtn);
    newBtn.addEventListener('click', () => {
        renderGalleryItems(LOAD_MORE_COUNT);
    });
}

document.addEventListener('authStateChanged', (e) => {
    currentUser = e.detail.user;
    initGallery();
});

document.addEventListener('DOMContentLoaded', initGallery);
