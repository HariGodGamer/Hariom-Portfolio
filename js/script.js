/* ==========================================================================
   CYBERPUNK & GLASSMORPHIC INTERACTIVE ENGINE - COMMON BASE
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Initialize dynamic component states
  loadSocialLinks();

  // --- 1. Custom Cursor & Interactive Flashlight Halo ---
  const cursorDot = document.getElementById('cursor-dot');
  const cursorRing = document.getElementById('cursor-ring');

  let mouseX = 0;
  let mouseY = 0;
  let ringX = 0;
  let ringY = 0;
  let isMoving = false;

  // Smoothly track mouse coordinates and update UI elements
  document.addEventListener('mousemove', (event) => {
    mouseX = event.clientX;
    mouseY = event.clientY;

    // Update CSS variables on document element for flashlight halo overlay
    document.documentElement.style.setProperty('--mouse-x', `${mouseX}px`);
    document.documentElement.style.setProperty('--mouse-y', `${mouseY}px`);

    if (!isMoving) {
      if (cursorDot) cursorDot.style.display = 'block';
      if (cursorRing) cursorRing.style.display = 'block';
      isMoving = true;
    }

    // Instantly place cursor dot at coordinates
    if (cursorDot) {
      cursorDot.style.left = `${mouseX}px`;
      cursorDot.style.top = `${mouseY}px`;
    }
  });

  // Animate the custom cursor ring with a smooth follow lag (lerp interpolation)
  function animateCursorRing() {
    const lagAmount = 0.15; // smooth lag factor
    ringX += (mouseX - ringX) * lagAmount;
    ringY += (mouseY - ringY) * lagAmount;

    if (cursorRing) {
      cursorRing.style.left = `${ringX}px`;
      cursorRing.style.top = `${ringY}px`;
    }

    requestAnimationFrame(animateCursorRing);
  }

  animateCursorRing();

  // Hide custom cursor when mouse leaves the document boundaries
  document.addEventListener('mouseleave', () => {
    if (cursorDot) cursorDot.style.opacity = '0';
    if (cursorRing) cursorRing.style.opacity = '0';
  });

  document.addEventListener('mouseenter', () => {
    if (cursorDot) cursorDot.style.opacity = '1';
    if (cursorRing) cursorRing.style.opacity = '1';
  });

  // --- 2. Custom Cursor Hover Expansion Physics ---
  const hoverables = document.querySelectorAll(
    'a, button, input, textarea, .cyber-pill-btn, .sidebar-social-item, .btn-neon-primary, .btn-neon-secondary, .btn-card-link, .scroll-to-summit-btn, .timeline-checkpoint-node, .select-trigger, .select-options-list li, .payload-upload-zone, .progress-dot, .btn-timeline-back, .nav-control-btn'
  );

  hoverables.forEach(element => {
    element.addEventListener('mouseenter', () => {
      if (cursorDot) {
        cursorDot.style.transform = 'translate(-50%, -50%) scale(2.5)';
        cursorDot.style.backgroundColor = 'var(--accent-red)';
      }
      if (cursorRing) {
        cursorRing.style.transform = 'translate(-50%, -50%) scale(1.6)';
        cursorRing.style.borderColor = 'var(--accent-green)';
        cursorRing.style.borderWidth = '1.5px';
        cursorRing.style.backgroundColor = 'rgba(204, 255, 0, 0.05)';
      }
    });

    element.addEventListener('mouseleave', () => {
      if (cursorDot) {
        cursorDot.style.transform = 'translate(-50%, -50%) scale(1)';
        cursorDot.style.backgroundColor = 'var(--accent-green)';
      }
      if (cursorRing) {
        cursorRing.style.transform = 'translate(-50%, -50%) scale(1)';
        cursorRing.style.borderColor = 'rgba(255, 255, 255, 0.1)';
        cursorRing.style.borderWidth = '1px';
        cursorRing.style.backgroundColor = 'transparent';
      }
    });
  });

  // --- 3. Reveal Elements on Scroll Observer ---
  const revealElements = document.querySelectorAll('.reveal');
  const revealObserverOptions = {
    root: null,
    threshold: 0.08,
    rootMargin: '0px 0px -40px 0px'
  };

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target); // Optimize: reveal once per visit
      }
    });
  }, revealObserverOptions);

  revealElements.forEach(element => revealObserver.observe(element));

  // --- 4. Dynamic Social Links Loader ---
  function loadSocialLinks() {
    fetch('file.txt')
      .then(response => response.text())
      .then(text => {
        const lines = text.split('\n');
        lines.forEach(line => {
          const parts = line.split(':');
          if (parts.length >= 2) {
            const platform = parts[0].trim().toLowerCase();
            const url = parts.slice(1).join(':').trim();
            if (url) {
              const linkElement = document.getElementById(`${platform}-link`);
              if (linkElement) {
                linkElement.href = url;
              }
            }
          }
        });
      })
      .catch(err => console.error('Error loading social links:', err));
  }

  // --- 5. Coming Soon Popup & Timer Bar Logic ---
  const comingSoonPopup = document.getElementById('coming-soon-popup');
  const closeBtn = document.getElementById('popup-close-btn');
  const platformSpan = document.getElementById('coming-soon-platform');
  const timerBarFill = document.getElementById('timer-bar-fill');
  let popupTimeout = null;

  function showComingSoon(platform) {
    if (popupTimeout) {
      clearTimeout(popupTimeout);
    }

    if (platformSpan) {
      platformSpan.textContent = platform;
    }

    if (comingSoonPopup) {
      comingSoonPopup.classList.remove('hidden');
      // Reset width instantly, then transition to 0%
      timerBarFill.style.transition = 'none';
      timerBarFill.style.width = '100%';
      setTimeout(() => {
        timerBarFill.style.transition = 'width 3s linear';
        timerBarFill.style.width = '0%';
      }, 10);
    }

    popupTimeout = setTimeout(() => {
      hideComingSoon();
    }, 3000);
  }

  function hideComingSoon() {
    if (comingSoonPopup) {
      comingSoonPopup.classList.add('hidden');
    }
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', hideComingSoon);
  }

  document.querySelectorAll('.intercept-social').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const platform = item.getAttribute('data-platform');
      showComingSoon(platform);
    });
  });

  // --- 6. Email Quick Action Gmail Compose Template ---
  const emailLink = document.getElementById('email-link');
  if (emailLink) {
    emailLink.addEventListener('click', (e) => {
      e.preventDefault();
      const subject = encodeURIComponent('Collaboration Inquiry');
      const body = encodeURIComponent("Hello Hariom,\n\nI would like to discuss a potential project or opportunity with you.\n\nBest regards,\n[Your Name]");
      window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=hariom345916@gmail.com&su=${subject}&body=${body}`, '_blank');
    });
  }

  // --- 7. Seamless Page Transition Engine ---
  const pageSequence = ['home.html', 'about.html', 'skills.html', 'projects.html', 'experience.html', 'certificates.html', 'contact.html'];
  
  // Detect current page filename
  const currentPath = window.location.pathname;
  let currentPage = currentPath.substring(currentPath.lastIndexOf('/') + 1) || 'home.html';
  if (currentPage === '' || currentPage === 'index.html' || currentPage === 'portfolio.html') {
    currentPage = 'home.html';
  }
  const currentIndex = pageSequence.indexOf(currentPage);

  // Play page entrance slide-in animation
  const mainElement = document.querySelector('main');
  if (mainElement) {
    mainElement.classList.add('transition-in');
    setTimeout(() => {
      mainElement.classList.remove('transition-in');
    }, 300);
  }

  // Sync navigation bar active links
  const activeNavLinks = document.querySelectorAll(`.glass-navbar a[href*="${currentPage}"], .mobile-bottom-pill a[href*="${currentPage}"]`);
  document.querySelectorAll('.navbar-link, .mobile-pill-link').forEach(link => link.classList.remove('active'));
  activeNavLinks.forEach(link => link.classList.add('active'));

  let isTransitioning = false;

  function navigateToPage(targetPage, direction) {
    if (isTransitioning) return;
    isTransitioning = true;

    if (mainElement) {
      mainElement.classList.remove('transition-in');
      mainElement.classList.add('transition-out-' + direction);
    }

    setTimeout(() => {
      window.location.href = targetPage;
    }, 300); // match exit slide duration
  }

  // Listen to wheel events for page snaps
  window.addEventListener('wheel', (e) => {
    // Skip if timeline focus lock is active
    if (document.body.classList.contains('timeline-focus-lock')) {
      return;
    }

    if (isTransitioning) {
      e.preventDefault();
      return;
    }

    // Skip if scrolling inside interactive widgets or upload fields to prevent UX conflicts
    if (e.target.closest('textarea') || e.target.closest('input') || e.target.closest('.payload-upload-zone') || e.target.closest('.upload-files-queue') || e.target.closest('.timeline-details-viewport')) {
      return;
    }

    const isScrollingDown = e.deltaY > 0;
    const scrollY = window.scrollY;
    const viewportHeight = window.innerHeight;
    const pageHeight = document.documentElement.scrollHeight;

    if (isScrollingDown) {
      // Reached the bottom boundary
      const reachedBottom = scrollY + viewportHeight >= pageHeight - 10;
      if (reachedBottom && currentIndex !== -1 && currentIndex < pageSequence.length - 1) {
        e.preventDefault();
        navigateToPage(pageSequence[currentIndex + 1], 'down');
      }
    } else {
      // Reached the top boundary
      const reachedTop = scrollY <= 10;
      if (reachedTop && currentIndex > 0) {
        e.preventDefault();
        navigateToPage(pageSequence[currentIndex - 1], 'up');
      }
    }
  }, { passive: false });

  // Touch scroll event listeners for mobile swipe snaps between pages
  let touchStart = 0;
  window.addEventListener('touchstart', (e) => {
    touchStart = e.touches[0].clientY;
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    // Skip if timeline focus lock is active
    if (document.body.classList.contains('timeline-focus-lock')) {
      return;
    }

    if (isTransitioning) {
      e.preventDefault();
      return;
    }

    // Skip if swiping inside interactive fields
    if (e.target.closest('textarea') || e.target.closest('input') || e.target.closest('.payload-upload-zone') || e.target.closest('.upload-files-queue') || e.target.closest('.timeline-details-viewport')) {
      return;
    }

    const touchEnd = e.touches[0].clientY;
    const touchDiff = touchStart - touchEnd;
    const swipeThreshold = 50;

    const scrollY = window.scrollY;
    const viewportHeight = window.innerHeight;
    const pageHeight = document.documentElement.scrollHeight;

    if (Math.abs(touchDiff) > swipeThreshold) {
      if (touchDiff > 0) {
        // Swipe up -> Scroll down
        const reachedBottom = scrollY + viewportHeight >= pageHeight - 10;
        if (reachedBottom && currentIndex !== -1 && currentIndex < pageSequence.length - 1) {
          e.preventDefault();
          navigateToPage(pageSequence[currentIndex + 1], 'down');
        }
      } else {
        // Swipe down -> Scroll up
        const reachedTop = scrollY <= 10;
        if (reachedTop && currentIndex > 0) {
          e.preventDefault();
          navigateToPage(pageSequence[currentIndex - 1], 'up');
        }
      }
    }
  }, { passive: false });

  // Intercept all internal anchor navigation link clicks to animate page transition
  const transitionLinks = document.querySelectorAll('.glass-navbar a, .mobile-bottom-pill a, .navbar-actions a, .hero-cta-group a, .cyber-footer a');
  transitionLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      // If link leads to an HTML page, slide transition smoothly
      if (href && !href.startsWith('#') && href.endsWith('.html')) {
        e.preventDefault();
        const targetIdx = pageSequence.indexOf(href);
        const direction = targetIdx > currentIndex ? 'down' : 'up';
        navigateToPage(href, direction);
      }
    });
  });
});
