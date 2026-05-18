// ========================================
// news.js — Логіка секції новин (API, Master-Detail, CRUD) Lab4
// ========================================
import { fetchNews } from './data.js';

const newsHeadlinesEl = document.getElementById('news-headlines');
const newsContentAreaEl = document.getElementById('news-content-area');
const loadMoreBtn = document.getElementById('news-load-more');

let displayedCount = 0;
const ITEMS_PER_PAGE = 4;
let sortedNews = [];
let currentUser = null;

// Модалка
const newsModal = document.getElementById('news-modal');
const newsForm = document.getElementById('news-form');
const newsModalClose = document.getElementById('news-modal-close');
const newsModalTitle = document.getElementById('news-modal-title');

const formatDateTime = (dateString) => {
    const d = new Date(dateString);
    return `${d.toLocaleDateString('uk-UA')} о ${d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })}`;
};

const openNewsModal = (news = null) => {
    newsModal.hidden = false;
    document.body.style.overflow = 'hidden';
    newsForm.reset();
    if (news) {
        newsModalTitle.textContent = 'Редагувати новину';
        document.getElementById('news-id').value = news.id;
        document.getElementById('news-form-title').value = news.title;
        document.getElementById('news-date').value = news.date;
        document.getElementById('news-status').value = news.status;
        document.getElementById('news-summary').value = news.summary;
        document.getElementById('news-content').value = news.content;
    } else {
        newsModalTitle.textContent = 'Додати новину';
        document.getElementById('news-id').value = '';
    }
};

const closeNewsModal = () => {
    newsModal.hidden = true;
    document.body.style.overflow = '';
};

if(newsModalClose) newsModalClose.addEventListener('click', closeNewsModal);

if(newsForm) {
    newsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('news-id').value;
        const payload = {
            title: document.getElementById('news-form-title').value,
            date: document.getElementById('news-date').value,
            status: document.getElementById('news-status').value,
            summary: document.getElementById('news-summary').value,
            content: document.getElementById('news-content').value
        };

        const token = localStorage.getItem('token');
        const url = id ? `/api/news/${id}` : '/api/news';
        const method = id ? 'PUT' : 'POST';

        try {
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                closeNewsModal();
                initNews(); // Перезавантажити список
            } else {
                const err = await res.json();
                alert(`Помилка збереження новини: ${JSON.stringify(err.detail || err)}`);
            }
        } catch (err) {
            console.error(err);
        }
    });
}

window.deleteNews = async (id) => {
    if (!confirm('Видалити новину?')) return;
    const token = localStorage.getItem('token');
    try {
        const res = await fetch(`/api/news/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) initNews();
        else alert('Помилка видалення новини');
    } catch (err) {
        console.error(err);
    }
};

window.editNews = (id) => {
    const news = sortedNews.find(n => n.id === id);
    if (news) openNewsModal(news);
};

const renderNewsContent = (news) => {
    let statusHtml = '';
    if (news.status === 'important') statusHtml = '<span class="news-item__status-label" style="color: var(--warning)">⚠️ ВАЖЛИВО</span>';
    else if (news.status === 'critical') statusHtml = '<span class="news-item__status-label" style="color: var(--error)">🚨 ДУЖЕ ВАЖЛИВО</span>';

    newsContentAreaEl.innerHTML = `
        <div class="news-full">
            <div class="news-full__meta">
                ${statusHtml}
                <time datetime="${news.date}">${formatDateTime(news.date)}</time>
            </div>
            <h2 class="news-full__title">${news.title}</h2>
            <div class="news-full__content">
                ${news.content}
            </div>
            ${currentUser?.role === 'admin' ? `
                <div style="margin-top:2rem; padding-top:1rem; border-top:1px solid var(--border);">
                    <button class="btn btn--sm" onclick="window.editNews(${news.id})">✏️ Редагувати</button>
                    <button class="btn btn--sm" style="background:var(--error);" onclick="window.deleteNews(${news.id})">🗑️ Видалити</button>
                </div>
            ` : ''}
        </div>
    `;
};

const renderHeadlines = (itemsToAppend, isInitial = false) => {
    if (!newsHeadlinesEl) return;
    
    // Якщо це початкове завантаження, очищуємо список і додаємо кнопку створення (якщо адмін)
    if (isInitial) {
        newsHeadlinesEl.innerHTML = '';
        if (currentUser?.role === 'admin') {
            const addBtnLi = document.createElement('li');
            addBtnLi.style.listStyle = 'none';
            addBtnLi.style.marginBottom = '1rem';
            addBtnLi.innerHTML = `<button class="btn btn--outline btn--full" onclick="window.openNewsModal()">+ Додати новину</button>`;
            newsHeadlinesEl.appendChild(addBtnLi);
        }
    }

    const fragment = document.createDocumentFragment();

    itemsToAppend.forEach((news, index) => {
        let statusClass = '';
        let iconHtml = '📰';
        if (news.status === 'important') { statusClass = 'news-item--important'; iconHtml = '⚠️'; }
        else if (news.status === 'critical') { statusClass = 'news-item--critical'; iconHtml = '<span class="pulse-icon">🚨</span>'; }

        const li = document.createElement('li');
        li.className = `news-item ${statusClass}`;
        li.setAttribute('data-id', news.id);
        
        li.innerHTML = `
            <div class="news-item__header" role="button" tabindex="0">
                <div class="news-item__meta">
                    <span class="news-item__icon">${iconHtml}</span>
                    <time class="news-item__date" datetime="${news.date}">${formatDateTime(news.date)}</time>
                </div>
                <h3 class="news-item__title">${news.title}</h3>
                <p class="news-item__summary">${news.summary}</p>
                <button class="news-item__toggle" type="button" tabindex="-1" aria-hidden="true">▼</button>
            </div>
            <div class="news-item__body" hidden>
                <div class="news-item__content">
                    <p>${news.content}</p>
                </div>
                ${currentUser?.role === 'admin' ? `
                    <div style="margin-top:1rem; display:flex; gap:0.5rem;">
                        <button class="btn btn--sm" onclick="window.editNews(${news.id})">Ред.</button>
                        <button class="btn btn--sm" style="background:var(--error);" onclick="window.deleteNews(${news.id})">Видалити</button>
                    </div>
                ` : ''}
            </div>
        `;

        const header = li.querySelector('.news-item__header');
        header.addEventListener('click', () => {
            const isExpanded = li.classList.contains('news-item--expanded');
            if (window.innerWidth <= 992) {
                document.querySelectorAll('.news-item').forEach(item => {
                    item.classList.remove('news-item--expanded');
                    if(item.querySelector('.news-item__body')) item.querySelector('.news-item__body').hidden = true;
                });
            }
            document.querySelectorAll('.news-item').forEach(item => item.classList.remove('active'));
            li.classList.add('active');

            if (window.innerWidth <= 992) {
                if (!isExpanded) {
                    li.classList.add('news-item--expanded');
                    li.querySelector('.news-item__body').hidden = false;
                }
            } else {
                renderNewsContent(news);
            }
        });

        fragment.appendChild(li);
        if (isInitial && index === 0 && window.innerWidth > 992) {
            li.classList.add('active');
            renderNewsContent(news);
        }
    });

    newsHeadlinesEl.appendChild(fragment);
};

const loadMoreNews = () => {
    const nextItems = sortedNews.slice(displayedCount, displayedCount + ITEMS_PER_PAGE);
    if (nextItems.length > 0) {
        renderHeadlines(nextItems, displayedCount === 0);
        displayedCount += nextItems.length;
    }
    if (displayedCount >= sortedNews.length) {
        loadMoreBtn.hidden = true;
    } else {
        loadMoreBtn.hidden = false;
    }
};

window.openNewsModal = openNewsModal; // Експорт для onclick

const initNews = async () => {
    if (!newsHeadlinesEl) return;
    try {
        const rawNews = await fetchNews();
        sortedNews = rawNews.sort((a, b) => new Date(b.date) - new Date(a.date));
        displayedCount = 0;
        newsContentAreaEl.innerHTML = '';
        loadMoreNews();
    } catch(e) { console.error(e); }
    loadMoreBtn.addEventListener('click', loadMoreNews);
};

document.addEventListener('authStateChanged', (e) => {
    currentUser = e.detail.user;
    initNews();
});

document.addEventListener('DOMContentLoaded', initNews);
