// Theme Manager
const ThemeManager = {
    init() {
        this.createToggleButton();
        this.loadSavedTheme();
        this.setupSystemThemeListener();
    },

    createToggleButton() {
        const existingButton = document.querySelector('.theme-toggle');
        if (existingButton) {
            existingButton.remove();
        }

        const toggleButton = document.createElement('div');
        toggleButton.className = 'theme-toggle';
        toggleButton.setAttribute('title', 'Toggle Dark/Light Mode');
        toggleButton.onclick = () => this.toggleTheme();
        
        document.body.appendChild(toggleButton);
    },

    getCurrentTheme() {
        return document.documentElement.getAttribute('data-theme') || 'light';
    },

    setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        
        const button = document.querySelector('.theme-toggle');
        if (button) {
            button.classList.add('changing');
            setTimeout(() => button.classList.remove('changing'), 500);
        }
    },

    toggleTheme() {
        const currentTheme = this.getCurrentTheme();
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        this.setTheme(newTheme);
    },

    loadSavedTheme() {
        const savedTheme = localStorage.getItem('theme');
        const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        const themeToUse = savedTheme || systemTheme;
        this.setTheme(themeToUse);
    },

    setupSystemThemeListener() {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
            if (!localStorage.getItem('theme')) {
                this.setTheme(e.matches ? 'dark' : 'light');
            }
        });
    }
};

document.addEventListener('DOMContentLoaded', () => ThemeManager.init());
if (document.readyState !== 'loading') ThemeManager.init();
window.toggleTheme = () => ThemeManager.toggleTheme();
