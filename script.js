(function () {
    'use strict';

    var root = document.documentElement;
    var themeButton = document.getElementById('theme-toggle');
    var header = document.querySelector('.site-header');
    var menuButton = document.getElementById('menu-toggle');
    var nav = document.getElementById('primary-nav');
    var main = document.getElementById('main');
    var footer = document.getElementById('support');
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

    function syncHeaderHeight() {
        if (header) {
            root.style.setProperty('--header-height', header.offsetHeight + 'px');
        }
    }

    syncHeaderHeight();
    if (header && typeof ResizeObserver === 'function') {
        new ResizeObserver(syncHeaderHeight).observe(header);
    }
    window.addEventListener('resize', syncHeaderHeight);

    /* Full-screen menu */
    function setMenu(open) {
        if (!header || !menuButton || !nav) {
            return;
        }
        header.classList.toggle('menu-open', open);
        nav.classList.toggle('is-open', open);
        menuButton.setAttribute('aria-expanded', String(open));
        menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        document.body.classList.toggle('menu-open', open);
        nav.inert = !open;
        if (main) {
            main.inert = open;
        }
        if (footer) {
            footer.inert = open;
        }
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
            } else if (event.target === nav) {
                closeMenu(true);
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
                return;
            }
            if (event.key === 'Tab' && header.classList.contains('menu-open')) {
                var links = Array.prototype.slice.call(nav.querySelectorAll('a'));
                if (!links.length) {
                    return;
                }
                var first = links[0];
                var last = links[links.length - 1];
                if (event.shiftKey && (document.activeElement === first || document.activeElement === menuButton)) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });
    }

    /* Current section in the menu */
    var sectionIds = ['home', 'work', 'about', 'support'];
    var sections = sectionIds.map(function (id) {
        return document.getElementById(id);
    }).filter(Boolean);
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('.site-menu a[href^="#"]'));

    function markCurrentSection(id) {
        navLinks.forEach(function (link) {
            var match = link.getAttribute('href') === '#' + id;
            link.classList.toggle('is-current', match);
            if (match) {
                link.setAttribute('aria-current', 'location');
            } else {
                link.removeAttribute('aria-current');
            }
        });
    }

    function updateCurrentSection() {
        if (!sections.length) {
            return;
        }
        if (window.scrollY < 8 && !location.hash) {
            markCurrentSection('');
            return;
        }
        var headerHeight = header ? header.offsetHeight : 0;
        var threshold = headerHeight + (window.innerHeight - headerHeight) * 0.62;
        var current = sections[0].id;
        sections.forEach(function (section) {
            if (section.getBoundingClientRect().top <= threshold) {
                current = section.id;
            }
        });
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
            current = 'support';
        }
        markCurrentSection(current);
    }

    updateCurrentSection();
    window.addEventListener('scroll', updateCurrentSection, { passive: true });
    window.addEventListener('resize', updateCurrentSection);
    window.addEventListener('load', updateCurrentSection);

    /* Opening motion: one SVG, seven triangles meeting at 300,330 */
    var stage = document.getElementById('home');
    var sticky = stage ? stage.querySelector('.stage-sticky') : null;
    var logo = stage ? stage.querySelector('.motion-logo') : null;
    var copy = stage ? stage.querySelector('.landing-copy') : null;
    var inner = stage ? stage.querySelector('.landing-inner') : null;
    var cue = stage ? stage.querySelector('.scroll-cue') : null;
    var motion = root.classList.contains('motion');

    var CENTER = [300, 330];
    var VERTICES = [
        [309, 179],
        [496, 215],
        [539, 361],
        [372, 403],
        [372, 580],
        [152, 447],
        [129, 272]
    ];
    var MIN_RADIUS = 88;
    var GAP = 14;
    var TURN = 5;
    var pieces = [];
    var dirs = [];
    var maxScale = 12;

    if (logo) {
        pieces = Array.prototype.slice.call(logo.querySelectorAll('polygon'));
        dirs = pieces.map(function (piece, i) {
            var a = VERTICES[i];
            var b = VERTICES[(i + 1) % VERTICES.length];
            var dx = (a[0] + b[0]) / 2 - CENTER[0];
            var dy = (a[1] + b[1]) / 2 - CENTER[1];
            var len = Math.sqrt(dx * dx + dy * dy) || 1;
            return [dx / len, dy / len];
        });
    }

    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, value));
    }

    function easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    }

    function smoothStep(t) {
        return t * t * (3 - 2 * t);
    }

    function measureMaxScale() {
        if (!logo) {
            return 12;
        }
        var rect = logo.getBoundingClientRect();
        var k = rect.width / 663;
        if (!k) {
            return 12;
        }
        var cx = rect.left + CENTER[0] * k;
        var cy = rect.top + CENTER[1] * k;
        var corners = [
            [0, 0],
            [window.innerWidth, 0],
            [0, window.innerHeight],
            [window.innerWidth, window.innerHeight]
        ];
        var farthest = 0;
        corners.forEach(function (corner) {
            var dx = corner[0] - cx;
            var dy = corner[1] - cy;
            farthest = Math.max(farthest, Math.sqrt(dx * dx + dy * dy));
        });
        return (farthest / (MIN_RADIUS * k)) * 1.12;
    }

    function progressValue() {
        if (!stage || !sticky) {
            return 1;
        }
        var range = stage.offsetHeight - sticky.offsetHeight;
        if (range <= 0) {
            return 1;
        }
        return clamp(-stage.getBoundingClientRect().top / range, 0, 1);
    }

    function applyMotion(p) {
        if (!logo || !copy || !inner || !cue) {
            return;
        }
        var s;
        var gap;
        var turn;
        if (p <= 0.5) {
            var t = p / 0.5;
            var e = easeOutCubic(t);
            s = maxScale + (1.24 - maxScale) * e;
            gap = GAP * e;
            turn = TURN * e;
        } else {
            var t2 = clamp((p - 0.5) / 0.32, 0, 1);
            var e2 = smoothStep(t2);
            s = 1.24 + (1 - 1.24) * e2;
            gap = GAP * (1 - e2);
            turn = TURN * (1 - e2);
        }

        pieces.forEach(function (piece, i) {
            var rad = (turn * Math.PI) / 180 * (i % 2 ? 1 : -1);
            var cos = Math.cos(rad);
            var sin = Math.sin(rad);
            var a = s * cos;
            var b = s * sin;
            var c = -s * sin;
            var d = s * cos;
            var tx = dirs[i][0] * gap;
            var ty = dirs[i][1] * gap;
            var e = CENTER[0] + tx - (a * CENTER[0] + c * CENTER[1]);
            var f = CENTER[1] + ty - (b * CENTER[0] + d * CENTER[1]);
            piece.style.transform = 'matrix(' + a.toFixed(4) + ',' + b.toFixed(4) + ',' + c.toFixed(4) + ',' + d.toFixed(4) + ',' + e.toFixed(2) + ',' + f.toFixed(2) + ')';
        });

        var t3 = clamp((p - 0.72) / 0.21, 0, 1);
        var e3 = smoothStep(t3);
        copy.style.opacity = e3.toFixed(3);
        inner.style.transform = 'translateY(' + (18 * (1 - e3)).toFixed(2) + 'px)';
        copy.style.pointerEvents = e3 > 0.05 ? 'auto' : 'none';
        cue.style.opacity = (1 - clamp(p / 0.16, 0, 1)).toFixed(3);
        stage.classList.toggle('landed', p >= 0.84);
    }

    function updateMotion() {
        if (motion) {
            applyMotion(progressValue());
        }
    }

    if (motion && stage && sticky && logo) {
        maxScale = measureMaxScale();
        applyMotion(progressValue());
        root.classList.remove('pre');

        var ticking = false;
        window.addEventListener('scroll', function () {
            if (!ticking) {
                ticking = true;
                window.requestAnimationFrame(function () {
                    ticking = false;
                    updateMotion();
                });
            }
        }, { passive: true });

        function onResize() {
            maxScale = measureMaxScale();
            updateMotion();
        }

        window.addEventListener('resize', onResize);
        window.addEventListener('load', updateMotion);
    } else {
        root.classList.remove('pre');
    }

    /* Restore scroll position after reload/back when the opening is skipped */
    var restore = Number(root.dataset.restore || 0);
    if (restore > 0) {
        delete root.dataset.restore;
        var restoreTarget = restore;
        try {
            var anchor = JSON.parse(sessionStorage.getItem('nexteraAnchor') || 'null');
            if (anchor && anchor.id === 'home') {
                restoreTarget = 0;
            } else if (anchor && anchor.id) {
                var anchorEl = document.getElementById(anchor.id);
                if (anchorEl) {
                    restoreTarget = Math.max(0, anchorEl.getBoundingClientRect().top + window.scrollY - anchor.off);
                }
            }
        } catch (error) {
            restoreTarget = restore;
        }
        window.scrollTo(0, restoreTarget);
        window.addEventListener('load', function () {
            window.scrollTo(0, restoreTarget);
        });
    }

    function saveScroll() {
        var anchor = { id: '', off: 0 };
        var active = null;
        sections.forEach(function (section) {
            if (section.getBoundingClientRect().top <= 120) {
                active = section;
            }
        });
        if (active) {
            anchor.id = active.id;
            anchor.off = Math.round(active.getBoundingClientRect().top);
        }
        try {
            sessionStorage.setItem('nexteraScroll', String(Math.round(window.scrollY)));
            sessionStorage.setItem('nexteraAnchor', JSON.stringify(anchor));
        } catch (error) {
            /* Storage may be unavailable. */
        }
    }

    window.addEventListener('pagehide', saveScroll);
    window.addEventListener('beforeunload', saveScroll);

    /* Footer tiles respond to tap as well as hover and keyboard focus */
    Array.prototype.forEach.call(document.querySelectorAll('.social-tile'), function (tile) {
        var timer = null;
        function release() {
            window.clearTimeout(timer);
            timer = window.setTimeout(function () {
                tile.classList.remove('is-tapped');
            }, 900);
        }
        tile.addEventListener('pointerdown', function (event) {
            if (event.pointerType === 'touch' || event.pointerType === 'pen') {
                window.clearTimeout(timer);
                tile.classList.add('is-tapped');
            }
        });
        tile.addEventListener('pointerup', release);
        tile.addEventListener('pointercancel', release);
        tile.addEventListener('pointerleave', release);
    });
}());
