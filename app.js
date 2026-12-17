/* =========================================================
   ALDO COPPOLA — MOTION, AUTOPLAY ENGINE & GALLERIES
========================================================= */
(function () {
  'use strict';

  // 1. Preloader Curtain
  window.addEventListener('load', function () {
    setTimeout(function () {
      var pre = document.getElementById('preloader');
      if (pre) pre.classList.add('is-done');
    }, 550);
  });
  setTimeout(function () {
    var pre = document.getElementById('preloader');
    if (pre) pre.classList.add('is-done');
  }, 1800);

  // 2. Scroll Progress Bar
  var progressBar = document.getElementById('scrollProgress');

  function onScroll() {
    var docH = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
    if (progressBar) progressBar.style.width = pct.toFixed(2) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 3. Parallax Elements
  var parallaxEls = document.querySelectorAll('[data-parallax]');
  function updateParallax() {
    var sy = window.scrollY;
    parallaxEls.forEach(function (el) {
      var factor = parseFloat(el.getAttribute('data-parallax') || '0');
      el.style.transform = 'translate3d(0, ' + (sy * factor).toFixed(1) + 'px, 0)';
    });
  }
  window.addEventListener('scroll', updateParallax, { passive: true });

  // 4. Reveal on Scroll
  var revealEls = document.querySelectorAll('.reveal-up');
  var revealObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  revealEls.forEach(function (el) { revealObs.observe(el); });

  // 5. Viewport Autoplay Video Engine (lazy preload to prevent connection congestion)
  var autoVideos = document.querySelectorAll('.js-autovideo');
  autoVideos.forEach(function (vid) {
    if (!vid.closest('.hero')) {
      vid.preload = 'none';
    }
  });
  var videoObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var vid = entry.target;
      if (entry.isIntersecting) {
        if (vid.preload === 'none') vid.preload = 'metadata';
        vid.play().catch(function () {});
      } else {
        if (!vid.paused) vid.pause();
      }
    });
  }, { threshold: 0.22 });

  autoVideos.forEach(function (vid) {
    videoObs.observe(vid);
  });

  var awardVideo = document.querySelector('.js-award-video');
  if (awardVideo) {
    awardVideo.addEventListener('playing', function () {
      awardVideo.classList.add('is-playing');
    });
    ['pause', 'waiting', 'error'].forEach(function (event) {
      awardVideo.addEventListener(event, function () {
        awardVideo.classList.remove('is-playing');
      });
    });
  }

  // Inline sound toggles share a stable label and follow the video's mute state.
  document.querySelectorAll('.js-sound-toggle').forEach(function (button) {
    var card = button.closest('.cinema-card, .reel-card, .milan-video-box, .pr-award-card__media');
    var video = card && card.querySelector('video');
    if (!video) return;

    function updatePressedState() {
      button.setAttribute('aria-pressed', String(!video.muted));
    }

    video.addEventListener('volumechange', updatePressedState);
    updatePressedState();

    button.addEventListener('click', function (event) {
      event.stopPropagation();
      var enableSound = video.muted;
      autoVideos.forEach(function (otherVideo) {
        if (otherVideo !== video) otherVideo.muted = true;
      });
      video.muted = !enableSound;
      if (enableSound) video.play().catch(function () {});
    });
  });

  // 6. Horizontal Galleries (Drag, Buttons, Progress Bar, Counter)
  function updateGalleryUI(rail) {
    var id = rail.id;
    var maxScroll = Math.max(1, rail.scrollWidth - rail.clientWidth);
    var ratio = Math.min(1, Math.max(0, rail.scrollLeft / maxScroll));
    var prog = document.querySelector('[data-progress-for="' + id + '"]');
    if (prog) {
      var minW = Math.max(15, (rail.clientWidth / Math.max(rail.scrollWidth, 1)) * 100);
      prog.style.width = (minW + ratio * (100 - minW)).toFixed(1) + '%';
    }
    var counter = document.querySelector('[data-counter-for="' + id + '"]');
    if (counter) {
      var visibleItems = Array.from(rail.children).filter(function (item) { return !item.hidden; });
      var total = visibleItems.length || 1;
      var currentIdx = 1;
      var railLeft = rail.getBoundingClientRect().left;
      for (var i = 0; i < visibleItems.length; i++) {
        if (visibleItems[i].getBoundingClientRect().left <= railLeft + 48) {
          currentIdx = i + 1;
        }
      }
      counter.textContent = String(currentIdx).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
    }
  }

  document.querySelectorAll('[data-gallery]').forEach(function (rail) {
    updateGalleryUI(rail);
    rail.addEventListener('scroll', function () { updateGalleryUI(rail); }, { passive: true });
    rail.addEventListener('scrollend', function () { updateGalleryUI(rail); }, { passive: true });

    // Drag to scroll
    var isDown = false;
    var startX = 0;
    var startScroll = 0;
    var moved = false;

    rail.addEventListener('mousedown', function (e) {
      if (e.target.closest('button:not(.work-card__open)')) return;
      isDown = true;
      moved = false;
      startX = e.pageX;
      startScroll = rail.scrollLeft;
      rail.classList.add('is-dragging');
    });

    window.addEventListener('mousemove', function (e) {
      if (!isDown) return;
      var dx = e.pageX - startX;
      if (Math.abs(dx) > 5) moved = true;
      rail.scrollLeft = startScroll - dx * 1.25;
    });

    window.addEventListener('mouseup', function () {
      if (!isDown) return;
      isDown = false;
      rail.classList.remove('is-dragging');
      if (moved) {
        rail.dataset.suppressClick = '1';
        setTimeout(function () { delete rail.dataset.suppressClick; }, 60);
      }
    });
  });

  document.querySelectorAll('[data-next], [data-prev]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-next') || btn.getAttribute('data-prev');
      var dir = btn.hasAttribute('data-next') ? 1 : -1;
      var rail = document.getElementById(id);
      if (!rail) return;
      var step = rail.classList.contains('salon-card__photos')
        ? rail.clientWidth
        : Math.max(300, Math.round(rail.clientWidth * 0.72));
      rail.scrollBy({ left: dir * step, behavior: 'smooth' });
    });
  });

  // Start loading portfolio thumbnails before they enter the horizontal viewport.
  var worksRail = document.getElementById('worksGallery');
  if (worksRail) {
    var workImageObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.loading = 'eager';
        workImageObserver.unobserve(entry.target);
      });
    }, { root: worksRail, rootMargin: '0px 100%' });
    worksRail.querySelectorAll('img[loading="lazy"]').forEach(function (img) {
      workImageObserver.observe(img);
    });
  }

  // 7. Cinema & Photo Lightbox Modal
  var modal = document.getElementById('cinemaModal');
  var modalStage = document.getElementById('cinemaStage');
  var modalTitle = document.getElementById('cinemaTitle');
  var modalSub = document.getElementById('cinemaSub');
  var closeBtn = document.getElementById('cinemaClose');
  var modalSound = document.getElementById('cinemaSound');

  modalSound.addEventListener('click', function () {
    var video = modalStage.querySelector('video');
    if (!video) return;
    var enableSound = video.muted || video.volume === 0;
    if (enableSound && video.volume === 0) video.volume = 1;
    video.muted = !enableSound;
  });
  var backdrop = document.getElementById('cinemaBackdrop');
  var cinemaOpener;

  function openCinema(type, src, title, sub, opener, poster) {
    if (!modal || !modalStage) return;
    cinemaOpener = opener;
    // Keep background videos muted while the modal plays.
    autoVideos.forEach(function (video) { video.muted = true; });
    modalStage.innerHTML = '';
    modalSound.hidden = type !== 'video';
    if (type === 'video') {
      var v = document.createElement('video');
      v.src = src;
      v.controls = true;
      v.autoplay = true;
      v.playsInline = true;
      v.tabIndex = 0;
      function updateModalSound() {
        modalSound.setAttribute('aria-pressed', String(!v.muted && v.volume > 0));
      }
      v.addEventListener('volumechange', updateModalSound);
      updateModalSound();
      if (poster) v.poster = poster;
      modalStage.appendChild(v);
    } else {
      var img = document.createElement('img');
      img.src = src;
      img.alt = sub || title || '';
      modalStage.appendChild(img);
    }
    if (modalTitle) modalTitle.textContent = title || '';
    if (modalSub) modalSub.textContent = sub || '';
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closeCinema() {
    if (!modal || !modalStage || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    modalStage.innerHTML = '';
    document.body.style.overflow = '';
    if (cinemaOpener) cinemaOpener.focus({ preventScroll: true });
    cinemaOpener = null;
  }

  document.querySelectorAll('.js-open-cinema').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      openCinema(
        'video',
        btn.getAttribute('data-src'),
        btn.getAttribute('data-title'),
        btn.getAttribute('data-sub'),
        btn,
        btn.getAttribute('data-poster')
      );
    });
  });

  document.querySelectorAll('.js-lightbox-img').forEach(function (el) {
    function showImage() {
      var rail = el.closest('[data-gallery]');
      if (rail && rail.dataset.suppressClick) return;
      var src = el.getAttribute('data-src') || (el.querySelector('img') && el.querySelector('img').src);
      var cap = el.getAttribute('data-caption') || '';
      openCinema('img', src, 'Aldo Coppola', cap, el);
    }

    el.addEventListener('click', showImage);
    if (el.getAttribute('role') === 'button') {
      el.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          showImage();
        }
      });
    }
  });

  if (closeBtn) closeBtn.addEventListener('click', closeCinema);
  if (backdrop) backdrop.addEventListener('click', closeCinema);
  window.addEventListener('keydown', function (e) {
    if (!modal || !modal.classList.contains('is-open')) return;
    if (e.key === 'Escape') {
      closeCinema();
    } else if (e.key === 'Tab') {
      var focusable = modal.querySelectorAll('button:not([hidden]), video[controls]');
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      var edge = e.shiftKey ? first : last;
      if (document.activeElement === edge || !modal.contains(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus({ preventScroll: true });
      }
    }
  });

  // Filter the centers without autoplaying their tours.
  var salonTabs = document.querySelectorAll('.salon-tab');
  var salonCards = document.querySelectorAll('[data-salon-tag]');
  salonTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var key = tab.getAttribute('data-salon');
      salonTabs.forEach(function (otherTab) {
        otherTab.classList.toggle('is-active', otherTab === tab);
        otherTab.setAttribute('aria-pressed', String(otherTab === tab));
      });
      salonCards.forEach(function (card) {
        card.hidden = key !== 'all' && card.getAttribute('data-salon-tag') !== key;
        if (!card.hidden) updateGalleryUI(card.querySelector('[data-gallery]'));
      });
    });
  });

  // Update the income estimate whenever either slider changes.
  var workdaysRange = document.getElementById('workdaysRange');
  var dailyPayRange = document.getElementById('dailyPayRange');
  var workdaysValue = document.getElementById('workdaysValue');
  var dailyPayValue = document.getElementById('dailyPayValue');
  var monthlyIncome = document.getElementById('monthlyIncome');
  var rubles = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 0
  });

  function updateIncome() {
    var workdays = workdaysRange.valueAsNumber;
    var dailyPay = dailyPayRange.valueAsNumber;
    workdaysValue.textContent = workdays;
    dailyPayValue.textContent = rubles.format(dailyPay);
    dailyPayRange.setAttribute('aria-valuetext', dailyPayValue.textContent);
    monthlyIncome.value = rubles.format(workdays * dailyPay);
  }

  workdaysRange.addEventListener('input', updateIncome);
  dailyPayRange.addEventListener('input', updateIncome);
  updateIncome();
  window.addEventListener('pageshow', updateIncome);

  // Prepare an email draft locally so the applicant controls sending.
  var applyForm = document.getElementById('applyForm');
  applyForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var values = new FormData(applyForm);
    var body = [
      ['Имя', 'name'],
      ['Телефон или Telegram', 'contact'],
      ['Интересующая роль', 'role'],
      ['Желаемый центр красоты', 'salon']
    ].filter(function (field) {
      return values.get(field[1]).trim();
    }).map(function (field) {
      return field[0] + ': ' + values.get(field[1]).trim();
    }).join('\r\n');

    window.location.href = applyForm.getAttribute('action')
      + '?subject=' + encodeURIComponent('Отклик на вакансию Aldo Coppola')
      + '&body=' + encodeURIComponent(body);
  });

  // Mobile navigation
  var navbar = document.getElementById('navbar');
  var burgerBtn = document.getElementById('burgerBtn');

  function setMenuOpen(open) {
    navbar.classList.toggle('is-open', open);
    burgerBtn.setAttribute('aria-expanded', String(open));
    burgerBtn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }

  burgerBtn.addEventListener('click', function () {
    setMenuOpen(burgerBtn.getAttribute('aria-expanded') === 'false');
  });

  navbar.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () { setMenuOpen(false); });
  });

  navbar.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && burgerBtn.getAttribute('aria-expanded') === 'true') {
      setMenuOpen(false);
      burgerBtn.focus();
    }
  });

  // 13. Custom Editorial Cursor
  var cursor = document.getElementById('customCursor');
  var cursorLabel = document.getElementById('cursorLabel');
  if (cursor && window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('mousemove', function (e) {
      cursor.style.left = e.clientX + 'px';
      cursor.style.top = e.clientY + 'px';
      cursor.classList.add('is-visible');
      var target = e.target.closest('[data-cursor]');
      if (target) {
        cursor.classList.add('is-badge');
        cursorLabel.textContent = target.getAttribute('data-cursor');
      } else {
        cursor.classList.remove('is-badge');
        cursorLabel.textContent = '';
      }
    });
    document.addEventListener('mouseleave', function () {
      cursor.classList.remove('is-visible');
    });
  }
})();
