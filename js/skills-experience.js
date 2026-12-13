(() => {
    'use strict';

    function initialize() {
        const section = document.getElementById('skills');
        const i18n = window.portfolioI18n;
        if (!section || !i18n) return;

        const fine = matchMedia('(hover: hover) and (pointer: fine)');
        const reduced = matchMedia('(prefers-reduced-motion: reduce)');
        const toggle = section.querySelector('#skillsMotionToggle');
        const techArea = section.querySelector('.skill-explorer');
        const languageArea = section.querySelector('.skills-languages');
        const groups = [];
        const languages = [
            { key: 'javascript', name: 'JavaScript', icon: 'fab fa-js' },
            { key: 'php', name: 'PHP', icon: 'fab fa-php' },
            { key: 'python', name: 'Python', icon: 'fab fa-python' },
            { key: 'java', name: 'Java', icon: 'fab fa-java' },
            { key: 'sql', name: 'SQL', icon: 'fas fa-database' }
        ];
        let currentLanguageIndex = 0;
        let paused = reduced.matches;
        let updateFallbackVisibility = null;

        const moving = () => document.documentElement.dataset.motion !== 'reduced' && !paused;
        const canRun = group => moving() && !document.hidden && !section.closest('[hidden]') &&
            group.inView && !group.hovered && !group.focused;

        function schedule(group, delay = group.delay) {
            clearTimeout(group.timer);
            group.timer = 0;
            if (!canRun(group) || group.buttons.length < 2) return;
            group.timer = setTimeout(() => {
                group.timer = 0;
                if (!canRun(group)) return;
                group.advance();
                schedule(group);
            }, delay);
        }

        function animateChange(...elements) {
            if (!moving()) return;
            elements.filter(Boolean).forEach(element => {
                if (typeof element.animate !== 'function') return;
                element.getAnimations().forEach(animation => animation.cancel());
                element.animate(
                    [{ opacity: .25, transform: 'translateY(12px) scale(.94)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }],
                    { duration: 480, easing: 'cubic-bezier(.2,.7,.3,1)' }
                );
            });
        }

        function selectTechnology(button) {
            if (!button || !techArea) return;
            const changed = techArea.dataset.selectedTech !== button.dataset.tech;
            const icon = techArea.querySelector('.skill-display-icon');
            const name = techArea.querySelector('.skill-display-name');
            const category = techArea.querySelector('.skill-display-category');
            const sourceIcon = button.querySelector('.skill-tech-icon');
            const sourceName = button.querySelector('.skill-name');
            const lane = button.closest('.skill-lane');
            const buttons = [...techArea.querySelectorAll('.skill-trigger')];
            const lanes = [...techArea.querySelectorAll('.skill-lane')];
            if (icon && sourceIcon) icon.replaceChildren(...[...sourceIcon.children].map(item => item.cloneNode(true)));
            if (name && sourceName) name.textContent = sourceName.textContent;
            if (category && lane) category.textContent = lane.querySelector('h4').textContent;
            const index = techArea.querySelector('.reactor-index');
            const groupIndex = techArea.querySelector('.reactor-group-index');
            if (index) index.textContent = `${String(buttons.indexOf(button) + 1).padStart(2, '0')} / ${buttons.length}`;
            if (groupIndex) groupIndex.textContent = `${String(lanes.indexOf(lane) + 1).padStart(2, '0')} / ${String(lanes.length).padStart(2, '0')}`;
            techArea.dataset.selectedTech = button.dataset.tech;
            buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
            lanes.forEach(item => item.classList.toggle('is-active', item === lane));
            if (changed) animateChange(icon, name);
        }

        function animateLanguageTransition(lockup, direction) {
            if (!moving() || !lockup || typeof lockup.animate !== 'function') return;
            lockup.getAnimations?.().forEach(animation => animation.cancel());
            lockup.animate([
                { opacity: 0, transform: `translateX(${direction * 22}px)` },
                { opacity: 1, transform: 'translateX(0)' }
            ], { duration: 260, easing: 'ease-out' });
        }

        function selectLanguage(nextIndex, direction = 1, initial = false) {
            if (!languageArea) return;
            const language = languages[nextIndex];
            if (!language) return;
            const changed = currentLanguageIndex !== nextIndex;
            if (!changed && !initial) return;
            const icon = languageArea.querySelector('.language-display-icon');
            const name = languageArea.querySelector('.language-display-name');
            const backdrop = languageArea.querySelector('.language-backdrop');
            const lockup = languageArea.querySelector('.language-lockup');
            if (icon) {
                const glyph = document.createElement('i');
                glyph.className = language.icon;
                glyph.setAttribute('aria-hidden', 'true');
                icon.replaceChildren(glyph);
            }
            if (name) name.textContent = language.name;
            if (backdrop) backdrop.textContent = `${language.name.toUpperCase()} / ${language.name.toUpperCase()} / ${language.name.toUpperCase()}`;
            languageArea.dataset.languageKey = language.key;
            currentLanguageIndex = nextIndex;
            if (changed && lockup && typeof lockup.animate === 'function') animateLanguageTransition(lockup, direction < 0 ? -1 : 1);
            else if (changed) animateChange(icon, name, backdrop);
        }

        function addGroup(element, selector, select, delay) {
            if (!element) return;
            const buttons = [...element.querySelectorAll(selector)];
            if (!buttons.length) return;
            const group = {
                element, buttons, select, delay, timer: 0,
                inView: false, hovered: false, focused: element.contains(document.activeElement),
                advance() {
                    const current = buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true');
                    select(buttons[(current + 1) % buttons.length]);
                }
            };
            groups.push(group);
            buttons.forEach((button, index) => {
                button.addEventListener('click', () => { select(button); schedule(group, 7000); });
                button.addEventListener('focus', () => select(button));
                button.addEventListener('pointerenter', event => {
                    if (!fine.matches || event.pointerType === 'touch') return;
                    group.hovered = true;
                    select(button);
                    schedule(group);
                });
                button.addEventListener('pointerleave', () => { group.hovered = false; schedule(group); });
                button.addEventListener('keydown', event => {
                    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
                    event.preventDefault();
                    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 :
                        (index + (['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1) + buttons.length) % buttons.length;
                    buttons[next].focus();
                });
            });
            element.addEventListener('focusin', () => { group.focused = true; schedule(group); });
            element.addEventListener('focusout', event => {
                if (event.relatedTarget && element.contains(event.relatedTarget)) return;
                group.focused = false;
                schedule(group);
            });
            select(buttons.find(button => button.getAttribute('aria-pressed') === 'true') || buttons[0]);
        }

        addGroup(techArea, '.skill-trigger', selectTechnology, 3600);

        if (languageArea) {
            const languageDisplay = languageArea.querySelector('.language-display');
            const languageGroup = {
                element: languageArea, buttons: languages, delay: 4200, timer: 0,
                inView: false, hovered: false, focused: languageDisplay?.contains(document.activeElement) || false,
                advance() { selectLanguage((currentLanguageIndex + 1) % languages.length, 1); }
            };
            groups.push(languageGroup);
            selectLanguage(currentLanguageIndex, 1, true);
            languageDisplay?.addEventListener('focusin', () => {
                languageGroup.focused = true;
                schedule(languageGroup);
            });
            languageDisplay?.addEventListener('focusout', event => {
                if (event.relatedTarget && languageDisplay.contains(event.relatedTarget)) return;
                languageGroup.focused = false;
                schedule(languageGroup);
            });
            languageDisplay?.addEventListener('keydown', event => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
                event.preventDefault();
                const next = event.key === 'Home' ? 0 : event.key === 'End' ? languages.length - 1 :
                    (currentLanguageIndex + (event.key === 'ArrowRight' ? 1 : -1) + languages.length) % languages.length;
                selectLanguage(next, next >= currentLanguageIndex ? 1 : -1);
                schedule(languageGroup, 7000);
            });
            let swipeStart = null;
            languageDisplay?.addEventListener('pointerdown', event => {
                if (event.pointerType === 'mouse' && event.button !== 0) return;
                swipeStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
            });
            languageDisplay?.addEventListener('pointerup', event => {
                if (!swipeStart || swipeStart.id !== event.pointerId) return;
                const deltaX = event.clientX - swipeStart.x;
                const deltaY = event.clientY - swipeStart.y;
                swipeStart = null;
                if (Math.abs(deltaX) < 48 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
                const direction = deltaX < 0 ? 1 : -1;
                selectLanguage((currentLanguageIndex + direction + languages.length) % languages.length, direction);
                schedule(languageGroup, 7000);
            });
            languageDisplay?.addEventListener('pointercancel', () => { swipeStart = null; });
        }

        const languageDisplay = languageArea?.querySelector('.language-display');
        const languageUniverse = languageArea?.querySelector('.language-universe');
        const pointerFine = matchMedia('(hover: hover) and (pointer: fine)');
        let pointerFrame = 0;
        let pointerPosition = null;
        function resetLanguagePointer() {
            pointerPosition = null;
            if (pointerFrame) cancelAnimationFrame(pointerFrame);
            pointerFrame = 0;
            languageUniverse?.style.setProperty('--language-x', '50%');
            languageUniverse?.style.setProperty('--language-y', '45%');
            languageUniverse?.style.setProperty('--language-tilt-x', '0deg');
            languageUniverse?.style.setProperty('--language-tilt-y', '0deg');
            languageUniverse?.style.setProperty('--language-shift-x', '0px');
            languageUniverse?.style.setProperty('--language-shift-y', '0px');
        }
        languageDisplay?.addEventListener('pointermove', event => {
            if (!pointerFine.matches || reduced.matches || document.documentElement.dataset.motion === 'reduced' ||
                event.pointerType === 'touch' || !languageUniverse) return;
            pointerPosition = { x: event.clientX, y: event.clientY };
            if (pointerFrame) return;
            pointerFrame = requestAnimationFrame(() => {
                pointerFrame = 0;
                if (!pointerPosition) return;
                const rect = languageUniverse.getBoundingClientRect();
                const x = Math.max(0, Math.min(1, (pointerPosition.x - rect.left) / rect.width));
                const y = Math.max(0, Math.min(1, (pointerPosition.y - rect.top) / rect.height));
                languageUniverse.style.setProperty('--language-x', `${x * 100}%`);
                languageUniverse.style.setProperty('--language-y', `${y * 100}%`);
                languageUniverse.style.setProperty('--language-tilt-x', `${(x - .5) * 5}deg`);
                languageUniverse.style.setProperty('--language-tilt-y', `${(.5 - y) * 4}deg`);
                languageUniverse.style.setProperty('--language-shift-x', `${(x - .5) * 10}px`);
                languageUniverse.style.setProperty('--language-shift-y', `${(y - .5) * 8}px`);
            });
        }, { passive: true });
        languageDisplay?.addEventListener('pointerleave', resetLanguagePointer);
        pointerFine.addEventListener?.('change', event => { if (!event.matches) resetLanguagePointer(); });
        reduced.addEventListener?.('change', event => { if (event.matches) resetLanguagePointer(); });
        document.addEventListener('portfolio:motion', () => {
            if (document.documentElement.dataset.motion === 'reduced') resetLanguagePointer();
        });

        function cancelChanges() {
            section.querySelectorAll('.skill-display-icon, .skill-display-name, .language-display-icon, .language-display-name, .language-lockup, .language-backdrop')
                .forEach(element => element.getAnimations?.().forEach(animation => animation.cancel()));
        }
        function setVisibility(group, visible) {
            if (group.inView === visible && group.element.dataset.inView === String(visible)) return;
            group.inView = visible;
            group.element.dataset.inView = String(visible);
            schedule(group);
        }
        if ('IntersectionObserver' in window) {
            const byElement = new Map(groups.map(group => [group.element, group]));
            const observer = new IntersectionObserver(entries => entries.forEach(entry => {
                const group = byElement.get(entry.target);
                if (group) setVisibility(group, entry.isIntersecting);
            }), { threshold: .05 });
            groups.forEach(group => observer.observe(group.element));
        } else {
            const updateVisibility = () => groups.forEach(group => {
                const rect = group.element.getBoundingClientRect();
                setVisibility(group, rect.width > 0 && rect.bottom > 0 && rect.top < innerHeight);
            });
            updateFallbackVisibility = updateVisibility;
            addEventListener('scroll', updateVisibility, { passive: true });
            addEventListener('resize', updateVisibility, { passive: true });
            updateVisibility();
        }

        function syncMotion() {
            section.dataset.skillsMotion = moving() ? 'playing' : 'paused';
            if (toggle) {
                toggle.hidden = false;
                i18n.text(toggle.querySelector('span'), paused ? 'Reanudar animación' : 'Pausar animación');
                const icon = toggle.querySelector('i');
                icon.classList.toggle('fa-play', paused);
                icon.classList.toggle('fa-pause', !paused);
            }
            if (!moving()) cancelChanges();
            groups.forEach(group => schedule(group));
            document.dispatchEvent(new CustomEvent('portfolio:skills-motion'));
        }
        toggle?.addEventListener('click', () => { paused = !paused; syncMotion(); });
        reduced.addEventListener?.('change', event => { paused = event.matches; syncMotion(); });
        fine.addEventListener?.('change', () => {
            if (!fine.matches) groups.forEach(group => { group.hovered = false; schedule(group); });
        });
        document.addEventListener('portfolio:motion', syncMotion);
        document.addEventListener('portfolio:view', () => {
            if (updateFallbackVisibility) updateFallbackVisibility();
            if (section.closest('[hidden]')) cancelChanges();
            groups.forEach(group => schedule(group));
        });
        document.addEventListener('visibilitychange', () => {
            section.dataset.pageVisible = String(!document.hidden);
            if (document.hidden) cancelChanges();
            groups.forEach(group => schedule(group));
        });
        section.dataset.pageVisible = String(!document.hidden);
        syncMotion();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
    else initialize();
})();
