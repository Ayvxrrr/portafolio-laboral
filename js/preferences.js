// Cargo el tema antes de pintar la página para evitar el parpadeo xd.
(() => {
    const root = document.documentElement;
    root.dataset.accent = 'mono';
    root.dataset.motion = 'full';
    try {
        const theme = localStorage.getItem('portfolio.theme');
        const language = localStorage.getItem('portfolio.language');
        if (['dark', 'light'].includes(theme)) root.dataset.theme = theme;
        if (['es', 'en'].includes(language)) root.lang = language;
    } catch {}
    try { localStorage.setItem('portfolio.accent', 'mono'); } catch {}
})();
