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
    var sectionIds = ['home', 'work', 'next', 'clients', 'about', 'support'];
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
    var pieceGroup = logo ? logo.querySelector('.logo-pieces') : null;
    var solid = logo ? logo.querySelector('.logo-solid') : null;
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
    var GAP = 64;
    var TURN = -16;
    var SPREAD_SCALE = 1.22;
    var LOCK_START = 0.5;
    var LOCK_STAGGER = 0.02;
    var LOCK_DURATION = 0.2;
    var COPY_START = 0.8;
    var COPY_DURATION = 0.14;
    var LANDED_AT = 0.84;
    var pieces = [];
    var dirs = [];
    var maxScale = 12;

    if (pieceGroup) {
        pieces = Array.prototype.slice.call(pieceGroup.querySelectorAll('polygon'));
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

    function placePiece(piece, i, scale, gap, turn) {
        var radians = (turn * Math.PI) / 180;
        var cos = Math.cos(radians);
        var sin = Math.sin(radians);
        var a = scale * cos;
        var b = scale * sin;
        var c = -scale * sin;
        var d = scale * cos;
        var dx = dirs[i][0] * cos - dirs[i][1] * sin;
        var dy = dirs[i][0] * sin + dirs[i][1] * cos;
        var tx = dx * gap;
        var ty = dy * gap;
        var e = CENTER[0] + tx - (a * CENTER[0] + c * CENTER[1]);
        var f = CENTER[1] + ty - (b * CENTER[0] + d * CENTER[1]);
        piece.style.transform = 'matrix(' + a.toFixed(4) + ',' + b.toFixed(4) + ',' + c.toFixed(4) + ',' + d.toFixed(4) + ',' + e.toFixed(2) + ',' + f.toFixed(2) + ')';
    }

    /* At rest the screen is the logo seen from inside: seven facets catch a slow light
       that leans to the pointer, and the seams between them open and close like a breath. */
    var BASE = [93, 23, 235];
    var LIT = [150, 104, 255];
    var SHADE = [58, 10, 168];
    var IDLE_END = 0.3;
    var BREATH = 6;
    var BREATH_GAP = 26;
    var idleStart = 0;
    var light = 0;
    var pull = [0, 0];
    var pointer = [0, 0];

    function paintFacets(strength) {
        pieces.forEach(function (piece, i) {
            if (strength <= 0) {
                piece.style.color = '';
                return;
            }
            var x = Math.cos(light) * 0.7 + pull[0];
            var y = Math.sin(light) * 0.7 + pull[1];
            var d = clamp(dirs[i][0] * x + dirs[i][1] * y, -1, 1) * strength;
            var to = d > 0 ? LIT : SHADE;
            piece.style.color = 'rgb(' + BASE.map(function (v, n) {
                return Math.round(v + (to[n] - v) * Math.abs(d));
            }).join(',') + ')';
        });
    }

    function idlePose(now, p) {
        var t = (now - idleStart) / 1000;
        var rest = 1 - clamp(p / 0.2, 0, 1);
        var u = t < 0.8 ? 0 : ((t - 0.8) % BREATH) / BREATH;
        var open = u < 0.6 ? Math.pow(Math.sin((u / 0.6) * Math.PI), 2) : 0;
        return { gap: BREATH_GAP * open * rest, turn: 5 * Math.sin(t * 0.35) * rest };
    }

    function applyMotion(p, now) {
        if (!logo || !pieceGroup || !solid || !copy || !inner || !cue) {
            return;
        }
        if (p <= LOCK_START) {
            var e = easeOutCubic(p / LOCK_START);
            var scale = maxScale + (SPREAD_SCALE - maxScale) * e;
            var pose = idlePose(now || idleStart, p);
            var gap = GAP * e + pose.gap;
            var turn = TURN * e + pose.turn;
            pieces.forEach(function (piece, i) {
                placePiece(piece, i, scale, gap, turn);
            });
        } else {
            pieces.forEach(function (piece, i) {
                var t = clamp((p - (LOCK_START + i * LOCK_STAGGER)) / LOCK_DURATION, 0, 1);
                var e2 = smoothStep(t);
                var scale = SPREAD_SCALE + (1 - SPREAD_SCALE) * e2;
                var gap = GAP * (1 - e2);
                var turn = TURN * (1 - e2);
                placePiece(piece, i, scale, gap, turn);
            });
        }

        var e3 = smoothStep(clamp((p - COPY_START) / COPY_DURATION, 0, 1));
        copy.style.opacity = e3.toFixed(3);
        inner.style.transform = 'translateY(' + (18 * (1 - e3)).toFixed(2) + 'px)';
        copy.style.pointerEvents = e3 > 0.05 ? 'auto' : 'none';
        paintFacets(1 - clamp(p / IDLE_END, 0, 1));
        cue.style.visibility = p < 0.16 ? 'visible' : 'hidden';
        root.classList.toggle('at-top', p < 0.02);
        stage.classList.toggle('landed', p >= LANDED_AT);
    }

    function updateMotion() {
        if (motion) {
            applyMotion(progressValue(), performance.now());
        }
    }

    if (motion && stage && sticky && logo) {
        idleStart = performance.now();
        maxScale = measureMaxScale();
        updateMotion();
        root.classList.remove('pre');

        /* Runs only while the opening is on screen, at about 30 frames a second */
        var idling = false;
        var lastFrame = 0;
        var idle = function (now) {
            var p = progressValue();
            if (p >= IDLE_END) {
                idling = false;
                updateMotion();
                return;
            }
            if (now - lastFrame > 30) {
                light += Math.min(now - lastFrame, 100) * 0.00035;
                lastFrame = now;
                pull[0] += (pointer[0] - pull[0]) * 0.08;
                pull[1] += (pointer[1] - pull[1]) * 0.08;
                applyMotion(p, now);
            }
            window.requestAnimationFrame(idle);
        };
        var wake = function () {
            if (!idling && progressValue() < IDLE_END) {
                idling = true;
                window.requestAnimationFrame(idle);
            }
        };
        wake();
        window.addEventListener('scroll', wake, { passive: true });
        stage.addEventListener('pointermove', function (event) {
            pointer = [event.clientX / window.innerWidth * 1.6 - 0.8, event.clientY / window.innerHeight * 1.6 - 0.8];
        });
        cue.addEventListener('click', function (event) {
            event.preventDefault();
            window.scrollTo({ top: stage.offsetTop + stage.offsetHeight - sticky.offsetHeight, behavior: 'smooth' });
        });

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

    /* Product pictures below the first view wait in the logo's shape, then open once.
       The logos in the story wait for their newest piece the same way. */
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && typeof IntersectionObserver === 'function') {
        var revealer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.remove('is-waiting');
                    revealer.unobserve(entry.target);
                }
            });
        }, { rootMargin: '0px 0px -20% 0px' });
        Array.prototype.forEach.call(document.querySelectorAll('[data-reveal], .story-logo'), function (picture) {
            if (picture.getBoundingClientRect().top > window.innerHeight) {
                picture.classList.add('is-waiting');
                revealer.observe(picture);
            }
        });
    }

    /* MisterTube demo: CSS does the switching, this only says it aloud */
    var tube = document.getElementById('tube-demo');
    if (tube) {
        tube.addEventListener('change', function (event) {
            var input = event.target;
            tube.querySelector('[role="status"]').textContent = input.checked ? input.dataset.on : input.dataset.off;
        });
    }

    /* Tiger Bot demo: wording and rules follow the bot's own code (commands/ and discord-fight-game 1.0.3) */
    var chat = document.getElementById('tiger-demo');
    if (chat) {
        startChat(chat);
    }

    function startChat(chat) {
        var log = chat.querySelector('.chat-log');
        var moves = chat.querySelector('.chat-moves');
        var commands = Array.prototype.slice.call(chat.querySelectorAll('[data-command]'));
        var moveButtons = Array.prototype.slice.call(chat.querySelectorAll('[data-move]'));
        var warnReply = log.innerHTML;
        var warnings = 1;
        var you = 'Sample Mod';
        var bot = 'Tiger Bot';
        var names = ['', 'Sword', 'Bow', 'Shield'];
        var fight = null;

        function chance(percent) {
            return Math.random() * 100 < percent;
        }

        function points(move) {
            var most = [0, 23, 18, 15][move];
            var least = [0, 8, 8, 3][move];
            return Math.floor(Math.random() * (most - least)) + least;
        }

        /* One round, as in getResult.js. Returns who succeeded and how many points moved. */
        function playRound(mine, theirs, health) {
            var a = { move: mine };
            var b = { move: theirs };
            if (mine === 3 && theirs === 3) {
                [a, b].forEach(function (side, i) {
                    side.ok = chance(45);
                    side.points = points(3);
                    health[i] += side.ok ? side.points : -side.points;
                });
            } else if (mine === 3 || theirs === 3) {
                var guard = mine === 3 ? a : b;
                var attack = mine === 3 ? b : a;
                guard.ok = chance(attack.move === 1 ? 40 : 50);
                attack.ok = !guard.ok;
                guard.points = attack.points = points(attack.move);
                health[(guard === a) === guard.ok ? 1 : 0] -= attack.points;
            } else {
                [a, b].forEach(function (side, i) {
                    side.ok = chance(side.move === 1 ? 85 : 70);
                    side.points = points(side.move);
                    health[side.ok ? 1 - i : i] -= side.points;
                });
            }
            return [a, b];
        }

        /* The sentence for one side, as in getContent.js */
        function sentence(me, other, name, otherName) {
            var move = names[me.move];
            var otherMove = names[other.move];
            if (me.move === 3 && other.move === 3) {
                return me.ok
                    ? name + ' used ' + move + ' and healed themself with ' + me.points + ' points, Because ' + otherName + ' was also defending'
                    : name + ' was using ' + move + ' but ended up loosing ' + me.points + ' health points due to fear';
            }
            if (me.move === 3) {
                return me.ok
                    ? name + ' used ' + move + ' and protected themself from ' + otherName + "'s " + otherMove + ' attack.'
                    : name + ' tried to use ' + move + ' but failed in protecting themself from ' + otherName + "'s " + otherMove + ' attack and they lost ' + me.points + ' points';
            }
            return me.ok
                ? name + ' used ' + move + ' and damaged ' + otherName + ' with ' + me.points + ' Points'
                : name + ' failed in using ' + move + ' on ' + otherName + ', and it backfired hence a total damage of ' + me.points + ' on them';
        }

        function embed(title, lines) {
            var box = document.createElement('div');
            box.className = 'embed';
            box.style.setProperty('--strip', '#2F3136');
            [title].concat(lines).forEach(function (text, i) {
                var line = document.createElement('p');
                line.className = i ? '' : 'embed-title';
                line.textContent = text;
                box.appendChild(line);
            });
            return box;
        }

        function block(move) {
            moveButtons.forEach(function (button) {
                button.setAttribute('aria-disabled', String(Number(button.dataset.move) === move));
            });
        }

        function endFight(title) {
            log.querySelector('[data-fight]').parentNode.appendChild(embed(title, []));
            fight = null;
            moves.hidden = true;
            chat.querySelector('[data-command="fight"]').focus({ preventScroll: true });
        }

        function run(command) {
            var template = chat.querySelector('template[data-reply="' + command + '"]');
            if (template) {
                log.replaceChildren(template.content.cloneNode(true));
            } else {
                warnings += 1;
                log.innerHTML = warnReply;
                Array.prototype.forEach.call(log.querySelectorAll('[data-warnings]'), function (count) {
                    count.textContent = warnings;
                });
            }
            log.scrollTop = 0;
            commands.forEach(function (button) {
                button.classList.toggle('is-current', button.dataset.command === command);
            });
            fight = command === 'fight' ? [69, 69] : null;
            moves.hidden = !fight;
            block(0);
        }

        commands.forEach(function (button) {
            button.disabled = false;
            button.addEventListener('click', function () {
                run(button.dataset.command);
            });
        });

        moves.addEventListener('click', function (event) {
            var button = event.target.closest('[data-move]');
            if (!button || !fight || button.getAttribute('aria-disabled') === 'true') {
                return;
            }
            var move = Number(button.dataset.move);
            if (move === 4) {
                endFight(you + ' was scared so they ended the war');
                return;
            }
            var sides = playRound(move, Math.ceil(Math.random() * 3), fight);
            var old = log.querySelector('[data-fight]');
            var next = embed('The fighters chose their move, Current battle condition :', [
                sentence(sides[0], sides[1], you, bot),
                sentence(sides[1], sides[0], bot, you),
                'Now ' + you + "'s health is " + Math.max(0, fight[0]) + ', ' + bot + "'s health is " + Math.max(0, fight[1])
            ]);
            next.dataset.fight = '';
            old.replaceWith(next);
            block(chance([0, 20, 10, 30][move]) ? move : 0);
            if (fight[1] < 1) {
                endFight(you + ' gloriously defeated ' + bot);
            } else if (fight[0] < 1) {
                endFight(bot + ' gloriously defeated ' + you);
            }
            log.scrollTop = log.scrollHeight;
        });
    }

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
