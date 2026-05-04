(function () {
  /** Extra space around getBBox() union so strokes and labels are not clipped. */
  const ANNUAL_SVG_TIGHT_PAD = 8;

  /**
   * Sets viewBox to the tight bounds of drawn geometry (.annual-graph-content).
   * Must run after the SVG is in the document (layout ready).
   */
  function tightenAnnualSunSvgToContent(svgEl) {
    if (!svgEl) return;
    const root = svgEl.querySelector('.annual-graph-content');
    if (!root) return;
    try {
      const bbox = root.getBBox();
      if (!(bbox.width > 0) || !(bbox.height > 0)) return;
      const p = ANNUAL_SVG_TIGHT_PAD;
      svgEl.setAttribute(
        'viewBox',
        `${bbox.x - p} ${bbox.y - p} ${bbox.width + 2 * p} ${bbox.height + 2 * p}`
      );
      /* height="100%" forces a square box; intrinsic ratio comes from viewBox + width only */
      svgEl.removeAttribute('height');
      svgEl.setAttribute('width', '100%');
    } catch (e) {
      /* not laid out */
    }
  }

  function queueTightenAnnualSunSvg(svgEl) {
    if (!svgEl) return;
    const run = function () {
      tightenAnnualSunSvgToContent(svgEl);
    };
    requestAnimationFrame(function () {
      requestAnimationFrame(run);
    });

    /* Deck slides are in a horizontal scroller; getBBox can be empty until slide is on-screen */
    const mount = svgEl.parentElement;
    if (!mount || typeof IntersectionObserver !== 'function') return;
    const ioRoot =
      analysisDeckViewport && analysisDeckViewport instanceof Element ? analysisDeckViewport : null;
    const io = new IntersectionObserver(
      function (entries, observer) {
        for (let i = 0; i < entries.length; i++) {
          if (!entries[i].isIntersecting) continue;
          tightenAnnualSunSvgToContent(svgEl);
          observer.disconnect();
          return;
        }
      },
      { root: ioRoot, threshold: 0.01 }
    );
    io.observe(mount);
  }

  const addressInput = document.getElementById('address');
  const searchBtn = document.getElementById('search');
  const dateInput = document.getElementById('date');
  const msgEl = document.getElementById('msg');
  const statsEl = document.getElementById('stats');
  const step1Block = document.getElementById('step1Block');
  const selectedBlock = document.getElementById('selectedBlock');
  const selectedAddressEl = document.getElementById('selectedAddress');
  const muudaBtn = document.getElementById('muudaBtn');
  const selectedBackBtn = document.getElementById('selectedBackBtn');
  const windowStep = document.getElementById('windowStep');
  const windowStepMsg = document.getElementById('windowStepMsg');
  const step2Block = document.getElementById('step2Block');
  const selectedStep2Block = document.getElementById('selectedStep2Block');
  const lightScoreEl = document.getElementById('lightScore');
  const lightDescriptionEl = document.getElementById('lightDescription');
  const lightStoryEl = document.getElementById('lightStory');
  const lightAggregateScoreEl = document.getElementById('lightAggregateScore');
  const lightAggregateScoreBEl = document.getElementById('lightAggregateScoreB');
  const sunGraphDescriptionEl = document.getElementById('sunGraphDescription');
  const sunHoursSplitWrap = document.getElementById('sunHoursSplitWrap');
  const sunHoursSplitMount = document.getElementById('sunHoursSplitMount');
  const selectionHintEl = document.getElementById('selectionHint');
  const selectionStepCalloutEl = document.getElementById('selectionStepCallout');
  const selectionStepActionsEl = document.getElementById('selectionStepActions');
  const daySummaryBlockEl = document.getElementById('daySummaryBlock');
  const daySummaryDateBtn = document.getElementById('daySummaryDateBtn');
  const daySummaryHoursEl = document.getElementById('daySummaryHours');
  const daySummaryGaugeEl = document.getElementById('daySummaryGauge');
  const daySummaryDatePicker = document.getElementById('daySummaryDatePicker');
  const firstRayInfoEl = document.getElementById('firstRayInfo');
  const firstRayInfoTextEl = document.getElementById('firstRayInfoText');
  const firstRayCtaLineEl = document.getElementById('firstRayCtaLine');
  const dayRayControlsEl = document.getElementById('dayRayControls');
  const dayRayDateInput = document.getElementById('dayRayDate');
  const dayRayCalPrevBtn = document.getElementById('dayRayCalPrev');
  const dayRayCalNextBtn = document.getElementById('dayRayCalNext');
  const dayRayCalTitleEl = document.getElementById('dayRayCalTitle');
  const dayRayCalDaysEl = document.getElementById('dayRayCalDays');
  const panelStep2Wrap = document.getElementById('panelStep2Wrap');
  const panelStep3Wrap = document.getElementById('panelStep3Wrap');
  const panelStep4Wrap = document.getElementById('panelStep4Wrap');
  const panelWrapperEl = document.querySelector('.panel-wrapper');
  const step1PanelHeader = document.querySelector('.step1-panel-header');
  const selectedPanelHeader = document.querySelector('.selected-panel-header');
  const step1MobileToggleBtn = document.getElementById('step1MobileToggleBtn');
  const selectedMobileToggleBtn = document.getElementById('selectedMobileToggleBtn');
  const calcSunBtn = document.getElementById('calcSunBtn');
  const timeSlider = document.getElementById('timeSlider');
  const timeLabel = document.getElementById('timeLabel');
  const sunReportGraphic = document.getElementById('sunReportGraphic');
  const sunReportGraphicMount = document.getElementById('sunReportGraphicMount');
  const sunReportGraphicMax = document.getElementById('sunReportGraphicMax');
  const sunTimeProfile = document.getElementById('sunTimeProfile');
  const analysisDeck = document.getElementById('analysisDeck');
  const analysisDeckViewport = document.getElementById('analysisDeckViewport');
  const analysisDeckDots = document.getElementById('analysisDeckDots');
  const panelFootprintBurnEl = document.getElementById('panelFootprintBurn');
  const saveProfileBtn = document.getElementById('saveProfileBtn');
  const saveProfileMsg = document.getElementById('saveProfileMsg');
  const daySlider = document.getElementById('daySlider');
  const dayLabel = document.getElementById('dayLabel');
  const dayCumulative = document.getElementById('dayCumulative');
  const sunDark1 = document.getElementById('sunDark1');
  const sunDark2 = document.getElementById('sunDark2');
  const chooseMapModeLink = document.getElementById('chooseMapModeLink');
  const showIntroBtn = document.getElementById('showIntroBtn');
  const step1TitleEl = document.getElementById('heading-purpose');
  const step1LeadEl = step1Block ? step1Block.querySelector('.hero-panel-lead') : null;
  let step1IntroCollapsedForMap = false;
  let panelUserDragged = false;
  let panelDragPx = { left: 0, top: 0 };
  let activePanelDrag = null;
  let desktopPanelWidthPx = null;
  /** Full-width bottom sheet: vertical offset (px), positive = dragged down. */
  let panelMobileTranslateY = 0;
  let panelMobileDragSession = null;
  let panelHeaderPointerId = null;
  let mapPanelCollapseGesture = null;
  let firstHitVisualLayer = null;
  let firstHitSweepToken = 0;
  let daySummarySelectedIso = '';
  let dayRaySelectedIso = '';
  let dayRayCalendarState = { year: 2024, month: 0 };
  let dayRayApplyToken = 0;

  function ensureDesktopPanelWidthPx() {
    if (desktopPanelWidthPx !== null) return;
    const minW = 280;
    const maxW = 520;
    const target = Math.round(window.innerWidth * 0.25);
    desktopPanelWidthPx = Math.max(minW, Math.min(target, maxW));
  }

  function clampMobilePanelTranslate() {
    if (!panelWrapperEl) return;
    const h = panelWrapperEl.offsetHeight || 0;
    const maxDown = Math.max(
      0,
      Math.min(Math.floor(h * 0.92), Math.floor(window.innerHeight * 0.9))
    );
    if (panelMobileTranslateY < 0) panelMobileTranslateY = 0;
    if (panelMobileTranslateY > maxDown) panelMobileTranslateY = maxDown;
  }

  function applyMobilePanelTransform() {
    if (!panelWrapperEl) return;
    clampMobilePanelTranslate();
    panelWrapperEl.style.transform = `translateY(${panelMobileTranslateY}px)`;
  }

  function clampPanelDragPosition() {
    if (!panelWrapperEl || !panelUserDragged) return;
    const pad = 8;
    const w = panelWrapperEl.offsetWidth;
    const h = panelWrapperEl.offsetHeight;
    let l = panelDragPx.left;
    let t = panelDragPx.top;
    l = Math.max(pad, Math.min(l, window.innerWidth - w - pad));
    t = Math.max(pad, Math.min(t, window.innerHeight - h - pad));
    panelDragPx.left = l;
    panelDragPx.top = t;
    panelWrapperEl.style.left = `${l}px`;
    panelWrapperEl.style.top = `${t}px`;
    panelWrapperEl.style.bottom = 'auto';
    panelWrapperEl.style.right = 'auto';
    panelWrapperEl.style.transform = 'none';
    if (desktopPanelWidthPx !== null) {
      panelWrapperEl.style.width = `${desktopPanelWidthPx}px`;
      panelWrapperEl.style.maxWidth = `${desktopPanelWidthPx}px`;
    }
  }

  /** Desktop: fixed bottom-center, or user-dragged top/left. Narrow / mobile: full viewport width, flush bottom. */
  function updatePanelLayoutMode() {
    if (!panelWrapperEl) return;
    const narrow =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 640px)').matches;
    document.body.classList.toggle('panel-layout-mobile', narrow);
    if (narrow) {
      panelUserDragged = false;
      activePanelDrag = null;
      panelWrapperEl.style.top = 'auto';
      panelWrapperEl.style.left = '0';
      panelWrapperEl.style.right = '0';
      panelWrapperEl.style.bottom = '0';
      panelWrapperEl.style.width = '100%';
      panelWrapperEl.style.maxWidth = 'none';
      applyMobilePanelTransform();
      return;
    }
    ensureDesktopPanelWidthPx();
    panelMobileTranslateY = 0;
    panelMobileDragSession = null;
    if (panelUserDragged) {
      clampPanelDragPosition();
      return;
    }
    panelWrapperEl.style.top = 'auto';
    panelWrapperEl.style.left = '50%';
    panelWrapperEl.style.right = 'auto';
    panelWrapperEl.style.bottom = '32px';
    panelWrapperEl.style.transform = 'translateX(-50%)';
    panelWrapperEl.style.width = `${desktopPanelWidthPx}px`;
    panelWrapperEl.style.maxWidth = `${desktopPanelWidthPx}px`;
  }

  function syncStep1ViewportAnchor() {
    const isStep1Visible =
      !!step1Block &&
      !!selectedBlock &&
      step1Block.style.display !== 'none' &&
      selectedBlock.style.display === 'none';
    document.body.classList.toggle('is-step1-view', isStep1Visible);
    document.body.classList.add('step1-anchor-ready');
    document.documentElement.classList.remove('step1-anchor-boot');
    updatePanelLayoutMode();
  }

  function isStep1PrimaryVisible() {
    return (
      !!step1Block &&
      !!selectedBlock &&
      step1Block.style.display !== 'none' &&
      selectedBlock.style.display === 'none'
    );
  }

  function isStep1MapCollapseInteractive() {
    return isStep1PrimaryVisible() && !step1IntroCollapsedForMap;
  }

  function isSelectedPanelVisible() {
    return !!selectedBlock && selectedBlock.style.display !== 'none';
  }

  function isSelectedPanelCollapseInteractive() {
    return isSelectedPanelVisible() && !selectedBlock.classList.contains('is-minimized');
  }

  function isAnyMobilePanelCollapseInteractive() {
    return isStep1MapCollapseInteractive() || isSelectedPanelCollapseInteractive();
  }

  function isMobileViewport() {
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 640px)').matches
    );
  }

  function syncStep1MobileHeaderToggle() {
    if (!step1MobileToggleBtn && !selectedMobileToggleBtn) return;
    const collapsed = !!step1IntroCollapsedForMap;
    const chevronSvg = collapsed
      ? '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M3 8.75L7 5L11 8.75" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M3 5.25L7 9L11 5.25" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    if (step1MobileToggleBtn) {
      step1MobileToggleBtn.setAttribute(
        'aria-label',
        collapsed ? 'Maksimeeri paneel' : 'Minimeeri paneel'
      );
      step1MobileToggleBtn.innerHTML = chevronSvg;
    }
    if (selectedMobileToggleBtn) {
      selectedMobileToggleBtn.setAttribute(
        'aria-label',
        collapsed ? 'Maksimeeri paneel' : 'Minimeeri paneel'
      );
      selectedMobileToggleBtn.innerHTML = chevronSvg;
    }
  }

  function collapseStep1IntroForMobileMapMode(opts = {}) {
    const { zoomMap = false } = opts;
    if (!isMobileViewport()) return;

    if (!step1IntroCollapsedForMap) {
      if (step1TitleEl) step1TitleEl.style.display = 'none';
      if (step1LeadEl) step1LeadEl.style.display = 'none';
      if (showIntroBtn) showIntroBtn.style.display = 'inline';
      step1IntroCollapsedForMap = true;
      syncStep1MobileHeaderToggle();
    }

    if (zoomMap && map) {
      const z = map.getZoom();
      const boosted = Math.min(map.getMaxZoom() || 22, z + 0.15); // ~10% scale increase
      if (boosted > z) map.setZoom(boosted, { animate: true });
    }
  }

  function restoreStep1Intro() {
    if (!step1IntroCollapsedForMap) return;
    if (step1TitleEl) step1TitleEl.style.display = '';
    if (step1LeadEl) step1LeadEl.style.display = '';
    if (showIntroBtn) showIntroBtn.style.display = 'none';
    step1IntroCollapsedForMap = false;
    syncStep1MobileHeaderToggle();
  }

  function clearFirstHitMarker() {
    firstHitSweepToken += 1; // cancel any in-flight sweep animation
    if (firstHitVisualLayer && map && map.hasLayer(firstHitVisualLayer)) {
      map.removeLayer(firstHitVisualLayer);
    }
    firstHitVisualLayer = null;
  }

  function computeDailyAzimuthLinesForDate(isoDate) {
    if (!isoDate || !segments || !segments.length) return [];
    const selected = segments.filter((s) => s.hasWindow);
    if (!selected.length) return [];
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
    if (!m) return [];
    const y = Number(m[1]);
    const mo = Number(m[2]) - 1;
    const d = Number(m[3]);
    if (!isFinite(y) || !isFinite(mo) || !isFinite(d)) return [];

    let cpx = 0;
    let cpy = 0;
    let cw = 0;
    segments.forEach((seg) => {
      if (!seg || !seg.projMid || !isFinite(seg.projMid.x) || !isFinite(seg.projMid.y)) return;
      const w = isFinite(seg.length) && seg.length > 0 ? seg.length : 1;
      cpx += seg.projMid.x * w;
      cpy += seg.projMid.y * w;
      cw += w;
    });
    if (cw > 0) {
      cpx /= cw;
      cpy /= cw;
    }

    const sideMap = new Map();
    selected.forEach((seg) => {
      const sourceLat = Array.isArray(seg.toggleLatLng)
        ? seg.toggleLatLng[0]
        : (seg.latlngs[0][0] + seg.latlngs[1][0]) / 2;
      const sourceLon = Array.isArray(seg.toggleLatLng)
        ? seg.toggleLatLng[1]
        : (seg.latlngs[0][1] + seg.latlngs[1][1]) / 2;
      const key = `${sourceLat.toFixed(6)},${sourceLon.toFixed(6)}`;
      if (!sideMap.has(key)) sideMap.set(key, { sourceLat, sourceLon, segments: [] });
      sideMap.get(key).segments.push(seg);
    });
    const sideList = Array.from(sideMap.values());
    sideList.forEach((side) => {
      const n = pickDominantSideNormal(side);
      side.evalNx = n.nx;
      side.evalNy = n.ny;
    });

    const baseDate = new Date(y, mo, d);
    const minAlt = (6 * Math.PI) / 180;
    const cosEdge = Math.sin((6 * Math.PI) / 180);
    const bucketMinutes = 5;
    const lines = [];
    for (let startMins = 0; startMins < 24 * 60; startMins += bucketMinutes) {
      const midMs = baseDate.getTime() + (startMins + bucketMinutes * 0.5) * 60000;
      const t = new Date(midMs);
      const pos = SunCalc.getPosition(t, currentCenterLat, currentCenterLon);
      if (pos.altitude <= minAlt) continue;
      const bearingFromNorth = pos.azimuth + Math.PI;
      const sx = Math.sin(bearingFromNorth);
      const sy = Math.cos(bearingFromNorth);
      const bearingDeg = ((bearingFromNorth * 180) / Math.PI + 360) % 360;
      sideList.forEach((side) => {
        const cosTheta = side.evalNx * sx + side.evalNy * sy;
        if (cosTheta < cosEdge) return;
        const occluded = side.segments.some((seg) => isSegmentOccluded(seg, sx, sy, pos.altitude));
        if (occluded) return;
        lines.push({
          sourceLat: side.sourceLat,
          sourceLon: side.sourceLon,
          bearingDeg,
        });
      });
    }
    return lines;
  }

  function renderDailyAzimuthLines(isoDate) {
    if (!isoDate) return;
    dayRaySelectedIso = isoDate;
    clearFirstHitMarker();
    const lines = computeDailyAzimuthLinesForDate(isoDate);
    const boundaryInfo = computeDailyBoundaryResultForDate(isoDate);
    firstHitVisualLayer = L.layerGroup().addTo(map);
    lines.forEach((ray) => {
      addFixedPixelRay(firstHitVisualLayer, ray, {
        color: '#facc15',
        weight: 2.2,
        opacity: 1,
        radiusPx: 56,
        withTimeMarker: false,
      });
    });
    if (boundaryInfo && Array.isArray(boundaryInfo.rays)) {
      boundaryInfo.rays.forEach((ray) => {
        addFixedPixelRay(firstHitVisualLayer, ray, {
          color: '#facc15',
          weight: 3,
          opacity: 1,
          radiusPx: 56,
          withTimeMarker: true,
        });
      });
    }
  }

  function formatIsoDate(y, m, d) {
    const mm = String(m + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    return `${y}-${mm}-${dd}`;
  }

  function parseIsoDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]) - 1;
    const d = Number(m[3]);
    if (!isFinite(y) || !isFinite(mo) || !isFinite(d)) return null;
    return { y, m: mo, d };
  }

  function applyDayRayDate(isoDate) {
    const p = parseIsoDate(isoDate);
    if (!p) return;
    dayRaySelectedIso = isoDate;
    if (dayRayDateInput) dayRayDateInput.value = isoDate;
    dayRayCalendarState.year = p.y;
    dayRayCalendarState.month = p.m;
    renderDayRayCalendar();
    const token = ++dayRayApplyToken;
    // Let selected-day highlight paint first, then run heavy recompute.
    setTimeout(function () {
      if (token !== dayRayApplyToken) return;
      renderDailyAzimuthLines(isoDate);
      if (token !== dayRayApplyToken) return;
      const dailyInfo = computeDailyBoundaryResultForDate(isoDate);
      if (token !== dayRayApplyToken) return;
      if (dailyInfo && Array.isArray(dailyInfo.rays) && dailyInfo.rays.length) {
        showFirstHitInfo(dailyInfo);
      } else {
        hideFirstHitInfo();
      }
    }, 0);
  }

  function renderDayRayCalendar() {
    if (!dayRayCalTitleEl || !dayRayCalDaysEl) return;
    const year = dayRayCalendarState.year;
    const month = dayRayCalendarState.month;
    const monthFmt = new Intl.DateTimeFormat('et-EE', { month: 'long', year: 'numeric' });
    dayRayCalTitleEl.textContent = monthFmt.format(new Date(year, month, 1));
    dayRayCalDaysEl.innerHTML = '';

    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevDays = new Date(year, month, 0).getDate();
    const firstWeekdayMon0 = (firstDay.getDay() + 6) % 7; // Monday=0..Sunday=6

    for (let i = 0; i < 42; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'day-ray-day';
      let y = year;
      let m = month;
      let d = 1;
      if (i < firstWeekdayMon0) {
        d = prevDays - firstWeekdayMon0 + i + 1;
        m = month - 1;
        if (m < 0) {
          m = 11;
          y -= 1;
        }
        btn.classList.add('is-outside');
      } else if (i >= firstWeekdayMon0 + daysInMonth) {
        d = i - (firstWeekdayMon0 + daysInMonth) + 1;
        m = month + 1;
        if (m > 11) {
          m = 0;
          y += 1;
        }
        btn.classList.add('is-outside');
      } else {
        d = i - firstWeekdayMon0 + 1;
      }
      const iso = formatIsoDate(y, m, d);
      btn.textContent = String(d);
      if (iso === dayRaySelectedIso) btn.classList.add('is-selected');
      if (!btn.classList.contains('is-outside')) {
        btn.addEventListener('pointerdown', function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          applyDayRayDate(iso);
        });
        btn.addEventListener('click', function (ev) {
          // Fallback for environments where pointer events are unavailable.
          ev.preventDefault();
          ev.stopPropagation();
          applyDayRayDate(iso);
        });
        btn.addEventListener('keydown', function (ev) {
          if (ev.key !== 'Enter' && ev.key !== ' ') return;
          ev.preventDefault();
          ev.stopPropagation();
          applyDayRayDate(iso);
        });
      } else {
        btn.setAttribute('aria-disabled', 'true');
      }
      dayRayCalDaysEl.appendChild(btn);
    }
  }

  function computeDailyBoundaryResultForDate(isoDate) {
    if (!isoDate || !segments || !segments.length) return { rays: [] };
    const selected = segments.filter((s) => s.hasWindow);
    if (!selected.length) return { rays: [] };
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
    if (!m) return { rays: [] };
    const y = Number(m[1]);
    const mo = Number(m[2]) - 1;
    const d = Number(m[3]);
    if (!isFinite(y) || !isFinite(mo) || !isFinite(d)) return { rays: [] };

    let cpx = 0;
    let cpy = 0;
    let cw = 0;
    segments.forEach((seg) => {
      if (!seg || !seg.projMid || !isFinite(seg.projMid.x) || !isFinite(seg.projMid.y)) return;
      const w = isFinite(seg.length) && seg.length > 0 ? seg.length : 1;
      cpx += seg.projMid.x * w;
      cpy += seg.projMid.y * w;
      cw += w;
    });
    if (cw > 0) {
      cpx /= cw;
      cpy /= cw;
    }

    const sideMap = new Map();
    selected.forEach((seg) => {
      const sourceLat = Array.isArray(seg.toggleLatLng)
        ? seg.toggleLatLng[0]
        : (seg.latlngs[0][0] + seg.latlngs[1][0]) / 2;
      const sourceLon = Array.isArray(seg.toggleLatLng)
        ? seg.toggleLatLng[1]
        : (seg.latlngs[0][1] + seg.latlngs[1][1]) / 2;
      const key = `${sourceLat.toFixed(6)},${sourceLon.toFixed(6)}`;
      if (!sideMap.has(key)) {
        sideMap.set(key, {
          sourceLat,
          sourceLon,
          segments: [],
          startEventsByInterval: new Map(),
          endEventsByInterval: new Map(),
        });
      }
      sideMap.get(key).segments.push(seg);
    });
    const sideList = Array.from(sideMap.values());
    sideList.forEach((side) => {
      const n = pickDominantSideNormal(side);
      side.evalNx = n.nx;
      side.evalNy = n.ny;
    });

    const minAlt = (6 * Math.PI) / 180;
    const cosEdge = Math.sin((6 * Math.PI) / 180);
    const stepMinutes = 5;
    const baseDate = new Date(y, mo, d);
    function pushEvent(map, idx, hit) {
      if (!map.has(idx)) map.set(idx, []);
      map.get(idx).push(hit);
    }
    function angleDeltaDeg(fromDeg, toDeg) {
      let dt = toDeg - fromDeg;
      while (dt <= -180) dt += 360;
      while (dt > 180) dt -= 360;
      return dt;
    }
    function pickMinMaxAzEvents(events) {
      if (!Array.isArray(events) || !events.length) return { min: null, max: null };
      const ref = events[0].bearingDeg;
      events.forEach((ev) => {
        ev.unwrappedBearing = ref + angleDeltaDeg(ref, ev.bearingDeg);
      });
      const min = events.reduce(
        (best, ev) => (!best || ev.unwrappedBearing < best.unwrappedBearing ? ev : best),
        null
      );
      const max = events.reduce(
        (best, ev) => (!best || ev.unwrappedBearing > best.unwrappedBearing ? ev : best),
        null
      );
      return { min, max };
    }

    sideList.forEach((side) => {
      side.dayIntervalIdx = -1;
      side.prevLit = false;
      side.prevHit = null;
    });

    for (let mins = 0; mins < 24 * 60; mins += stepMinutes) {
      const h = Math.floor(mins / 60);
      const mm = mins % 60;
      const t = new Date(baseDate.getTime());
      t.setHours(h, mm, 0, 0);
      const pos = SunCalc.getPosition(t, currentCenterLat, currentCenterLon);
      if (pos.altitude <= minAlt) continue;
      const bearingFromNorth = pos.azimuth + Math.PI;
      const sx = Math.sin(bearingFromNorth);
      const sy = Math.cos(bearingFromNorth);
      const bearingDeg = ((bearingFromNorth * 180) / Math.PI + 360) % 360;
      sideList.forEach((side) => {
        let litHit = null;
        const cosTheta = side.evalNx * sx + side.evalNy * sy;
        if (cosTheta >= cosEdge) {
          const occluded = side.segments.some((seg) => isSegmentOccluded(seg, sx, sy, pos.altitude));
          if (!occluded) {
            litHit = {
              time: new Date(t.getTime()),
              minuteOfDay: mins,
              azimuth: pos.azimuth,
              bearingDeg,
              sourceLat: side.sourceLat,
              sourceLon: side.sourceLon,
            };
          }
        }
        if (!side.prevLit && litHit) {
          side.dayIntervalIdx += 1;
          pushEvent(side.startEventsByInterval, side.dayIntervalIdx, litHit);
        }
        if (side.prevLit && !litHit && side.prevHit) {
          pushEvent(side.endEventsByInterval, side.dayIntervalIdx, side.prevHit);
        }
        side.prevLit = !!litHit;
        side.prevHit = litHit || side.prevHit;
      });
    }

    sideList.forEach((side) => {
      if (side.prevLit && side.prevHit && side.dayIntervalIdx >= 0) {
        pushEvent(side.endEventsByInterval, side.dayIntervalIdx, side.prevHit);
      }
      side.dayIntervalIdx = -1;
      side.prevLit = false;
      side.prevHit = null;
    });

    const rays = [];
    let n = 1;
    sideList.forEach((side, idx) => {
      const intervalIds = Array.from(
        new Set([
          ...Array.from(side.startEventsByInterval.keys()),
          ...Array.from(side.endEventsByInterval.keys()),
        ])
      ).sort((a, b) => a - b);
      intervalIds.forEach((intervalIdx) => {
        const starts = side.startEventsByInterval.get(intervalIdx) || [];
        const ends = side.endEventsByInterval.get(intervalIdx) || [];
        const startExt = pickMinMaxAzEvents(starts);
        const endExt = pickMinMaxAzEvents(ends);
        if (startExt.min) {
          rays.push({
            number: n++,
            label: `Külg ${idx + 1} · aken ${intervalIdx + 1} · algus`,
            time: startExt.min.time,
            azimuth: startExt.min.azimuth,
            bearingDeg: startExt.min.bearingDeg,
            sourceLat: startExt.min.sourceLat,
            sourceLon: startExt.min.sourceLon,
          });
        }
        if (endExt.max) {
          rays.push({
            number: n++,
            label: `Külg ${idx + 1} · aken ${intervalIdx + 1} · lõpp`,
            time: endExt.max.time,
            azimuth: endExt.max.azimuth,
            bearingDeg: endExt.max.bearingDeg,
            sourceLat: endExt.max.sourceLat,
            sourceLon: endExt.max.sourceLon,
          });
        }
      });
    });
    return { rays };
  }

  function animateAzimuthSweepLines(lines, layer, sweepToken) {
    if (!Array.isArray(lines) || !lines.length || !layer || !map) return;
    let idx = 0;
    const batchSize = 16;
    function drawBatch() {
      if (sweepToken !== firstHitSweepToken) return;
      const end = Math.min(lines.length, idx + batchSize);
      for (; idx < end; idx++) {
        const ray = lines[idx];
        if (!ray || !isFinite(ray.sourceLat) || !isFinite(ray.sourceLon) || !isFinite(ray.bearingDeg)) continue;
        const fromPt = map.latLngToContainerPoint(L.latLng(ray.sourceLat, ray.sourceLon));
        const rad = (ray.bearingDeg * Math.PI) / 180;
        const rr = 56;
        const dx = Math.sin(rad) * rr;
        const dy = -Math.cos(rad) * rr;
        const targetPt = L.point(fromPt.x + dx, fromPt.y + dy);
        const targetLL = map.containerPointToLatLng(targetPt);
        const line = L.polyline(
          [
            [ray.sourceLat, ray.sourceLon],
            [targetLL.lat, targetLL.lng],
          ],
          {
            color: '#facc15',
            weight: 2.2,
            opacity: 0.1,
            lineCap: 'round',
            interactive: false,
          }
        );
        layer.addLayer(line);
      }
      if (idx < lines.length) requestAnimationFrame(drawBatch);
    }
    requestAnimationFrame(drawBatch);
  }

  function addFixedPixelRay(layer, ray, opts = {}) {
    if (!layer || !ray || !isFinite(ray.sourceLat) || !isFinite(ray.sourceLon) || !isFinite(ray.bearingDeg)) {
      return null;
    }
    const color = opts.color || '#facc15';
    const weight = isFinite(opts.weight) ? opts.weight : 2.2;
    const opacity = isFinite(opts.opacity) ? opts.opacity : 1;
    const radiusPx = isFinite(opts.radiusPx) ? opts.radiusPx : 56;
    const withTimeMarker = !!opts.withTimeMarker;

    const fromPt = map.latLngToContainerPoint(L.latLng(ray.sourceLat, ray.sourceLon));
    const rad = (ray.bearingDeg * Math.PI) / 180;
    const dx = Math.sin(rad) * radiusPx;
    const dy = -Math.cos(rad) * radiusPx;
    const targetPt = L.point(fromPt.x + dx, fromPt.y + dy);
    const targetLL = map.containerPointToLatLng(targetPt);
    const line = L.polyline(
      [
        [ray.sourceLat, ray.sourceLon],
        [targetLL.lat, targetLL.lng],
      ],
      {
        color,
        weight,
        opacity,
        lineCap: 'round',
        interactive: false,
      }
    );
    layer.addLayer(line);

    if (withTimeMarker) {
      const t =
        ray.time instanceof Date
          ? ray.time.toLocaleTimeString('et-EE', { hour: '2-digit', minute: '2-digit', hour12: false })
          : '--:--';
      const marker = L.marker([targetLL.lat, targetLL.lng], {
        icon: L.divIcon({
          className: 'first-hit-map-marker',
          html:
            '<div style="min-width:44px;height:22px;padding:0 8px;border-radius:999px;background:#facc15;border:2px solid #fff;color:#1a1a1a;font-family:Lato,system-ui,sans-serif;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.35);">' +
            t +
            '</div>',
          iconSize: [44, 22],
          iconAnchor: [22, 11],
        }),
        interactive: false,
        zIndexOffset: 10000,
      });
      layer.addLayer(marker);
    }
    return { line, targetLL };
  }

  function showFirstHitInfo(result) {
    if (!firstRayInfoEl || !firstRayInfoTextEl || !result || !Array.isArray(result.rays)) return;
    const dateFmt = new Intl.DateTimeFormat('et-EE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    const timeFmt = new Intl.DateTimeFormat('et-EE', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const rowsHtml = result.rays
      .map((r) => {
        const d = dateFmt.format(r.time);
        const t = timeFmt.format(r.time);
        return (
          `<div class="first-ray-row">` +
          `<span class="first-ray-badge">${r.number}</span>` +
          `<span>${r.label}: ${d} ${t} (asimuut ${r.bearingDeg.toFixed(0)}°)</span>` +
          `</div>`
        );
      })
      .join('');
    firstRayInfoTextEl.innerHTML = rowsHtml;
    if (firstRayCtaLineEl) {
      firstRayCtaLineEl.style.display = 'none';
      firstRayCtaLineEl.textContent = '';
    }
    firstRayInfoEl.style.display = 'flex';
  }

  function hideFirstHitInfo() {
    if (firstRayInfoEl) firstRayInfoEl.style.display = 'none';
    if (firstRayInfoTextEl) firstRayInfoTextEl.textContent = '';
    if (firstRayCtaLineEl) {
      firstRayCtaLineEl.style.display = 'none';
      firstRayCtaLineEl.textContent = '';
    }
  }

  function getTodayIsoDate() {
    const now = new Date();
    return formatIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function pickDominantSideNormal(side) {
    if (!side || !Array.isArray(side.segments) || !side.segments.length) {
      return { nx: 0, ny: 0 };
    }
    let bestSeg = null;
    let bestLen = -1;
    side.segments.forEach((seg) => {
      const raw = seg && Array.isArray(seg.normal) ? seg.normal : [0, 0];
      if (!isFinite(raw[0]) || !isFinite(raw[1])) return;
      const w = isFinite(seg.length) && seg.length > 0 ? seg.length : 1;
      if (w > bestLen) {
        bestLen = w;
        bestSeg = seg;
      }
    });
    if (bestSeg && Array.isArray(bestSeg.normal)) {
      const nx = bestSeg.normal[0];
      const ny = bestSeg.normal[1];
      const nLen = Math.sqrt(nx * nx + ny * ny) || 1;
      return { nx: nx / nLen, ny: ny / nLen };
    }
    // Fallback to weighted average if dominant segment is unavailable.
    let ax = 0;
    let ay = 0;
    side.segments.forEach((seg) => {
      const raw = seg && Array.isArray(seg.normal) ? seg.normal : [0, 0];
      if (!isFinite(raw[0]) || !isFinite(raw[1])) return;
      const w = isFinite(seg.length) && seg.length > 0 ? seg.length : 1;
      ax += raw[0] * w;
      ay += raw[1] * w;
    });
    const aLen = Math.sqrt(ax * ax + ay * ay) || 1;
    return { nx: ax / aLen, ny: ay / aLen };
  }

  function buildSelectedSideNormals() {
    if (!segments || !segments.length) return [];
    const selected = segments.filter((s) => s.hasWindow);
    if (!selected.length) return [];
    let cpx = 0;
    let cpy = 0;
    let cw = 0;
    segments.forEach((seg) => {
      if (!seg || !seg.projMid || !isFinite(seg.projMid.x) || !isFinite(seg.projMid.y)) return;
      const w = isFinite(seg.length) && seg.length > 0 ? seg.length : 1;
      cpx += seg.projMid.x * w;
      cpy += seg.projMid.y * w;
      cw += w;
    });
    if (cw > 0) {
      cpx /= cw;
      cpy /= cw;
    }
    const sideMap = new Map();
    selected.forEach((seg) => {
      const sourceLat = Array.isArray(seg.toggleLatLng)
        ? seg.toggleLatLng[0]
        : (seg.latlngs[0][0] + seg.latlngs[1][0]) / 2;
      const sourceLon = Array.isArray(seg.toggleLatLng)
        ? seg.toggleLatLng[1]
        : (seg.latlngs[0][1] + seg.latlngs[1][1]) / 2;
      const key = `${sourceLat.toFixed(6)},${sourceLon.toFixed(6)}`;
      if (!sideMap.has(key)) sideMap.set(key, { sourceLat, sourceLon, segments: [] });
      sideMap.get(key).segments.push(seg);
    });
    const sideList = Array.from(sideMap.values());
    sideList.forEach((side) => {
      const n = pickDominantSideNormal(side);
      side.evalNx = n.nx;
      side.evalNy = n.ny;
    });
    return sideList;
  }

  function computeDaySummaryHours(isoDate) {
    const p = parseIsoDate(isoDate);
    if (!p) return { hours: 0, maxHours: 0, ratio: 0 };
    const sideList = buildSelectedSideNormals();
    if (!sideList.length) return { hours: 0, maxHours: 0, ratio: 0 };
    const baseDate = new Date(p.y, p.m, p.d);
    const stepMinutes = 5;
    const minAlt = (6 * Math.PI) / 180;
    const cosEdge = Math.sin((6 * Math.PI) / 180);
    let litBuckets = 0;
    for (let mins = 0; mins < 24 * 60; mins += stepMinutes) {
      const t = new Date(baseDate.getTime());
      t.setHours(Math.floor(mins / 60), mins % 60, 0, 0);
      const pos = SunCalc.getPosition(t, currentCenterLat, currentCenterLon);
      if (pos.altitude <= minAlt) continue;
      const bearingFromNorth = pos.azimuth + Math.PI;
      const sx = Math.sin(bearingFromNorth);
      const sy = Math.cos(bearingFromNorth);
      let anyLit = false;
      for (let i = 0; i < sideList.length; i++) {
        const side = sideList[i];
        const cosTheta = side.evalNx * sx + side.evalNy * sy;
        if (cosTheta < cosEdge) continue;
        const occluded = side.segments.some((seg) => isSegmentOccluded(seg, sx, sy, pos.altitude));
        if (!occluded) {
          anyLit = true;
          break;
        }
      }
      if (anyLit) litBuckets += 1;
    }
    const hours = (litBuckets * stepMinutes) / 60;
    const times = SunCalc.getTimes(baseDate, currentCenterLat, currentCenterLon);
    const sr = times && times.sunrise instanceof Date ? times.sunrise : null;
    const ss = times && times.sunset instanceof Date ? times.sunset : null;
    let maxHours = 0;
    if (sr && ss && ss.getTime() > sr.getTime()) {
      maxHours = (ss.getTime() - sr.getTime()) / 3600000;
    } else {
      const noonPos = SunCalc.getPosition(new Date(baseDate.getTime() + 12 * 3600000), currentCenterLat, currentCenterLon);
      maxHours = noonPos.altitude > 0 ? 24 : 0;
    }
    const ratio = maxHours > 0 ? Math.max(0, Math.min(1, hours / maxHours)) : 0;
    return { hours, maxHours, ratio };
  }

  function updateDaySummaryUI(isoDate) {
    if (!daySummaryBlockEl || !daySummaryHoursEl || !daySummaryGaugeEl) return;
    const chosenIso = isoDate || daySummarySelectedIso || getTodayIsoDate();
    daySummarySelectedIso = chosenIso;
    if (daySummaryDatePicker) daySummaryDatePicker.value = chosenIso;
    const p = parseIsoDate(chosenIso);
    const todayIso = getTodayIsoDate();
    if (daySummaryDateBtn) {
      if (chosenIso === todayIso) {
        daySummaryDateBtn.textContent = 'Täna';
      } else if (p) {
        daySummaryDateBtn.textContent = `${String(p.d).padStart(2, '0')}.${String(p.m + 1).padStart(2, '0')}.${p.y}`;
      } else {
        daySummaryDateBtn.textContent = 'Täna';
      }
    }
    const summary = computeDaySummaryHours(chosenIso);
    daySummaryHoursEl.textContent = `${summary.hours.toFixed(1)}h valgust.`;
    daySummaryGaugeEl.style.setProperty('--fill', String(summary.ratio));
  }

  function placeFirstHitMarker(result) {
    if (!result || !Array.isArray(result.rays) || !result.rays.length) return;
    clearFirstHitMarker();
    firstHitVisualLayer = L.layerGroup().addTo(map);
    if (Array.isArray(result.fans)) {
      result.fans.forEach((fan) => {
        const fromLat = isFinite(fan.sourceLat) ? fan.sourceLat : currentCenterLat;
        const fromLon = isFinite(fan.sourceLon) ? fan.sourceLon : currentCenterLon;
        const fromPt = map.latLngToContainerPoint(L.latLng(fromLat, fromLon));
        const start = ((fan.startBearingDeg % 360) + 360) % 360;
        const end = ((fan.endBearingDeg % 360) + 360) % 360;
        const span = (end - start + 360) % 360;
        if (span <= 0.01) return;
        const rays = Math.max(10, Math.min(40, Math.round(span / 2)));
        for (let i = 0; i <= rays; i++) {
          const t = rays === 0 ? 0 : i / rays;
          const bearing = (start + span * t + 360) % 360;
          const rad = (bearing * Math.PI) / 180;
          const rr = 56;
          const dx = Math.sin(rad) * rr;
          const dy = -Math.cos(rad) * rr;
          const targetPt = L.point(fromPt.x + dx, fromPt.y + dy);
          const targetLL = map.containerPointToLatLng(targetPt);
          const ray = L.polyline(
            [
              [fromLat, fromLon],
              [targetLL.lat, targetLL.lng],
            ],
            {
              color: '#facc15',
              weight: 2.5,
              opacity: 0.32,
              lineCap: 'round',
              interactive: false,
            }
          );
          firstHitVisualLayer.addLayer(ray);
        }
      });
    }
    result.rays.forEach((ray) => {
      addFixedPixelRay(firstHitVisualLayer, ray, {
        color: '#facc15',
        weight: 3,
        opacity: 0.95,
        radiusPx: 56,
        withTimeMarker: true,
      });
    });
    // Sweep overlay disabled: keep only static fan + boundary rays.
  }

  function getFootprintCentroidLatLng() {
    // Prefer true polygon centroid from last footprint geometry.
    if (
      lastFootprintGeoJSON &&
      lastFootprintGeoJSON.geometry &&
      lastFootprintGeoJSON.geometry.type === 'Polygon' &&
      Array.isArray(lastFootprintGeoJSON.geometry.coordinates) &&
      lastFootprintGeoJSON.geometry.coordinates.length &&
      typeof proj4 !== 'undefined'
    ) {
      const ring = lastFootprintGeoJSON.geometry.coordinates[0];
      if (Array.isArray(ring) && ring.length >= 4) {
        const proj = ring.map((p) => proj4('EPSG:4326', 'EPSG:3301', [p[0], p[1]]));
        let a2 = 0; // 2*area signed
        let cx = 0;
        let cy = 0;
        for (let i = 0; i < proj.length - 1; i++) {
          const x1 = proj[i][0];
          const y1 = proj[i][1];
          const x2 = proj[i + 1][0];
          const y2 = proj[i + 1][1];
          const cross = x1 * y2 - x2 * y1;
          a2 += cross;
          cx += (x1 + x2) * cross;
          cy += (y1 + y2) * cross;
        }
        if (Math.abs(a2) > 1e-9) {
          cx /= 3 * a2;
          cy /= 3 * a2;
          const back = proj4('EPSG:3301', 'EPSG:4326', [cx, cy]);
          return L.latLng(back[1], back[0]);
        }
      }
    }
    // Fallback to drawn bounds center, then API center.
    if (buildingLayer && buildingLayer.getBounds) {
      const b = buildingLayer.getBounds();
      if (b && b.isValid && b.isValid()) return b.getCenter();
    }
    return L.latLng(currentCenterLat, currentCenterLon);
  }

  function destinationFromBearing(latDeg, lonDeg, bearingDeg, distanceMeters) {
    const R = 6378137; // WGS84 sphere approximation
    const brng = (bearingDeg * Math.PI) / 180;
    const lat1 = (latDeg * Math.PI) / 180;
    const lon1 = (lonDeg * Math.PI) / 180;
    const dr = distanceMeters / R;
    const sinLat1 = Math.sin(lat1);
    const cosLat1 = Math.cos(lat1);
    const sinDr = Math.sin(dr);
    const cosDr = Math.cos(dr);
    const sinLat2 = sinLat1 * cosDr + cosLat1 * sinDr * Math.cos(brng);
    const lat2 = Math.asin(Math.max(-1, Math.min(1, sinLat2)));
    const y = Math.sin(brng) * sinDr * cosLat1;
    const x = cosDr - sinLat1 * Math.sin(lat2);
    const lon2 = lon1 + Math.atan2(y, x);
    return {
      lat: (lat2 * 180) / Math.PI,
      lon: ((((lon2 * 180) / Math.PI + 540) % 360) - 180),
    };
  }

  function computeFirstSunHitForSelectedSides() {
    if (!segments || !segments.length) return null;
    const selected = segments.filter((s) => s.hasWindow);
    if (!selected.length) return null;
    const year = 2024;
    const minAlt = (6 * Math.PI) / 180;
    const stepMinutes = 5;
    const fanBinSize = 3;
    const fanBinCount = Math.floor(360 / fanBinSize);
    // Derive a robust geometry center from segment midpoints (weighted by segment length)
    // instead of API center, which can be offset and flip outward-normal detection.
    let cpx = 0;
    let cpy = 0;
    let cw = 0;
    segments.forEach((seg) => {
      if (!seg || !seg.projMid || !isFinite(seg.projMid.x) || !isFinite(seg.projMid.y)) return;
      const w = isFinite(seg.length) && seg.length > 0 ? seg.length : 1;
      cpx += seg.projMid.x * w;
      cpy += seg.projMid.y * w;
      cw += w;
    });
    if (cw > 0) {
      cpx /= cw;
      cpy /= cw;
    } else if (typeof proj4 !== 'undefined') {
      const centerProj = proj4('EPSG:4326', 'EPSG:3301', [currentCenterLon, currentCenterLat]);
      cpx = centerProj[0];
      cpy = centerProj[1];
    }
    function angleDeltaDeg(fromDeg, toDeg) {
      let d = toDeg - fromDeg;
      while (d <= -180) d += 360;
      while (d > 180) d -= 360;
      return d;
    }

    const sideMap = new Map();
    selected.forEach((seg) => {
      const sourceLat = Array.isArray(seg.toggleLatLng) ? seg.toggleLatLng[0] : (seg.latlngs[0][0] + seg.latlngs[1][0]) / 2;
      const sourceLon = Array.isArray(seg.toggleLatLng) ? seg.toggleLatLng[1] : (seg.latlngs[0][1] + seg.latlngs[1][1]) / 2;
      const key = `${sourceLat.toFixed(6)},${sourceLon.toFixed(6)}`;
      if (!sideMap.has(key)) {
        sideMap.set(key, { key, sourceLat, sourceLon, segments: [] });
      }
      sideMap.get(key).segments.push(seg);
    });
    const sideList = Array.from(sideMap.values());
    sideList.forEach((side) => {
      side.startEventsByInterval = new Map(); // intervalIdx -> [{...hit}]
      side.endEventsByInterval = new Map(); // intervalIdx -> [{...hit}]
      side.intervalProfiles = new Map(); // intervalIdx -> { litCount[], clearCount[] }
      const n = pickDominantSideNormal(side);
      side.evalNx = n.nx;
      side.evalNy = n.ny;
    });

    function pushIntervalEvent(map, idx, hit) {
      if (!map.has(idx)) map.set(idx, []);
      map.get(idx).push(hit);
    }
    function ensureIntervalProfile(side, idx) {
      if (!side.intervalProfiles.has(idx)) {
        side.intervalProfiles.set(idx, {
          litCount: new Array(fanBinCount).fill(0),
          clearCount: new Array(fanBinCount).fill(0),
        });
      }
      return side.intervalProfiles.get(idx);
    }

    function pickMinMaxAzEvents(events) {
      if (!Array.isArray(events) || !events.length) return { min: null, max: null };
      const ref = events[0].bearingDeg;
      events.forEach((d) => {
        d.unwrappedBearing = ref + angleDeltaDeg(ref, d.bearingDeg);
      });
      const min = events.reduce(
        (best, d) => (!best || d.unwrappedBearing < best.unwrappedBearing ? d : best),
        null
      );
      const max = events.reduce(
        (best, d) => (!best || d.unwrappedBearing > best.unwrappedBearing ? d : best),
        null
      );
      return { min, max };
    }

    for (let day = 0; day < 365; day++) {
      const baseDate = new Date(year, 0, 1 + day);
      sideList.forEach((side) => {
        side.dayIntervalIdx = -1;
        side.prevLit = false;
        side.prevHit = null;
      });
      for (let mins = 0; mins < 24 * 60; mins += stepMinutes) {
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        const t = new Date(baseDate.getTime());
        t.setHours(h, m, 0, 0);
        const pos = SunCalc.getPosition(t, currentCenterLat, currentCenterLon);
        const alt = pos.altitude;
        if (alt <= minAlt) continue;
        const az = pos.azimuth;
        const bearingFromNorth = az + Math.PI;
        const sx = Math.sin(bearingFromNorth);
        const sy = Math.cos(bearingFromNorth);
        const cosEdge = Math.sin((6 * Math.PI) / 180);
        sideList.forEach((side) => {
          let litHit = null;
          const cosTheta = side.evalNx * sx + side.evalNy * sy;
          if (cosTheta >= cosEdge) {
            const bearingDeg = ((bearingFromNorth * 180) / Math.PI + 360) % 360;
            litHit = {
              time: new Date(t.getTime()),
              minuteOfDay: mins,
              azimuth: az,
              bearingDeg,
              sourceLat: side.sourceLat,
              sourceLon: side.sourceLon,
            };
          }
          if (!side.prevLit && litHit) {
            side.dayIntervalIdx += 1;
            pushIntervalEvent(side.startEventsByInterval, side.dayIntervalIdx, litHit);
          }
          if (litHit && side.dayIntervalIdx >= 0) {
            const profile = ensureIntervalProfile(side, side.dayIntervalIdx);
            const b = ((litHit.bearingDeg % 360) + 360) % 360;
            const bin = Math.min(fanBinCount - 1, Math.max(0, Math.floor(b / fanBinSize)));
            profile.litCount[bin] += 1;
            const occluded = side.segments.some((seg) => isSegmentOccluded(seg, sx, sy, alt));
            if (!occluded) profile.clearCount[bin] += 1;
          }
          if (side.prevLit && !litHit && side.prevHit) {
            pushIntervalEvent(side.endEventsByInterval, side.dayIntervalIdx, side.prevHit);
          }
          side.prevLit = !!litHit;
          side.prevHit = litHit || side.prevHit;
        });
      }
      sideList.forEach((side) => {
        if (side.prevLit && side.prevHit && side.dayIntervalIdx >= 0) {
          // Day ended while still lit -> interval closes at final lit sample.
          pushIntervalEvent(side.endEventsByInterval, side.dayIntervalIdx, side.prevHit);
        }
        side.dayIntervalIdx = -1;
        side.prevLit = false;
        side.prevHit = null;
      });
    }
    const rays = [];
    const fans = [];
    const animationLines = [];
    let n = 1;
    const conservativeDayThreshold = Math.ceil(365 * 0.5); // >=50% of days
    function pickEventClosestBearing(events, targetBearingDeg) {
      if (!Array.isArray(events) || !events.length) return null;
      const target = ((targetBearingDeg % 360) + 360) % 360;
      let best = null;
      let bestDelta = Infinity;
      events.forEach((ev) => {
        const b = ((ev.bearingDeg % 360) + 360) % 360;
        const d = Math.abs(angleDeltaDeg(target, b));
        if (d < bestDelta) {
          bestDelta = d;
          best = ev;
        }
      });
      return best;
    }
    sideList.forEach((side, idx) => {
      const intervalIds = Array.from(
        new Set([
          ...Array.from(side.startEventsByInterval.keys()),
          ...Array.from(side.endEventsByInterval.keys()),
        ])
      ).sort((a, b) => a - b);
      intervalIds.forEach((intervalIdx) => {
        const starts = side.startEventsByInterval.get(intervalIdx) || [];
        const ends = side.endEventsByInterval.get(intervalIdx) || [];
        const profile = side.intervalProfiles.get(intervalIdx);
        const clear = profile && Array.isArray(profile.clearCount) ? profile.clearCount : [];
        const acceptedBins = [];
        for (let bi = 0; bi < clear.length; bi++) {
          if ((clear[bi] || 0) >= conservativeDayThreshold) acceptedBins.push(bi);
        }
        if (!acceptedBins.length) return;
        const startBin = acceptedBins[0];
        const endBin = acceptedBins[acceptedBins.length - 1];
        const startBearing = (startBin + 0.5) * fanBinSize;
        const endBearing = (endBin + 0.5) * fanBinSize;
        const allEvents = starts.concat(ends);
        const startEvent = pickEventClosestBearing(allEvents, startBearing);
        const endEvent = pickEventClosestBearing(allEvents, endBearing);
        if (startEvent && endEvent) {
          fans.push({
            sideIndex: idx + 1,
            intervalIndex: intervalIdx + 1,
            sourceLat: startEvent.sourceLat,
            sourceLon: startEvent.sourceLon,
            startBearingDeg: startBearing,
            endBearingDeg: endBearing,
            binSize: fanBinSize,
            litCount: profile ? profile.litCount : [],
            clearCount: profile ? profile.clearCount : [],
          });
        }
        if (startEvent) {
          rays.push({
            number: n++,
            label: `Külg ${idx + 1} · aken ${intervalIdx + 1} · algus`,
            time: startEvent.time,
            azimuth: startEvent.azimuth,
            bearingDeg: startBearing,
            sourceLat: startEvent.sourceLat,
            sourceLon: startEvent.sourceLon,
          });
        }
        if (endEvent) {
          rays.push({
            number: n++,
            label: `Külg ${idx + 1} · aken ${intervalIdx + 1} · lõpp`,
            time: endEvent.time,
            azimuth: endEvent.azimuth,
            bearingDeg: endBearing,
            sourceLat: endEvent.sourceLat,
            sourceLon: endEvent.sourceLon,
          });
        }
      });
    });
    const bucketMinutes = 5;
    const intraBucketStep = 5;
    for (let day = 0; day < 365; day++) {
      const baseDate = new Date(year, 0, 1 + day);
      for (let startMins = 0; startMins < 24 * 60; startMins += bucketMinutes) {
        sideList.forEach((side) => {
          let sumSin = 0;
          let sumCos = 0;
          let hits = 0;
          for (let sm = 0; sm < bucketMinutes; sm += intraBucketStep) {
            const mins = startMins + sm;
            const h = Math.floor(mins / 60);
            const m = mins % 60;
            const t = new Date(baseDate.getTime());
            t.setHours(h, m, 0, 0);
            const pos = SunCalc.getPosition(t, currentCenterLat, currentCenterLon);
            if (pos.altitude <= minAlt) continue;
            const bearingFromNorth = pos.azimuth + Math.PI;
            const sx = Math.sin(bearingFromNorth);
            const sy = Math.cos(bearingFromNorth);
            const cosEdge = Math.sin((6 * Math.PI) / 180);
            const cosTheta = side.evalNx * sx + side.evalNy * sy;
            if (cosTheta < cosEdge) continue;
            const occluded = side.segments.some((seg) => isSegmentOccluded(seg, sx, sy, pos.altitude));
            if (occluded) continue;
            sumSin += Math.sin(bearingFromNorth);
            sumCos += Math.cos(bearingFromNorth);
            hits += 1;
          }
          if (hits > 0) {
            const avgBearing = (Math.atan2(sumSin / hits, sumCos / hits) * 180) / Math.PI;
            animationLines.push({
              sourceLat: side.sourceLat,
              sourceLon: side.sourceLon,
              bearingDeg: (avgBearing + 360) % 360,
            });
          }
        });
      }
    }
    return { rays, fans, animationLines };
  }

  /** Graph hosts are flex containers; hide until SVG is injected to avoid empty layout gap. */
  function syncReportGraphVisibility() {
    if (sunReportGraphic) {
      const has = !!(
        sunReportGraphicMount &&
        sunReportGraphicMount.innerHTML &&
        sunReportGraphicMount.innerHTML.trim()
      );
      sunReportGraphic.style.display = has ? 'flex' : 'none';
    }
    if (sunTimeProfile) {
      const has = !!(sunTimeProfile.innerHTML && sunTimeProfile.innerHTML.trim());
      sunTimeProfile.style.display = has ? 'flex' : 'none';
    }
    if (sunHoursSplitWrap) {
      const has = !!(
        sunHoursSplitMount &&
        sunHoursSplitMount.innerHTML &&
        sunHoursSplitMount.innerHTML.trim()
      );
      sunHoursSplitWrap.style.display = has ? 'flex' : 'none';
    }
  }

  let analysisDeckScrollListenerBound = false;
  const ANALYSIS_DECK_SLIDE_COUNT = 4;

  function hideAnalysisDeck() {
    if (!analysisDeck) return;
    analysisDeck.style.display = 'none';
    if (analysisDeckViewport) analysisDeckViewport.scrollLeft = 0;
    if (analysisDeckDots) {
      analysisDeckDots.innerHTML = '';
    }
    destroyPanelBurnFootprint();
  }

  function updateAnalysisDeckDots(activeIdx) {
    if (!analysisDeckDots) return;
    const buttons = analysisDeckDots.querySelectorAll('.analysis-deck-dot');
    buttons.forEach((btn, i) => {
      btn.setAttribute('aria-current', i === activeIdx ? 'true' : 'false');
    });
  }

  function syncAnalysisDeckDotsFromScroll() {
    if (!analysisDeckViewport || !analysisDeckDots) return;
    const w = analysisDeckViewport.clientWidth;
    if (w < 1) return;
    const idx = Math.min(
      ANALYSIS_DECK_SLIDE_COUNT - 1,
      Math.max(0, Math.round(analysisDeckViewport.scrollLeft / w))
    );
    updateAnalysisDeckDots(idx);
  }

  function scrollToAnalysisSlide(index, opts) {
    const instant = opts && opts.instant;
    if (!analysisDeckViewport) return;
    const w = analysisDeckViewport.clientWidth;
    const left = Math.max(0, index) * w;
    if (instant) {
      analysisDeckViewport.scrollLeft = left;
    } else {
      analysisDeckViewport.scrollTo({ left, behavior: 'smooth' });
    }
    updateAnalysisDeckDots(Math.min(ANALYSIS_DECK_SLIDE_COUNT - 1, Math.max(0, index)));
  }

  function bindAnalysisDeckScrollSync() {
    if (analysisDeckScrollListenerBound || !analysisDeckViewport) return;
    analysisDeckScrollListenerBound = true;
    analysisDeckViewport.addEventListener('scroll', syncAnalysisDeckDotsFromScroll, { passive: true });
  }

  function initAnalysisDeckDots() {
    if (!analysisDeckDots || !analysisDeckViewport) return;
    analysisDeckDots.innerHTML = '';
    for (let i = 0; i < ANALYSIS_DECK_SLIDE_COUNT; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'analysis-deck-dot';
      b.setAttribute('aria-label', 'Slaid ' + (i + 1));
      b.addEventListener('click', function () {
        scrollToAnalysisSlide(i, { instant: false });
      });
      analysisDeckDots.appendChild(b);
    }
    bindAnalysisDeckScrollSync();
    syncAnalysisDeckDotsFromScroll();
  }

  function revealAnalysisDeckAfterReport() {
    if (!analysisDeck) return;
    analysisDeck.style.display = 'block';
    initAnalysisDeckDots();
    scheduleRenderPanelBurnFootprint();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        scrollToAnalysisSlide(1, { instant: true });
      });
    });
  }

  function refreshAnalysisDeckIfStep4Visible() {
    if (!analysisDeck || !sunReportGraphic) return;
    const hasGraph = !!(
      sunReportGraphicMount &&
      sunReportGraphicMount.innerHTML &&
      sunReportGraphicMount.innerHTML.trim()
    );
    const step4Open = panelStep4Wrap && panelStep4Wrap.style.display === 'block';
    if (hasGraph && step4Open) {
      analysisDeck.style.display = 'block';
      initAnalysisDeckDots();
      scheduleRenderPanelBurnFootprint();
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          scrollToAnalysisSlide(1, { instant: true });
        });
      });
    }
  }

  // Simplified single-panel layout: analysis lives in #analysisDeck (horizontal slides, all breakpoints).
  if (selectedBlock && sunReportGraphic && sunTimeProfile) {
    const stepActionHost = selectionStepActionsEl || selectedBlock;
    if (calcSunBtn) {
      calcSunBtn.style.marginTop = '0';
      calcSunBtn.style.display = 'none';
      stepActionHost.appendChild(calcSunBtn);
    }
    if (windowStepMsg) {
      windowStepMsg.style.width = '100%';
      windowStepMsg.style.marginTop = '0';
      windowStepMsg.style.display = 'none';
    }
    if (sunReportGraphic) sunReportGraphic.style.removeProperty('margin-top');
    if (lightStoryEl) {
      lightStoryEl.style.marginTop = '0.35rem';
      lightStoryEl.style.marginBottom = '0.35rem';
    }
    if (sunTimeProfile) sunTimeProfile.style.marginTop = '0.35rem';
    syncReportGraphVisibility();
  }

  function setPreConfirmUI(reportReady) {
    const hasAnyWindows = Array.isArray(segments) && segments.some((s) => s.hasWindow);
    if (selectionStepCalloutEl) {
      selectionStepCalloutEl.style.display = reportReady ? 'none' : '';
    }
    if (selectionHintEl) {
      selectionHintEl.style.display = reportReady ? 'none' : '';
    }
    if (selectionStepActionsEl) {
      selectionStepActionsEl.style.display = reportReady ? 'none' : '';
    }
    if (daySummaryBlockEl) {
      daySummaryBlockEl.style.display = reportReady ? 'flex' : 'none';
      if (reportReady) updateDaySummaryUI(daySummarySelectedIso || getTodayIsoDate());
    }
    if (calcSunBtn) {
      calcSunBtn.style.display = reportReady ? 'none' : 'inline-flex';
      calcSunBtn.classList.toggle('ready', !!hasAnyWindows);
    }
    if (analysisDeck && !reportReady) {
      hideAnalysisDeck();
    }
    if (windowStepMsg) {
      if (reportReady) {
        windowStepMsg.textContent = '';
        windowStepMsg.className = 'message';
        windowStepMsg.style.display = 'none';
      } else {
        const hasText = !!(windowStepMsg.textContent && windowStepMsg.textContent.trim());
        if (hasText && selectionStepActionsEl && windowStepMsg.parentElement !== selectionStepActionsEl) {
          selectionStepActionsEl.appendChild(windowStepMsg);
        }
        windowStepMsg.style.display = hasText ? '' : 'none';
      }
    }
  }

  const map = L.map('map', {
    center: [59.437, 24.7536],
    zoom: 16,
    zoomControl: false,
  });

  // Dedicated panes so segments and labels are always on top
  map.createPane('segments');
  map.getPane('segments').style.zIndex = 650;
  map.getPane('segments').style.pointerEvents = 'none';

  map.createPane('segment-labels');
  map.getPane('segment-labels').style.zIndex = 700;
  map.getPane('segment-labels').style.pointerEvents = 'none';

  map.createPane('window-toggles');
  map.getPane('window-toggles').style.zIndex = 720;
  map.getPane('window-toggles').style.pointerEvents = 'auto';

  // Carto Voyager: calmer than full OSM Mapnik; still shows housenumbers where OSM has them
  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: 'abcd',
    maxZoom: 22,
    maxNativeZoom: 20,
  }).addTo(map);

  let buildingLayer = null;
  let segmentLayerGroup = null;
  let currentCenterLat = 59.437;
  let currentCenterLon = 24.7536;
  let segments = [];
  let sunriseTime = null;
  let sunsetTime = null;
  let baselineMaxDaylightYear = null;
  let baselineSunStats = null;
  let baselineDarkWindows = null;
  let currentBuildingHeight = 10; // meters, fallback
  let shadowPolygon = null;
  /** Stops the “dummy analysis” sun/shadow sweep on the map when set. */
  let activeAnalysisShadowPreviewStop = null;
  /** Same segment-group refs as on the map; used to sync panel toggle icons. */
  let panelBurnToggleGroups = [];
  let neighborBuildings = []; // projected geometry for 200m occlusion
  let neighborsReadyPromise = null;
  let targetBuildingId = null;
  let neighborLayerGroup = null;
  let baselineSunReportMaxCacheKey = null;
  const SAVED_PROFILES_KEY = 'kusvalgusSavedProfilesV1';

  // EPSG:3301 definition (same as backend)
  if (typeof proj4 !== 'undefined') {
    proj4.defs(
      'EPSG:3301',
      '+proj=lcc +lat_0=57.51755393055556 +lon_0=24.0 +lat_1=59.33333333333334 +lat_2=58.0 +x_0=500000 +y_0=6375000 +datum=GRS80 +units=m +no_defs'
    );
  }

  function setMessage(text, type) {
    msgEl.textContent = text || '';
    msgEl.className = 'message' + (type ? ' ' + type : '');
  }

  function setStats(text) {
    statsEl.textContent = text || '';
  }

  function setSaveProfileMessage(text, type) {
    if (!saveProfileMsg) return;
    saveProfileMsg.textContent = text || '';
    saveProfileMsg.className = 'message' + (type ? ' ' + type : '');
  }

  function readSavedProfiles() {
    try {
      const raw = localStorage.getItem(SAVED_PROFILES_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function writeSavedProfiles(arr) {
    try {
      localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(arr));
      return true;
    } catch (e) {
      return false;
    }
  }

  function chooseProfileCategory() {
    const answer = window.prompt(
      'Vali kategooria (sisesta number):\n1 = Valgusküllane\n2 = Õhtupäike\n3 = Hommikupäike\n4 = Päevapäike',
      '1'
    );
    if (answer == null) return null;
    const n = Number(String(answer).trim());
    if (!Number.isInteger(n) || n < 1 || n > 4) return null;
    const labels = {
      1: 'Valgusküllane',
      2: 'Õhtupäike',
      3: 'Hommikupäike',
      4: 'Päevapäike',
    };
    return { categoryValue: n, categoryLabel: labels[n] };
  }

  async function saveCurrentProfileSnapshot() {
    if (!sunReportGraphic || !sunTimeProfile) return { ok: false, reason: 'Graph not ready' };
    const circularSvg = (sunReportGraphicMount && sunReportGraphicMount.innerHTML) || '';
    const timeSvg = sunTimeProfile.innerHTML || '';
    if (!circularSvg.trim() || !timeSvg.trim()) {
      return { ok: false, reason: 'No graph output yet' };
    }

    const choice = chooseProfileCategory();
    if (!choice) return { ok: false, reason: 'cancelled' };

    const stats = computeSelectedSunStats();
    const selectedHours = stats ? Math.round(stats.totalSelectedYear || 0) : null;
    const maxHours = stats ? Math.round(stats.totalMaxYear || 0) : null;

    const record = {
      id: Date.now(),
      savedAt: new Date().toISOString(),
      address: selectedAddressEl ? selectedAddressEl.textContent || '' : '',
      categoryValue: choice.categoryValue,
      categoryLabel: choice.categoryLabel,
      circularSvg,
      timeSvg,
      selectedHours,
      maxHours,
    };

    // Save to localStorage first (fast path in browser).
    const list = readSavedProfiles();
    list.unshift(record);
    const trimmed = list.slice(0, 16);
    const okLocal = writeSavedProfiles(trimmed);

    // Also persist to project folder via backend for fallback.
    let okServer = false;
    try {
      let resp = await fetch('/api/saveProfileSnapshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
      });
      if (!resp.ok && resp.status === 404) {
        resp = await fetch('/.netlify/functions/saveProfileSnapshot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(record),
        });
      }
      okServer = !!resp.ok;
    } catch (e) {
      okServer = false;
    }

    if (okLocal || okServer) {
      return { ok: true, categoryLabel: choice.categoryLabel };
    }
    return { ok: false, reason: 'storage failed' };
  }

  function centerKey() {
    // Round to avoid tiny float diffs forcing recompute.
    return `${Number(currentCenterLat).toFixed(6)},${Number(currentCenterLon).toFixed(6)}`;
  }

  function ensureDateDefault() {
    if (!dateInput) return;
    if (!dateInput.value) {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      dateInput.value = `${yyyy}-${mm}-${dd}`;
    }
  }

  ensureDateDefault();

  function updateSunTimesForDate() {
    if (!dateInput) return;
    ensureDateDefault();
    const dateStr = dateInput.value;
    if (!dateStr) return;
    const baseDate = new Date(`${dateStr}T00:00:00`);
    const times = SunCalc.getTimes(baseDate, currentCenterLat, currentCenterLon);
    sunriseTime = times.sunrise;
    sunsetTime = times.sunset;
  }

  function updateShadowFromSlider() {
    if (!sunriseTime || !sunsetTime || !timeSlider) return;
    const f = parseFloat(timeSlider.value);
    if (!isFinite(f)) return;
    const t = new Date(sunriseTime.getTime() + f * (sunsetTime.getTime() - sunriseTime.getTime()));
    drawShadowAtTime(t);
    if (timeLabel) {
      const hh = String(t.getHours()).padStart(2, '0');
      const mm = String(t.getMinutes()).padStart(2, '0');
      let angleText = '';
      try {
        const pos = SunCalc.getPosition(t, currentCenterLat, currentCenterLon);
        const altDeg = (pos.altitude * 180) / Math.PI;
        angleText = ' · päikese kõrgus: ' + altDeg.toFixed(1) + '°';
      } catch (e) {
        angleText = '';
      }
      timeLabel.textContent = 'Kell: ' + hh + ':' + mm + angleText;
    }
  }

  function clearSegments() {
    if (segmentLayerGroup) {
      map.removeLayer(segmentLayerGroup);
      segmentLayerGroup = null;
    }
    if (windowToggleLayerGroup) {
      map.removeLayer(windowToggleLayerGroup);
      windowToggleLayerGroup = null;
    }
    segments = [];
    setStats('');
    if (shadowPolygon) {
      map.removeLayer(shadowPolygon);
      shadowPolygon = null;
    }
  }

  const sunIconSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="40" height="40" style="display:block;"><circle cx="12" cy="12" r="4" fill="#eab308" stroke="#ca8a04" stroke-width="1.2"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" stroke="#eab308" stroke-width="1.2" stroke-linecap="round"/></svg>';
  function iconForWindowToggle(hasWindow) {
    return L.divIcon({
      className: 'window-toggle',
      html:
        hasWindow
          ? '<div class="window-toggle-sun" style="cursor:pointer;filter:drop-shadow(0 0 2px #fff);">' + sunIconSvg + '</div>'
          : '<div class="window-toggle-dot" style="width:14px;height:14px;border-radius:50%;border:2px solid #9ca3af;background:transparent;cursor:pointer;box-shadow:0 0 0 2px #fff;"></div>',
      iconSize: hasWindow ? [40, 40] : [14, 14],
      iconAnchor: hasWindow ? [20, 20] : [7, 7],
    });
  }

  function panelBurnToggleButtonHtml(hasWindow) {
    if (hasWindow) {
      return (
        '<div class="window-toggle-sun" style="cursor:pointer;filter:drop-shadow(0 0 3px #fff);width:44px;height:44px;display:flex;align-items:center;justify-content:center;">' +
        sunIconSvg +
        '</div>'
      );
    }
    return (
      '<div class="window-toggle-dot" style="width:22px;height:22px;border-radius:50%;border:2.5px solid #9ca3af;background:transparent;box-shadow:0 0 0 3px #fff;box-sizing:border-box;"></div>'
    );
  }

  function svgStrokeFromLeafletWeight(w) {
    const weight = w != null && isFinite(w) ? w : 3;
    return String(Math.max(1.8, Math.min(16, weight * 1.25)));
  }

  /** Wall-picker look only (#9ca3af / #eab308, w 3/4) — not post-analysis sun exposure colours. */
  function syncPanelBurnFromMap() {
    if (!panelFootprintBurnEl) return;
    segments.forEach((seg, i) => {
      const el = panelFootprintBurnEl.querySelector('[data-seg-index="' + i + '"]');
      if (!el) return;
      el.setAttribute('stroke', seg.hasWindow ? '#eab308' : '#9ca3af');
      el.setAttribute('stroke-width', svgStrokeFromLeafletWeight(seg.hasWindow ? 4 : 3));
    });
  }

  function syncPanelBurnToggleButtons() {
    if (!panelFootprintBurnEl) return;
    panelBurnToggleGroups.forEach((g, idx) => {
      const btn = panelFootprintBurnEl.querySelector('[data-panel-toggle="' + idx + '"]');
      if (!btn) return;
      btn.innerHTML = panelBurnToggleButtonHtml(g.segments.some((s) => s.hasWindow));
    });
  }

  function refreshAnalysisAfterWallToggle() {
    baselineSunStats = null;
    baselineMaxDaylightYear = null;
    const stats = computeSelectedSunStats();
    const analysisVisible =
      !!selectedBlock &&
      (typeof window.getComputedStyle === 'function'
        ? window.getComputedStyle(selectedBlock).display !== 'none'
        : selectedBlock.style.display !== 'none');
    const reportReady =
      !!selectedStep2Block &&
      (typeof window.getComputedStyle === 'function'
        ? window.getComputedStyle(selectedStep2Block).display !== 'none'
        : selectedStep2Block.style.display !== 'none');

    if (stats && analysisVisible && reportReady) {
      updateLightSummary(stats);
      renderSunReportGraphic();
      renderSunTimeProfile(stats);
    }
    if (analysisVisible) {
      setPreConfirmUI(!!reportReady);
    }
    syncPanelBurnFromMap();
    syncPanelBurnToggleButtons();
  }

  function groupSegmentsByWallDirection() {
    const angleThreshold = (15 * Math.PI) / 180;
    const groups = [];
    let currentGroup = null;
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (!currentGroup) {
        currentGroup = { segments: [seg], dir: [...seg.normal] };
        continue;
      }
      const [nx, ny] = seg.normal;
      const [gx, gy] = currentGroup.dir;
      const dot = nx * gx + ny * gy;
      const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
      if (angle < angleThreshold) {
        currentGroup.segments.push(seg);
      } else {
        groups.push(currentGroup);
        currentGroup = { segments: [seg], dir: [...seg.normal] };
      }
    }
    if (currentGroup) groups.push(currentGroup);
    return groups;
  }

  function getWindowToggleLengthThreshold(zoomForThreshold) {
    let perimeter = 0;
    segments.forEach((seg) => {
      perimeter += seg.length || 0;
    });
    const baseRatio = 0.03;
    const referenceZoom = 18;
    const z =
      zoomForThreshold != null && isFinite(zoomForThreshold) ? zoomForThreshold : referenceZoom;
    let ratio = baseRatio * Math.pow(2, referenceZoom - z);
    ratio = Math.max(0.01, Math.min(0.06, ratio));
    return perimeter * ratio;
  }

  function addWindowToggles() {
    if (windowToggleLayerGroup) {
      map.removeLayer(windowToggleLayerGroup);
      windowToggleLayerGroup = null;
    }
    if (!segments.length) return;
    segments.forEach((s) => {
      s.toggleLatLng = null;
    });
    const groups = groupSegmentsByWallDirection();
    const lengthThreshold = getWindowToggleLengthThreshold(
      typeof map.getZoom === 'function' ? map.getZoom() : 18
    );

    windowToggleLayerGroup = new L.LayerGroup();
    groups.forEach((g) => {
      let groupLen = 0;
      let anchorSeg = null;
      g.segments.forEach((seg) => {
        groupLen += seg.length || 0;
        if (!anchorSeg || (seg.length || 0) > (anchorSeg.length || 0)) anchorSeg = seg;
      });
      if (groupLen <= lengthThreshold || !anchorSeg) return;
      const [ap1, ap2] = anchorSeg.latlngs;
      const midLat = (ap1[0] + ap2[0]) / 2;
      const midLon = (ap1[1] + ap2[1]) / 2;
      const anyHasWindow = g.segments.some((s) => s.hasWindow);
      g.segments.forEach((s) => {
        s.toggleLatLng = [midLat, midLon];
      });
      const m = L.marker([midLat, midLon], {
        icon: iconForWindowToggle(anyHasWindow),
        pane: 'window-toggles',
      }).addTo(windowToggleLayerGroup);
      m.on('click', function () {
        const nowHasWindow = !g.segments.some((s) => s.hasWindow);
        g.segments.forEach((s) => {
          s.hasWindow = nowHasWindow;
          if (s.layer) {
            s.layer.setStyle({
              color: s.hasWindow ? '#eab308' : '#9ca3af',
              weight: s.hasWindow ? 4 : 3,
            });
          }
        });
        m.setIcon(iconForWindowToggle(nowHasWindow));
        refreshAnalysisAfterWallToggle();
      });
    });
    windowToggleLayerGroup.addTo(map);
  }

  function destroyPanelBurnFootprint() {
    panelBurnToggleGroups = [];
    if (panelFootprintBurnEl) {
      panelFootprintBurnEl.innerHTML = '';
    }
  }

  function getBuildingFootprintOuterRingLngLat() {
    const gj = lastFootprintGeoJSON;
    if (!gj || !gj.geometry) return null;
    const g = gj.geometry;
    if (g.type === 'Polygon' && Array.isArray(g.coordinates) && g.coordinates[0]) {
      return g.coordinates[0];
    }
    if (g.type === 'MultiPolygon' && Array.isArray(g.coordinates) && g.coordinates[0]) {
      const first = g.coordinates[0];
      return Array.isArray(first) && first[0] ? first[0] : null;
    }
    return null;
  }

  const PANEL_BURN_VB = 1000;

  function panelBurnProj(lat, lon) {
    if (typeof proj4 !== 'undefined') {
      const r = proj4('EPSG:4326', 'EPSG:3301', [lon, lat]);
      return { x: r[0], y: r[1] };
    }
    return { x: lon, y: lat };
  }

  function computePanelBurnBounds() {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    function ext(x, y) {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
    if (!segments.length) return null;
    segments.forEach((seg) => {
      seg.latlngs.forEach((ll) => {
        const p = panelBurnProj(ll[0], ll[1]);
        ext(p.x, p.y);
      });
    });
    const fpRing = getBuildingFootprintOuterRingLngLat();
    if (fpRing) {
      fpRing.forEach((coord) => {
        const lon = coord[0];
        const lat = coord[1];
        const p = panelBurnProj(lat, lon);
        ext(p.x, p.y);
      });
    }
    if (!isFinite(minX) || !isFinite(minY)) return null;
    const w = maxX - minX;
    const h = maxY - minY;
    const pad = Math.max(w, h) * 0.1 || 8;
    return { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
  }

  function llToPanelBurnSvgXY(lat, lon, b) {
    const p = panelBurnProj(lat, lon);
    const bw = b.maxX - b.minX;
    const bh = b.maxY - b.minY;
    const sx = (PANEL_BURN_VB * (p.x - b.minX)) / bw;
    const sy = PANEL_BURN_VB * (1 - (p.y - b.minY) / bh);
    return [sx, sy];
  }

  function renderPanelBurnFootprint() {
    destroyPanelBurnFootprint();
    if (!panelFootprintBurnEl || !segments.length) return;
    const b = computePanelBurnBounds();
    if (!b) return;

    const zSnap = typeof map.getZoom === 'function' ? map.getZoom() : 18;
    const lengthThreshold = getWindowToggleLengthThreshold(zSnap);
    const wallGroups = groupSegmentsByWallDirection();

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + PANEL_BURN_VB + ' ' + PANEL_BURN_VB);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    const drawRing = getBuildingFootprintOuterRingLngLat();
    if (drawRing) {
      const pts = drawRing
        .map((coord) => {
          const lon = coord[0];
          const lat = coord[1];
          const xy = llToPanelBurnSvgXY(lat, lon, b);
          return xy[0].toFixed(2) + ',' + xy[1].toFixed(2);
        })
        .join(' ');
      const poly = document.createElementNS(svgNS, 'polygon');
      poly.setAttribute('points', pts);
      poly.setAttribute('class', 'pf-outline');
      svg.appendChild(poly);
    }

    segments.forEach((seg, segIdx) => {
      const [sx1, sy1] = llToPanelBurnSvgXY(seg.latlngs[0][0], seg.latlngs[0][1], b);
      const [sx2, sy2] = llToPanelBurnSvgXY(seg.latlngs[1][0], seg.latlngs[1][1], b);
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('class', 'pf-seg');
      line.setAttribute('data-seg-index', String(segIdx));
      line.setAttribute('x1', sx1.toFixed(2));
      line.setAttribute('y1', sy1.toFixed(2));
      line.setAttribute('x2', sx2.toFixed(2));
      line.setAttribute('y2', sy2.toFixed(2));
      line.setAttribute('stroke', seg.hasWindow ? '#eab308' : '#9ca3af');
      line.setAttribute('stroke-width', svgStrokeFromLeafletWeight(seg.hasWindow ? 4 : 3));
      svg.appendChild(line);
    });

    let toggleIdx = 0;
    wallGroups.forEach((g) => {
      let groupLen = 0;
      let anchorSeg = null;
      g.segments.forEach((seg) => {
        groupLen += seg.length || 0;
        if (!anchorSeg || (seg.length || 0) > (anchorSeg.length || 0)) anchorSeg = seg;
      });
      if (groupLen <= lengthThreshold || !anchorSeg) return;

      panelBurnToggleGroups.push(g);

      const [ap1, ap2] = anchorSeg.latlngs;
      const midLat = (ap1[0] + ap2[0]) / 2;
      const midLon = (ap1[1] + ap2[1]) / 2;
      const [cx, cy] = llToPanelBurnSvgXY(midLat, midLon, b);
      const hasW = g.segments.some((s) => s.hasWindow);
      const foSize = hasW ? 64 : 52;
      const fo = document.createElementNS(svgNS, 'foreignObject');
      fo.setAttribute('x', String(cx - foSize / 2));
      fo.setAttribute('y', String(cy - foSize / 2));
      fo.setAttribute('width', String(foSize));
      fo.setAttribute('height', String(foSize));
      fo.setAttribute('data-panel-toggle-wrap', '1');

      const wrap = document.createElement('div');
      wrap.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
      wrap.style.width = '100%';
      wrap.style.height = '100%';
      wrap.style.display = 'flex';
      wrap.style.alignItems = 'center';
      wrap.style.justifyContent = 'center';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('data-panel-toggle', String(toggleIdx));
      btn.setAttribute(
        'aria-label',
        hasW ? 'Eemalda aknad sellelt küljelt' : 'Märgi aken sellel küljel'
      );
      btn.innerHTML = panelBurnToggleButtonHtml(hasW);

      const gRef = g;
      btn.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        const nowHasWindow = !gRef.segments.some((s) => s.hasWindow);
        gRef.segments.forEach((s) => {
          s.hasWindow = nowHasWindow;
          if (s.layer) {
            s.layer.setStyle({
              color: s.hasWindow ? '#eab308' : '#9ca3af',
              weight: s.hasWindow ? 4 : 3,
            });
          }
        });
        addWindowToggles();
        refreshAnalysisAfterWallToggle();
      });

      wrap.appendChild(btn);
      fo.appendChild(wrap);
      svg.appendChild(fo);
      toggleIdx += 1;
    });

    panelFootprintBurnEl.appendChild(svg);
  }

  function scheduleRenderPanelBurnFootprint() {
    if (!panelFootprintBurnEl) return;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        renderPanelBurnFootprint();
      });
    });
  }

  /**
   * Padding for fitBounds. When the building flow panel is open, reserve the area it covers
   * so the building is centered in the free map region above the panel (all viewports).
   */
  function getViewportPadding() {
    const pad = 32;
    const H = window.innerHeight;
    const buildingPanelOpen =
      !!selectedBlock &&
      !!step1Block &&
      selectedBlock.style.display !== 'none' &&
      step1Block.style.display === 'none';

    if (!buildingPanelOpen || !panelWrapperEl) {
      return {
        paddingTopLeft: [pad, pad],
        paddingBottomRight: [pad, pad],
      };
    }

    const pr = panelWrapperEl.getBoundingClientRect();
    if (!pr.height || pr.top < pad) {
      return {
        paddingTopLeft: [pad, pad],
        paddingBottomRight: [pad, pad],
      };
    }

    const topPad = pad;
    const bottomPad = Math.max(pad, Math.round(H + topPad - pr.top));
    return {
      paddingTopLeft: [pad, topPad],
      paddingBottomRight: [pad, bottomPad],
    };
  }

  /** Run after panel DOM/layout updates so padding uses the current panel height. */
  function fitMapToBuildingBounds(bounds, options) {
    if (!bounds || !bounds.isValid()) return;
    const maxZoom = (options && options.maxZoom) || 18;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        map.fitBounds(bounds, {
          ...getViewportPadding(),
          maxZoom,
        });
      });
    });
  }

  function computeSegments(footprint) {
    clearSegments();
    const rings = footprint.coordinates; // GeoJSON: [outerRing, hole1, hole2, ...]
    if (!Array.isArray(rings) || rings.length === 0) return;

    // Use building center for solar position
    currentCenterLat = footprint.center[0];
    currentCenterLon = footprint.center[1];

    // Reset sun times for this location/date
    updateSunTimesForDate();

    function projectRing(ring3301Like) {
      // ring3301Like: [ [lon,lat], ... ]
      return ring3301Like.map((p) => {
        const lon = p[0];
        const lat = p[1];
        if (typeof proj4 !== 'undefined') {
          const r = proj4('EPSG:4326', 'EPSG:3301', [lon, lat]);
          return { x: r[0], y: r[1], lon, lat };
        }
        return { x: lon, y: lat, lon, lat };
      });
    }

    // Project rings + compute signed areas to identify outer ring vs holes.
    const projRings = rings.map((ring) => projectRing(ring));
    const signedAreas = projRings.map((pr) => {
      if (!Array.isArray(pr) || pr.length < 4) return 0;
      let a = 0;
      for (let i = 0; i < pr.length - 1; i++) {
        const p1 = pr[i];
        const p2 = pr[i + 1];
        a += p1.x * p2.y - p2.x * p1.y;
      }
      return a;
    });

    // Outer ring = largest absolute area.
    let outerIdx = 0;
    let outerAbs = Math.abs(signedAreas[0] || 0);
    for (let i = 1; i < signedAreas.length; i++) {
      const absA = Math.abs(signedAreas[i] || 0);
      if (absA > outerAbs) {
        outerAbs = absA;
        outerIdx = i;
      }
    }

    // Build segments for every ring (outer + holes), orienting normals so that
    // normals point toward the "outside" of the building: for outer ring that's
    // outside the building, for hole rings that's into the courtyard.
    for (let ringIdx = 0; ringIdx < projRings.length; ringIdx++) {
      const projRing = projRings[ringIdx];
      if (!Array.isArray(projRing) || projRing.length < 4) continue;

      const area = signedAreas[ringIdx] || 0;
      const ccw = area >= 0;
      const isHole = ringIdx !== outerIdx;

      for (let i = 0; i < projRing.length - 1; i++) {
        const p1 = projRing[i];
        const p2 = projRing[i + 1];

        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const segLen = Math.sqrt(dx * dx + dy * dy);
        if (!isFinite(segLen) || segLen === 0) continue;

        // Tangent is (dx, dy).
        // For a ring oriented CCW, outward normal is clockwise rotation (dy, -dx).
        // For CW, outward normal is counter-clockwise rotation (-dy, dx).
        let nx;
        let ny;
        if (ccw) {
          nx = dy;
          ny = -dx;
        } else {
          nx = -dy;
          ny = dx;
        }

        // If this ring is a hole, flip normals so they point into the courtyard.
        if (isHole) {
          nx = -nx;
          ny = -ny;
        }

        const nlen = Math.sqrt(nx * nx + ny * ny);
        if (nlen === 0) continue;
        nx /= nlen;
        ny /= nlen;

        segments.push({
          latlngs: [
            [p1.lat, p1.lon],
            [p2.lat, p2.lon],
          ],
          normal: [nx, ny],
          // Segment endpoints in EPSG:3301 for self-occlusion tests.
          projA: { x: p1.x, y: p1.y },
          projB: { x: p2.x, y: p2.y },
          // Projected midpoint for ray intersection math (EPSG:3301)
          projMid: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 },
          length: segLen,
          score: 0,
          hours: 0,
          hasWindow: false,
        });
      }
    }

    segmentLayerGroup = new L.LayerGroup();
    segments.forEach((seg) => {
      const poly = L.polyline(seg.latlngs, {
        color: '#9ca3af',
        weight: 3,
        pane: 'segments',
      });
      seg.layer = poly;
      segmentLayerGroup.addLayer(poly);
    });
    segmentLayerGroup.addTo(map);
  }

  function raySegmentIntersectionT(px, py, dx, dy, ax, ay, bx, by) {
    // Ray-plane in 2D: p + t*d intersects segment a + u*(b-a)
    // Return smallest t>0 (distance along ray for unit dir), else null.
    const vx = bx - ax;
    const vy = by - ay;
    const denom = dx * vy - dy * vx;
    if (Math.abs(denom) < 1e-12) return null; // Parallel

    const wx = ax - px;
    const wy = ay - py;
    const t = (wx * vy - wy * vx) / denom;
    const u = (wx * dy - wy * dx) / denom;

    if (t <= 1e-6) return null;
    if (u < 0 || u > 1) return null;
    return t;
  }

  function rayFirstIntersectionDistance(px, py, dx, dy, edges) {
    if (!Array.isArray(edges) || !edges.length) return null;
    let bestT = Infinity;
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const t = raySegmentIntersectionT(px, py, dx, dy, e.x1, e.y1, e.x2, e.y2);
      if (t != null && t < bestT) bestT = t;
    }
    return bestT === Infinity ? null : bestT;
  }

  // Neighbour occlusion: whether any neighbour footprint blocks the sun ray
  // before reaching open sky above the target window height (half-floor approx).
  function isSegmentOccludedByNeighbors(seg, sx, sy, alt) {
    if (!neighborBuildings || !neighborBuildings.length) return false;
    if (!seg || !seg.projMid) return false;
    if (!isFinite(alt)) return false;

    const obsHeight = currentBuildingHeight / 2; // half-floor approximation
    const tanAlt = Math.tan(alt);
    if (!isFinite(tanAlt) || tanAlt <= 0) return false;

    const px = seg.projMid.x;
    const py = seg.projMid.y;
    const dx = sx;
    const dy = sy;

    for (let i = 0; i < neighborBuildings.length; i++) {
      const nb = neighborBuildings[i];
      const d = rayFirstIntersectionDistance(px, py, dx, dy, nb.edges);
      if (d == null) continue;
      const zRay = obsHeight + d * tanAlt;
      if (zRay <= nb.height + 1e-6) return true;
    }

    return false;
  }

  // Self-occlusion: another wall of the same building blocks the ray.
  function isSegmentSelfOccluded(seg, sx, sy, alt) {
    if (!segments || !segments.length) return false;
    if (!seg || !seg.projMid) return false;
    if (!isFinite(alt)) return false;
    const tanAlt = Math.tan(alt);
    if (!isFinite(tanAlt) || tanAlt <= 0) return false;

    const obsHeight = currentBuildingHeight / 2;
    const px = seg.projMid.x;
    const py = seg.projMid.y;
    const dx = sx;
    const dy = sy;
    const minRayDist = 0.25; // ignore immediate numerical self-hit near origin

    for (let i = 0; i < segments.length; i++) {
      const other = segments[i];
      if (!other || other === seg) continue;
      if (!other.projA || !other.projB) continue;
      const t = raySegmentIntersectionT(px, py, dx, dy, other.projA.x, other.projA.y, other.projB.x, other.projB.y);
      if (t == null || t <= minRayDist) continue;
      const zRay = obsHeight + t * tanAlt;
      if (zRay <= currentBuildingHeight + 1e-6) return true;
    }
    return false;
  }

  function isSegmentOccluded(seg, sx, sy, alt) {
    return isSegmentSelfOccluded(seg, sx, sy, alt) || isSegmentOccludedByNeighbors(seg, sx, sy, alt);
  }

  function colorForScore(s) {
    // s in [0,1] -> gray to warm yellow
    const clamped = Math.max(0, Math.min(1, s));
    const h = 45; // warm
    const sPerc = 80 * clamped;
    const lPerc = 30 + 40 * clamped;
    return `hsl(${h} ${sPerc}% ${lPerc}%)`;
  }

  function applySegmentStyles() {
    segments.forEach((seg) => {
      const n = seg.norm || 0;
      const color = colorForScore(n);
      if (seg.layer) {
        const baseWidth = 2;
        const extraWidth = 6 * n; // thicker lines for sunnier sides
        seg.layer.setStyle({
          color,
          weight: baseWidth + extraWidth,
        });
        // Ensure segment strokes sit above building/shadow polygons
        if (seg.layer.bringToFront) {
          seg.layer.bringToFront();
        }
      }
    });
  }

  let labelLayerGroup = null;
  let windowToggleLayerGroup = null;
  let lastFootprintGeoJSON = null;
  let buildingMaskLayer = null;

  function clearLabels() {
    if (labelLayerGroup) {
      map.removeLayer(labelLayerGroup);
      labelLayerGroup = null;
    }
  }

  function clearShadow() {
    if (!buildingLayer) return;
    buildingLayer.clearLayers();
    if (lastFootprintGeoJSON) {
      buildingLayer.addData(lastFootprintGeoJSON);
    }
  }

  function computeSelectedSunStats() {
    if (baselineSunStats) return baselineSunStats;
    if (!segments.length) return null;
    const selected = segments.filter((s) => s.hasWindow);
    if (!selected.length) return null;
    if (neighborBuildings && neighborBuildings.length === 0) {
      console.debug('[sun] computeSelectedSunStats: no neighbors loaded');
    }

    // Full-year integration over a representative year
    const year = 2024;
    const steps = 96; // every 15 minutes
    const totalMinutes = 24 * 60;
    const dtMinutes = totalMinutes / steps;
    const dtHours = dtMinutes / 60;
    const minAlt = (5 * Math.PI) / 180;

    let totalDaylightHours = 0;
    let selectedYearHours = 0;
    let qMorningNoonYear = 0;
    let qAfternoonYear = 0;
    let qEveningYear = 0;

    // For darkness windows & time-of-day profile: 48 half-hour slots over 24h
    const slots = 48;
    const daysWithSun = new Array(slots).fill(0);
    const daysWithSelected = new Array(slots).fill(0);
    const slotIntensity = new Array(slots).fill(0); // accumulated weighted hours per slot (year)
    const slotIntensityNoNeighbors = new Array(slots).fill(0); // same, but ignoring neighbor occlusion
    const slotIntensityHill = new Array(slots).fill(0); // maximum irradiance: no walls/orientation, no occlusions
    const slotSelectedHours = new Array(slots).fill(0); // accumulated selected sunlight hours per slot (year)
    const slotDaylightHours = new Array(slots).fill(0); // accumulated site daylight hours per slot (year)
    const slotIntensityBySeason = {
      talvel: new Array(slots).fill(0),
      kevadel: new Array(slots).fill(0),
      suvel: new Array(slots).fill(0),
      sugisel: new Array(slots).fill(0),
    };
    const slotSelectedHoursBySeason = {
      talvel: new Array(slots).fill(0),
      kevadel: new Array(slots).fill(0),
      suvel: new Array(slots).fill(0),
      sugisel: new Array(slots).fill(0),
    };
    const slotIntensityHillBySeason = {
      talvel: new Array(slots).fill(0),
      kevadel: new Array(slots).fill(0),
      suvel: new Array(slots).fill(0),
      sugisel: new Array(slots).fill(0),
    };
    const neighborBlockedByMonth = new Array(12).fill(0);

    for (let day = 0; day < 365; day++) {
      const baseDate = new Date(year, 0, 1 + day);
      const monthIndex = baseDate.getMonth(); // 0-11

      // Per-day flags for slots
      const sunSeenSlot = new Array(slots).fill(false);
      const selSeenSlot = new Array(slots).fill(false);

      for (let k = 0; k < steps; k++) {
        const minutes = k * dtMinutes;
        const h = Math.floor(minutes / 60);
        const m = Math.floor(minutes % 60);
        const current = new Date(baseDate.getTime());
        current.setHours(h, m, 0, 0);

        const pos = SunCalc.getPosition(current, currentCenterLat, currentCenterLon);
        const alt = pos.altitude;
        if (alt <= minAlt) continue;
        const sinAlt = Math.sin(alt);

        totalDaylightHours += dtHours;

        const az = pos.azimuth;
        const bearingFromNorth = az + Math.PI;
        const sx = Math.sin(bearingFromNorth);
        const sy = Math.cos(bearingFromNorth);

        // Use soft angular weighting + neighbour occlusion.
        let maxWeight = 0;
        let maxWeightNoNeighbors = 0;
        const cosEdge = Math.sin((10 * Math.PI) / 180); // ~0.1736; 0 = parallel, 1 = head-on
        const candidates = [];
        selected.forEach((seg) => {
          const [nx, ny] = seg.normal || [0, 0];
          const cosTheta = nx * sx + ny * sy;
          if (cosTheta <= 0) return;
          let w;
          if (cosTheta >= cosEdge) {
            w = 1;
          } else {
            w = cosTheta / cosEdge;
          }
          if (w <= 0) return;
          candidates.push({ seg, w });
        });
        candidates.sort((a, b) => b.w - a.w);
        if (candidates.length) {
          maxWeightNoNeighbors = candidates[0].w;
        }
        const maxCandidatesToCheck = 4;
        for (let i = 0; i < candidates.length && i < maxCandidatesToCheck; i++) {
          const c = candidates[i];
          if (isSegmentOccluded(c.seg, sx, sy, alt)) continue;
          maxWeight = c.w;
          break;
        }

        const slotIndex = Math.floor((h * 60 + m) / 30);
        const seasonKey =
          monthIndex === 11 || monthIndex <= 1
            ? 'talvel'
            : monthIndex <= 4
              ? 'kevadel'
              : monthIndex <= 7
                ? 'suvel'
                : 'sugisel';

        if (slotIndex >= 0 && slotIndex < slots) {
          // Hill mode: assume the “receiver” always gets the full sun intensity.
          slotDaylightHours[slotIndex] += dtHours;
          if (sinAlt > 0) {
            slotIntensityHill[slotIndex] += dtHours * sinAlt;
            slotIntensityHillBySeason[seasonKey][slotIndex] += dtHours * sinAlt;
          }
        }

        if (maxWeightNoNeighbors > 0 && slotIndex >= 0 && slotIndex < slots) {
          const weightedDtNoNeighbors = dtHours * maxWeightNoNeighbors * (sinAlt > 0 ? sinAlt : 0);
          slotIntensityNoNeighbors[slotIndex] += weightedDtNoNeighbors;
        }
        if (maxWeightNoNeighbors > 0) {
          const blocked = dtHours * Math.max(0, maxWeightNoNeighbors - maxWeight) * (sinAlt > 0 ? sinAlt : 0);
          if (blocked > 0) neighborBlockedByMonth[monthIndex] += blocked;
        }

        if (maxWeight <= 0) continue;
        // Accumulate weighted hours so near-parallel directions contribute less
        const weightedDt = dtHours * maxWeight;
        const seasonalWeightedDt = weightedDt * (sinAlt > 0 ? sinAlt : 0);
        if (slotIndex >= 0 && slotIndex < slots) {
          sunSeenSlot[slotIndex] = true;
          // Only treat slot as "sunlit" for selected sides if contribution is meaningful
          if (maxWeight > 0.1) selSeenSlot[slotIndex] = true;
          // Time profile should represent received irradiance; include altitude intensity.
          slotIntensity[slotIndex] += seasonalWeightedDt;
          slotIntensityBySeason[seasonKey][slotIndex] += seasonalWeightedDt;
          slotSelectedHours[slotIndex] += weightedDt;
          slotSelectedHoursBySeason[seasonKey][slotIndex] += weightedDt;
        }

        selectedYearHours += weightedDt;

        const hour = current.getHours() + current.getMinutes() / 60;
        if (hour < 12) qMorningNoonYear += weightedDt;
        else if (hour < 18) qAfternoonYear += weightedDt;
        else qEveningYear += weightedDt;
      }

      // Aggregate per-day slot info into annual counts
      for (let s = 0; s < slots; s++) {
        if (sunSeenSlot[s]) {
          daysWithSun[s] += 1;
          if (selSeenSlot[s]) daysWithSelected[s] += 1;
        }
      }
    }

    // Orientation based primarily on when sunlight actually hits the selected sides
    const A = qMorningNoonYear;
    const B = qAfternoonYear; // 12–18
    const C = qEveningYear; // 18–sunset
    const totalQuadrant = A + B + C;

    let orientationLabel = 'vähe otsest päikest';
    if (totalQuadrant > 0) {
      const fA = A / totalQuadrant;
      const fB = B / totalQuadrant;
      const fC = C / totalQuadrant;

      const sumEW = A + C;
      const sumDA = B + C;

      const similar = (x, y) =>
        x > 0 && y > 0 && Math.abs(x - y) / Math.max(x, y) < 0.25;

      // Strong east+west, little midday
      if (sumEW / totalQuadrant > 0.6 && similar(A, C)) {
        orientationLabel = 'peamiselt hommikune ja õhtune valgus';
      }
      // Strong midday+afternoon
      else if (sumDA / totalQuadrant > 0.6 && similar(B, C)) {
        // If morning also meaningfully present, treat as all‑day sun
        if (fA >= 0.22) {
          orientationLabel = 'hommikust õhtuni päike';
        } else {
          orientationLabel = 'peamiselt pärastlõunane ja õhtune valgus';
        }
      } else {
        // Single-dominant bucket
        if (fB >= fA && fB >= fC) {
          orientationLabel = 'peamiselt pärastlõunane valgus';
        } else if (fC >= fA && fC >= fB) {
          orientationLabel = 'peamiselt õhtuvalgus';
        } else {
          orientationLabel = 'peamiselt hommikuvalgus';
        }
      }
    }

    if (baselineMaxDaylightYear == null) {
      baselineMaxDaylightYear = totalDaylightHours;
    }

    // Compute darkness windows from slot ratios
    const darkWindows = [];
    const threshold = 0.05; // 5% of days or less lit -> "always dark"
    let inDark = false;
    let darkStart = null;
    for (let s = 0; s < slots; s++) {
      if (daysWithSun[s] === 0) continue; // ignore night
      const ratio = daysWithSelected[s] / daysWithSun[s];
      const isDark = ratio < threshold;
      if (isDark && !inDark) {
        inDark = true;
        darkStart = s;
      } else if (!isDark && inDark) {
        darkWindows.push({ startSlot: darkStart, endSlot: s }); // end exclusive
        inDark = false;
        darkStart = null;
      }
    }
    if (inDark && darkStart !== null) {
      darkWindows.push({ startSlot: darkStart, endSlot: slots });
    }

    // Sort by duration (longest first)
    darkWindows.sort((a, b) => (b.endSlot - b.startSlot) - (a.endSlot - a.startSlot));
    const topDark = darkWindows.map((w) => {
      const startMinutes = w.startSlot * 30;
      const endMinutes = w.endSlot * 30;
      function fmt(mins) {
        const hh = String(Math.floor(mins / 60)).padStart(2, '0');
        const mm = String(mins % 60).padStart(2, '0');
        return `${hh}:${mm}`;
      }
      const startStr = fmt(startMinutes);
      const endStr = fmt(endMinutes);
      return {
        start: startStr,
        end: endStr,
        label: `alati vari ${startStr}–${endStr}`,
      };
    });
    baselineDarkWindows = topDark;

    // Build normalized time-of-day intensity profile for a 24h day.
    // Important: normalize ALL three curves (solid / dashed / ceiling) with
    // the SAME absolute max so their y-scale is directly comparable.
    const maxSlotIntensityHill =
      slotIntensityHill.reduce((mx, v) => (v > mx ? v : mx), 0) || 1;

    const timeProfile = slotIntensity.map((v, idx) => ({
      startMinutes: idx * 30,
      value: v / maxSlotIntensityHill,
    }));
    const timeProfileNoNeighbors = slotIntensityNoNeighbors.map((v, idx) => ({
      startMinutes: idx * 30,
      value: v / maxSlotIntensityHill,
    }));
    const timeProfileHill = slotIntensityHill.map((v, idx) => ({
      startMinutes: idx * 30,
      value: v / maxSlotIntensityHill,
    }));
    const timeProfileBySeason = {
      talvel: (() => {
        const mx = slotIntensityHillBySeason.talvel.reduce((m, v) => (v > m ? v : m), 0) || 1;
        return slotIntensityBySeason.talvel.map((v, idx) => ({ startMinutes: idx * 30, value: v / mx }));
      })(),
      kevadel: (() => {
        const mx = slotIntensityHillBySeason.kevadel.reduce((m, v) => (v > m ? v : m), 0) || 1;
        return slotIntensityBySeason.kevadel.map((v, idx) => ({ startMinutes: idx * 30, value: v / mx }));
      })(),
      suvel: (() => {
        const mx = slotIntensityHillBySeason.suvel.reduce((m, v) => (v > m ? v : m), 0) || 1;
        return slotIntensityBySeason.suvel.map((v, idx) => ({ startMinutes: idx * 30, value: v / mx }));
      })(),
      sugisel: (() => {
        const mx = slotIntensityHillBySeason.sugisel.reduce((m, v) => (v > m ? v : m), 0) || 1;
        return slotIntensityBySeason.sugisel.map((v, idx) => ({ startMinutes: idx * 30, value: v / mx }));
      })(),
    };
    const timeProfileHours = slotSelectedHours.map((v, idx) => ({
      startMinutes: idx * 30,
      value: v,
    }));
    const timeProfileDaylightHours = slotDaylightHours.map((v, idx) => ({
      startMinutes: idx * 30,
      value: v,
    }));
    const timeProfileHoursBySeason = {
      talvel: slotSelectedHoursBySeason.talvel.map((v, idx) => ({ startMinutes: idx * 30, value: v })),
      kevadel: slotSelectedHoursBySeason.kevadel.map((v, idx) => ({ startMinutes: idx * 30, value: v })),
      suvel: slotSelectedHoursBySeason.suvel.map((v, idx) => ({ startMinutes: idx * 30, value: v })),
      sugisel: slotSelectedHoursBySeason.sugisel.map((v, idx) => ({ startMinutes: idx * 30, value: v })),
    };

    const timeProfileByMonth = []; // legacy field, not used
    const timeProfileByDay = []; // legacy field, not used
    const seasonBuckets = [
      { key: 'talvel', months: [11, 0, 1] },
      { key: 'kevadel', months: [2, 3, 4] },
      { key: 'suvel', months: [5, 6, 7] },
      { key: 'sügisel', months: [8, 9, 10] },
    ];
    const neighborBlockedBySeason = {};
    seasonBuckets.forEach((s) => {
      neighborBlockedBySeason[s.key] = s.months.reduce((sum, m) => sum + (neighborBlockedByMonth[m] || 0), 0);
    });

    baselineSunStats = {
      orientationLabel,
      totalMaxYear: baselineMaxDaylightYear,
      totalSelectedYear: selectedYearHours,
      quadrantsYear: {
        morningNoon: A,
        afternoon: B,
        evening: C,
      },
      darkWindows: topDark,
      timeProfile,
      timeProfileNoNeighbors,
      timeProfileHill,
      timeProfileBySeason,
      timeProfileHours,
      timeProfileDaylightHours,
      timeProfileHoursBySeason,
      neighborBlockedByMonth,
      neighborBlockedBySeason,
      timeProfileByDay,
      timeProfileByMonth,
    };
    return baselineSunStats;
  }

  function updateLightSummary(stats) {
    const sel = Math.round(stats.totalSelectedYear);
    const max = Math.round(stats.totalMaxYear || 1);
    const A = stats.quadrantsYear.morningNoon;
    const B = stats.quadrantsYear.afternoon;
    const C = stats.quadrantsYear.evening;
    const T = A + B + C || 1;
    const fA = A / T;
    const fB = B / T;
    const fC = C / T;

    const similar = (x, y) =>
      x > 0 && y > 0 && Math.abs(x - y) / Math.max(x, y) < 0.25;

    let main;
    if (similar(fB, fC) && fB + fC > 0.6) {
      main = 'hiline pärastlõuna ja õhtuvalgus';
    } else if (similar(fA, fB) && fA + fB > 0.6) {
      main = 'valgus hommikust kuni pärastlõunani';
    } else if (similar(fA, fC) && fA + fC > 0.6) {
      main = 'hommiku- ja õhtuvalgus';
    } else {
      if (fB >= fA && fB >= fC) main = 'peamiselt pärastlõunane valgus';
      else if (fC >= fA && fC >= fB) main = 'peamiselt õhtuvalgus';
      else main = 'peamiselt hommikune valgus';
    }

    const dark = stats.darkWindows || [];
    let darkText = '';
    if (dark.length >= 1 && dark[0].label) {
      darkText = ` Püsivalt varjus ajavahemikus ${dark[0].label.replace('alati vari ', '')}.`;
    }

    const score = Math.round((sel / max) * 100);
    if (lightScoreEl) {
      lightScoreEl.textContent = `Valgustushinnang: ${score}%`;
    }
    let bandWord = '';
    let bandMeaning = '';
    if (score >= 85) {
      bandWord = 'Suurepärane';
      bandMeaning = 'peaaegu kogu võimalik valgus jõuab tubadesse';
    } else if (score >= 70) {
      bandWord = 'Keskmine';
      bandMeaning = 'enamus saadavast valgusest jõuab tuppa';
    } else if (score >= 50) {
      bandWord = 'Keskmine';
      bandMeaning = 'umbes pool võimalikust valgusest jõuab tubadesse';
    } else {
      bandWord = 'Varjuline';
      bandMeaning = 'oled suurema osa ajast pigem varjus';
    }
    const scoreStackHtml =
      `<div class="score-stack">` +
      `<div class="score-verdict-row"><span class="score-verdict">${bandWord}</span></div>` +
      `<div class="score-note-row"><span class="score-note">${bandMeaning}.</span></div>` +
      `<div class="score-num-row"><span class="score-line">${score}%</span></div>` +
      `</div>`;
    let scoreBand = 'score-band-low';
    if (score >= 85) scoreBand = 'score-band-great';
    else if (score >= 60) scoreBand = 'score-band-mid';
    function applyAggregateScoreTo(el) {
      if (!el) return;
      el.innerHTML = scoreStackHtml;
      el.classList.remove('score-band-great', 'score-band-mid', 'score-band-low');
      el.classList.add(scoreBand);
    }
    applyAggregateScoreTo(lightAggregateScoreEl);
    applyAggregateScoreTo(lightAggregateScoreBEl);

    const maxH = Math.max(0, Math.round(stats.totalMaxYear || 0));
    const sunH = maxH > 0 ? Math.min(maxH, Math.max(0, Math.round(stats.totalSelectedYear))) : 0;
    const shadowH = Math.max(0, maxH - sunH);
    if (sunHoursSplitMount) {
      sunHoursSplitMount.innerHTML =
        `<div class="sun-hours-split-stack">` +
        `<div class="sun-hours-big-line" aria-hidden="true">` +
        `<span class="sun-hours-lit">${sunH}</span>` +
        `<span class="sun-hours-slash"> / </span>` +
        `<span class="sun-hours-shade">${shadowH}</span>` +
        `</div>` +
        `<div class="sun-hours-label-row">` +
        `<span class="sun-hours-label-lit">tundi valguses</span>` +
        `<span class="sun-hours-label-shade">tundi varjus</span>` +
        `</div>` +
        `<p class="sun-hours-sumnote">Kokku <strong>${maxH} h</strong> aastas — maksimaalne võimalik päevavalgus asukohas (sama alus mis protsendihinnang); valitud külgede osa on valguses, ülejäänu on „varjus“ võrreldes selle summaga.</p>` +
        `</div>`;
    }
    if (sunGraphDescriptionEl) {
      sunGraphDescriptionEl.textContent = buildGraphLightShadowText(stats);
    }
    syncReportGraphVisibility();
    if (lightDescriptionEl) {
      lightDescriptionEl.textContent = `${main.charAt(0).toUpperCase()}${main.slice(1)}.${darkText}`;
    }
    if (lightStoryEl) {
      lightStoryEl.textContent = buildLightStoryText(stats);
    }
  }

  const buildAnnualSunSquigglePathsImpl =
    window.kusvalgusSunDiagram && window.kusvalgusSunDiagram.buildAnnualSunSquigglePaths;
  function buildAnnualSunSquigglePaths(opts) {
    if (typeof buildAnnualSunSquigglePathsImpl === 'function') {
      return buildAnnualSunSquigglePathsImpl(opts);
    }
    console.error('[sun] Load sun-diagram-squiggle.js before sun.js');
    return '';
  }
  function formatMinutesHHMM(mins) {
    const m = ((Math.round(mins) % (24 * 60)) + 24 * 60) % (24 * 60);
    const hh = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }
  function deriveShadowRangesFromTimeProfile(stats) {
    if (!stats || !Array.isArray(stats.timeProfile) || !stats.timeProfile.length) return [];
    const profile = stats.timeProfile;
    const hill = Array.isArray(stats.timeProfileHill) ? stats.timeProfileHill : [];
    const n = Math.min(profile.length, hill.length || profile.length);
    if (!n) return [];

    const blocked = new Array(n).fill(false);
    for (let i = 0; i < n; i++) {
      const v = Math.max(0, Math.min(1, Number(profile[i]?.value) || 0));
      const vh = hill.length ? Math.max(0, Math.min(1, Number(hill[i]?.value) || 0)) : 1;
      const dayEnough = vh > 0.08;
      const rel = vh > 0 ? v / vh : v;
      blocked[i] = dayEnough && (rel < 0.22 || v < 0.09);
    }
    // Fill single-slot holes in a blocked run.
    for (let i = 1; i < n - 1; i++) {
      if (!blocked[i] && blocked[i - 1] && blocked[i + 1]) blocked[i] = true;
    }

    const ranges = [];
    let start = null;
    for (let i = 0; i < n; i++) {
      if (blocked[i] && start === null) start = i;
      if ((!blocked[i] || i === n - 1) && start !== null) {
        const endExclusive = blocked[i] && i === n - 1 ? i + 1 : i;
        const slotMinutes = 24 * 60 / n;
        const startM = start * slotMinutes;
        const endM = endExclusive * slotMinutes;
        if (endExclusive - start >= 2) {
          ranges.push(`${formatMinutesHHMM(startM)}-${formatMinutesHHMM(endM)}`);
        }
        start = null;
      }
    }
    return ranges;
  }
  function deriveLightRangesFromTimeProfile(stats) {
    if (!stats || !Array.isArray(stats.timeProfile) || !stats.timeProfile.length) return [];
    const profile = stats.timeProfile;
    const hill = Array.isArray(stats.timeProfileHill) ? stats.timeProfileHill : [];
    const n = Math.min(profile.length, hill.length || profile.length);
    if (!n) return [];

    const lit = new Array(n).fill(false);
    for (let i = 0; i < n; i++) {
      const v = Math.max(0, Math.min(1, Number(profile[i]?.value) || 0));
      const vh = hill.length ? Math.max(0, Math.min(1, Number(hill[i]?.value) || 0)) : 1;
      const dayEnough = vh > 0.08;
      const rel = vh > 0 ? v / vh : v;
      lit[i] = dayEnough && (rel > 0.28 || v > 0.12);
    }
    // Fill tiny one-slot gaps for smoother wording.
    for (let i = 1; i < n - 1; i++) {
      if (!lit[i] && lit[i - 1] && lit[i + 1]) lit[i] = true;
    }

    const ranges = [];
    let start = null;
    const slotMinutes = (24 * 60) / n;
    for (let i = 0; i < n; i++) {
      if (lit[i] && start === null) start = i;
      if ((!lit[i] || i === n - 1) && start !== null) {
        const endExclusive = lit[i] && i === n - 1 ? i + 1 : i;
        if (endExclusive - start >= 2) {
          ranges.push({
            startM: start * slotMinutes,
            endM: endExclusive * slotMinutes,
          });
        }
        start = null;
      }
    }
    return ranges;
  }
  function formatMinutesDot(mins) {
    const m = ((Math.round(mins) % (24 * 60)) + 24 * 60) % (24 * 60);
    const hh = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    return `${hh}.${mm}`;
  }
  function buildLightStoryText(stats) {
    const ranges = deriveLightRangesFromTimeProfile(stats);
    if (!ranges.length) return 'Päikest on vähe ja pigem lühikeste perioodidena.';

    const sunriseMins = sunriseTime ? sunriseTime.getHours() * 60 + sunriseTime.getMinutes() : null;
    const sunsetMins = sunsetTime ? sunsetTime.getHours() * 60 + sunsetTime.getMinutes() : null;
    const near = (a, b, d = 45) => a != null && b != null && Math.abs(a - b) <= d;
    const partOf = (m) => (m < 12 * 60 ? 'morning' : m < 18 * 60 ? 'afternoon' : 'evening');

    if (ranges.length === 2) {
      const p0 = partOf((ranges[0].startM + ranges[0].endM) / 2);
      const p1 = partOf((ranges[1].startM + ranges[1].endM) / 2);
      if (p0 === 'morning' && p1 === 'evening') {
        return `Keskmiselt päike hommikul ${formatMinutesDot(ranges[0].endM)}ni ja õhtuti ${formatMinutesDot(
          ranges[1].startM
        )}st päikeseloojanguni.`;
      }
    }

    const lines = ranges.map((r) => {
      const mid = (r.startM + r.endM) / 2;
      const part = partOf(mid);
      if (part === 'morning') {
        const startWord = near(r.startM, sunriseMins) ? 'päikesetõusust' : `kella ${formatMinutesDot(r.startM)}st`;
        return `Keskmiselt päike ${startWord} kuni ${formatMinutesDot(r.endM)}ni.`;
      }
      if (part === 'afternoon') {
        return `Keskmiselt päike kella ${formatMinutesDot(r.startM)}st kuni ${formatMinutesDot(r.endM)}ni.`;
      }
      const endWord = near(r.endM, sunsetMins) ? 'päikeseloojanguni' : `${formatMinutesDot(r.endM)}ni`;
      return `Keskmiselt päike ${formatMinutesDot(r.startM)}st kuni ${endWord}.`;
    });
    return lines.join(' ');
  }
  function deriveNeighborDiminishedRanges(stats) {
    if (
      !stats ||
      !Array.isArray(stats.timeProfile) ||
      !stats.timeProfile.length ||
      !Array.isArray(stats.timeProfileNoNeighbors) ||
      !stats.timeProfileNoNeighbors.length
    ) {
      return [];
    }
    const profile = stats.timeProfile;
    const profileNoNeighbors = stats.timeProfileNoNeighbors;
    const hill = Array.isArray(stats.timeProfileHill) ? stats.timeProfileHill : [];
    const n = Math.min(profile.length, profileNoNeighbors.length, hill.length || profile.length);
    if (!n) return [];

    const diminished = new Array(n).fill(false);
    for (let i = 0; i < n; i++) {
      const withNeighbors = Math.max(0, Math.min(1, Number(profile[i]?.value) || 0));
      const withoutNeighbors = Math.max(0, Math.min(1, Number(profileNoNeighbors[i]?.value) || 0));
      const hillCap = hill.length ? Math.max(0, Math.min(1, Number(hill[i]?.value) || 0)) : 1;
      const dayEnough = hillCap > 0.08;
      const gap = withoutNeighbors - withNeighbors;
      const gapRel = withoutNeighbors > 0.01 ? gap / withoutNeighbors : 0;
      diminished[i] = dayEnough && gap > 0.07 && gapRel > 0.2;
    }
    // Smooth tiny one-slot gaps.
    for (let i = 1; i < n - 1; i++) {
      if (!diminished[i] && diminished[i - 1] && diminished[i + 1]) diminished[i] = true;
    }

    const ranges = [];
    let start = null;
    const slotMinutes = (24 * 60) / n;
    for (let i = 0; i < n; i++) {
      if (diminished[i] && start === null) start = i;
      if ((!diminished[i] || i === n - 1) && start !== null) {
        const endExclusive = diminished[i] && i === n - 1 ? i + 1 : i;
        if (endExclusive - start >= 2) {
          ranges.push({
            startM: start * slotMinutes,
            endM: endExclusive * slotMinutes,
          });
        }
        start = null;
      }
    }
    return ranges;
  }
  function buildGraphLightShadowText(stats) {
    if (!stats) return '';
    const lightRanges = deriveLightRangesFromTimeProfile(stats);
    const sunriseMins = sunriseTime ? sunriseTime.getHours() * 60 + sunriseTime.getMinutes() : null;
    const sunsetMins = sunsetTime ? sunsetTime.getHours() * 60 + sunsetTime.getMinutes() : null;
    if (sunriseMins == null || sunsetMins == null || sunsetMins <= sunriseMins) {
      return 'Valgus ja vari vahelduvad päeva jooksul.';
    }

    const near = (a, b, d = 45) => a != null && b != null && Math.abs(a - b) <= d;
    const fmt = (mins) => formatMinutesDot(mins);
    const rangeWord = (type, startM, endM) => {
      const startText = near(startM, sunriseMins) ? 'päikesetõusust' : `${fmt(startM)}st`;
      const endText = near(endM, sunsetMins) ? 'päikeseloojanguni' : `${fmt(endM)}ni`;
      return type === 'light'
        ? `valguses ${startText} kuni ${endText}`
        : `varjus ${startText} kuni ${endText}`;
    };

    const clippedLight = lightRanges
      .map((r) => ({
        startM: Math.max(sunriseMins, r.startM),
        endM: Math.min(sunsetMins, r.endM),
      }))
      .filter((r) => r.endM - r.startM >= 15)
      .sort((a, b) => a.startM - b.startM);

    const phases = [];
    let cursor = sunriseMins;
    for (let i = 0; i < clippedLight.length; i++) {
      const r = clippedLight[i];
      if (r.startM > cursor + 10) {
        phases.push({ type: 'shadow', startM: cursor, endM: r.startM });
      }
      if (r.endM > Math.max(cursor, r.startM) + 10) {
        phases.push({ type: 'light', startM: Math.max(cursor, r.startM), endM: r.endM });
      }
      cursor = Math.max(cursor, r.endM);
    }
    if (cursor < sunsetMins - 10) {
      phases.push({ type: 'shadow', startM: cursor, endM: sunsetMins });
    }
    if (!phases.length) {
      phases.push({ type: 'shadow', startM: sunriseMins, endM: sunsetMins });
    }

    const parts = phases.map((p) => rangeWord(p.type, p.startM, p.endM));
    const sentence = parts.join(', ');
    const base = `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`;

    const diminishedRanges = deriveNeighborDiminishedRanges(stats);
    if (!diminishedRanges.length) return base;
    const dimText = diminishedRanges
      .map((r) => `${formatMinutesDot(r.startM)}-${formatMinutesDot(r.endM)}`)
      .join(', ');
    let seasonText = '';
    if (stats && stats.neighborBlockedBySeason) {
      const entries = Object.entries(stats.neighborBlockedBySeason)
        .map(([season, value]) => ({ season, value: Number(value) || 0 }))
        .filter((x) => x.value > 0)
        .sort((a, b) => b.value - a.value);
      if (entries.length) {
        const top = entries[0];
        const second = entries[1];
        if (second && second.value >= top.value * 0.85) {
          seasonText = `, eriti ${top.season} ja ${second.season}`;
        } else {
          seasonText = `, eriti ${top.season}`;
        }
      }
    }
    return `${base} Naaberhooned vähendavad valgust kõige rohkem vahemikes ${dimText}${seasonText}.`;
  }
  function renderSunReportGraphic() {
    if (!sunReportGraphic || !segments.length) return;
    const selected = segments.filter((s) => s.hasWindow);
    if (!selected.length) return;
    if (neighborBuildings && neighborBuildings.length === 0) {
      console.debug('[sun] renderSunReportGraphic: no neighbors loaded');
    } else if (neighborBuildings) {
      console.debug('[sun] renderSunReportGraphic: neighbors', neighborBuildings.length);
    }

    const center = 140;
    const radius = 110;

    function polarToXY(r, deg) {
      const rad = ((deg - 90) * Math.PI) / 180; // rotate so 0° is up
      const x = center + r * Math.cos(rad);
      const y = center + r * Math.sin(rad);
      return { x, y };
    }

    // Build annual angular classification: per-direction lit frequency
    const year = 2024;
    const steps = 96;
    const totalMinutes = 24 * 60;
    const dtMinutes = totalMinutes / steps;
    // Ignore near-horizon sun to avoid creating black wedges from tiny altitudes
    // at sunrise/sunset. This is intentionally higher than the main calc to
    // keep the circular "shadow" wedges clean.
    const minAlt = (12 * Math.PI) / 180; // ~12 degrees

    const binSize = 3; // degrees per bin
    const binCount = Math.floor(360 / binSize);
    const possible = new Array(binCount).fill(false);
    const everLit = new Array(binCount).fill(false);
    const possibleCount = new Array(binCount).fill(0);
    const litCount = new Array(binCount).fill(0);

    for (let day = 0; day < 365; day++) {
      const baseDate = new Date(year, 0, 1 + day);
      for (let k = 0; k < steps; k++) {
        const minutes = k * dtMinutes;
        const h = Math.floor(minutes / 60);
        const m = Math.floor(minutes % 60);
        const t = new Date(baseDate.getTime());
        t.setHours(h, m, 0, 0);

        const pos = SunCalc.getPosition(t, currentCenterLat, currentCenterLon);
        const alt = pos.altitude;
        if (alt <= minAlt) continue;

        const az = pos.azimuth;
        const bearingFromNorth = az + Math.PI; // 0 = N, clockwise
        const deg = ((bearingFromNorth * 180) / Math.PI + 360) % 360;
        const bin = Math.min(binCount - 1, Math.max(0, Math.floor(deg / binSize)));
        possible[bin] = true;
        possibleCount[bin] += 1;

        const sx = Math.sin(bearingFromNorth);
        const sy = Math.cos(bearingFromNorth);
        let maxWeight = 0;
        // Soft angular falloff + neighbour occlusion.
        const cosEdge = Math.sin((10 * Math.PI) / 180); // ≈ 0.1736
        const candidates = [];
        selected.forEach((seg) => {
          const [nx, ny] = seg.normal || [0, 0];
          const cosTheta = nx * sx + ny * sy; // 1 = straight on, 0 = parallel to wall
          if (cosTheta <= 0) return;
          let w;
          if (cosTheta >= cosEdge) {
            w = 1;
          } else {
            w = cosTheta / cosEdge;
          }
          if (w > 0) candidates.push({ seg, w });
        });
        candidates.sort((a, b) => b.w - a.w);
        const maxCandidatesToCheck = 4;
        for (let i = 0; i < candidates.length && i < maxCandidatesToCheck; i++) {
          const c = candidates[i];
          if (isSegmentOccluded(c.seg, sx, sy, alt)) continue;
          maxWeight = c.w;
          break;
        }
        // Weight by sun altitude to approximate intensity
        const sinAlt = Math.sin(alt);
        const intensity = maxWeight * (sinAlt > 0 ? sinAlt : 0);
        if (intensity > 0) {
          everLit[bin] = true;
          litCount[bin] += intensity;
        }
      }
    }

    const maxLitCount = litCount.reduce((max, v) => (v > max ? v : max), 0);
    const possibleCountMax = possibleCount.reduce((max, v) => (v > max ? v : max), 0);

    // White “rays”: same per-bin opacity as wedge fill; whimsical squiggles in-bucket.
    const safeMaxLit = maxLitCount || 1;
    const arcPaths = buildAnnualSunSquigglePaths({
      binCount,
      binSize,
      radius,
      litCount,
      safeMaxLit,
      polarToXY,
    });
    // Filled black wedges (merged arcs): stable fallback style.
    const darkArcs = [];
    const darkBins = new Array(binCount).fill(false);
    let inDark = false;
    let darkStart = null;
    const possibleCountMin = possibleCountMax * 0.15;
    for (let i = 0; i < binCount; i++) {
      const isDark =
        possible[i] &&
        possibleCount[i] >= possibleCountMin &&
        litCount[i] < maxLitCount * 0.03;
      darkBins[i] = isDark;
      if (isDark) {
        if (!inDark) {
          inDark = true;
          darkStart = i;
        }
      } else if (inDark) {
        darkArcs.push({ startDeg: darkStart * binSize, endDeg: i * binSize });
        inDark = false;
        darkStart = null;
      }
    }
    if (inDark && darkStart !== null) {
      darkArcs.push({ startDeg: darkStart * binSize, endDeg: 360 });
    }
    // Reuse the same squiggle renderer as the light graph and invert it in shadow bins.
    const darkLitCount = litCount.map((v, i) => {
      if (!darkBins[i]) return 0;
      const rel = Math.max(0, Math.min(1, v / safeMaxLit));
      return 1 - rel;
    });
    const darkPaths = buildAnnualSunSquigglePaths({
      binCount,
      binSize,
      radius,
      litCount: darkLitCount,
      safeMaxLit: 1,
      polarToXY,
      stroke: '#0a0a0a',
      opacityFloor: 0.22,
    });
    const statsForShadow =
      (baselineSunStats && baselineSunStats.darkWindows && baselineSunStats) ||
      computeSelectedSunStats();
    let shadowPeriodText = deriveShadowRangesFromTimeProfile(statsForShadow);
    if (!shadowPeriodText.length) {
      const shadowPeriods = (statsForShadow && statsForShadow.darkWindows) || baselineDarkWindows || [];
      shadowPeriodText = shadowPeriods
      .map((d) => (d && d.start && d.end ? `${d.start}-${d.end}` : ''))
      .filter(Boolean);
    }
    // Consistency fallback: if a dark wedge is visible but stats windows are empty,
    // derive rough time slots directly from wedge angles.
    if (!shadowPeriodText.length && darkArcs.length) {
      const degToTime = function (deg) {
        const d = ((deg % 360) + 360) % 360;
        const totalMin = Math.round((d / 360) * 24 * 60 / 30) * 30; // nearest 30 min
        const mins = ((totalMin % (24 * 60)) + 24 * 60) % (24 * 60);
        const hh = String(Math.floor(mins / 60)).padStart(2, '0');
        const mm = String(mins % 60).padStart(2, '0');
        return `${hh}:${mm}`;
      };
      shadowPeriodText = darkArcs.map((arc) => `${degToTime(arc.startDeg)}-${degToTime(arc.endDeg)}`);
    }

    const shadowLabels = '';
    // Compass dial: 0° = top (N), 90° = E (hommik / päikesetõus), 270° = W (õhtu / loojang)
    const cueR = radius + 16;
    const morningCue = polarToXY(cueR, 90);
    const eveningCue = polarToXY(cueR, 270);

    const svg = `
<svg viewBox="0 0 280 280" width="100%" preserveAspectRatio="xMidYMid meet" role="img">
  <g class="annual-graph-content">
  ${arcPaths}
  ${darkPaths}
  ${shadowLabels}
  <g fill="#6b7280" font-size="7" font-family="system-ui, -apple-system, sans-serif" text-anchor="middle" pointer-events="none">
    <text x="${morningCue.x.toFixed(1)}" y="${morningCue.y.toFixed(1)}" dominant-baseline="middle">Hommik</text>
    <text x="${eveningCue.x.toFixed(1)}" y="${eveningCue.y.toFixed(1)}" dominant-baseline="middle">Õhtu</text>
  </g>
  </g>
</svg>`;

    if (sunReportGraphicMount) {
      sunReportGraphicMount.innerHTML = svg;
      syncReportGraphVisibility();
      queueTightenAnnualSunSvg(sunReportGraphicMount.querySelector('svg'));
    }
  }

  function renderSunTimeProfile(stats) {
    if (!sunTimeProfile || !stats || !stats.timeProfile || !stats.timeProfile.length) return;
    const profile = Array.isArray(stats.timeProfileHours) ? stats.timeProfileHours : stats.timeProfile;
    const profileHill = Array.isArray(stats.timeProfileDaylightHours) ? stats.timeProfileDaylightHours : stats.timeProfileHill;
    const profileHillShape = Array.isArray(stats.timeProfileHill) ? stats.timeProfileHill : [];
    const profileBySeason = stats.timeProfileHoursBySeason || stats.timeProfileBySeason || {};
    const width = 280;
    const height = 110;
    const padLeft = 24;
    const padRight = 8;
    const padTop = 10;
    const padBottom = 20;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;
    const toX = (mins) => padLeft + Math.max(0, Math.min(1, mins / (24 * 60))) * plotW;
    const xAxisY = padTop + plotH;
    const binCount = profile.length;
    const maxYHours = Math.max(
      1,
      ...profileHill.map((p) => Math.max(0, Number(p && p.value) || 0)),
      ...profile.map((p) => Math.max(0, Number(p && p.value) || 0))
    );
    const toNorm = (v) => Math.max(0, Math.min(1, (Number(v) || 0) / maxYHours));
    const seasonKeys = ['talvel', 'kevadel', 'suvel', 'sugisel'];
    function buildLinearSquigglePaths(litCount, seasonSeed) {
      const n = litCount.length;
      if (!n) return '';
      const slotMinutes = 24 * 60 / n;
      let out = '';
      for (let i = 0; i < n; i++) {
        const rel = Math.max(0, Math.min(1, Number(litCount[i]) || 0));
        if (rel <= 0.001) continue;

        const slotStart = i * slotMinutes;
        const slotEnd = slotStart + slotMinutes;
        const x0 = toX(slotStart);
        const x1 = toX(slotEnd);
        const yBottom = xAxisY;
        const yTop = xAxisY - rel * plotH; // key: height follows data
        const span = Math.max(0.6, x1 - x0);
        const numRays = rel > 0.6 ? 3 : rel > 0.25 ? 2 : 1;
        const steps = 11 + (i % 5);
        for (let rj = 0; rj < numRays; rj++) {
          const slotT = (rj + 0.5) / numRays;
          const baseX = x0 + slotT * span;
          const phase = i * 0.37 + rj * 1.7 + seasonSeed * 0.91;
          let d = '';
          for (let s = 0; s <= steps; s++) {
            const u = s / steps;
            const xWobble =
              Math.sin(u * Math.PI * (5 + (i % 3)) + phase) * span * 0.2 +
              Math.sin(u * Math.PI * 14 + rj) * span * 0.06;
            const y = yBottom - u * (yBottom - yTop) + Math.sin(u * Math.PI * 11 + phase) * 1.1;
            const x = Math.max(x0, Math.min(x1, baseX + xWobble));
            d += s === 0 ? `M ${x.toFixed(2)} ${y.toFixed(2)}` : ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
          }
          const sw = 2.8 + (i % 4) * 0.28 + rj * 0.22;
          const opacity = Math.max(0.02, Math.min(1, rel));
          out += `<path d="${d}" fill="none" stroke="#ffffff" stroke-width="${sw.toFixed(
            2
          )}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity.toFixed(3)}" />`;
        }
      }
      return out;
    }
    const aggregateLitCount = profile.map((p) => toNorm(p && p.value));
    const seasonSquiggles = seasonKeys
      .map((_, idx) => buildLinearSquigglePaths(aggregateLitCount, idx + 1))
      .join('');

    // Original "lighted area" style: fill under received profile to x-axis.
    let receivedFillPolygon = '';
    if (Array.isArray(profile) && profile.length) {
      const slotMinutes = profile.length ? (24 * 60) / profile.length : 30;
      const points = profile.map((p) => {
        const x = toX((Number(p.startMinutes) || 0) + slotMinutes / 2);
        const v = toNorm(p.value);
        const y = padTop + (1 - v) * plotH;
        return { x, y };
      });
      if (points.length) {
        const first = points[0];
        const last = points[points.length - 1];
        let d = `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
        points.forEach((pt) => {
          d += ` L ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
        });
        d += ` L ${last.x.toFixed(1)} ${xAxisY.toFixed(1)} L ${first.x.toFixed(1)} ${xAxisY.toFixed(1)} Z`;
        receivedFillPolygon = d;
      }
    }

    let hillPath = '';
    if (Array.isArray(profileHillShape) && profileHillShape.length) {
      const pointsHill = profileHillShape.map((p) => {
        const slotMinutes = profileHillShape.length ? (24 * 60) / profileHillShape.length : 30;
        const x = toX(p.startMinutes + slotMinutes / 2);
        const v = Math.max(0, Math.min(1, Number(p.value) || 0));
        const y = padTop + (1 - v) * plotH;
        return { x, y };
      });
      pointsHill.forEach((pt, idx) => {
        if (idx === 0) hillPath += `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
        else hillPath += ` L ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      });
    }

    const svg = `
<svg viewBox="0 0 ${width} ${height}" width="100%" height="110" role="img">
  <g fill="none" stroke="#e5e5e5" stroke-width="1">
    <line x1="${padLeft}" y1="${xAxisY}" x2="${width - padRight}" y2="${xAxisY}" />
  </g>
  ${
    receivedFillPolygon
      ? `<path d="${receivedFillPolygon}" fill="#ffffff" fill-opacity="0.12" />`
      : ''
  }
  ${seasonSquiggles}
  ${
    hillPath
      ? `<path d="${hillPath}" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" opacity="0.78" />
         <path d="${hillPath}" fill="none" stroke="#f8fafc" stroke-width="1.0" stroke-linejoin="round" stroke-linecap="round" opacity="0.5" />`
      : ''
  }
  <g fill="#4b5563" font-size="9" text-anchor="middle">
    <text x="${toX(6 * 60)}" y="${xAxisY + 12}">6</text>
    <text x="${toX(12 * 60)}" y="${xAxisY + 12}">12</text>
    <text x="${toX(18 * 60)}" y="${xAxisY + 12}">18</text>
    <text x="${toX(24 * 60)}" y="${xAxisY + 12}">24</text>
  </g>
  <g fill="#6b7280" font-size="7" text-anchor="start">
    <text x="${(padLeft + 1).toFixed(1)}" y="${(padTop + 7).toFixed(1)}">${Math.round(maxYHours)} h</text>
    <text x="${(padLeft + 1).toFixed(1)}" y="${(padTop + plotH * 0.5 + 3).toFixed(1)}">${Math.round(maxYHours / 2)} h</text>
    <text x="${(padLeft + 1).toFixed(1)}" y="${(xAxisY - 2).toFixed(1)}">0 h</text>
  </g>
</svg>`;

    sunTimeProfile.innerHTML = svg;
    syncReportGraphVisibility();
  }

  // (legacy) additional time-profile graphs removed – keep only main daily profile

  function ensureSunReportGraphicMax() {
    if (!sunReportGraphicMax) return;
    const key = centerKey();
    if (baselineSunReportMaxCacheKey === key) return;
    baselineSunReportMaxCacheKey = key;
    renderSunReportGraphicMax();
  }

  // Baseline circular graph: maximum possible sunlight at this location (no selected walls, no occlusions).
  function renderSunReportGraphicMax() {
    if (!sunReportGraphicMax) return;

    const center = 140;
    const radius = 110;

    function polarToXY(r, deg) {
      const rad = ((deg - 90) * Math.PI) / 180; // rotate so 0° is up
      const x = center + r * Math.cos(rad);
      const y = center + r * Math.sin(rad);
      return { x, y };
    }

    const year = 2024;
    const steps = 96;
    const totalMinutes = 24 * 60;
    const dtMinutes = totalMinutes / steps;
    const minAlt = (8 * Math.PI) / 180; // ~8 degrees (same as selected-graph)

    const binSize = 3;
    const binCount = Math.floor(360 / binSize);
    const litCount = new Array(binCount).fill(0);

    for (let day = 0; day < 365; day++) {
      const baseDate = new Date(year, 0, 1 + day);
      for (let k = 0; k < steps; k++) {
        const minutes = k * dtMinutes;
        const h = Math.floor(minutes / 60);
        const m = Math.floor(minutes % 60);
        const t = new Date(baseDate.getTime());
        t.setHours(h, m, 0, 0);

        const pos = SunCalc.getPosition(t, currentCenterLat, currentCenterLon);
        const alt = pos.altitude;
        if (alt <= minAlt) continue;

        const az = pos.azimuth;
        const bearingFromNorth = az + Math.PI; // 0 = N, clockwise
        const deg = ((bearingFromNorth * 180) / Math.PI + 360) % 360;
        const bin = Math.min(binCount - 1, Math.max(0, Math.floor(deg / binSize)));

        const sinAlt = Math.sin(alt);
        if (sinAlt > 0) litCount[bin] += sinAlt;
      }
    }

    const maxLitCount = litCount.reduce((max, v) => (v > max ? v : max), 0) || 1;
    const safeMaxLit = maxLitCount;

    const arcPaths = buildAnnualSunSquigglePaths({
      binCount,
      binSize,
      radius,
      litCount,
      safeMaxLit,
      polarToXY,
    });

    const svg = `
<svg viewBox="0 0 280 280" width="100%" preserveAspectRatio="xMidYMid meet" role="img">
  <g class="annual-graph-content">
  ${arcPaths}
  </g>
</svg>`;

    sunReportGraphicMax.innerHTML = svg;
    queueTightenAnnualSunSvg(sunReportGraphicMax.querySelector('svg'));
  }

  async function animateDay() {
    if (!segments.length) return;
    if (!dateInput) return;
    ensureDateDefault();
    const dateStr = dateInput.value;
    const baseDate = new Date(`${dateStr}T00:00:00`);

    // Reset per-side and global hours
    segments.forEach((seg) => {
      seg.hours = 0;
    });
    let totalDaylightHours = 0;

    const steps = 96; // every 15 minutes over 24h
    const totalMinutes = 24 * 60;
    const dtMinutes = totalMinutes / steps;
    const dtHours = dtMinutes / 60;

    const minAlt = (5 * Math.PI) / 180; // ignore very low sun near horizon

    for (let k = 0; k < steps; k++) {
      const minutes = k * dtMinutes;
      const h = Math.floor(minutes / 60);
      const m = Math.floor(minutes % 60);
      const current = new Date(baseDate.getTime());
      current.setHours(h, m, 0, 0);

      const pos = SunCalc.getPosition(current, currentCenterLat, currentCenterLon);
      const alt = pos.altitude;
      if (alt <= minAlt) continue;

      // Count any above-horizon time towards total daylight length
      totalDaylightHours += dtHours;

      const az = pos.azimuth;
      // Convert SunCalc azimuth (0 = South, +West) to bearing from North, clockwise
      const bearingFromNorth = az + Math.PI; // 0=N, clockwise
      const sx = Math.sin(bearingFromNorth); // east component
      const sy = Math.cos(bearingFromNorth); // north component

      segments.forEach((seg) => {
        const [nx, ny] = seg.normal;
        const cosTheta = nx * sx + ny * sy;
        // Count pure time in sunlight (hours) whenever side is facing the sun at all
        if (cosTheta > 0) {
          seg.hours += dtHours;
        }
      });
    }

    // Normalize by max hours to re-use coloring, but keep absolute hours for display
    let maxHours = 0;
    let perimeter = 0;
    segments.forEach((seg) => {
      perimeter += seg.length || 0;
      if (seg.hours > maxHours) maxHours = seg.hours;
    });
    if (maxHours <= 0) {
      segments.forEach((seg) => {
        seg.norm = 0;
      });
    } else {
      segments.forEach((seg) => {
        seg.norm = seg.hours / maxHours;
      });
    }
    applySegmentStyles();

    // Group adjacent segments with similar direction and drop very short groups
    const groups = [];
    let currentGroup = null;
    const angleThreshold = (15 * Math.PI) / 180; // 15 degrees

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (!currentGroup) {
        currentGroup = {
          segments: [seg],
          dir: [...seg.normal],
        };
        continue;
      }
      const [nx, ny] = seg.normal;
      const [gx, gy] = currentGroup.dir;
      const dot = nx * gx + ny * gy;
      const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
      if (angle < angleThreshold) {
        currentGroup.segments.push(seg);
        // keep group dir as-is to avoid drift
      } else {
        groups.push(currentGroup);
        currentGroup = {
          segments: [seg],
          dir: [...seg.normal],
        };
      }
    }
    if (currentGroup) groups.push(currentGroup);

    const lengthThreshold = perimeter * 0.08; // 8% of outline length

    // Place labels on map for each qualifying group
    clearLabels();
    clearShadow();
    labelLayerGroup = new L.LayerGroup();
    const showMapHourLabels = false;

    groups.forEach((g) => {
      if (!showMapHourLabels) return;
      let groupLen = 0;
      let anchorSeg = null;

      g.segments.forEach((seg) => {
        const len = seg.length || 0;
        groupLen += len;
        if (!anchorSeg || len > (anchorSeg.length || 0)) {
          anchorSeg = seg;
        }
      });

      if (groupLen <= lengthThreshold) return;
      if (!anchorSeg) return;

      const anchorHours = anchorSeg.hours || 0;
      if (anchorHours <= 0.05) return;
      const hasWindow = g.segments.some((s) => s.hasWindow);
      if (!hasWindow) return;

      // Leader anchor: midpoint of the longest segment in the group
      const [ap1, ap2] = anchorSeg.latlngs;
      const midLat = (ap1[0] + ap2[0]) / 2;
      const midLon = (ap1[1] + ap2[1]) / 2;

      // Offset label slightly outward along group normal
      const [nx, ny] = g.dir;
      const offset = 0.0002; // rough, ~20 m
      const labelLat = midLat + offset * ny;
      const labelLon = midLon + offset * nx;

      // Leader line from anchor segment midpoint to label
      const leader = L.polyline(
        [
          [midLat, midLon],
          [labelLat, labelLon],
        ],
        { color: '#6b7280', weight: 1 }
      );

      const label = L.marker([labelLat, labelLon], {
        icon: L.divIcon({
          className: 'sun-hours-label',
          html: `<span style="font-size:11px;color:#111827;">${anchorHours.toFixed(1)} h</span>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
        zIndexOffset: 1000,
        pane: 'segment-labels',
      });

      labelLayerGroup.addLayer(leader);
      labelLayerGroup.addLayer(label);
    });
    labelLayerGroup.addTo(map);

    setMessage('', '');
  }

  function drawShadowAtTime(t) {
    if (!buildingLayer || !currentCenterLat || !currentCenterLon || currentBuildingHeight <= 0) {
      clearShadow();
      return;
    }

    const pos = SunCalc.getPosition(t, currentCenterLat, currentCenterLon);
    const alt = pos.altitude;
    if (alt <= 0) {
      clearShadow();
      return;
    }

    // Shadow length on ground (meters)
    const L = currentBuildingHeight / Math.tan(alt);
    if (!isFinite(L) || L <= 0) {
      clearShadow();
      return;
    }

    // Sun direction (same convention as in animateDay)
    const az = pos.azimuth;
    const bearingFromNorth = az + Math.PI;
    const sx = Math.sin(bearingFromNorth); // east
    const sy = Math.cos(bearingFromNorth); // north

    // Shadow projects opposite to sun direction on the ground
    const dirX = -sx;
    const dirY = -sy;

    // Build shadow polygon by projecting each footprint vertex
    const buildingLatLngs = [];
    buildingLayer.eachLayer(function (layer) {
      if (layer.getLatLngs) {
        buildingLatLngs.push(layer.getLatLngs());
      }
    });
    if (!buildingLatLngs.length) {
      clearShadow();
      return;
    }
    const ringLatLngs = buildingLatLngs[0][0] || buildingLatLngs[0]; // outer ring

    const shadowRingLatLngs = ringLatLngs.map((latlng) => {
      const lat = latlng.lat;
      const lon = latlng.lng;
      let x = lon;
      let y = lat;
      if (typeof proj4 !== 'undefined') {
        const p = proj4('EPSG:4326', 'EPSG:3301', [lon, lat]);
        x = p[0];
        y = p[1];
      }
      const sxm = x + dirX * L;
      const sym = y + dirY * L;
      let slon = lon;
      let slat = lat;
      if (typeof proj4 !== 'undefined') {
        const back = proj4('EPSG:3301', 'EPSG:4326', [sxm, sym]);
        slon = back[0];
        slat = back[1];
      }
      return [slat, slon];
    });

    clearShadow();

    // Build shadow as a union of simple quads between each edge and its projected edge.
    if (buildingLayer) {
      for (let i = 0; i < ringLatLngs.length - 1 && i < shadowRingLatLngs.length - 1; i++) {
        const o1 = ringLatLngs[i];
        const o2 = ringLatLngs[i + 1];
        const s1 = shadowRingLatLngs[i];
        const s2 = shadowRingLatLngs[i + 1];

        const quad = [
          [o1.lng, o1.lat],
          [o2.lng, o2.lat],
          [s2[1], s2[0]],
          [s1[1], s1[0]],
          [o1.lng, o1.lat],
        ];

        const quadFeature = {
          type: 'Feature',
          geometry: {
            type: 'Polygon',
            coordinates: [quad],
          },
          properties: {
            role: 'shadow',
          },
        };

        buildingLayer.addData(quadFeature);
      }

      // Also fill the projected footprint itself to avoid "cut-out" effect
      const projectedRingLngLat = shadowRingLatLngs.map(([lat, lon]) => [lon, lat]);
      if (
        projectedRingLngLat.length &&
        (projectedRingLngLat[0][0] !== projectedRingLngLat[projectedRingLngLat.length - 1][0] ||
          projectedRingLngLat[0][1] !== projectedRingLngLat[projectedRingLngLat.length - 1][1])
      ) {
        projectedRingLngLat.push(projectedRingLngLat[0]);
      }

      const projectedFeature = {
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [projectedRingLngLat],
        },
        properties: {
          role: 'shadow',
        },
      };

      buildingLayer.addData(projectedFeature);
    }
  }

  function updateShadowForNow() {
    const now = new Date();
    drawShadowAtTime(now);
  }

  function stopAnalysisShadowPreviewIfAny() {
    if (typeof activeAnalysisShadowPreviewStop === 'function') {
      activeAnalysisShadowPreviewStop();
    }
  }

  /**
   * While the annual graph / profile is computing, flicker through discrete shadow samples
   * (random days, shuffled solar times) — same drawShadowAtTime path as the time slider.
   * @returns {function} stop()
   */
  function startAnalysisShadowPreview() {
    stopAnalysisShadowPreviewIfAny();
    if (!buildingLayer || !currentCenterLat || !currentCenterLon || currentBuildingHeight <= 0) {
      return function () {};
    }

    let cancelled = false;
    let previewTimeout = null;
    let segmentSunrise = null;
    let segmentSunset = null;
    let sampleQueue = [];

    function pickRandomDay() {
      for (let a = 0; a < 48; a++) {
        const mon = Math.floor(Math.random() * 12);
        const dom = 1 + Math.floor(Math.random() * 28);
        const base = new Date(2024, mon, dom, 12, 0, 0, 0);
        const times = SunCalc.getTimes(base, currentCenterLat, currentCenterLon);
        if (
          times.sunrise &&
          times.sunset &&
          times.sunset.getTime() - times.sunrise.getTime() > 60 * 1000
        ) {
          segmentSunrise = times.sunrise;
          segmentSunset = times.sunset;
          return true;
        }
      }
      const fb = new Date();
      const t2 = SunCalc.getTimes(fb, currentCenterLat, currentCenterLon);
      if (t2.sunrise && t2.sunset && t2.sunset.getTime() > t2.sunrise.getTime()) {
        segmentSunrise = t2.sunrise;
        segmentSunset = t2.sunset;
        return true;
      }
      segmentSunrise = null;
      segmentSunset = null;
      return false;
    }

    function refillSampleQueue() {
      if (!pickRandomDay()) return false;
      const span = segmentSunset.getTime() - segmentSunrise.getTime();
      const n = 16 + Math.floor(Math.random() * 14);
      const samples = [];
      for (let i = 0; i < n; i++) {
        const f = n <= 1 ? 0 : i / (n - 1);
        samples.push(new Date(segmentSunrise.getTime() + f * span));
      }
      for (let i = samples.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = samples[i];
        samples[i] = samples[j];
        samples[j] = tmp;
      }
      sampleQueue = samples;
      return true;
    }

    function nextHop() {
      if (cancelled) return;
      previewTimeout = null;
      if (!sampleQueue.length) {
        if (!refillSampleQueue()) return;
      }
      const t = sampleQueue.pop();
      drawShadowAtTime(t);
      previewTimeout = setTimeout(nextHop, 45 + Math.random() * 160);
    }

    function stop() {
      if (cancelled) return;
      cancelled = true;
      if (previewTimeout != null) {
        clearTimeout(previewTimeout);
        previewTimeout = null;
      }
      if (activeAnalysisShadowPreviewStop === stop) {
        activeAnalysisShadowPreviewStop = null;
      }
    }

    activeAnalysisShadowPreviewStop = stop;
    nextHop();
    return stop;
  }

  async function fetchBuilding(address) {
    const res = await fetch(`/api/building?address=${encodeURIComponent(address)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Viga päringus');
    return data;
  }

  function getAdsOidFromProps(props) {
    if (!props) return null;
    const keys = Object.keys(props);
    const key = keys.find((k) => /ads_oid/i.test(k));
    return key ? String(props[key]) : null;
  }

  async function fetchBuildingsNearby(lat, lon, radiusM) {
    const qs = `lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&radius=${encodeURIComponent(radiusM)}`;

    async function tryFetch(url) {
      const res = await fetch(url);
      let data = null;
      try {
        data = await res.json();
      } catch (_) {
        // Some backends might return non-JSON bodies.
      }
      if (!res.ok) {
        const msg = data?.error || data?.message || `HTTP ${res.status}`;
        const err = new Error(msg);
        err.status = res.status;
        throw err;
      }
      return data;
    }

    try {
      const data = await tryFetch(`/api/buildingsNearby?${qs}`);
      return data.buildings || [];
    } catch (e) {
      // If we are on an environment where `/api/*` routing is not wired,
      // try Netlify's built-in function path directly.
      if (e && e.status === 404) {
        const data = await tryFetch(`/.netlify/functions/buildingsNearby?${qs}`);
        return data.buildings || [];
      }
      throw e;
    }
  }

  function buildNeighborEdgesFromRing(ring3301) {
    // ring3301: [[x,y], ...] in EPSG:3301 outer ring
    if (!Array.isArray(ring3301) || ring3301.length < 4) return [];
    const edges = [];
    for (let i = 0; i < ring3301.length - 1; i++) {
      const p1 = ring3301[i];
      const p2 = ring3301[i + 1];
      if (!p1 || !p2) continue;
      edges.push({ x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1] });
    }
    return edges;
  }

  async function loadNeighborBuildings200m() {
    // Wait for target center to be available
    if (!currentCenterLat || !currentCenterLon) {
      neighborBuildings = [];
      return;
    }

    try {
      const raw = await fetchBuildingsNearby(currentCenterLat, currentCenterLon, 200);
      // Filter out target building itself (if we can identify it)
      const filtered = targetBuildingId
        ? raw.filter((b) => String(b.id) !== String(targetBuildingId))
        : raw;

      function ring3301ToLatLngs(ring3301) {
        if (!Array.isArray(ring3301)) return [];
        return ring3301
          .map((p) => {
            if (!Array.isArray(p) || p.length < 2) return null;
            const [x, y] = p;
            if (typeof proj4 === 'undefined') return null;
            const res = proj4('EPSG:3301', 'WGS84', [x, y]);
            if (!Array.isArray(res) || res.length < 2) return null;
            const [lon, lat] = res;
            return [lat, lon];
          })
          .filter(Boolean);
      }

      neighborBuildings = filtered.map((b) => ({
        id: b.id,
        height: typeof b.height === 'number' ? b.height : 12,
        edges: buildNeighborEdgesFromRing(b.footprint3301),
        ringLatLngs: Array.isArray(b.footprintWgs84)
          ? b.footprintWgs84
          : ring3301ToLatLngs(b.footprint3301),
      }));

      // If backend returned rings without closure, edges could be empty.
      neighborBuildings = neighborBuildings.filter((b) => b.edges && b.edges.length);
      // Helpful during dev
      console.debug('[sun] neighborBuildings:', neighborBuildings.length);
      setMessage(`Leiti ${neighborBuildings.length} naaberehitist (≤200m)`, 'muted');

      // Highlight neighbors for debugging/understanding
      if (neighborLayerGroup) {
        map.removeLayer(neighborLayerGroup);
        neighborLayerGroup = null;
      }
      if (neighborBuildings.length) {
        neighborLayerGroup = new L.LayerGroup();
        neighborBuildings.forEach((nb) => {
          if (!nb.ringLatLngs || nb.ringLatLngs.length < 4) return;
          const poly = L.polygon(nb.ringLatLngs, {
            color: '#ef4444',
            weight: 2,
            opacity: 0.95,
            fillColor: '#ef4444',
            fillOpacity: 0.03,
            pane: 'segments',
          });
          neighborLayerGroup.addLayer(poly);

          // Label neighbour height at an approximate centroid
          const latlngs = nb.ringLatLngs;
          let sumLat = 0;
          let sumLon = 0;
          let count = 0;
          latlngs.forEach((ll) => {
            if (!ll || ll.length < 2) return;
            sumLat += ll[0];
            sumLon += ll[1];
            count += 1;
          });
          if (count > 0) {
            const cLat = sumLat / count;
            const cLon = sumLon / count;
            const h = typeof nb.height === 'number' ? nb.height : 12;
            const marker = L.marker([cLat, cLon], {
              pane: 'segment-labels',
              icon: L.divIcon({
                className: 'neighbor-height-label',
                html: `<div style="background: rgba(0,0,0,0.55); color:#fff; font-size:11px; font-weight:700; padding:2px 6px; border-radius:999px; border:1px solid rgba(255,255,255,0.25);">
                  <span style="display:inline-flex;align-items:center;gap:4px;">
                    <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" style="display:block;">
                      <path d="M3 11l9-8 9 8v10H3z" fill="#fff" opacity="0.95"/>
                      <path d="M9 21v-8h6v8" fill="#fff" opacity="0.95"/>
                    </svg>
                    <span>${Math.round(h)}m</span>
                  </span>
                </div>`,
                iconSize: [60, 20],
                iconAnchor: [30, 10],
              }),
              interactive: false,
              zIndexOffset: 10,
            });
            neighborLayerGroup.addLayer(marker);
          }
        });
        neighborLayerGroup.addTo(map);
      }
    } catch (e) {
      console.warn('[sun] failed to load nearby buildings', e);
      neighborBuildings = [];
    }
  }

  async function search() {
    const addr = addressInput.value.trim();
    if (!addr) {
      setMessage('Sisesta aadress.', 'error');
      return;
    }
    searchBtn.disabled = true;
    setMessage('Otsin hoonet ja jalajälge…', 'muted');

    try {
      const data = await fetchBuilding(addr);
      if (buildingLayer) {
        map.removeLayer(buildingLayer);
        buildingLayer = null;
      }
      clearSegments();
      clearLabels();

      const geojson = {
        type: 'Feature',
        geometry: data.footprint,
        properties: {},
      };
      lastFootprintGeoJSON = geojson;

      buildingLayer = L.geoJSON(null, {
        style: function (feature) {
          if (feature && feature.properties && feature.properties.role === 'shadow') {
            // Only the final shadow footprint is visible
            return {
              color: 'transparent',
              weight: 0,
              fillColor: '#000000',
              fillOpacity: 0.18,
            };
          }
          // Hide original footprint and any other helper geometries
          return {
            color: 'transparent',
            weight: 0,
            fillColor: 'transparent',
            fillOpacity: 0,
          };
        },
      }).addTo(map);
      buildingLayer.addData(geojson);

      // Store center for solar calculations
      if (Array.isArray(data.center)) {
        currentCenterLat = data.center[0];
        currentCenterLon = data.center[1];
      }

      // Refresh building mask so the original footprint "cuts out" from the shadow
      if (buildingMaskLayer) {
        map.removeLayer(buildingMaskLayer);
        buildingMaskLayer = null;
      }
      buildingMaskLayer = L.geoJSON(geojson, {
        style: {
          color: 'transparent',
          weight: 0,
          fillColor: '#f9fafb',
          fillOpacity: 1,
        },
      }).addTo(map);

      // Try to infer building height from properties
      currentBuildingHeight = 10;
      if (data.properties && typeof data.properties === 'object') {
        let bestKey = null;
        let bestVal = 0;
        Object.keys(data.properties).forEach((k) => {
          const v = parseFloat(data.properties[k]);
          if (!isFinite(v)) return;
          if (v < 2 || v > 100) return;
          const isHeightKey = /korgus|kõrgus|height/i.test(k);
          const score = isHeightKey ? v + 100 : v;
          if (score > bestVal) {
            bestVal = score;
            bestKey = k;
          }
        });
        if (bestKey !== null) {
          currentBuildingHeight = parseFloat(data.properties[bestKey]);
        }
      }

      targetBuildingId = getAdsOidFromProps(data.properties);
      await loadNeighborBuildings200m();

      // Attach center into footprint for segment computation
      const footprintWithCenter = {
        type: data.footprint.type,
        coordinates: data.footprint.coordinates,
        center: [currentCenterLat, currentCenterLon],
      };
      computeSegments(footprintWithCenter);
      // Force recomputation for the new target building
      baselineSunStats = null;
      baselineMaxDaylightYear = null;
      baselineDarkWindows = null;
      clearLabels();
      clearShadow();
      addWindowToggles();

      if (step1Block) step1Block.style.display = 'none';
      if (selectedBlock) selectedBlock.style.display = 'flex';
      if (selectedBlock) selectedBlock.classList.remove('is-minimized');
      step1IntroCollapsedForMap = false;
      syncStep1MobileHeaderToggle();
      hideFirstHitInfo();
      if (dayRayControlsEl) dayRayControlsEl.style.display = 'none';
      if (dayRayDateInput) dayRayDateInput.value = '';
      dayRaySelectedIso = '';
      dayRayCalendarState = { year: 2024, month: 0 };
      daySummarySelectedIso = '';
      dayRayApplyToken += 1;
      if (calcSunBtn) calcSunBtn.style.display = '';
      syncStep1ViewportAnchor();
      if (selectedAddressEl) selectedAddressEl.textContent = addr;
      if (selectedStep2Block) selectedStep2Block.style.display = 'none';
      if (panelStep4Wrap) panelStep4Wrap.style.display = 'none';
      setPreConfirmUI(false);
      if (panelStep2Wrap) panelStep2Wrap.style.display = 'block';
      updateLastPanelClass();
      setMessage('', 'muted');
      // Update browser history so Back returns to step 1 inside this page.
      syncHistoryMode(HISTORY_MODE_STEP2, { push: lastHistoryMode === HISTORY_MODE_STEP1 });
    } catch (err) {
      setMessage(err.message || 'Viga päringus', 'error');
    } finally {
      searchBtn.disabled = false;
    }
  }

  // Map click to select building by point and then compute profile
  async function handleMapClick(e) {
    const { lat, lng } = e.latlng;
    setMessage('Otsin hoonet kaardilt…', 'muted');
    try {
      const res = await fetch(
        `/api/buildingByPoint?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Viga päringus');
      }
      addressInput.value = data.address || '';

      if (buildingLayer) {
        map.removeLayer(buildingLayer);
        buildingLayer = null;
      }
      clearSegments();
      clearLabels();

      const geojson = {
        type: 'Feature',
        geometry: data.footprint,
        properties: {},
      };
      lastFootprintGeoJSON = geojson;

      buildingLayer = L.geoJSON(null, {
        style: function (feature) {
          if (feature && feature.properties) {
            if (feature.properties.role === 'shadow') {
              return {
                color: 'transparent',
                weight: 0,
                fillColor: '#000000',
                fillOpacity: 0.15,
              };
            }
            if (feature.properties.role === 'connector') {
              return {
                color: '#111827',
                weight: 1,
                opacity: 0.7,
              };
            }
          }
          return {
            color: '#111827',
            weight: 1,
            fillColor: '#9ca3af',
            fillOpacity: 0.15,
          };
        },
      }).addTo(map);
      buildingLayer.addData(geojson);

      if (Array.isArray(data.center)) {
        currentCenterLat = data.center[0];
        currentCenterLon = data.center[1];
      }

      // Refresh building mask so the original footprint "cuts out" from the shadow
      if (buildingMaskLayer) {
        map.removeLayer(buildingMaskLayer);
        buildingMaskLayer = null;
      }
      buildingMaskLayer = L.geoJSON(geojson, {
        style: {
          color: 'transparent',
          weight: 0,
          fillColor: '#f9fafb',
          fillOpacity: 1,
        },
      }).addTo(map);

      // Try to infer building height from properties for map-click selection
      currentBuildingHeight = 10;
      if (data.properties && typeof data.properties === 'object') {
        let bestKey = null;
        let bestVal = 0;
        Object.keys(data.properties).forEach((k) => {
          const v = parseFloat(data.properties[k]);
          if (!isFinite(v)) return;
          if (v < 2 || v > 100) return;
          const isHeightKey = /korgus|kõrgus|height/i.test(k);
          const score = isHeightKey ? v + 100 : v;
          if (score > bestVal) {
            bestVal = score;
            bestKey = k;
          }
        });
        if (bestKey !== null) {
          currentBuildingHeight = parseFloat(data.properties[bestKey]);
        }
      }

      targetBuildingId = getAdsOidFromProps(data.properties);
      await loadNeighborBuildings200m();

      const bounds = buildingLayer.getBounds();

      const footprintWithCenter = {
        type: data.footprint.type,
        coordinates: data.footprint.coordinates,
        center: [currentCenterLat, currentCenterLon],
      };
      computeSegments(footprintWithCenter);
      // Force recomputation for the new target building
      baselineSunStats = null;
      baselineMaxDaylightYear = null;
      baselineDarkWindows = null;
      clearLabels();
      clearShadow();
      addWindowToggles();

      if (step1Block) step1Block.style.display = 'none';
      if (selectedBlock) selectedBlock.style.display = 'flex';
      if (selectedBlock) selectedBlock.classList.remove('is-minimized');
      step1IntroCollapsedForMap = false;
      syncStep1MobileHeaderToggle();
      hideFirstHitInfo();
      if (dayRayControlsEl) dayRayControlsEl.style.display = 'none';
      if (dayRayDateInput) dayRayDateInput.value = '';
      dayRaySelectedIso = '';
      dayRayCalendarState = { year: 2024, month: 0 };
      daySummarySelectedIso = '';
      dayRayApplyToken += 1;
      if (calcSunBtn) calcSunBtn.style.display = '';
      syncStep1ViewportAnchor();
      if (selectedAddressEl) selectedAddressEl.textContent = data.address || addressInput.value || '';
      if (selectedStep2Block) selectedStep2Block.style.display = 'none';
      if (panelStep4Wrap) panelStep4Wrap.style.display = 'none';
      setPreConfirmUI(false);
      if (panelStep2Wrap) panelStep2Wrap.style.display = 'block';
      updateLastPanelClass();
      setMessage('', 'muted');
      // Update browser history so Back returns to step 1 inside this page.
      syncHistoryMode(HISTORY_MODE_STEP2, { push: lastHistoryMode === HISTORY_MODE_STEP1 });

      if (bounds && bounds.isValid()) {
        fitMapToBuildingBounds(bounds, { maxZoom: 18 });
      }
    } catch (err) {
      setMessage(err.message || 'Viga päringus', 'error');
    }
  }

  function updateLastPanelClass() {
    const step2Visible = panelStep2Wrap && panelStep2Wrap.style.display === 'block';
    const step3Visible = false;
    const step4Visible = panelStep4Wrap && panelStep4Wrap.style.display === 'block';
    const firstPanel = document.querySelector('.panel-wrapper > .panel');
    if (firstPanel) {
      firstPanel.classList.toggle('has-next-panel', step2Visible || step3Visible || step4Visible);
    }
    if (panelStep2Wrap) {
      const isLast = step2Visible && !step3Visible && !step4Visible;
      panelStep2Wrap.classList.toggle('is-last-panel', isLast);
    }
    // panelStep3Wrap no longer used visually
    if (panelStep4Wrap) {
      panelStep4Wrap.classList.toggle('is-last-panel', step4Visible);
    }

    // Update confirm button visual state based on whether any sides are selected
    if (calcSunBtn) {
      const hasAnyWindows = segments && segments.some((s) => s.hasWindow);
      calcSunBtn.classList.toggle('ready', !!hasAnyWindows);
    }
  }

  const HISTORY_PARAM = 'sunStep';
  const HISTORY_MODE_STEP1 = 'step1';
  const HISTORY_MODE_STEP2 = 'step2';
  const HISTORY_MODE_STEP4 = 'step4';
  let isRestoringHistory = false;
  let lastHistoryMode = HISTORY_MODE_STEP1;

  function getPanelModeFromDOM() {
    const step4Open = !!panelStep4Wrap && panelStep4Wrap.style.display === 'block';
    if (step4Open) return HISTORY_MODE_STEP4;
    const step2Open = !!panelStep2Wrap && panelStep2Wrap.style.display === 'block';
    if (step2Open) return HISTORY_MODE_STEP2;
    return HISTORY_MODE_STEP1;
  }

  function syncHistoryMode(mode, { push } = {}) {
    if (isRestoringHistory) return;
    const url = new URL(window.location.href);
    if (mode === HISTORY_MODE_STEP1) url.searchParams.delete(HISTORY_PARAM);
    else if (mode === HISTORY_MODE_STEP2) url.searchParams.set(HISTORY_PARAM, '2');
    else if (mode === HISTORY_MODE_STEP4) url.searchParams.set(HISTORY_PARAM, '4');

    const state = {
      kusvalgusSunMode: mode,
      // Used for best-effort restore of building selection on Back/Forward.
      buildingCenterLat: currentCenterLat ?? null,
      buildingCenterLon: currentCenterLon ?? null,
      address: selectedAddressEl ? selectedAddressEl.textContent : null,
    };

    const method = push ? 'pushState' : 'replaceState';
    history[method](state, '', url);
    lastHistoryMode = mode;
  }

  async function restorePanelMode(mode, state) {
    if (mode === HISTORY_MODE_STEP1) {
      showStep1ClearBuilding({ skipHistory: true });
      return;
    }

    // Best-effort restoring without full wall selection persistence.
    if (mode === HISTORY_MODE_STEP2 || mode === HISTORY_MODE_STEP4) {
      const hasBuildingData = !!buildingLayer && Array.isArray(segments) && segments.length > 0;
      if (!hasBuildingData && state && Number.isFinite(state.buildingCenterLat) && Number.isFinite(state.buildingCenterLon)) {
        // Re-select building by previously remembered center coordinates.
        await handleMapClick({ latlng: { lat: state.buildingCenterLat, lng: state.buildingCenterLon } });
      } else {
        // Toggle UI state if we already have the building/segments in memory.
        if (step1Block) step1Block.style.display = 'none';
        if (selectedBlock) selectedBlock.style.display = 'flex';
        if (selectedBlock) selectedBlock.classList.remove('is-minimized');
        step1IntroCollapsedForMap = false;
        syncStep1MobileHeaderToggle();
        hideFirstHitInfo();
        if (dayRayControlsEl) dayRayControlsEl.style.display = 'none';
        if (dayRayDateInput) dayRayDateInput.value = '';
        dayRaySelectedIso = '';
        dayRayCalendarState = { year: 2024, month: 0 };
        daySummarySelectedIso = '';
        dayRayApplyToken += 1;
        if (calcSunBtn) calcSunBtn.style.display = '';
        if (panelStep2Wrap) panelStep2Wrap.style.display = 'block';
        if (selectedStep2Block) selectedStep2Block.style.display = 'none';
        if (panelStep4Wrap) panelStep4Wrap.style.display = 'none';
        setPreConfirmUI(false);
        updateLastPanelClass();
      }
    }

    if (mode === HISTORY_MODE_STEP4) {
      // If we already computed report graphics earlier, just reveal step4 UI.
      if (panelStep4Wrap) panelStep4Wrap.style.display = 'block';
      if (step2Block) step2Block.style.display = 'none';
      if (selectedStep2Block) selectedStep2Block.style.display = 'flex';
      setPreConfirmUI(true);
      updateLastPanelClass();
      refreshAnalysisDeckIfStep4Visible();
    }
  }

  function showStep1ClearBuilding(opts = {}) {
    const { skipHistory = false } = opts;
    if (step1Block) step1Block.style.display = 'block';
    if (selectedBlock) selectedBlock.style.display = 'none';
    if (selectedBlock) selectedBlock.classList.remove('is-minimized');
    step1IntroCollapsedForMap = false;
    syncStep1MobileHeaderToggle();
    syncStep1ViewportAnchor();
    if (panelStep2Wrap) panelStep2Wrap.style.display = 'none';
    if (panelStep4Wrap) panelStep4Wrap.style.display = 'none';
    updateLastPanelClass();
    if (buildingLayer) {
      map.removeLayer(buildingLayer);
      buildingLayer = null;
    }
    if (buildingMaskLayer) {
      map.removeLayer(buildingMaskLayer);
      buildingMaskLayer = null;
    }
    clearSegments();
    clearLabels();
    clearFirstHitMarker();
    hideFirstHitInfo();
    if (dayRayControlsEl) dayRayControlsEl.style.display = 'none';
    if (dayRayDateInput) dayRayDateInput.value = '';
    dayRaySelectedIso = '';
    dayRayCalendarState = { year: 2024, month: 0 };
    daySummarySelectedIso = '';
    dayRayApplyToken += 1;
    setMessage('', '');
    if (sunReportGraphicMount) sunReportGraphicMount.innerHTML = '';
    if (sunGraphDescriptionEl) sunGraphDescriptionEl.textContent = '';
    if (sunHoursSplitMount) sunHoursSplitMount.innerHTML = '';
    if (lightAggregateScoreBEl) {
      lightAggregateScoreBEl.innerHTML = '';
      lightAggregateScoreBEl.classList.remove('score-band-great', 'score-band-mid', 'score-band-low');
    }
    if (sunTimeProfile) sunTimeProfile.innerHTML = '';
    syncReportGraphVisibility();
    hideAnalysisDeck();
    stopAnalysisShadowPreviewIfAny();

    if (!skipHistory) {
      syncHistoryMode(HISTORY_MODE_STEP1, { push: false });
    }
  }

  // Browser Back/Forward should restore previous in-page panel state.
  window.addEventListener('popstate', function (e) {
    const state = e && e.state;
    const mode = state && state.kusvalgusSunMode ? state.kusvalgusSunMode : HISTORY_MODE_STEP1;
    isRestoringHistory = true;
    lastHistoryMode = mode;
    restorePanelMode(mode, state)
      .catch((err) => {
        // If restore fails, fall back to step1 to avoid a blank panel.
        console.warn('[sun] history restore failed', err);
        showStep1ClearBuilding({ skipHistory: true });
      })
      .finally(() => {
        isRestoringHistory = false;
      });
  });

  function isTypingTarget(el) {
    if (!el) return false;
    const tag = (el.tagName || '').toLowerCase();
    return (
      tag === 'input' ||
      tag === 'textarea' ||
      tag === 'select' ||
      (el.isContentEditable === true)
    );
  }

  // Prevent browser navigation (Backspace/Back key) from leaving the page while the in-page panel flow is open.
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented) return;
    if (!e || !e.key) return;
    if (isTypingTarget(e.target)) return; // don't interfere with typing in inputs

    const selectedOpen = !!selectedBlock && selectedBlock.style.display !== 'none';
    const step2Open = !!panelStep2Wrap && panelStep2Wrap.style.display === 'block';
    const step4Open = !!panelStep4Wrap && panelStep4Wrap.style.display === 'block';
    const panelFlowOpen = selectedOpen || step2Open || step4Open;
    if (!panelFlowOpen) return;

    if (e.key === 'Backspace' || e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      showStep1ClearBuilding();
    }
  });

  if (muudaBtn) {
    muudaBtn.addEventListener('click', showStep1ClearBuilding);
  }
  if (selectedBackBtn) {
    selectedBackBtn.addEventListener('click', showStep1ClearBuilding);
  }

  searchBtn.addEventListener('click', search);
  addressInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') search();
  });
  if (dayRayDateInput) {
    dayRayDateInput.addEventListener('change', function () {
      if (!dayRayDateInput.value) return;
      applyDayRayDate(dayRayDateInput.value);
    });
  }
  if (daySummaryDateBtn && daySummaryDatePicker) {
    daySummaryDateBtn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      if (!daySummaryDatePicker.value) daySummaryDatePicker.value = daySummarySelectedIso || getTodayIsoDate();
      if (typeof daySummaryDatePicker.showPicker === 'function') {
        daySummaryDatePicker.showPicker();
      } else {
        daySummaryDatePicker.click();
      }
    });
    daySummaryDatePicker.addEventListener('change', function () {
      if (!daySummaryDatePicker.value) return;
      updateDaySummaryUI(daySummaryDatePicker.value);
      renderDailyAzimuthLines(daySummaryDatePicker.value);
    });
  }
  if (dayRayCalPrevBtn) {
    dayRayCalPrevBtn.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
    });
    dayRayCalPrevBtn.addEventListener('click', function () {
      dayRayCalendarState.month -= 1;
      if (dayRayCalendarState.month < 0) {
        dayRayCalendarState.month = 11;
        dayRayCalendarState.year -= 1;
      }
      renderDayRayCalendar();
    });
  }
  if (dayRayCalNextBtn) {
    dayRayCalNextBtn.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
    });
    dayRayCalNextBtn.addEventListener('click', function () {
      dayRayCalendarState.month += 1;
      if (dayRayCalendarState.month > 11) {
        dayRayCalendarState.month = 0;
        dayRayCalendarState.year += 1;
      }
      renderDayRayCalendar();
    });
  }
  if (calcSunBtn) {
    calcSunBtn.addEventListener('click', async function () {
      if (!segments.some((s) => s.hasWindow)) {
        if (windowStepMsg) {
          windowStepMsg.textContent = 'Vali vähemalt üks külg, kus on aknad (klõpsa külje märgistuse peal).';
          windowStepMsg.className = 'message error';
          if (selectionStepActionsEl && windowStepMsg.parentElement !== selectionStepActionsEl) {
            selectionStepActionsEl.appendChild(windowStepMsg);
          }
          windowStepMsg.style.display = '';
        }
        setMessage('', '');
        return;
      }
      if (windowStepMsg) {
        windowStepMsg.textContent = '';
        windowStepMsg.className = 'message';
        windowStepMsg.style.display = 'none';
        if (selectionStepActionsEl && windowStepMsg.parentElement === selectionStepActionsEl) {
          selectionStepActionsEl.removeChild(windowStepMsg);
        }
      }
      if (calcSunBtn) calcSunBtn.disabled = true;
      setMessage('Analüüsin valgust…', 'muted');

      try {
        // Experimental post-confirm flow: refocus map, minimize panel, find first hit.
        const b = buildingLayer && buildingLayer.getBounds ? buildingLayer.getBounds() : null;
        if (b && b.isValid && b.isValid()) {
          // Keep this deterministic for azimuth marker placement:
          // complete viewport move first, then compute/place marker.
          map.fitBounds(b, {
            ...getViewportPadding(),
            maxZoom: 18,
            animate: false,
          });
          const z = map.getZoom();
          if (isFinite(z)) map.setZoom(Math.max(2, z - 0.32), { animate: false });
        }
        if (selectedBlock) selectedBlock.classList.add('is-minimized');
        step1IntroCollapsedForMap = true;
        syncStep1MobileHeaderToggle();

        const firstHit = computeFirstSunHitForSelectedSides();
        if (firstHit) {
          if (calcSunBtn) calcSunBtn.style.display = 'none';
          daySummarySelectedIso = getTodayIsoDate();
          setPreConfirmUI(true);
          if (dayRayControlsEl) dayRayControlsEl.style.display = 'flex';
          const now = new Date();
          const todayIso = formatIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
          const initialIso =
            daySummarySelectedIso ||
            (daySummaryDatePicker && daySummaryDatePicker.value) ||
            (dayRayDateInput && dayRayDateInput.value) ||
            dayRaySelectedIso ||
            todayIso;
          updateDaySummaryUI(initialIso);
          renderDailyAzimuthLines(initialIso);
          hideFirstHitInfo();
          setMessage('', 'muted');
        } else {
          if (calcSunBtn) calcSunBtn.style.display = 'none';
          clearFirstHitMarker();
          if (dayRayControlsEl) dayRayControlsEl.style.display = 'none';
          hideFirstHitInfo();
          setMessage('Valitud külgedele ei leitud päikesekiirt antud mudelis.', 'error');
        }
        return;

        const analysisVisualStartedAt = performance.now();
        const MIN_ANALYSIS_SHADOW_MS = 2600;

        await animateDay();
        updateSunTimesForDate();
        const stopShadowPreview = startAnalysisShadowPreview();
        let statsForProfile = null;
        try {
          statsForProfile = computeSelectedSunStats();
          if (statsForProfile) {
            renderSunReportGraphic();
            renderSunTimeProfile(statsForProfile);
          }
        } finally {
          const remain = MIN_ANALYSIS_SHADOW_MS - (performance.now() - analysisVisualStartedAt);
          if (remain > 0) {
            await new Promise(function (resolve) {
              setTimeout(resolve, remain);
            });
          }
          stopShadowPreview();
        }

        const stats = statsForProfile || computeSelectedSunStats();
        if (stats) {
          updateLightSummary(stats);
          const fmt = (x) => Math.round(x) + ' h';
          const qMorningEl = document.getElementById('sunQMorningNoon');
          const qAfternoonEl = document.getElementById('sunQAfternoon');
          const qEveningEl = document.getElementById('sunQEvening');
          if (qMorningEl)
            qMorningEl.textContent =
              'Hommik / ennelõuna (päikesetõus–12): ' + fmt(stats.quadrantsYear.morningNoon);
          if (qAfternoonEl)
            qAfternoonEl.textContent =
              'Pärastlõuna (12–18): ' + fmt(stats.quadrantsYear.afternoon);
          if (qEveningEl)
            qEveningEl.textContent =
              'Õhtu (18–päikeseloojang): ' + fmt(stats.quadrantsYear.evening);
          if (sunDark1 || sunDark2) {
            const dark = stats.darkWindows || [];
            if (sunDark1) sunDark1.textContent = dark[0] ? dark[0].label : '';
            if (sunDark2) sunDark2.textContent = dark[1] ? dark[1].label : '';
          }
        }
        if (step2Block) step2Block.style.display = 'none';
        if (selectedStep2Block) selectedStep2Block.style.display = 'flex';
        if (panelStep4Wrap) panelStep4Wrap.style.display = 'block';
        setPreConfirmUI(true);
        updateLastPanelClass();
        syncHistoryMode(HISTORY_MODE_STEP4, { push: lastHistoryMode === HISTORY_MODE_STEP2 });
        if (statsForProfile) {
          revealAnalysisDeckAfterReport();
        }

        setMessage('', 'muted');

        if (timeSlider) {
          timeSlider.value = '0.5';
          updateShadowFromSlider();
        } else {
          updateShadowForNow();
        }
      } finally {
        if (calcSunBtn) calcSunBtn.disabled = false;
      }
    });
  }
  if (timeSlider) {
    timeSlider.addEventListener('input', updateShadowFromSlider);
  }

  if (dateInput) {
    dateInput.addEventListener('change', async function () {
      // Only recompute if we already have a building and selected sides
      if (!segments.length || !segments.some((s) => s.hasWindow)) return;
      await animateDay();
      updateSunTimesForDate();
      const stats = computeSelectedSunStats();
      if (stats && selectedStep2Block && selectedStep2Block.style.display !== 'none') {
        updateLightSummary(stats);
      }
      if (stats && panelStep4Wrap && panelStep4Wrap.style.display !== 'none') {
        const fmt = (x) => Math.round(x) + ' h';
        const qMorningEl = document.getElementById('sunQMorningNoon');
        const qAfternoonEl = document.getElementById('sunQAfternoon');
        const qEveningEl = document.getElementById('sunQEvening');
        if (qMorningEl)
          qMorningEl.textContent =
            'Hommik / ennelõuna (päikesetõus–12): ' + fmt(stats.quadrantsYear.morningNoon);
        if (qAfternoonEl)
          qAfternoonEl.textContent =
            'Pärastlõuna (12–18): ' + fmt(stats.quadrantsYear.afternoon);
        if (qEveningEl)
          qEveningEl.textContent =
            'Õhtu (18–päikeseloojang): ' + fmt(stats.quadrantsYear.evening);
        if (sunDark1 || sunDark2) {
          const dark = stats.darkWindows || [];
          if (sunDark1) sunDark1.textContent = dark[0] ? dark[0].label : '';
          if (sunDark2) sunDark2.textContent = dark[1] ? dark[1].label : '';
        }
        renderSunReportGraphic();
        renderSunTimeProfile(stats);
        syncPanelBurnFromMap();
      }
      if (timeSlider) {
        // Keep current slider position but update mapping with new sunrise/sunset
        updateShadowFromSlider();
      } else {
        updateShadowForNow();
      }
    });
  }

  if (daySlider) {
    daySlider.addEventListener('input', function () {
      renderSunReportGraphic();
    });
  }

  if (dayCumulative) {
    dayCumulative.addEventListener('change', function () {
      renderSunReportGraphic();
    });
  }
  window.addEventListener('resize', function () {
    updatePanelLayoutMode();
    syncStep1MobileHeaderToggle();
    syncAnalysisDeckDotsFromScroll();
    if (
      analysisDeck &&
      analysisDeck.style.display === 'block' &&
      segments.length &&
      panelFootprintBurnEl
    ) {
      scheduleRenderPanelBurnFootprint();
    }
  });

  map.on('click', handleMapClick);
  const mapContainerEl = map && typeof map.getContainer === 'function' ? map.getContainer() : null;
  if (mapContainerEl) {
    const PREVIEW_MAX = 56;
    const COLLAPSE_THRESHOLD = 92;
    mapContainerEl.addEventListener('pointerdown', function (e) {
      if (!isMobileViewport()) return;
      if (!isAnyMobilePanelCollapseInteractive()) return;
      if (panelMobileDragSession) return;
      const mode = isStep1MapCollapseInteractive() ? 'step1' : 'selected';
      mapPanelCollapseGesture = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        baseTranslate: panelMobileTranslateY,
        maxDistance: 0,
        mode,
      };
    });
    mapContainerEl.addEventListener('pointermove', function (e) {
      if (!mapPanelCollapseGesture) return;
      if (e.pointerId !== mapPanelCollapseGesture.pointerId) return;
      if (!isMobileViewport()) return;
      const interactive =
        mapPanelCollapseGesture.mode === 'step1'
          ? isStep1MapCollapseInteractive()
          : isSelectedPanelCollapseInteractive();
      if (!interactive) return;
      const dx = e.clientX - mapPanelCollapseGesture.startX;
      const dy = e.clientY - mapPanelCollapseGesture.startY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > mapPanelCollapseGesture.maxDistance) {
        mapPanelCollapseGesture.maxDistance = dist;
      }
      const preview = Math.min(PREVIEW_MAX, dist * 0.45);
      panelMobileTranslateY = mapPanelCollapseGesture.baseTranslate + preview;
      applyMobilePanelTransform();
    });
    const finishMapPanelGesture = function (e) {
      if (!mapPanelCollapseGesture) return;
      if (e && e.pointerId !== mapPanelCollapseGesture.pointerId) return;
      const shouldCollapse =
        isMobileViewport() &&
        ((mapPanelCollapseGesture.mode === 'step1' && isStep1MapCollapseInteractive()) ||
          (mapPanelCollapseGesture.mode === 'selected' && isSelectedPanelCollapseInteractive())) &&
        mapPanelCollapseGesture.maxDistance >= COLLAPSE_THRESHOLD;
      panelMobileTranslateY = mapPanelCollapseGesture.baseTranslate;
      applyMobilePanelTransform();
      if (shouldCollapse) {
        if (mapPanelCollapseGesture.mode === 'step1') {
          collapseStep1IntroForMobileMapMode({ zoomMap: true });
        } else if (selectedBlock) {
          selectedBlock.classList.add('is-minimized');
          step1IntroCollapsedForMap = true;
          syncStep1MobileHeaderToggle();
        }
      } else {
        if (mapPanelCollapseGesture.mode === 'step1') {
          restoreStep1Intro();
        } else if (selectedBlock) {
          selectedBlock.classList.remove('is-minimized');
          step1IntroCollapsedForMap = false;
          syncStep1MobileHeaderToggle();
        }
      }
      mapPanelCollapseGesture = null;
    };
    mapContainerEl.addEventListener('pointerup', finishMapPanelGesture);
    mapContainerEl.addEventListener('pointercancel', finishMapPanelGesture);
  }

  if (chooseMapModeLink) {
    chooseMapModeLink.addEventListener('click', function (e) {
      // Desktop keeps existing behavior (navigate). Mobile switches to in-page map interaction mode.
      if (!isMobileViewport()) return;
      e.preventDefault();
      collapseStep1IntroForMobileMapMode({ zoomMap: true });
    });
  }

  if (showIntroBtn) {
    showIntroBtn.addEventListener('click', function () {
      restoreStep1Intro();
    });
  }

  if (step1MobileToggleBtn) {
    step1MobileToggleBtn.addEventListener('click', function () {
      if (!isMobileViewport() || !isStep1PrimaryVisible()) return;
      if (step1IntroCollapsedForMap) restoreStep1Intro();
      else collapseStep1IntroForMobileMapMode({ zoomMap: false });
    });
  }
  if (selectedMobileToggleBtn) {
    selectedMobileToggleBtn.addEventListener('click', function () {
      if (!isMobileViewport() || !selectedBlock || selectedBlock.style.display === 'none') return;
      const minimized = selectedBlock.classList.toggle('is-minimized');
      if (minimized) {
        step1IntroCollapsedForMap = true;
      } else {
        step1IntroCollapsedForMap = false;
      }
      syncStep1MobileHeaderToggle();
    });
  }

  if (panelWrapperEl && (step1PanelHeader || selectedPanelHeader)) {
    let panelDragHeaderEl = null;
    function endPanelHeaderPointer(e) {
      if (panelHeaderPointerId !== null && e && e.pointerId !== panelHeaderPointerId) return;
      activePanelDrag = null;
      panelMobileDragSession = null;
      if (panelHeaderPointerId !== null) {
        try {
          if (panelDragHeaderEl) panelDragHeaderEl.releasePointerCapture(panelHeaderPointerId);
        } catch (err) {
          /* ignore */
        }
        panelHeaderPointerId = null;
        panelDragHeaderEl = null;
      }
    }

    function onPanelHeaderPointerDown(e, headerEl) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const narrow = isMobileViewport();
      if (narrow) return;
      if (e.pointerType === 'mouse') e.preventDefault();
      const rect = panelWrapperEl.getBoundingClientRect();
      activePanelDrag = { ox: e.clientX - rect.left, oy: e.clientY - rect.top };
      panelMobileDragSession = null;
      panelHeaderPointerId = e.pointerId;
      panelDragHeaderEl = headerEl;
      try {
        headerEl.setPointerCapture(e.pointerId);
      } catch (err) {
        /* ignore */
      }
    }
    function onPanelHeaderPointerMove(e) {
      if (panelHeaderPointerId === null || e.pointerId !== panelHeaderPointerId) return;
      if (panelMobileDragSession && isMobileViewport()) {
        const dy = e.clientY - panelMobileDragSession.startY;
        panelMobileTranslateY = panelMobileDragSession.startTranslate + dy;
        applyMobilePanelTransform();
        return;
      }
      if (activePanelDrag && !isMobileViewport()) {
        panelUserDragged = true;
        panelDragPx.left = e.clientX - activePanelDrag.ox;
        panelDragPx.top = e.clientY - activePanelDrag.oy;
        clampPanelDragPosition();
      }
    }
    [step1PanelHeader, selectedPanelHeader].forEach((headerEl) => {
      if (!headerEl) return;
      headerEl.addEventListener('pointerdown', function (e) {
        onPanelHeaderPointerDown(e, headerEl);
      });
      headerEl.addEventListener('pointermove', onPanelHeaderPointerMove);
      headerEl.addEventListener('pointerup', endPanelHeaderPointer);
      headerEl.addEventListener('pointercancel', endPanelHeaderPointer);
    });
  }

  if (saveProfileBtn) {
    saveProfileBtn.addEventListener('click', async function () {
      const result = await saveCurrentProfileSnapshot();
      if (result.ok) {
        setSaveProfileMessage('Salvestatud: ' + result.categoryLabel, 'muted');
      } else if (result.reason === 'cancelled') {
        setSaveProfileMessage('Salvestamine katkestatud.', 'muted');
      } else if (result.reason === 'No graph output yet') {
        setSaveProfileMessage('Graafik pole veel valmis.', 'error');
      } else {
        setSaveProfileMessage('Salvestamine ebaõnnestus.', 'error');
      }
    });
  }

  // Keep wall placement markers in sync when the user zooms in/out.
  // This is especially important for courtyard buildings where some edges
  // are shorter but become clickable only at higher zoom.
  let lastMarkerZoom = null;
  map.on('zoomend', function () {
    if (!panelStep2Wrap || panelStep2Wrap.style.display !== 'block') return;
    if (!segments || !segments.length) return;
    const z = map.getZoom();
    if (lastMarkerZoom !== null && Math.abs(z - lastMarkerZoom) < 0.001) return;
    lastMarkerZoom = z;
    addWindowToggles();
  });

  setMessage('', '');

  const params = new URLSearchParams(window.location.search);
  const addressParam = params.get('address');
  if (addressParam && addressInput) {
    addressInput.value = addressParam.trim();
    if (addressInput.value) search();
  }
  syncStep1ViewportAnchor();
  syncStep1MobileHeaderToggle();
})();

