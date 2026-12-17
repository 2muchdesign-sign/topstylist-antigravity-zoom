/* =========================================================
   ALDO COPPOLA — MOTION, AUTOPLAY ENGINE & GALLERIES
========================================================= */
(function () {
  'use strict';

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var parallaxMotion = window.matchMedia('(min-width: 760px) and (prefers-reduced-motion: no-preference)');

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
    if (!parallaxMotion.matches) return;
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
  var heroVideo = document.querySelector('.hero__video');
  var heroPlay = document.querySelector('.hero__play');
  heroPlay.hidden = !reducedMotion.matches;
  heroVideo.addEventListener('playing', function () { heroPlay.hidden = true; });
  heroPlay.addEventListener('click', function () {
    heroVideo.play().catch(function () {});
  });

  var autoVideos = document.querySelectorAll('.js-autovideo');
  autoVideos.forEach(function (vid) {
    if (reducedMotion.matches) {
      vid.autoplay = false;
      vid.pause();
    }
    if (!vid.closest('.hero')) {
      vid.preload = 'none';
    }
  });
  var videoObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var vid = entry.target;
      if (entry.isIntersecting && !reducedMotion.matches) {
        if (vid.preload === 'none') vid.preload = 'metadata';
        vid.play().catch(function (error) {
          if (vid === heroVideo && error.name === 'NotAllowedError') heroPlay.hidden = false;
        });
      } else if (!vid.paused) {
        vid.pause();
      }
    });
  }, { threshold: 0.22 });

  autoVideos.forEach(function (vid) { videoObs.observe(vid); });

  var motionPreviews = document.querySelectorAll('[data-motion-preview]');
  var visiblePreviews = new Set();
  var previewsUsingImages = new WeakSet();

  function syncMotionPreview(video) {
    var image = video.parentElement.querySelector('.motion-preview__fallback');
    var visible = visiblePreviews.has(video) && !document.hidden && !reducedMotion.matches;
    if (visible && !previewsUsingImages.has(video)) {
      video.play().catch(function (error) {
        if (error.name === 'NotAllowedError' || error.name === 'NotSupportedError') {
          previewsUsingImages.add(video);
          syncMotionPreview(video);
        }
      });
      return;
    }

    if (!video.paused) video.pause();
    if (visible && !image.hasAttribute('src')) image.src = image.dataset.src;
    image.hidden = !visible || !image.naturalWidth;
  }

  var motionPreviewViewport = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) visiblePreviews.add(entry.target);
      else visiblePreviews.delete(entry.target);
      syncMotionPreview(entry.target);
    });
  }, { threshold: 0.15 });

  var motionPreviewPreload = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting || reducedMotion.matches) return;
      entry.target.preload = 'auto';
      motionPreviewPreload.unobserve(entry.target);
    });
  }, { rootMargin: '260px 0px' });

  motionPreviews.forEach(function (video) {
    video.parentElement.querySelector('.motion-preview__fallback').addEventListener('load', function () {
      syncMotionPreview(video);
    });
    video.addEventListener('error', function () {
      previewsUsingImages.add(video);
      syncMotionPreview(video);
    });
    motionPreviewPreload.observe(video);
    motionPreviewViewport.observe(video);
  });

  function refreshMotionPreviews() {
    visiblePreviews.forEach(syncMotionPreview);
  }

  document.addEventListener('visibilitychange', refreshMotionPreviews);
  window.addEventListener('pageshow', refreshMotionPreviews);
  reducedMotion.addEventListener('change', refreshMotionPreviews);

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

  var highlightRail = document.getElementById('highlightGallery');
  var highlightControls = document.querySelector('.highlight-strip__controls');
  function syncHighlightControls() {
    highlightControls.hidden = highlightRail.scrollWidth <= highlightRail.clientWidth + 1;
    updateGalleryUI(highlightRail);
  }
  syncHighlightControls();
  new ResizeObserver(syncHighlightControls).observe(highlightRail);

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
      if (e.target.closest('button:not(.work-card__open, .media-card--video, .reel-card--preview)')) return;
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
  var modalCaption = modalTitle.parentElement;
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
    modalCaption.hidden = type === 'img' && worksRail && worksRail.contains(opener);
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
      var thumbnail = opener.querySelector('img');
      img.alt = sub || (thumbnail && thumbnail.alt) || title || '';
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
      var rail = btn.closest('[data-gallery]');
      if (e.detail !== 0 && rail && rail.dataset.suppressClick) return;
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

  // The photo rail can be measured once its center is expanded.
  document.querySelectorAll('#salonsGallery details').forEach(function (center) {
    center.addEventListener('toggle', function () {
      if (center.open) updateGalleryUI(center.querySelector('[data-gallery]'));
    });
  });

  // One campaign page on phones, facing pages on wider screens.
  var book = document.getElementById('pressGallery');
  var bookStage = document.getElementById('campaignPages');
  var bookPages = Array.from(bookStage.children);
  var bookControls = book.querySelector('.campaign-book__controls');
  var bookCounter = book.querySelector('[data-book-counter]');
  var autoplayButton = book.querySelector('[data-book-autoplay]');
  var twoPages = window.matchMedia('(min-width: 760px)');
  var hovering = window.matchMedia('(hover: hover)');
  var bookIndex = 0;
  var bookInView = false;
  var autoplay = !reducedMotion.matches;
  var bookGesture;
  var suppressBookClick = false;
  var bookTimer;

  function showBookPages(nextIndex, animate) {
    var pageCount = twoPages.matches ? 2 : 1;
    bookIndex = (nextIndex + bookPages.length) % bookPages.length;
    bookPages.forEach(function (page, index) {
      var distance = (index - bookIndex + bookPages.length) % bookPages.length;
      page.hidden = distance >= pageCount;
      page.classList.remove('is-turning');
      if (distance <= pageCount) page.querySelector('img').loading = 'eager';
    });
    if (animate && !reducedMotion.matches) {
      var turningPage = bookPages[bookIndex];
      void turningPage.offsetWidth;
      turningPage.classList.add('is-turning');
    }
    var endIndex = Math.min(bookIndex + pageCount, bookPages.length);
    bookCounter.textContent = String(bookIndex + 1).padStart(2, '0')
      + (endIndex > bookIndex + 1 ? '–' + String(endIndex).padStart(2, '0') : '')
      + ' / ' + String(bookPages.length).padStart(2, '0');
  }

  function turnBook(direction) {
    var step = twoPages.matches ? 2 : 1;
    var target = bookIndex + direction * step;
    if (target >= bookPages.length) target = 0;
    if (target < 0) target = Math.floor((bookPages.length - 1) / step) * step;
    showBookPages(target, true);
  }

  function syncAutoplay() {
    autoplayButton.setAttribute('aria-pressed', String(autoplay));
    autoplayButton.disabled = reducedMotion.matches;
    window.clearInterval(bookTimer);
    if (!autoplay || !bookInView || document.hidden) return;
    bookTimer = window.setInterval(function () {
      if (modal.classList.contains('is-open')
        || bookStage.contains(document.activeElement)
        || (hovering.matches && book.matches(':hover'))) return;
      turnBook(1);
    }, 4200);
  }

  book.querySelector('[data-book-prev]').addEventListener('click', function () {
    turnBook(-1);
    syncAutoplay();
  });
  book.querySelector('[data-book-next]').addEventListener('click', function () {
    turnBook(1);
    syncAutoplay();
  });
  autoplayButton.addEventListener('click', function () {
    autoplay = !autoplay;
    syncAutoplay();
  });
  bookStage.addEventListener('pointerdown', function (event) {
    if (event.pointerType === 'touch' && event.isPrimary) {
      bookGesture = { x: event.clientX, y: event.clientY };
      suppressBookClick = false;
    }
  });
  bookStage.addEventListener('pointercancel', function () {
    bookGesture = undefined;
  });
  bookStage.addEventListener('pointerup', function (event) {
    if (!bookGesture) return;
    var dx = event.clientX - bookGesture.x;
    var dy = event.clientY - bookGesture.y;
    bookGesture = undefined;
    if (Math.abs(dx) < 36 || Math.abs(dx) <= Math.abs(dy) * 1.4) return;
    suppressBookClick = true;
    turnBook(dx < 0 ? 1 : -1);
    syncAutoplay();
  });
  bookStage.addEventListener('click', function (event) {
    if (!suppressBookClick || event.detail === 0) return;
    suppressBookClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  twoPages.addEventListener('change', function () {
    showBookPages(twoPages.matches ? bookIndex - bookIndex % 2 : bookIndex, false);
  });
  reducedMotion.addEventListener('change', function () {
    autoplay = !reducedMotion.matches;
    syncAutoplay();
  });
  document.addEventListener('visibilitychange', syncAutoplay);
  new IntersectionObserver(function (entries) {
    bookInView = entries[0].isIntersecting;
    syncAutoplay();
  }, { threshold: 0.3 }).observe(bookStage);
  book.classList.add('is-enhanced');
  bookControls.hidden = false;
  showBookPages(0, false);
  syncAutoplay();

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

  // Submit about the candidate directly to the configured HR endpoint.
  var applyForm = document.getElementById('applyForm');
  var applyButton = applyForm.querySelector('button[type="submit"]');
  var applyStatus = document.getElementById('applyStatus');
  var applyEndpoint = applyForm.dataset.endpoint;

  function showApplyStatus(message) {
    applyStatus.textContent = message;
    applyStatus.hidden = false;
  }

  if (!applyEndpoint) {
    showApplyStatus('Онлайн-отправка пока недоступна.');
  } else {
    applyButton.disabled = false;
  }

  applyForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (!applyEndpoint || applyButton.disabled) return;
    applyButton.disabled = true;
    applyForm.setAttribute('aria-busy', 'true');
    showApplyStatus('Отправляем отклик…');
    var controller = new AbortController();
    var timeout = window.setTimeout(function () { controller.abort(); }, 12000);

    try {
      var response = await fetch(applyEndpoint, {
        method: 'POST',
        body: new FormData(applyForm),
        headers: { Accept: 'application/json' },
        signal: controller.signal
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      if (response.status !== 204) {
        var result = await response.json();
        if (result.ok !== true && result.success !== true && result.success !== 'true') {
          throw new Error('Delivery unconfirmed');
        }
      }
      applyForm.reset();
      showApplyStatus('Отклик отправлен.');
    } catch (error) {
      showApplyStatus('Не удалось отправить отклик. Проверьте соединение и попробуйте ещё раз.');
    } finally {
      window.clearTimeout(timeout);
      applyButton.disabled = false;
      applyForm.removeAttribute('aria-busy');
    }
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
