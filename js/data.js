// ========================================
// data.js — Отримання даних з API (Lab4)
// ========================================

export const fetchProducts = async () => {
    try {
        const res = await fetch('/api/products');
        if (!res.ok) throw new Error('Помилка завантаження товарів');
        return await res.json();
    } catch (e) {
        console.error(e);
        return [];
    }
};

export const fetchNews = async () => {
    try {
        const res = await fetch('/api/news');
        if (!res.ok) throw new Error('Помилка завантаження новин');
        return await res.json();
    } catch (e) {
        console.error(e);
        return [];
    }
};

// Збережемо статичну галерею і карусель для простоти, якщо вони не в БД
export const CAROUSEL_SLIDES = [
    {
        id: 1,
        title: "Епічні пригоди чекають!",
        description: "Gloomhaven зі знижкою 20% тільки цього тижня. Зберіть команду та рушайте в підземелля.",
        image: "",
        badge: "🔥 Акція"
    },
    {
        id: 2,
        title: "Новинка: Wingspan",
        description: "Найкраща гра про птахів тепер у наявності. Чудовий арт та глибокий геймплей.",
        image: "",
        badge: "🆕 Новинка"
    }
];

export const fetchGallery = async () => {
    try {
        const res = await fetch('/api/gallery');
        if (!res.ok) throw new Error('Помилка завантаження галереї');
        return await res.json();
    } catch (e) {
        console.error(e);
        return [];
    }
};
