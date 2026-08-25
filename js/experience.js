/* ==========================================================================
   EXPERIENCE / SYSTEM CHRONOLOGY SECTION INTERACTIVE LOGIC
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const timelineContainer = document.getElementById('timeline-container');
  const timelineViewport = document.getElementById('timeline-viewport');
  const timelineDetails = document.getElementById('timeline-details-viewport');
  const checkpoints = document.querySelectorAll('.timeline-checkpoint-node');
  const detailCards = document.querySelectorAll('.timeline-detail-card');
  const backBtn = document.getElementById('btn-timeline-back');
  const prevBtn = document.getElementById('btn-timeline-prev');
  const nextBtn = document.getElementById('btn-timeline-next');
  const progressDots = document.querySelectorAll('.progress-dot');

  let activeIndex = 4;
  let isProgrammaticScrolling = false;
  let programmaticScrollTimeout = null;

  function updateTimelineActiveState(index, skipScroll = false) {
    activeIndex = parseInt(index, 10);

    // Check bounds
    if (activeIndex < 0) activeIndex = 0;
    if (activeIndex >= checkpoints.length) activeIndex = checkpoints.length - 1;

    // Update nodes active class
    checkpoints.forEach((node, idx) => {
      if (idx === activeIndex) {
        node.classList.add('active');
      } else {
        node.classList.remove('active');
      }
    });

    // Update detail cards active class
    detailCards.forEach((card, idx) => {
      if (idx === activeIndex) {
        card.classList.add('active');
      } else {
        card.classList.remove('active');
      }
    });

    // Update progress dots active class
    progressDots.forEach((dot, idx) => {
      if (idx === activeIndex) {
        dot.classList.add('active');
      } else {
        dot.classList.remove('active');
      }
    });

    // Update prev/next button disable state
    if (prevBtn) prevBtn.disabled = (activeIndex === 0);
    if (nextBtn) nextBtn.disabled = (activeIndex === checkpoints.length - 1);

    // Center active node inside viewport
    if (!skipScroll) {
      const activeNode = checkpoints[activeIndex];
      if (activeNode && timelineViewport) {
        const viewportWidth = timelineViewport.clientWidth;
        const nodeOffsetLeft = activeNode.offsetLeft;
        const nodeWidth = activeNode.clientWidth;
        const scrollTarget = nodeOffsetLeft - (viewportWidth / 2) + (nodeWidth / 2);

        isProgrammaticScrolling = true;
        if (programmaticScrollTimeout) clearTimeout(programmaticScrollTimeout);

        timelineViewport.scrollTo({
          left: scrollTarget,
          behavior: 'smooth'
        });

        programmaticScrollTimeout = setTimeout(() => {
          isProgrammaticScrolling = false;
        }, 700); // Wait for smooth scroll animation to finish
      }
    }
  }

  // Scroll center detection function
  function getClosestNodeIndex() {
    if (!timelineViewport) return 0;
    const viewportRect = timelineViewport.getBoundingClientRect();
    const viewportCenter = viewportRect.left + viewportRect.width / 2;

    let closestIndex = 0;
    let minDistance = Infinity;

    checkpoints.forEach((node, idx) => {
      const nodeRect = node.getBoundingClientRect();
      const nodeCenter = nodeRect.left + nodeRect.width / 2;
      const distance = Math.abs(nodeCenter - viewportCenter);
      if (distance < minDistance) {
        minDistance = distance;
        closestIndex = idx;
      }
    });

    return closestIndex;
  }

  // Scroll listener to update UI components dynamically as user pans/swipes
  let scrollThrottle = false;
  if (timelineViewport) {
    timelineViewport.addEventListener('scroll', () => {
      if (isProgrammaticScrolling) return;

      if (!scrollThrottle) {
        window.requestAnimationFrame(() => {
          const closestIndex = getClosestNodeIndex();
          if (closestIndex !== activeIndex) {
            updateTimelineActiveState(closestIndex, true); // skipScroll = true
          }
          scrollThrottle = false;
        });
        scrollThrottle = true;
      }
    }, { passive: true });
  }

  // Helper to exit chronology focus mode cleanly
  function exitChronologyFocusMode(instant = false) {
    if (instant && timelineDetails) {
      timelineDetails.classList.add('no-transition');
    }

    if (timelineContainer) timelineContainer.classList.remove('focus-mode');
    if (timelineDetails) timelineDetails.classList.add('closed');

    if (instant && timelineDetails) {
      // Force layout reflow to apply the styling change instantly
      timelineDetails.offsetHeight;
      setTimeout(() => {
        timelineDetails.classList.remove('no-transition');
      }, 50);
    }
  }

  // Node click listeners
  checkpoints.forEach((node) => {
    node.addEventListener('click', () => {
      const index = node.getAttribute('data-index');

      // Enter Focus Mode
      if (timelineContainer) timelineContainer.classList.add('focus-mode');
      if (timelineDetails) timelineDetails.classList.remove('closed');

      // Position the chronology module near the top of the viewport smoothly
      const scrollToTimeline = () => {
        if (timelineContainer) {
          const elementY = timelineContainer.getBoundingClientRect().top + window.scrollY;
          const navbarOffset = 100; // clear the fixed top navbar
          window.scrollTo({
            top: elementY - navbarOffset,
            behavior: 'smooth'
          });
        }
      };

      scrollToTimeline();
      // Retrigger with minor delays to guarantee alignment as layout shifts settle
      setTimeout(scrollToTimeline, 80);
      setTimeout(scrollToTimeline, 250);

      // (No body scroll lock needed as details are always open)

      updateTimelineActiveState(index);
    });
  });

  // Back button click listener
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      exitChronologyFocusMode();
    });
  }

  // Prev button click listener
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      updateTimelineActiveState(activeIndex - 1);
    });
  }

  // Next button click listener
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      updateTimelineActiveState(activeIndex + 1);
    });
  }

  // Progress dot click listeners
  progressDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const index = dot.getAttribute('data-index');
      updateTimelineActiveState(index);
    });
  });

  // Keyboard navigation for timeline (ArrowLeft, ArrowRight, Escape)
  document.addEventListener('keydown', (e) => {
    const isFocusMode = timelineContainer && timelineContainer.classList.contains('focus-mode');
    if (!isFocusMode) return;

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      updateTimelineActiveState(activeIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      updateTimelineActiveState(activeIndex + 1);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (backBtn) backBtn.click();
    }
  });

  // Swipe gesture support on timeline details viewport
  let touchStartX = 0;
  let touchEndX = 0;

  if (timelineDetails) {
    timelineDetails.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    timelineDetails.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;

      const swipeThreshold = 50;
      const diff = touchStartX - touchEndX;
      const isFocusMode = timelineContainer && timelineContainer.classList.contains('focus-mode');
      if (!isFocusMode) return;

      if (Math.abs(diff) > swipeThreshold) {
        if (diff > 0) {
          updateTimelineActiveState(activeIndex + 1); // Swipe left -> Next
        } else {
          updateTimelineActiveState(activeIndex - 1); // Swipe right -> Prev
        }
      }
    }, { passive: true });
  }

  // Mouse wheel scroll redirect with snapping inside the overview horizontal track
  let wheelDebounceTimeout = null;
  if (timelineViewport) {
    timelineViewport.addEventListener('wheel', (e) => {
      if (e.deltaY !== 0) {
        e.preventDefault();

        if (wheelDebounceTimeout) return;

        if (e.deltaY > 0) {
          updateTimelineActiveState(activeIndex + 1);
        } else {
          updateTimelineActiveState(activeIndex - 1);
        }

        wheelDebounceTimeout = setTimeout(() => {
          wheelDebounceTimeout = null;
        }, 320); // Throttling for smooth snapping transitions
      }
    }, { passive: false });
  }

  // Drag to scroll timeline support for desktop mouse drag
  let isDown = false;
  let startX;
  let scrollLeft;

  if (timelineViewport) {
    timelineViewport.addEventListener('mousedown', (e) => {
      isDown = true;
      startX = e.pageX - timelineViewport.offsetLeft;
      scrollLeft = timelineViewport.scrollLeft;
      timelineViewport.style.scrollBehavior = 'auto'; // Disable smooth snap scroll briefly to drag fluidly
      timelineViewport.style.scrollSnapType = 'none'; // Disable scroll snapping during active drag
      timelineViewport.style.cursor = 'grabbing';
    });

    timelineViewport.addEventListener('mouseleave', () => {
      if (isDown) {
        isDown = false;
        timelineViewport.style.scrollBehavior = 'smooth';
        timelineViewport.style.scrollSnapType = 'x mandatory'; // Restore snap behavior
        timelineViewport.style.cursor = 'pointer';

        // Snap closest node
        const closestIndex = getClosestNodeIndex();
        updateTimelineActiveState(closestIndex);
      }
    });

    timelineViewport.addEventListener('mouseup', () => {
      if (isDown) {
        isDown = false;
        timelineViewport.style.scrollBehavior = 'smooth';
        timelineViewport.style.scrollSnapType = 'x mandatory'; // Restore snap behavior
        timelineViewport.style.cursor = 'pointer';

        // Snap closest node
        const closestIndex = getClosestNodeIndex();
        updateTimelineActiveState(closestIndex);
      }
    });

    timelineViewport.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - timelineViewport.offsetLeft;
      const walk = (x - startX) * 1.5; // multiplier for drag speed
      timelineViewport.scrollLeft = scrollLeft - walk;
    });
  }

  // Set default active index on page load and center it
  setTimeout(() => {
    updateTimelineActiveState(4, false);
  }, 200);
});
