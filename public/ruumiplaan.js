(function () {
  const addressInput = document.getElementById('address');
  const searchBtn = document.getElementById('search');
  const msgEl = document.getElementById('msg');
  const apartmentStep = document.getElementById('apartmentStep');
  const apartmentNumberInput = document.getElementById('apartmentNumber');
  const apartmentConfirmBtn = document.getElementById('apartmentConfirm');
  const confirmStep = document.getElementById('confirmStep');
  const confirmLocationBtn = document.getElementById('confirmLocationBtn');
  const panelEl = document.querySelector('.panel');
  const panelHeader = document.querySelector('.panel-header');
  const pickFromMapBtn = document.getElementById('pickFromMapBtn');

  const map = L.map('map', {
    center: [59.437, 24.7536],
    zoom: 16,
    zoomControl: false,
    maxZoom: 22,
  });

  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: 'abcd',
    maxZoom: 22,
    maxNativeZoom: 20,
  }).addTo(map);

  let buildingLayer = null;
  let currentCenterLat = 59.437;
  let currentCenterLon = 24.7536;
  let buildingSegments = null;
  let apartmentLayer = null;
  let apartmentHandle = null;
  let overlayDiv = null;
  let apartmentState = null; // { seg, width, depth, areaM2, midx, midy }
  let edgeHandles = []; // 4 markers
  let dimensionLayer = null;
  let leaderLine = null;
  let leaderSvg = null;
  let leaderPath = null;
  let leaderStartDot = null;
  let leaderEndDot = null;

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

  function ensureLeaderLineLayer() {
    if (!leaderSvg) {
      leaderSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      leaderSvg.setAttribute('width', '100%');
      leaderSvg.setAttribute('height', '100%');
      leaderSvg.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:999;';
      leaderSvg.setAttribute('viewBox', `0 0 ${window.innerWidth} ${window.innerHeight}`);

      leaderPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      leaderPath.setAttribute('fill', 'none');
      leaderPath.setAttribute('stroke', '#fde047');
      leaderPath.setAttribute('stroke-width', '5');
      leaderPath.setAttribute('stroke-linecap', 'round');
      leaderPath.setAttribute('stroke-linejoin', 'round');
      leaderPath.setAttribute('stroke-dasharray', '10 8');
      leaderPath.setAttribute('filter', 'drop-shadow(0 0 3px rgba(0,0,0,0.8))');
      leaderSvg.appendChild(leaderPath);

      leaderStartDot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      leaderStartDot.setAttribute('r', '10');
      leaderStartDot.setAttribute('fill', '#22d3ee');
      leaderStartDot.setAttribute('stroke', '#ffffff');
      leaderStartDot.setAttribute('stroke-width', '3');
      leaderStartDot.setAttribute('filter', 'drop-shadow(0 0 6px rgba(0,0,0,0.9))');
      leaderSvg.appendChild(leaderStartDot);

      leaderEndDot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      leaderEndDot.setAttribute('r', '12');
      leaderEndDot.setAttribute('fill', '#f43f5e');
      leaderEndDot.setAttribute('stroke', '#ffffff');
      leaderEndDot.setAttribute('stroke-width', '3');
      leaderEndDot.setAttribute('filter', 'drop-shadow(0 0 6px rgba(0,0,0,0.9))');
      leaderSvg.appendChild(leaderEndDot);

      document.body.appendChild(leaderSvg);
    }

    if (!leaderLine) {
      leaderLine = L.polyline([], {
        color: '#fde047',
        weight: 4,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
        dashArray: '8 6',
      }).addTo(map);
      leaderLine.setStyle({ opacity: 0 });
    }
  }

  function getSelectedSiteLatLng() {
    if (apartmentState && apartmentLayer) {
      const corners = cornersFromState();
      if (corners.length) {
        let lat = 0;
        let lon = 0;
        corners.forEach((p) => {
          lat += p[0];
          lon += p[1];
        });
        return L.latLng(lat / corners.length, lon / corners.length);
      }
    }
    if (buildingLayer) {
      const b = buildingLayer.getBounds();
      if (b && b.isValid()) return b.getCenter();
    }
    if (Number.isFinite(currentCenterLat) && Number.isFinite(currentCenterLon)) {
      return L.latLng(currentCenterLat, currentCenterLon);
    }
    return null;
  }

  function updateLeaderLine() {
    if (!panelEl) return;
    ensureLeaderLineLayer();

    if (!leaderLine) return;
    const targetLatLng = getSelectedSiteLatLng();
    if (!targetLatLng) {
      leaderLine.setLatLngs([]);
      if (leaderPath) leaderPath.setAttribute('d', '');
      if (leaderStartDot) leaderStartDot.setAttribute('display', 'none');
      if (leaderEndDot) leaderEndDot.setAttribute('display', 'none');
      return;
    }

    const mapRect = map.getContainer().getBoundingClientRect();
    const panelRect = panelEl.getBoundingClientRect();
    const panelCornerPt = L.point(panelRect.left - mapRect.left, panelRect.top - mapRect.top);
    const panelCornerLatLng = map.containerPointToLatLng(panelCornerPt);

    leaderLine.setLatLngs([panelCornerLatLng, targetLatLng]);
    const targetPt = map.latLngToContainerPoint(targetLatLng);
    const sx = panelRect.left;
    const sy = panelRect.top;
    const tx = mapRect.left + targetPt.x;
    const ty = mapRect.top + targetPt.y;
    const c1x = sx + Math.max(20, (tx - sx) * 0.35);
    const c1y = sy;
    const c2x = tx - Math.max(20, (tx - sx) * 0.2);
    const c2y = ty;

    if (leaderSvg) leaderSvg.setAttribute('viewBox', `0 0 ${window.innerWidth} ${window.innerHeight}`);
    if (leaderPath) {
      leaderPath.setAttribute('d', `M ${sx} ${sy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tx} ${ty}`);
    }
    if (leaderStartDot) {
      leaderStartDot.setAttribute('display', 'block');
      leaderStartDot.setAttribute('cx', String(sx));
      leaderStartDot.setAttribute('cy', String(sy));
    }
    if (leaderEndDot) {
      leaderEndDot.setAttribute('display', 'block');
      leaderEndDot.setAttribute('cx', String(tx));
      leaderEndDot.setAttribute('cy', String(ty));
    }
  }

  async function fetchBuilding(address) {
    const res = await fetch(`/api/building?address=${encodeURIComponent(address)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Viga päringus');
    return data;
  }

  function computeBuildingSegments(footprint) {
    buildingSegments = [];
    const ring = (footprint && footprint.coordinates && footprint.coordinates[0]) || [];
    if (!ring || ring.length < 4) return;

    const projRing = ring.map((p) => {
      const lon = p[0];
      const lat = p[1];
      if (typeof proj4 !== 'undefined') {
        const r = proj4('EPSG:4326', 'EPSG:3301', [lon, lat]);
        return { x: r[0], y: r[1], lon, lat };
      }
      return { x: lon, y: lat, lon, lat };
    });

    for (let i = 0; i < projRing.length - 1; i++) {
      const p1 = projRing[i];
      const p2 = projRing[i + 1];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (!isFinite(len) || len === 0) continue;
      buildingSegments.push({ p1, p2, dx, dy, len });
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
      if (apartmentLayer) {
        map.removeLayer(apartmentLayer);
        apartmentLayer = null;
      }
      if (apartmentHandle) {
        map.removeLayer(apartmentHandle);
        apartmentHandle = null;
      }
      edgeHandles.forEach((m) => { if (m && map.hasLayer(m)) map.removeLayer(m); });
      edgeHandles = [];
      apartmentState = null;
      if (overlayDiv && overlayDiv.parentNode) {
        map.off('moveend zoomend', updateOverlay);
        overlayDiv.parentNode.removeChild(overlayDiv);
        overlayDiv = null;
      }
      if (confirmStep) confirmStep.style.display = 'none';

      const geojson = {
        type: 'Feature',
        geometry: data.footprint,
        properties: {},
      };

      buildingLayer = L.geoJSON(geojson, {
        style: {
          color: '#111827',
          weight: 1.5,
          fillColor: '#9ca3af',
          fillOpacity: 0.15,
        },
      }).addTo(map);

      if (Array.isArray(data.center)) {
        currentCenterLat = data.center[0];
        currentCenterLon = data.center[1];
      }

      const bounds = buildingLayer.getBounds();
      if (bounds && bounds.isValid()) {
        map.fitBounds(bounds, {
          paddingTopLeft: [40, 340],
          paddingBottomRight: [40, 40],
          maxZoom: 22,
        });
      }
      updateLeaderLine();

      computeBuildingSegments(data.footprint);

      // Reveal apartment step
      if (apartmentStep) apartmentStep.style.display = 'block';
      setMessage('Maja leitud. Nüüd vali selles majas korterinumber.', 'muted');
    } catch (err) {
      setMessage(err.message || 'Viga päringus', 'error');
    } finally {
      searchBtn.disabled = false;
    }
  }

  function cornersFromState() {
    if (!apartmentState || typeof proj4 === 'undefined') return [];
    const { seg, width, depth, midx, midy } = apartmentState;
    const tx = seg.dx / seg.len;
    const ty = seg.dy / seg.len;
    const nx = ty;
    const ny = -tx;
    const halfW = width / 2;
    const cornersLocal = [
      { u: -halfW, v: 0 },
      { u: halfW, v: 0 },
      { u: halfW, v: depth },
      { u: -halfW, v: depth },
    ];
    return cornersLocal.map(({ u, v }) => {
      const x = midx + u * tx + v * nx;
      const y = midy + u * ty + v * ny;
      const back = proj4('EPSG:3301', 'EPSG:4326', [x, y]);
      return [back[1], back[0]];
    });
  }

  function rebuildApartmentFromState(skipHandles) {
    if (!apartmentState || !apartmentLayer) return;
    const latlngs = cornersFromState();
    apartmentLayer.setLatLngs([latlngs]);
    updateOverlay();
    updateLeaderLine();
    if (overlayDiv) {
      if (!skipHandles) updateEdgeHandles();
      updateDimensions();
    } else {
      // When overlay not yet active (before confirm), still keep dimensions off
    }
  }

  function updateOverlay() {
    if (!overlayDiv || !apartmentLayer) return;
    const mapContainer = map.getContainer();
    const w = mapContainer.offsetWidth;
    const h = mapContainer.offsetHeight;
    const latlngs = cornersFromState();
    if (latlngs.length < 4) return;
    const points = latlngs.map((ll) => map.latLngToContainerPoint(L.latLng(ll[0], ll[1])));
    const inner = points.map((p, i) => (i === 0 ? 'M' : 'L') + ' ' + p.x + ' ' + p.y).join(' ') + ' Z';
    const path = 'M 0 0 L ' + w + ' 0 L ' + w + ' ' + h + ' L 0 ' + h + ' Z ' + inner;
    let svg = overlayDiv.querySelector('svg');
    if (!svg) {
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', '100%');
      svg.setAttribute('height', '100%');
      svg.setAttribute('style', 'position:absolute;top:0;left:0;pointer-events:none;');
      overlayDiv.appendChild(svg);
    }
    let pathEl = svg.querySelector('path');
    if (!pathEl) {
      pathEl = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      pathEl.setAttribute('fill-rule', 'evenodd');
      pathEl.setAttribute('fill', 'rgba(0,0,0,0.9)');
      svg.appendChild(pathEl);
    }
    pathEl.setAttribute('d', path);
  }

  function updateDimensions() {
    if (dimensionLayer) {
      map.removeLayer(dimensionLayer);
      dimensionLayer = null;
    }
    if (!apartmentState || typeof proj4 === 'undefined') return;
    const latlngs = cornersFromState();
    if (latlngs.length < 4) return;
    dimensionLayer = L.layerGroup().addTo(map);

    // Compute apartment centroid for "outside" direction
    let cx = 0;
    let cy = 0;
    latlngs.forEach((p) => {
      cx += p[1];
      cy += p[0];
    });
    cx /= latlngs.length;
    cy /= latlngs.length;
    const cProj = proj4('EPSG:4326', 'EPSG:3301', [cx, cy]);
    const cpx = cProj[0];
    const cpy = cProj[1];

    for (let i = 0; i < 4; i++) {
      const a = latlngs[i];
      const b = latlngs[(i + 1) % 4];
      const pa = proj4('EPSG:4326', 'EPSG:3301', [a[1], a[0]]);
      const pb = proj4('EPSG:4326', 'EPSG:3301', [b[1], b[0]]);
      const dx = pb[0] - pa[0];
      const dy = pb[1] - pa[1];
      const len = Math.sqrt(dx * dx + dy * dy);
      if (!isFinite(len) || len <= 0.5) continue;

      const midx = (pa[0] + pb[0]) / 2;
      const midy = (pa[1] + pb[1]) / 2;

      // Place label slightly outside the rectangle, away from centroid
      let ox = midx - cpx;
      let oy = midy - cpy;
      const olen = Math.sqrt(ox * ox + oy * oy) || 1;
      ox /= olen;
      oy /= olen;
      const offset = 2; // meters
      const lx = midx + ox * offset;
      const ly = midy + oy * offset;

      const midBack = proj4('EPSG:3301', 'EPSG:4326', [lx, ly]);

      const label = L.marker([midBack[1], midBack[0]], {
        icon: L.divIcon({
          className: '',
          html:
            '<div style="font-size:10px;color:#e5e7eb;text-shadow:0 0 4px rgba(0,0,0,0.9);white-space:nowrap;">' +
            len.toFixed(1) +
            ' m</div>',
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
        pane: 'tooltipPane',
      });
      dimensionLayer.addLayer(label);
    }
  }

  function updateEdgeHandles() {
    edgeHandles.forEach((m) => {
      if (m && map.hasLayer(m)) map.removeLayer(m);
    });
    edgeHandles = [];
    if (!apartmentState || typeof proj4 === 'undefined') return;
    const { seg, width, depth, midx, midy } = apartmentState;
    const tx = seg.dx / seg.len;
    const ty = seg.dy / seg.len;
    const nx = ty;
    const ny = -tx;
    const halfW = width / 2;
    const toLatLng = (x, y) => {
      const back = proj4('EPSG:3301', 'EPSG:4326', [x, y]);
      return L.latLng(back[1], back[0]);
    };
    const positions = [
      // Left and right midpoints on the long edges
      toLatLng(midx - halfW * tx + (depth / 2) * nx, midy - halfW * ty + (depth / 2) * ny),
      toLatLng(midx + halfW * tx + (depth / 2) * nx, midy + halfW * ty + (depth / 2) * ny),
      // Midpoint on the outer (inward) short edge
      toLatLng(midx + depth * nx, midy + depth * ny),
    ];
    const icon = L.divIcon({
      className: 'edge-handle',
      html: '<div style="width:12px;height:12px;border-radius:2px;background:#f97316;border:2px solid #fff;box-shadow:0 0 6px rgba(0,0,0,0.4);cursor:move;"></div>',
      iconSize: [12, 12],
      iconAnchor: [6, 6],
    });
    const areaM2 = apartmentState.areaM2;
    positions.forEach((pos, idx) => {
      const m = L.marker(pos, { draggable: true, icon }).addTo(map);
      m.on('drag', function (e) {
        const latlng = e.target.getLatLng();
        const p = proj4('EPSG:4326', 'EPSG:3301', [latlng.lng, latlng.lat]);
        const px = p[0];
        const py = p[1];
        const st = apartmentState;
        const mx = st.midx;
        const my = st.midy;
        const vx = px - mx;
        const vy = py - my;
        const u = vx * tx + vy * ty;
        const v = vx * nx + vy * ny;
        if (idx === 0) {
          const newHalfW = Math.max(0.5, -u);
          st.width = Math.min(seg.len, Math.max(1, 2 * newHalfW));
          st.depth = areaM2 / st.width;
        } else if (idx === 1) {
          const newHalfW = Math.max(0.5, u);
          st.width = Math.min(seg.len, Math.max(1, 2 * newHalfW));
          st.depth = areaM2 / st.width;
        } else if (idx === 2) {
          st.depth = Math.max(1, v);
          st.width = areaM2 / st.depth;
          st.width = Math.min(seg.len, st.width);
          st.depth = areaM2 / st.width;
        }
        rebuildApartmentFromState(true);
      });
      edgeHandles.push(m);
    });
  }

  function createApartmentRectangleOnSegment(seg, areaM2) {
    if (!seg || typeof proj4 === 'undefined') return;

    const width = Math.sqrt(2 * areaM2);
    const depth = width / 2;
    const midx = (seg.p1.x + seg.p2.x) / 2;
    const midy = (seg.p1.y + seg.p2.y) / 2;

    apartmentState = { seg, width, depth, areaM2, midx, midy };
    const latlngs = cornersFromState();
    const ring = latlngs.concat([latlngs[0]]);

    if (apartmentLayer) {
      map.removeLayer(apartmentLayer);
      apartmentLayer = null;
    }
    apartmentLayer = L.polygon(ring, {
      color: '#f97316',
      weight: 2,
      fillColor: '#fed7aa',
      fillOpacity: 0.6,
    }).addTo(map);

    let cx = 0, cy = 0;
    latlngs.forEach((p) => { cx += p[0]; cy += p[1]; });
    cx /= latlngs.length;
    cy /= latlngs.length;

    if (apartmentHandle) {
      map.removeLayer(apartmentHandle);
      apartmentHandle = null;
    }
    apartmentHandle = L.marker([cx, cy], {
      draggable: true,
      icon: L.divIcon({
        className: '',
        html: '<div style="width:10px;height:10px;border-radius:999px;background:#f97316;border:2px solid white;box-shadow:0 0 6px rgba(0,0,0,0.4);"></div>',
        iconSize: [10, 10],
        iconAnchor: [5, 5],
      }),
    }).addTo(map);

    apartmentHandle.on('dragend', function (e) {
      const latlng = e.target.getLatLng();
      snapApartmentToClosestWall(latlng.lat, latlng.lng, areaM2);
    });

    const b = apartmentLayer.getBounds();
    if (b && b.isValid && b.isValid()) {
      map.fitBounds(b, {
        paddingTopLeft: [24, 320],
        paddingBottomRight: [24, 40],
        maxZoom: 22,
      });
    }

    if (confirmStep) confirmStep.style.display = 'block';
    setMessage('Lohista oranži punkti korteri tegelikule asukohale, seejärel klõpsa „Kinnita asukoht“.', 'muted');
  }

  function snapApartmentToClosestWall(lat, lon, areaM2) {
    if (!buildingSegments || !buildingSegments.length || typeof proj4 === 'undefined') return;

    const p = proj4('EPSG:4326', 'EPSG:3301', [lon, lat]);
    const px = p[0];
    const py = p[1];

    let bestSeg = null;
    let bestDist = Infinity;

    buildingSegments.forEach((seg) => {
      const vx = px - seg.p1.x;
      const vy = py - seg.p1.y;
      const t = Math.max(0, Math.min(1, (vx * seg.dx + vy * seg.dy) / (seg.len * seg.len)));
      const projx = seg.p1.x + t * seg.dx;
      const projy = seg.p1.y + t * seg.dy;
      const dx = px - projx;
      const dy = py - projy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < bestDist) {
        bestDist = dist;
        bestSeg = seg;
      }
    });

    if (!bestSeg) return;

    const vx = px - bestSeg.p1.x;
    const vy = py - bestSeg.p1.y;
    const t = Math.max(0, Math.min(1, (vx * bestSeg.dx + vy * bestSeg.dy) / (bestSeg.len * bestSeg.len)));
    const midx = bestSeg.p1.x + t * bestSeg.dx;
    const midy = bestSeg.p1.y + t * bestSeg.dy;

    if (apartmentState) {
      apartmentState.seg = bestSeg;
      apartmentState.midx = midx;
      apartmentState.midy = midy;
      rebuildApartmentFromState();
      const latlngs = cornersFromState();
      let cx = 0, cy = 0;
      latlngs.forEach((p) => { cx += p[0]; cy += p[1]; });
      cx /= latlngs.length;
      cy /= latlngs.length;
      if (apartmentHandle) apartmentHandle.setLatLng([cx, cy]);
    } else {
      createApartmentRectangleOnSegment(bestSeg, areaM2);
    }
  }

  function applyConfirmedView() {
    if (!apartmentLayer || !apartmentState) return;
    edgeHandles.forEach((m) => { if (m && map.hasLayer(m)) map.removeLayer(m); });
    edgeHandles = [];
    if (apartmentHandle) {
      map.removeLayer(apartmentHandle);
      apartmentHandle = null;
    }
    if (confirmStep) confirmStep.style.display = 'none';

    const b = apartmentLayer.getBounds();
    if (b && b.isValid && b.isValid()) {
      map.fitBounds(b, {
        paddingTopLeft: [20, 320],
        paddingBottomRight: [20, 20],
        maxZoom: 22,
      });
    }

    const mapContainer = map.getContainer();
    if (!overlayDiv) {
      overlayDiv = document.createElement('div');
      overlayDiv.id = 'overlay';
      // z-index below Leaflet tooltip/marker panes so labels & handles stay visible above the mask
      overlayDiv.style.cssText = 'position:absolute;top:0;left:0;right:0;bottom:0;z-index:400;pointer-events:none;';
      mapContainer.appendChild(overlayDiv);
    }
    overlayDiv.style.pointerEvents = 'none';
    updateOverlay();
    map.on('moveend zoomend', updateOverlay);

    updateEdgeHandles();
    updateDimensions();
    updateLeaderLine();
    setMessage('Kohanda korteri kuju külgede oranžide sõlmedega. Pindala jääb samaks.', 'muted');
  }

  function confirmApartment() {
    const num = apartmentNumberInput.value.trim();
    if (!num) {
      setMessage('Sisesta korterinumber.', 'error');
      return;
    }
    if (!buildingSegments || !buildingSegments.length) {
      setMessage('Esmalt vali maja aadressiga.', 'error');
      return;
    }

    // TODO: later fetch real size & rooms from EHR; for now, use a plausible demo
    const rooms = 2;
    const areaM2 = 55;

    const longest = buildingSegments.reduce(
      (best, s) => (!best || s.len > best.len ? s : best),
      null
    );
    if (!longest) return;

    createApartmentRectangleOnSegment(longest, areaM2);

    setMessage(
      `Korter ${num}: umbes ${rooms} tuba ja ${areaM2} m². Asetasin selle hoonesse ligikaudselt – lohista oranži punkti, et asukohta täpsemaks sättida.`,
      'muted'
    );
  }

  searchBtn.addEventListener('click', search);
  addressInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') search();
  });

  if (apartmentConfirmBtn && apartmentNumberInput) {
    apartmentConfirmBtn.addEventListener('click', confirmApartment);
    apartmentNumberInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') confirmApartment();
    });
  }

  if (confirmLocationBtn) {
    confirmLocationBtn.addEventListener('click', applyConfirmedView);
  }

  if (panelEl && panelHeader) {
    let panelDrag = null;
    panelHeader.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      const rect = panelEl.getBoundingClientRect();
      panelDrag = { ox: e.clientX - rect.left, oy: e.clientY - rect.top };
      e.preventDefault();
    });
    window.addEventListener('mousemove', function (e) {
      if (!panelDrag) return;
      let left = e.clientX - panelDrag.ox;
      let top = e.clientY - panelDrag.oy;
      const pad = 8;
      const maxL = window.innerWidth - panelEl.offsetWidth - pad;
      const maxT = window.innerHeight - panelEl.offsetHeight - pad;
      left = Math.max(pad, Math.min(left, maxL));
      top = Math.max(pad, Math.min(top, maxT));
      panelEl.style.left = `${left}px`;
      panelEl.style.top = `${top}px`;
      panelEl.style.right = 'auto';
      updateLeaderLine();
    });
    window.addEventListener('mouseup', function () {
      panelDrag = null;
    });
  }

  if (pickFromMapBtn) {
    pickFromMapBtn.addEventListener('click', function () {
      setMessage('Kaardilt valimine tuleb peagi — seni kasuta aadressi välja.', 'muted');
    });
  }

  map.on('move zoom', updateLeaderLine);
  window.addEventListener('resize', updateLeaderLine);

  setMessage('', '');
  updateLeaderLine();
})(); 

