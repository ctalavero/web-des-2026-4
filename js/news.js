// ========================================
// news.js — Логіка секції новин (API, Master-Detail) Lab4
// ========================================
import { fetchNews } from './data.js';

const newsHeadlinesEl = document.getElementById('news-headlines');
const newsContentAreaEl = document.getElementById('news-content-area');
const loadMoreBtn = document.getElementById('news-load-more');

let displayedCount = 0;
const ITEMS_PER_PAGE = 4;
let sortedNews = [];
let currentUser = null;

const formatDateTime = (dateString) => {
    const d = new Date(dateString);
    return `${d.toLocaleDateString('uk-UA')} о ${d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })}`;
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
                    <button class="btn btn--sm" onclick="alert('Редагувати новину')">✏️ Редагувати</button>
                    <button class="btn btn--sm" style="background:var(--error);" onclick="alert('Видалити новину')">🗑️ Видалити</button>
                </div>
            ` : ''}
        </div>
    `;
};

const renderHeadlines = (itemsToAppend, isInitial = false) => {
    if (!newsHeadlinesEl) return;
    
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
                ${currentUser?.role === 'admin' ? `<button class="btn btn--sm" style="margin-top:1rem;">Ред.</button>` : ''}
            </div>
        `;

        const header = li.querySelector('.news-item__header');
        header.addEventListener('click', () => {
            const isExpanded = li.classList.contains('news-item--expanded');
            if (window.innerWidth <= 992) {
                document.querySelectorAll('.news-item').forEach(item => {
                    item.classList.remove('news-item--expanded');
                    item.querySelector('.news-item__body').hidden = true;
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
    }
};

const initNews = async () => {
    if (!newsHeadlinesEl) return;
    try {
        const rawNews = await fetchNews();
        sortedNews = rawNews.sort((a, b) => new Date(b.date) - new Date(a.date));
        loadMoreNews();
    } catch(e) { console.error(e); }
    loadMoreBtn.addEventListener('click', loadMoreNews);
};

document.addEventListener('authStateChanged', (e) => {
    currentUser = e.detail.user;
    // Якби це був реальний додаток, ми б могли перемалювати новини
    // Для лаби можна залишити як є або перезавантажити.
});

document.addEventListener('DOMContentLoaded', initNews);
