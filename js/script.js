document.addEventListener('DOMContentLoaded', function () {

    var path = window.location.pathname;
    var isIndex = path.endsWith('index.html') || path.endsWith('/') || path === '';
    var hashOnLoad = window.location.hash;
    var componentsToLoad = 0;
    var loadingIndicator = null;
    var keydownListenerAdded = false;

    document.addEventListener('contextmenu', function (e) {
        e.preventDefault();
    });

    document.addEventListener('dragstart', function (e) {
        if (e.target.tagName === 'IMG') e.preventDefault();
    });

    if (!document.getElementById('protection-style')) {
        var protStyle = document.createElement('style');
        protStyle.id = 'protection-style';
        protStyle.innerHTML = [
            '* {',
            '  -webkit-user-select: none;',
            '  -moz-user-select: none;',
            '  -ms-user-select: none;',
            '  user-select: none;',
            '}',
            'img {',
            '  pointer-events: none;',
            '  -webkit-user-drag: none;',
            '}'
        ].join('\n');
        document.head.appendChild(protStyle);
    }

    document.addEventListener('keydown', function (e) {
        var key = e.key;
        var ctrl = e.ctrlKey || e.metaKey;
        if (ctrl && (key === 's' || key === 'u' || key === 'a')) {
            e.preventDefault();
        }
        if (ctrl && e.shiftKey && (key === 'I' || key === 'i' || key === 'J' || key === 'j' || key === 'C' || key === 'c')) {
            e.preventDefault();
        }
        if (key === 'F12') {
            e.preventDefault();
        }
        if (key === 'PrintScreen') {
            e.preventDefault();
        }
    });

    function showLoading() {
        loadingIndicator = document.createElement('div');
        loadingIndicator.id = 'loading-indicator';
        loadingIndicator.style.cssText = [
            'position:fixed',
            'top:0',
            'left:0',
            'width:100%',
            'height:100%',
            'background:rgba(26,26,26,0.95)',
            'display:flex',
            'justify-content:center',
            'align-items:center',
            'z-index:10000',
            'color:white',
            'font-family:"Poppins",sans-serif',
            'transition:opacity 0.5s ease'
        ].join(';');
        loadingIndicator.innerHTML = [
            '<div style="text-align:center;">',
            '  <div style="font-size:1.2rem;margin-bottom:15px;">Memuat Konten...</div>',
            '  <div style="width:50px;height:4px;background:rgba(255,255,255,0.2);border-radius:2px;margin:0 auto;overflow:hidden;">',
            '    <div style="width:30%;height:100%;background:white;border-radius:2px;animation:loading-bar 1.5s infinite ease-in-out;"></div>',
            '  </div>',
            '</div>'
        ].join('');

        if (!document.getElementById('loading-bar-style')) {
            var style = document.createElement('style');
            style.id = 'loading-bar-style';
            style.innerHTML = '@keyframes loading-bar{0%{transform:translateX(-100%)}100%{transform:translateX(250%)}}';
            document.head.appendChild(style);
        }
        document.body.appendChild(loadingIndicator);
    }

    function hideLoading() {
        if (loadingIndicator) {
            loadingIndicator.style.opacity = '0';
            var el = loadingIndicator;
            setTimeout(function () {
                if (el && el.parentNode) el.parentNode.removeChild(el);
            }, 500);
            loadingIndicator = null;
        }
    }

    function checkIfAllLoaded() {
        componentsToLoad--;
        if (componentsToLoad <= 0) {
            afterAllFetched();
        }
    }

    function afterAllFetched() {
        var waitList = [];
        if (document.fonts && document.fonts.ready) {
            waitList.push(document.fonts.ready);
        }
        var stylePromises = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(function (link) {
            return new Promise(function (resolve) {
                if (link.sheet) { resolve(); return; }
                link.addEventListener('load',  resolve);
                link.addEventListener('error', resolve);
                setTimeout(resolve, 3000);
            });
        });
        waitList = waitList.concat(stylePromises);

        var imgPromises = Array.from(document.querySelectorAll('img')).map(function (img) {
            return new Promise(function (resolve) {
                if (img.complete) { resolve(); return; }
                img.addEventListener('load',  resolve);
                img.addEventListener('error', resolve);
                setTimeout(resolve, 5000);
            });
        });
        waitList = waitList.concat(imgPromises);

        Promise.all(waitList).then(function () {
            requestAnimationFrame(function () {
                requestAnimationFrame(function () {
                    hideLoading();

                    if (isIndex) {
                        initGallerySlider();
                    }

                    if (isIndex && hashOnLoad) {
                        setTimeout(function () {
                            scrollToHash(hashOnLoad, false);
                        }, 150);
                    }

                    window.dispatchEvent(new Event('resize'));
                    if (document.getElementById('anggotaSlider')) {
                        if (typeof DATA_ANGGOTA !== 'undefined') {
                            renderAnggota();
                            initAnggotaSlider();
                        } else {
                            var s = document.createElement('script');
                            s.src = 'js/anggota.js';
                            s.onload = function () {
                                renderAnggota();
                                initAnggotaSlider();
                            };
                            s.onerror = function () {
                                console.warn('Gagal memuat js/anggota.js');
                            };
                            document.head.appendChild(s);
                        }
                    }
                });
            });
        });
    }

    showLoading();
    componentsToLoad++;
    fetch('component/header.html')
        .then(function (r) {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.text();
        })
        .then(function (html) {
            document.getElementById('header-container').innerHTML = html;
            initHeader();
            if (isIndex) initScrollNav();
        })
        .catch(function (e) {
            console.warn('Gagal memuat header:', e);
            document.getElementById('header-container').innerHTML =
                '<header style="padding:15px;background:rgba(20,20,30,0.9);text-align:center;' +
                'position:fixed;width:100%;top:0;z-index:1000;backdrop-filter:blur(10px);">' +
                '<a href="index.html" style="color:white;font-size:1.5rem;text-decoration:none;">RaFive</a>' +
                '</header>';
            initHeader();
        })
        .finally(checkIfAllLoaded);

    componentsToLoad++;
    var footerEl = document.getElementById('footer-container');
    if (footerEl) {
        fetch('component/footer.html')
            .then(function (r) {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.text();
            })
            .then(function (html) { footerEl.innerHTML = html; })
            .catch(function (e) {
                console.warn('Gagal memuat footer:', e);
                footerEl.innerHTML =
                    '<footer style="padding:15px;background:rgba(10,10,14,0.75);text-align:center;color:white;margin-top:auto;">' +
                    '&copy; 2026 RaFive' +
                    '</footer>';
            })
            .finally(checkIfAllLoaded);
    } else {
        checkIfAllLoaded();
    }

    if (isIndex) {
        componentsToLoad++;
        injectSection('anggota.html', 'anggota', '.anggota-page');

        componentsToLoad++;
        injectSection('gallery.html', 'gallery', '.gallery-page');
    }

    function injectSection(url, sectionId, mainSelector, callback) {
        var section = document.getElementById(sectionId);
        if (!section) {
            console.warn('Section dengan ID #' + sectionId + ' tidak ditemukan.');
            checkIfAllLoaded();
            return;
        }

        fetch(url)
            .then(function (r) {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.text();
            })
            .then(function (html) {
                var doc = new DOMParser().parseFromString(html, 'text/html');
                var main = doc.querySelector(mainSelector);
                if (!main) throw new Error('Selector "' + mainSelector + '" tidak ditemukan di ' + url);

                main.querySelectorAll('script').forEach(function (s) { s.remove(); });

                main.querySelectorAll('#lightbox, .lightbox').forEach(function (el) { el.remove(); });

                main.style.paddingTop = '0';
                section.innerHTML = main.outerHTML;
                section.classList.add('ready');

                if (callback) callback();
            })
            .catch(function (e) {
                console.warn('Gagal load ' + url + ':', e);
                section.innerHTML =
                    '<div style="padding:40px;text-align:center;color:white;">' +
                    'Gagal memuat konten. Silakan refresh halaman.' +
                    '</div>';
                section.classList.add('ready');
            })
            .finally(checkIfAllLoaded);
    }

    function scrollToHash(hash, smooth) {
        var target = document.querySelector(hash);
        if (!target) return;
        var top = target.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top: Math.max(0, top), behavior: smooth === false ? 'instant' : 'smooth' });
    }

    function initHeader() {
        var header = document.getElementById('site-header');
        if (!header) return;

        var hamburgerBtn = document.getElementById('hamburger-btn');
        var mobileMenu = document.getElementById('mobile-menu');

        if (hamburgerBtn && mobileMenu) {
            hamburgerBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                var isOpen = mobileMenu.classList.toggle('open');
                hamburgerBtn.classList.toggle('open', isOpen);
                header.classList.toggle('menu-open', isOpen);
            });

            document.addEventListener('click', function (e) {
                if (header.contains(e.target)) return;
                mobileMenu.classList.remove('open');
                hamburgerBtn.classList.remove('open');
                header.classList.remove('menu-open');
            });
        }

        document.querySelectorAll('.nav-item, .mobile-nav-item').forEach(function (link) {
            link.addEventListener('click', function (e) {
                var href = this.getAttribute('href') || '';

                if (mobileMenu) mobileMenu.classList.remove('open');
                if (hamburgerBtn) hamburgerBtn.classList.remove('open');
                if (header) header.classList.remove('menu-open');

                if (isIndex) {
                    var hash = '';
                    if (href.startsWith('#')) {
                        hash = href;
                    } else if (href.includes('#')) {
                        hash = href.slice(href.indexOf('#'));
                    } else if (href === 'index.html' || href === './') {
                        e.preventDefault();
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                        history.pushState(null, '', '#beranda');
                        return;
                    }
                    if (hash) {
                        e.preventDefault();
                        scrollToHash(hash, true);
                        history.pushState(null, '', hash);
                    }
                }
            });
        });

        if (!isIndex) {
            var currentPage = path.split('/').pop().split('.')[0];
            document.querySelectorAll('.nav-item, .mobile-nav-item').forEach(function (link) {
                link.classList.remove('active');
                var href = link.getAttribute('href') || '';
                var hrefParts = href.split('#')[0].split('/');
                var linkPage = hrefParts[hrefParts.length - 1].split('.')[0];
                if (linkPage === currentPage) {
                    link.classList.add('active');
                }
            });
        }
    }

    function initScrollNav() {
        var ticking = false;
        function updateActiveNav() {
            var scrollY = window.scrollY + 130;
            var sections = document.querySelectorAll('section[id]');
            var currentId = 'beranda';
            sections.forEach(function (section) {
                if (scrollY >= section.offsetTop) {
                    currentId = section.getAttribute('id');
                }
            });

            document.querySelectorAll('.nav-item, .mobile-nav-item').forEach(function (link) {
                link.classList.remove('active');
                var href = link.getAttribute('href') || '';
                if (href === '#' + currentId || href === 'index.html#' + currentId) {
                    link.classList.add('active');
                }
            });

            ticking = false;
        }

        window.addEventListener('scroll', function () {
            if (!ticking) {
                requestAnimationFrame(updateActiveNav);
                ticking = true;
            }
        }, { passive: true });

        setTimeout(updateActiveNav, 150);
    }

    function renderAnggota() {
        var slider = document.getElementById('anggotaSlider');
        if (!slider) return;
        if (typeof DATA_ANGGOTA === 'undefined' || DATA_ANGGOTA.length === 0) {
            console.warn('DATA_ANGGOTA tidak ditemukan. Pastikan js/anggota.js sudah dimuat.');
            return;
        }
        slider.innerHTML = '';
        DATA_ANGGOTA.forEach(function(anggota) {
            var card = document.createElement('div');
            card.classList.add('anggota-card');
            card.dataset.nama        = anggota.nama;
            card.dataset.description = anggota.description || '';
            card.innerHTML = '<span class="card-nama">' + anggota.nama + '</span>';
            slider.appendChild(card);
        });
    }

    function initAnggotaSlider() {
        var slider     = document.getElementById('anggotaSlider');
        var indicators = document.getElementById('sliderIndicators');
        var prevBtn    = document.getElementById('prevBtn');
        var nextBtn    = document.getElementById('nextBtn');
        if (!slider || !prevBtn || !nextBtn || !indicators) return;

        var allCards    = Array.from(slider.querySelectorAll('.anggota-card'));
        var currentPage = 0;
        var pages       = [];
        var totalPages  = 0;

        function rebuildPages() {
            var isMobile   = window.innerWidth <= 599;
            var cardsPerPg = isMobile ? 14 : 20;
            slider.innerHTML = '';

            for (var i = 0; i < allCards.length; i += cardsPerPg) {
                var page = document.createElement('div');
                page.classList.add('slider-page');
                var chunk = allCards.slice(i, i + cardsPerPg);
                chunk.forEach(function(card) { page.appendChild(card); });
                slider.appendChild(page);
            }

            pages      = Array.from(slider.querySelectorAll('.slider-page'));
            totalPages = pages.length;

            allCards.forEach(function(card) {
                card.onclick = function() { openModal(card); };
            });
        }

        function fillPlaceholders() {
            pages.forEach(function(page) {
                page.querySelectorAll('.anggota-card-placeholder').forEach(function(p) { p.remove(); });

                var style  = getComputedStyle(page);
                var cols   = style.gridTemplateColumns.split(' ').length;
                var rows   = cols <= 2 ? 7 : 4;
                var total  = cols * rows;
                var filled = page.querySelectorAll('.anggota-card').length;
                var missing = total - filled;

                for (var i = 0; i < missing; i++) {
                    var ph = document.createElement('div');
                    ph.classList.add('anggota-card-placeholder');
                    page.appendChild(ph);
                }
            });
        }

        function buildDots() {
            indicators.innerHTML = '';
            for (var i = 0; i < totalPages; i++) {
                (function(idx) {
                    var dot = document.createElement('span');
                    dot.classList.add('dot');
                    if (idx === currentPage) dot.classList.add('active');
                    dot.addEventListener('click', function() { goTo(idx); });
                    indicators.appendChild(dot);
                })(i);
            }
        }

        function updateDots() {
            var dots = indicators.querySelectorAll('.dot');
            dots.forEach(function(d, i) {
                d.classList.toggle('active', i === currentPage);
            });
        }

        function goTo(page) {
            currentPage = Math.max(0, Math.min(page, totalPages - 1));
            slider.style.transform = 'translateX(-' + (currentPage * 100) + '%)';
            var isFirst = currentPage === 0;
            var isLast  = currentPage === totalPages - 1;
            prevBtn.disabled = isFirst;
            nextBtn.disabled = isLast;
            var prevM = document.getElementById('prevBtnMobile');
            var nextM = document.getElementById('nextBtnMobile');
            if (prevM) prevM.disabled = isFirst;
            if (nextM) nextM.disabled = isLast;
            updateDots();
        }

        prevBtn.addEventListener('click', function() { goTo(currentPage - 1); });
        nextBtn.addEventListener('click', function() { goTo(currentPage + 1); });

        var prevBtnMobile = document.getElementById('prevBtnMobile');
        var nextBtnMobile = document.getElementById('nextBtnMobile');
        if (prevBtnMobile) prevBtnMobile.addEventListener('click', function() { goTo(currentPage - 1); });
        if (nextBtnMobile) nextBtnMobile.addEventListener('click', function() { goTo(currentPage + 1); });

        var touchStartX = 0;
        slider.addEventListener('touchstart', function(e) {
            touchStartX = e.touches[0].clientX;
        }, { passive: true });
        slider.addEventListener('touchend', function(e) {
            var diff = touchStartX - e.changedTouches[0].clientX;
            if (Math.abs(diff) > 50) {
                diff > 0 ? goTo(currentPage + 1) : goTo(currentPage - 1);
            }
        }, { passive: true });

        if (!document.getElementById('modalOverlay')) {
            var modalHTML = [
                '<div class="modal-overlay" id="modalOverlay">',
                '  <div class="modal-card">',
                '    <button class="modal-close" id="modalClose" aria-label="Tutup">&times;</button>',
                '    <div class="modal-avatar" id="modalAvatar"></div>',
                '    <h2 class="modal-nama" id="modalNama"></h2>',
                '    <hr class="modal-divider">',
                '    <p class="modal-desc" id="modalDesc"></p>',
                '  </div>',
                '</div>'
            ].join('');
            document.body.insertAdjacentHTML('beforeend', modalHTML);
        }

        var overlay     = document.getElementById('modalOverlay');
        var modalClose  = document.getElementById('modalClose');
        var modalNama   = document.getElementById('modalNama');
        var modalDesc   = document.getElementById('modalDesc');
        var modalAvatar = document.getElementById('modalAvatar');
        if (!overlay) return;

        function getInitials(nama) {
            return nama.split(' ').map(function(w) { return w[0]; }).join('').toUpperCase().slice(0, 2);
        }

        function openModal(card) {
            modalNama.textContent   = card.dataset.nama        || '';
            modalDesc.textContent   = card.dataset.description || '';
            modalAvatar.textContent = getInitials(card.dataset.nama || '?');
            overlay.classList.add('active');
            document.body.style.overflow = 'hidden';
        }

        function closeModal() {
            overlay.classList.remove('active');
            document.body.style.overflow = '';
        }

        modalClose.addEventListener('click', closeModal);
        overlay.addEventListener('click', function(e) {
            if (e.target === overlay) closeModal();
        });
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape' && overlay.classList.contains('active')) closeModal();
        });

        rebuildPages();
        fillPlaceholders();
        buildDots();
        goTo(0);

        var lastIsMobile = window.innerWidth <= 599;
        window.addEventListener('resize', function() {
            var nowMobile = window.innerWidth <= 599;
            if (nowMobile !== lastIsMobile) {
                lastIsMobile = nowMobile;
                currentPage  = 0;
                rebuildPages();
            }
            fillPlaceholders();
            buildDots();
            goTo(currentPage);
        });
    }

    function initGallerySlider() {
        runGallerySlider();
    }

    function runGallerySlider() {
        var GALLERY_IMAGES = [];
        var galleryPageEl  = document.querySelector('#gallery .gallery-page');
        if (!galleryPageEl) return;
        if (galleryPageEl.dataset.images) {
            try { GALLERY_IMAGES = JSON.parse(galleryPageEl.dataset.images); } catch (e) {}
        }
        if (!GALLERY_IMAGES.length && window.GALLERY_IMAGES) {
            GALLERY_IMAGES = window.GALLERY_IMAGES;
        }
        if (!GALLERY_IMAGES.length) {
            console.warn('GALLERY_IMAGES kosong.');
            return;
        }

        galleryPageEl.innerHTML = [
            '<div class="page-header"><h1>Gallery Kelas</h1></div>',
            '<div class="gallery-box" id="galleryBox">',
            '  <div class="gallery-masonry" id="galleryMasonry"></div>',
            '</div>'
        ].join('');

        var masonry = document.getElementById('galleryMasonry');

        GALLERY_IMAGES.forEach(function (imgData, idx) {
            var item = document.createElement('div');
            item.className     = 'gallery-item';
            item.dataset.index = idx;
            item.setAttribute('tabindex', '0');
            item.setAttribute('role', 'button');
            item.innerHTML = '<div class="img-spinner-wrap"><div class="img-spinner"><div class="ring"></div><div class="ring"></div><div class="ring"></div></div></div>';

            var imgEl     = document.createElement('img');
            imgEl.src     = imgData.src;
            imgEl.alt     = imgData.alt || '';
            imgEl.loading = 'lazy';
            item.appendChild(imgEl);

            var spinner = item.querySelector('.img-spinner-wrap');
            function hideSpinner() { if (spinner) spinner.classList.add('hidden'); }
            if (imgEl.complete && imgEl.naturalWidth > 0) { hideSpinner(); }
            else { imgEl.addEventListener('load', hideSpinner); imgEl.addEventListener('error', hideSpinner); }

            masonry.appendChild(item);
        });
        var oldLb = document.getElementById('lightbox');
        if (oldLb) oldLb.remove();

        document.body.insertAdjacentHTML('beforeend', [
            '<div class="lightbox" id="lightbox">',
            '  <button class="lightbox-close" id="lightbox-close">✕</button>',
            '  <button class="lightbox-prev"  id="lightbox-prev">‹</button>',
            '  <div class="lightbox-spinner-wrap" id="lightbox-spinner">',
            '    <div class="lightbox-spinner"><div class="ring"></div><div class="ring"></div><div class="ring"></div></div>',
            '  </div>',
            '  <img class="lightbox-img" id="lightbox-img" src="" alt="">',
            '  <button class="lightbox-next"  id="lightbox-next">›</button>',
            '  <div class="lightbox-counter"  id="lightbox-counter"></div>',
            '</div>'
        ].join(''));

        var lightbox  = document.getElementById('lightbox');
        var lbImg     = document.getElementById('lightbox-img');
        var lbClose   = document.getElementById('lightbox-close');
        var lbPrev    = document.getElementById('lightbox-prev');
        var lbNext    = document.getElementById('lightbox-next');
        var lbCount   = document.getElementById('lightbox-counter');
        var lbSpinner = document.getElementById('lightbox-spinner');
        var lbCur     = 0;

        lbImg.style.transition = 'opacity 0.3s ease';
        function showSp() { if (lbSpinner) lbSpinner.classList.remove('hidden'); lbImg.style.opacity = '0'; }
        function hideSp() { if (lbSpinner) lbSpinner.classList.add('hidden');    lbImg.style.opacity = '1'; }
        lbImg.addEventListener('load',  hideSp);
        lbImg.addEventListener('error', hideSp);

        function openLb(idx) {
            lbCur = idx; showSp();
            lbImg.src = GALLERY_IMAGES[lbCur].src; lbImg.alt = GALLERY_IMAGES[lbCur].alt || '';
            lbCount.textContent = (lbCur + 1) + ' / ' + GALLERY_IMAGES.length;
            lightbox.classList.add('open'); document.body.style.overflow = 'hidden';
        }
        function closeLb() {
            lightbox.classList.remove('open'); document.body.style.overflow = '';
            setTimeout(function () { lbImg.src = ''; }, 350);
        }
        function lbGo(dir) {
            lbCur = (lbCur + dir + GALLERY_IMAGES.length) % GALLERY_IMAGES.length;
            showSp(); lbImg.src = GALLERY_IMAGES[lbCur].src; lbImg.alt = GALLERY_IMAGES[lbCur].alt || '';
            lbCount.textContent = (lbCur + 1) + ' / ' + GALLERY_IMAGES.length;
        }

        masonry.addEventListener('click', function (e) {
            var item = e.target.closest('.gallery-item');
            if (item) openLb(parseInt(item.dataset.index));
        });
        masonry.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
                var item = e.target.closest('.gallery-item');
                if (item) { e.preventDefault(); openLb(parseInt(item.dataset.index)); }
            }
        });

        lbClose.addEventListener('click', closeLb);
        lbPrev.addEventListener('click',  function () { lbGo(-1); });
        lbNext.addEventListener('click',  function () { lbGo(+1); });
        lightbox.addEventListener('click', function (e) { if (e.target === lightbox) closeLb(); });

        var lbTx = 0;
        lightbox.addEventListener('touchstart', function (e) { lbTx = e.changedTouches[0].clientX; }, { passive: true });
        lightbox.addEventListener('touchend',   function (e) { var dx = e.changedTouches[0].clientX - lbTx; if (Math.abs(dx) > 50) lbGo(dx < 0 ? 1 : -1); }, { passive: true });

        if (!keydownListenerAdded) {
            document.addEventListener('keydown', function (e) {
                if (!lightbox || !lightbox.classList.contains('open')) return;
                if (e.key === 'ArrowLeft')  lbGo(-1);
                if (e.key === 'ArrowRight') lbGo(+1);
                if (e.key === 'Escape')     closeLb();
            });
            keydownListenerAdded = true;
        }
    }
});