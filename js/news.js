// ========================================
// news.js — Логіка секції новин (Master-Detail, Load More) Lab3
// ========================================
import { NEWS_DATA } from './data.js';

const newsHeadlinesEl = document.getElementById('news-headlines');
const newsContentAreaEl = document.getElementById('news-content-area');
const loadMoreBtn = document.getElementById('news-load-more');

let displayedCount = 0;
const ITEMS_PER_PAGE = 4;
let sortedNews = [];

// Форматування дати і часу
const formatDateTime = (dateString) => {
    const d = new Date(dateString);
    const date = d.toLocaleDateString('uk-UA');
    const time = d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
    return `${date} о ${time}`;
};

const renderNewsContent = (news) => {
    let statusHtml = '';
    if (news.status === 'important') {
        statusHtml = '<span class="news-item__status-label" style="color: var(--warning)">⚠️ ВАЖЛИВО</span>';
    } else if (news.status === 'critical') {
        statusHtml = '<span class="news-item__status-label" style="color: var(--error)">🚨 ДУЖЕ ВАЖЛИВО</span>';
    }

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
        </div>
    `;
};

const renderHeadlines = (itemsToAppend, isInitial = false) => {
    if (!newsHeadlinesEl) return;
    
    const fragment = document.createDocumentFragment();

    itemsToAppend.forEach((news, index) => {
        let statusClass = '';
        let iconHtml = '📰';
        
        if (news.status === 'important') {
            statusClass = 'news-item--important';
            iconHtml = '⚠️';
        } else if (news.status === 'critical') {
            statusClass = 'news-item--critical';
            iconHtml = '<span class="pulse-icon">🚨</span>';
        }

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
            </div>
        `;

        const header = li.querySelector('.news-item__header');
        
        header.addEventListener('click', () => {
            // Мобільна логіка (акордеон) - CSS ховає body на ПК
            const isExpanded = li.classList.contains('news-item--expanded');
            
            // Згортаємо всі інші на мобільному
            if (window.innerWidth <= 992) {
                document.querySelectorAll('.news-item').forEach(item => {
                    item.classList.remove('news-item--expanded');
                    item.querySelector('.news-item__body').hidden = true;
                });
            }

            // Десктоп логіка (вибір активного)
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

        // Клавіатура
        header.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                header.click();
            }
        });

        fragment.appendChild(li);

        // Якщо це перше завантаження і перший елемент, робимо його активним на ПК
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

const initNews = () => {
    if (!newsHeadlinesEl) return;
    
    // Сортуємо новини хронологічно
    sortedNews = [...NEWS_DATA].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    // Перше завантаження
    loadMoreNews();

    loadMoreBtn.addEventListener('click', loadMoreNews);
};

document.addEventListener('DOMContentLoaded', initNews);
