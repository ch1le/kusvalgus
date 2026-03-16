(function () {
  const addressInput = document.getElementById('address');
  const searchBtn = document.getElementById('search');
  const dateInput = document.getElementById('date');
  const msgEl = document.getElementById('msg');
  const statsEl = document.getElementById('stats');
  const step1Block = document.getElementById('step1Block');
  const selectedBlock = document.getElementById('selectedBlock');
  const selectedAddressEl = document.getElementById('selectedAddress');
  const muudaBtn = document.getElementById('muudaBtn');
  const windowStep = document.getElementById('windowStep');
  const windowStepMsg = document.getElementById('windowStepMsg');
  const step2Block = document.getElementById('step2Block');
  const selectedStep2Block = document.getElementById('selectedStep2Block');
  const selectedSidesLabel = document.getElementById('selectedSidesLabel');
  const muudaStep2Btn = document.getElementById('muudaStep2Btn');
  const panelStep2Wrap = document.getElementById('panelStep2Wrap');
  const panelStep3Wrap = document.getElementById('panelStep3Wrap');
  const panelWrapperEl = document.querySelector('.panel-wrapper');
  const calcSunBtn = document.getElementById('calcSunBtn');
  const timeSlider = document.getElementById('timeSlider');
  const timeLabel = document.getElementById('timeLabel');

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

  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    subdomains: 'abcd',
    maxZoom: 22,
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
  let currentBuildingHeight = 10; // meters, fallback
  let shadowPolygon = null;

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

  function ensureDateDefault() {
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
      timeLabel.textContent = 'Kell: ' + hh + ':' + mm;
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
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" style="display:block;"><circle cx="12" cy="12" r="4" fill="#eab308" stroke="#ca8a04" stroke-width="1.2"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" stroke="#eab308" stroke-width="1.2" stroke-linecap="round"/></svg>';
  function iconForWindowToggle(hasWindow) {
    return L.divIcon({
      className: 'window-toggle',
      html:
        hasWindow
          ? '<div class="window-toggle-sun" style="cursor:pointer;filter:drop-shadow(0 0 2px #fff);">' + sunIconSvg + '</div>'
          : '<div class="window-toggle-dot" style="width:14px;height:14px;border-radius:50%;border:2px solid #9ca3af;background:transparent;cursor:pointer;box-shadow:0 0 0 2px #fff;"></div>',
      iconSize: hasWindow ? [20, 20] : [14, 14],
      iconAnchor: hasWindow ? [10, 10] : [7, 7],
    });
  }

  function addWindowToggles() {
    if (windowToggleLayerGroup) {
      map.removeLayer(windowToggleLayerGroup);
      windowToggleLayerGroup = null;
    }
    if (!segments.length) return;
    let perimeter = 0;
    segments.forEach((seg) => {
      perimeter += seg.length || 0;
    });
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
    const lengthThreshold = perimeter * 0.03;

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
      });
    });
    windowToggleLayerGroup.addTo(map);
  }

  function zoomToWindowSides() {
    if (!Array.isArray(segments) || !segments.length) return;
    const selected = segments.filter(
      (s) => s && s.hasWindow && Array.isArray(s.latlngs)
    );
    if (!selected.length) return;

    let bounds = L.latLngBounds([]);
    selected.forEach((s) => {
      s.latlngs.forEach((p) => {
        if (p && typeof p[0] === 'number' && typeof p[1] === 'number') {
          bounds.extend([p[0], p[1]]);
        }
      });
    });
    if (!bounds.isValid()) return;

    map.fitBounds(bounds, {
      ...getViewportPadding(),
      maxZoom: 21,
    });
  }

  function getViewportPadding() {
    const topPadding =
      panelWrapperEl && panelWrapperEl.getBoundingClientRect
        ? panelWrapperEl.getBoundingClientRect().bottom + 12
        : 96;
    return {
      paddingTopLeft: [16, topPadding],
      paddingBottomRight: [16, 24],
    };
  }

  function computeSegments(footprint) {
    clearSegments();
    const ring = footprint.coordinates[0]; // [ [lon,lat], ... ]
    if (!ring || ring.length < 4) return;

    // Use building center for solar position
    currentCenterLat = footprint.center[0];
    currentCenterLon = footprint.center[1];

    // Reset sun times for this location/date
    updateSunTimesForDate();

    // Project entire ring to EPSG:3301 for robust orientation + lengths
    const projRing = ring.map((p) => {
      const lon = p[0];
      const lat = p[1];
      if (typeof proj4 !== 'undefined') {
        const r = proj4('EPSG:4326', 'EPSG:3301', [lon, lat]);
        return { x: r[0], y: r[1], lon, lat };
      }
      return { x: lon, y: lat, lon, lat };
    });

    // Compute signed area to determine ring orientation (CCW vs CW)
    let area = 0;
    for (let i = 0; i < projRing.length - 1; i++) {
      const p1 = projRing[i];
      const p2 = projRing[i + 1];
      area += p1.x * p2.y - p2.x * p1.y;
    }
    const ccw = area >= 0; // true if ring is counter-clockwise

    // Build segments with outward normals derived from ring orientation
    for (let i = 0; i < projRing.length - 1; i++) {
      const p1 = projRing[i];
      const p2 = projRing[i + 1];

      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const segLen = Math.sqrt(dx * dx + dy * dy);
      if (!isFinite(segLen) || segLen === 0) continue;

      // Tangent is (dx, dy). For CCW outer ring, outward normal is clockwise rotation.
      let nx;
      let ny;
      if (ccw) {
        // rotate (dx, dy) clockwise -> (dy, -dx)
        nx = dy;
        ny = -dx;
      } else {
        // rotate counter-clockwise -> (-dy, dx)
        nx = -dy;
        ny = dx;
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
        length: segLen,
        score: 0,
        hours: 0,
        hasWindow: false,
      });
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

    ensureDateDefault();
    const dateStr = dateInput.value;
    const baseDate = new Date(`${dateStr}T00:00:00`);

    // Orientation: length-weighted average of outward normals
    let sumNx = 0;
    let sumNy = 0;
    let lenEast = 0;
    let lenWest = 0;
    selected.forEach((seg) => {
      const len = seg.length || 0;
      const [nx, ny] = seg.normal || [0, 0];
      sumNx += nx * len;
      sumNy += ny * len;
      const bearing = (Math.atan2(nx, ny) * 180) / Math.PI; // 0=N,90=E,180=S,270=W
      const deg = (bearing + 360) % 360;
      if (deg >= 45 && deg <= 135) lenEast += len;
      if (deg >= 225 && deg <= 315) lenWest += len;
    });

    // One synthetic day integration (same step as animateDay), scale by 365
    const steps = 96; // every 15 minutes
    const totalMinutes = 24 * 60;
    const dtMinutes = totalMinutes / steps;
    const dtHours = dtMinutes / 60;
    const minAlt = (5 * Math.PI) / 180;

    let totalDaylightHours = 0;
    let selectedDayHours = 0;
    // Three brackets by local clock:
    // A: ~hommik / ennelõuna (päikesetõus–12) – approximated as < 12
    // B: pärastlõuna (12–18)
    // C: õhtu (18–päikeseloojang) – approximated as >= 18
    let qMorningNoon = 0;
    let qAfternoon = 0;
    let qEvening = 0;

    for (let k = 0; k < steps; k++) {
      const minutes = k * dtMinutes;
      const h = Math.floor(minutes / 60);
      const m = Math.floor(minutes % 60);
      const current = new Date(baseDate.getTime());
      current.setHours(h, m, 0, 0);

      const pos = SunCalc.getPosition(current, currentCenterLat, currentCenterLon);
      const alt = pos.altitude;
      if (alt <= minAlt) continue;

      totalDaylightHours += dtHours;

      const az = pos.azimuth;
      const bearingFromNorth = az + Math.PI;
      const sx = Math.sin(bearingFromNorth);
      const sy = Math.cos(bearingFromNorth);

      let anyHit = false;
      selected.forEach((seg) => {
        const [nx, ny] = seg.normal || [0, 0];
        const cosTheta = nx * sx + ny * sy;
        if (cosTheta > 0) anyHit = true;
      });
      if (!anyHit) continue;

      selectedDayHours += dtHours;
      const hour = current.getHours() + current.getMinutes() / 60;
      if (hour < 12) qMorningNoon += dtHours;
      else if (hour < 18) qAfternoon += dtHours;
      else qEvening += dtHours;
    }

    const yearScale = 365;
    const totalSelYear = selectedDayHours * yearScale;

    // Orientation based primarily on when sunlight actually hits the selected sides
    const A = qMorningNoon;
    const B = qAfternoon; // 12–18
    const C = qEvening; // 18–sunset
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
      baselineMaxDaylightYear = totalDaylightHours * yearScale;
    }

    baselineSunStats = {
      orientationLabel,
      totalMaxYear: baselineMaxDaylightYear,
      totalSelectedYear: totalSelYear,
      quadrantsYear: {
        morningNoon: A * yearScale,
        afternoon: B * yearScale,
        evening: C * yearScale,
      },
    };
    return baselineSunStats;
  }

  async function animateDay() {
    if (!segments.length) return;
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

    groups.forEach((g) => {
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

    setMessage('Arvutatud päikesetunnid (' + dateStr + ') ühe ööpäeva jooksul.', 'muted');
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

  async function fetchBuilding(address) {
    const res = await fetch(`/api/building?address=${encodeURIComponent(address)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Viga päringus');
    return data;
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

      const bounds = buildingLayer.getBounds();
      if (bounds && bounds.isValid()) {
        map.fitBounds(bounds, {
          ...getViewportPadding(),
          maxZoom: 19,
        });
      }

      // Attach center into footprint for segment computation
      const footprintWithCenter = {
        type: data.footprint.type,
        coordinates: data.footprint.coordinates,
        center: [currentCenterLat, currentCenterLon],
      };
      computeSegments(footprintWithCenter);
      clearLabels();
      clearShadow();
      addWindowToggles();

      if (step1Block) step1Block.style.display = 'none';
      if (selectedBlock) selectedBlock.style.display = 'flex';
      if (selectedAddressEl) selectedAddressEl.textContent = addr;
      if (panelStep2Wrap) panelStep2Wrap.style.display = 'block';
      updateLastPanelClass();
      setMessage('', 'muted');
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

      const bounds = buildingLayer.getBounds();
      if (bounds && bounds.isValid()) {
        map.fitBounds(bounds, {
          ...getViewportPadding(),
          maxZoom: 19,
        });
      }

      const footprintWithCenter = {
        type: data.footprint.type,
        coordinates: data.footprint.coordinates,
        center: [currentCenterLat, currentCenterLon],
      };
      computeSegments(footprintWithCenter);
      clearLabels();
      clearShadow();
      addWindowToggles();

      if (step1Block) step1Block.style.display = 'none';
      if (selectedBlock) selectedBlock.style.display = 'flex';
      if (selectedAddressEl) selectedAddressEl.textContent = data.address || addressInput.value || '';
      if (panelStep2Wrap) panelStep2Wrap.style.display = 'block';
      updateLastPanelClass();
      setMessage('', 'muted');
    } catch (err) {
      setMessage(err.message || 'Viga päringus', 'error');
    }
  }

  function updateLastPanelClass() {
    const step3Visible = panelStep3Wrap && panelStep3Wrap.style.display === 'block';
    const step2Visible = panelStep2Wrap && panelStep2Wrap.style.display === 'block';
    if (panelStep3Wrap) panelStep3Wrap.classList.toggle('is-last-panel', step3Visible);
    if (panelStep2Wrap) panelStep2Wrap.classList.toggle('is-last-panel', step2Visible && !step3Visible);
  }

  function showStep1ClearBuilding() {
    if (step1Block) step1Block.style.display = 'block';
    if (selectedBlock) selectedBlock.style.display = 'none';
    if (panelStep2Wrap) panelStep2Wrap.style.display = 'none';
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
    setMessage('', '');
  }

  if (muudaBtn) {
    muudaBtn.addEventListener('click', showStep1ClearBuilding);
  }

  searchBtn.addEventListener('click', search);
  addressInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') search();
  });
  if (calcSunBtn) {
    calcSunBtn.addEventListener('click', async function () {
      if (!segments.some((s) => s.hasWindow)) {
        if (windowStepMsg) {
          windowStepMsg.textContent = 'Vali vähemalt üks külg, kus on aknad (klõpsa külje märgistuse peal).';
          windowStepMsg.className = 'message error';
        }
        setMessage('', '');
        return;
      }
      if (windowStepMsg) {
        windowStepMsg.textContent = '';
        windowStepMsg.className = 'message';
      }
      const stats = computeSelectedSunStats();
      if (stats && selectedSidesLabel) {
        const sel = Math.round(stats.totalSelectedYear);
        const max = Math.round(stats.totalMaxYear);
        selectedSidesLabel.textContent =
          stats.orientationLabel + ' · ' + sel + ' h / ' + max + ' h aastas';
      }
      const stats2 = computeSelectedSunStats();
      if (stats2) {
        const fmt = (x) => Math.round(x) + ' h';
        const lineEl = document.getElementById('sunSummaryLine');
        if (lineEl) {
          lineEl.textContent =
            'Valitud külgedel umbes ' +
            Math.round(stats2.totalSelectedYear) +
            ' h otsest päikest aastas (maksimaalselt ' +
            Math.round(stats2.totalMaxYear) +
            ' h).';
        }
        const qMorningEl = document.getElementById('sunQMorningNoon');
        const qAfternoonEl = document.getElementById('sunQAfternoon');
        const qEveningEl = document.getElementById('sunQEvening');
        if (qMorningEl)
          qMorningEl.textContent =
            'Hommik / ennelõuna (päikesetõus–12): ' + fmt(stats2.quadrantsYear.morningNoon);
        if (qAfternoonEl)
          qAfternoonEl.textContent =
            'Pärastlõuna (12–18): ' + fmt(stats2.quadrantsYear.afternoon);
        if (qEveningEl)
          qEveningEl.textContent =
            'Õhtu (18–päikeseloojang): ' + fmt(stats2.quadrantsYear.evening);
      }
      if (step2Block) step2Block.style.display = 'none';
      if (selectedStep2Block) selectedStep2Block.style.display = 'flex';
      if (panelStep3Wrap) panelStep3Wrap.style.display = 'block';
      updateLastPanelClass();
      zoomToWindowSides();
      await animateDay();
      updateSunTimesForDate();
      if (timeSlider) {
        // Initialize slider at middle of day
        timeSlider.value = '0.5';
        updateShadowFromSlider();
      } else {
        updateShadowForNow();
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
      if (stats && selectedSidesLabel && selectedStep2Block && selectedStep2Block.style.display !== 'none') {
        const sel = Math.round(stats.totalSelectedYear);
        const max = Math.round(stats.totalMaxYear);
        selectedSidesLabel.textContent =
          stats.orientationLabel + ' · ' + sel + ' h / ' + max + ' h aastas';
      }
      const stats2 = computeSelectedSunStats();
      if (stats2 && panelStep3Wrap && panelStep3Wrap.style.display !== 'none') {
        const fmt = (x) => Math.round(x) + ' h';
        const lineEl = document.getElementById('sunSummaryLine');
        if (lineEl) {
          lineEl.textContent =
            'Valitud külgedel umbes ' +
            Math.round(stats2.totalSelectedYear) +
            ' h otsest päikest aastas (maksimaalselt ' +
            Math.round(stats2.totalMaxYear) +
            ' h).';
        }
        const qMorningEl = document.getElementById('sunQMorningNoon');
        const qAfternoonEl = document.getElementById('sunQAfternoon');
        const qEveningEl = document.getElementById('sunQEvening');
        if (qMorningEl)
          qMorningEl.textContent =
            'Hommik / ennelõuna (päikesetõus–12): ' + fmt(stats2.quadrantsYear.morningNoon);
        if (qAfternoonEl)
          qAfternoonEl.textContent =
            'Pärastlõuna (12–18): ' + fmt(stats2.quadrantsYear.afternoon);
        if (qEveningEl)
          qEveningEl.textContent =
            'Õhtu (18–päikeseloojang): ' + fmt(stats2.quadrantsYear.evening);
      }
      if (timeSlider) {
        // Keep current slider position but update mapping with new sunrise/sunset
        updateShadowFromSlider();
      } else {
        updateShadowForNow();
      }
    });
  }
  if (muudaStep2Btn) {
    muudaStep2Btn.addEventListener('click', function () {
      if (step2Block) step2Block.style.display = 'block';
      if (selectedStep2Block) selectedStep2Block.style.display = 'none';
      if (panelStep3Wrap) panelStep3Wrap.style.display = 'none';
      updateLastPanelClass();
    });
  }

  map.on('click', handleMapClick);

  setMessage('', '');

  const params = new URLSearchParams(window.location.search);
  const addressParam = params.get('address');
  if (addressParam && addressInput) {
    addressInput.value = addressParam.trim();
    if (addressInput.value) search();
  }
})();

