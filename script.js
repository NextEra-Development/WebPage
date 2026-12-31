(function () {
    'use strict';

    var root = document.documentElement;
    var themeButton = document.getElementById('theme-toggle');
    var header = document.querySelector('.site-header');
    var menuButton = document.getElementById('menu-toggle');
    var nav = document.getElementById('primary-nav');
    var mobileQuery = window.matchMedia('(max-width: 719px)');
    var colorQuery = window.matchMedia('(prefers-color-scheme: dark)');

    function currentTheme() {
        return root.dataset.theme === 'dark' ? 'dark' : 'light';
    }

    function setTheme(theme, save) {
        root.dataset.theme = theme;
        if (themeButton) {
            themeButton.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
        }
        if (save) {
            try {
                localStorage.setItem('theme', theme);
            } catch (error) {
                /* Storage may be unavailable, the theme still applies for this visit. */
            }
        }
    }

    setTheme(currentTheme(), false);

    if (themeButton) {
        themeButton.addEventListener('click', function () {
            setTheme(currentTheme() === 'dark' ? 'light' : 'dark', true);
        });
    }

    colorQuery.addEventListener('change', function (event) {
        var saved = null;
        try {
            saved = localStorage.getItem('theme');
        } catch (error) {
            saved = null;
        }
        if (!saved) {
            setTheme(event.matches ? 'dark' : 'light', false);
        }
    });

    function setMenu(open) {
        if (!header || !menuButton || !nav) {
            return;
        }
        header.classList.toggle('menu-open', open);
        menuButton.setAttribute('aria-expanded', String(open));
        menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        document.body.classList.toggle('menu-open', open);
        nav.inert = mobileQuery.matches && !open;
    }

    function closeMenu(returnFocus) {
        if (!header || !header.classList.contains('menu-open')) {
            return;
        }
        setMenu(false);
        if (returnFocus && menuButton) {
            menuButton.focus();
        }
    }

    if (header && menuButton && nav) {
        setMenu(false);

        menuButton.addEventListener('click', function () {
            var open = !header.classList.contains('menu-open');
            setMenu(open);
            if (open) {
                var firstLink = nav.querySelector('a');
                if (firstLink) {
                    firstLink.focus();
                }
            }
        });

        nav.addEventListener('click', function (event) {
            if (event.target.closest('a')) {
                closeMenu(false);
            }
        });

        header.addEventListener('click', function (event) {
            if (event.target.closest('.brand')) {
                closeMenu(false);
            }
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') {
                closeMenu(true);
            }
        });

        mobileQuery.addEventListener('change', function () {
            if (mobileQuery.matches) {
                setMenu(header.classList.contains('menu-open'));
            } else {
                setMenu(false);
            }
        });
    }
}());
