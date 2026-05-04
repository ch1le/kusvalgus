(function () {
  const addressInput = document.getElementById('address');
  const searchBtn = document.getElementById('search');
  const compareInput = document.getElementById('compare-address');
  const addCompareBtn = document.getElementById('add-compare');
  const legendEl = document.getElementById('legend');
  const messageEl = document.getElementById('message');

  // Map: minimalist light basemap with street names, no zoom controls
  const map = L.map('map', {
    // Tallinn city centre so individual buildings are visible
    center: [59.437, 24.7536],
    zoom: 16,
    zoomControl: false,
  });

  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: 'abcd',
    maxZoom: 22,
    maxNativeZoom: 20,
  }).addTo(map);

  // Distinct colors per building so orientation is easy to compare (sunlight comparison)
  const BUILDING_COLORS = [
    { stroke: '#1a1a1a', fill: '#1a1a1a' },
    { stroke: '#2563eb', fill: '#2563eb' },
    { stroke: '#16a34a', fill: '#16a34a' },
    { stroke: '#b91c1c', fill: '#b91c1c' },
    { stroke: '#7c3aed', fill: '#7c3aed' },
    { stroke: '#ea580c', fill: '#ea580c' },
  ];

  let buildings = []; // { address, center, footprint, properties }
  let footprintsLayerGroup = null;
  /** Center [lat, lon] for overlaying all footprints (first building's centroid). View never zooms out. */
  let overlayCenter = null;

  function setMessage(text, type) {
    messageEl.textContent = text;
    messageEl.className = 'message ' + (type || 'muted');
  }

  // Initial hint
  setMessage(
    'Vali kõigepealt alushoone – kirjuta aadress esimesse lahtrisse või klõpsa kaardil tuttaval hoonel.',
    'muted'
  );

  function getColor(index) {
    return BUILDING_COLORS[index % BUILDING_COLORS.length];
  }

  /** Centroid of polygon outer ring. Coords are [lon, lat]. Returns [lon, lat]. */
  function polygonCentroid(coordinates) {
    const ring = coordinates[0];
    let sumLon = 0, sumLat = 0, n = 0;
    for (let i = 0; i < ring.length - 1; i++) {
      sumLon += ring[i][0];
      sumLat += ring[i][1];
      n++;
    }
    return [sumLon / n, sumLat / n];
  }

  /** Translate polygon so its centroid is at target [lon, lat]. */
  function translateFootprintTo(footprint, targetLon, targetLat) {
    const coords = footprint.coordinates;
    const [cLon, cLat] = polygonCentroid(coords);
    const dLon = targetLon - cLon;
    const dLat = targetLat - cLat;
    return {
      type: 'Polygon',
      coordinates: coords.map(ring =>
        ring.map(([lon, lat]) => [lon + dLon, lat + dLat])
      ),
    };
  }

  function clearMap() {
    if (footprintsLayerGroup) {
      map.removeLayer(footprintsLayerGroup);
      footprintsLayerGroup = null;
    }
  }

  function drawAllFootprints() {
    clearMap();
    if (buildings.length === 0) {
      overlayCenter = null;
      return;
    }

    // First building defines overlay center and map view (fixed scale)
    const first = buildings[0];
    const firstCentroid = polygonCentroid(first.footprint.coordinates);
    if (overlayCenter === null) {
      overlayCenter = [firstCentroid[1], firstCentroid[0]]; // [lat, lon]
    }
    const [overlayLon, overlayLat] = [overlayCenter[1], overlayCenter[0]];

    // Use a FeatureGroup so we can easily compute combined bounds
    footprintsLayerGroup = L.featureGroup();
    let firstBounds = null;

    buildings.forEach((b, i) => {
      const color = getColor(i);
      const footprint = i === 0
        ? b.footprint
        : translateFootprintTo(b.footprint, overlayLon, overlayLat);
      const layer = L.geoJSON(
        { type: 'Feature', geometry: footprint, properties: {} },
        {
          style: {
            color: color.stroke,
            weight: 1.5,
            fillColor: color.fill,
            fillOpacity: 0.2,
          },
        }
      );
      layer.eachLayer(function (l) {
        const bounds = l.getBounds();
        if (i === 0) firstBounds = bounds;
      });
      footprintsLayerGroup.addLayer(layer);
    });

    footprintsLayerGroup.addTo(map);

    // Always fit view to all footprints so the largest one is never clipped
    const allBounds = footprintsLayerGroup.getBounds();
    if (allBounds && allBounds.isValid && allBounds.isValid()) {
      const overlayEl = document.querySelector('.app-shell');
      let topPadding = 16;
      if (overlayEl) {
        const rect = overlayEl.getBoundingClientRect();
        topPadding = rect.bottom + 16; // keep footprints clearly below the overlay
      }
      map.fitBounds(allBounds, {
        paddingTopLeft: [16, topPadding],
        paddingBottomRight: [16, 24],
        maxZoom: 18,
      });
    }
  }

  function formatAddressForDisplay(full) {
    if (!full) return '';
    const parts = full.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2) {
      const city = parts[1];
      const street = parts[parts.length - 1];
      return `${street}, ${city}`;
    }
    return full;
  }

  function updateLegend() {
    if (buildings.length === 0) {
      legendEl.style.display = 'none';
      legendEl.innerHTML = '';
      return;
    }
    legendEl.style.display = 'flex';
    legendEl.innerHTML = '';
    buildings.forEach((b, i) => {
      const item = document.createElement('span');
      item.className = 'legend-item';

      const swatch = document.createElement('span');
      swatch.className = 'legend-swatch';
      swatch.style.background = getColor(i).stroke;

      const label = document.createElement('span');
      label.textContent = `${i + 1}. ${formatAddressForDisplay(b.address)}`;

      const role = document.createElement('span');
      role.className = 'legend-role';
      if (i === 0) {
        role.textContent = 'alus';
      } else if (i === 1) {
        role.textContent = 'võrdlus';
      } else {
        role.textContent = '';
      }

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'legend-remove';
      remove.setAttribute('data-index', String(i));
      remove.textContent = '×';

      item.appendChild(swatch);
      item.appendChild(label);
      if (role.textContent) {
        item.appendChild(role);
      }
      item.appendChild(remove);

      if (i === 1 && buildings.length === 2) {
        // Insert swap button between the two items
        const swapBtn = document.createElement('button');
        swapBtn.type = 'button';
        swapBtn.className = 'legend-swap';
        swapBtn.textContent = '⇆';
        swapBtn.setAttribute('data-action', 'swap');
        legendEl.appendChild(swapBtn);
      }

      legendEl.appendChild(item);
    });
  }

  function clearAll() {
    buildings = [];
    overlayCenter = null;
    clearMap();
    compareInput.value = '';
    legendEl.style.display = 'none';
    legendEl.innerHTML = '';
    setMessage('Kaart tühjendatud. Sisesta esimene aadress.', 'muted');
  }

  function addBuilding(data) {
    if (buildings.length === 0) {
      buildings.push(data);
    } else if (buildings.length === 1) {
      buildings.push(data);
    } else {
      // Replace the second (most recently compared) building
      buildings[1] = data;
    }
    overlayCenter = null;
    drawAllFootprints();
    updateLegend();
    // Do not show a confirmation line for each added building
    setMessage('', 'muted');
  }

  async function addBuildingFromMapClick(lat, lon) {
    setMessage('Otsin hoonet kaardilt…', 'muted');
    try {
      const res = await fetch(
        `/api/buildingByPoint?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Viga päringus');
      }
      addBuilding(data);
    } catch (err) {
      setMessage(err.message || 'Viga päringus', 'error');
    }
  }

  async function fetchBuilding(address) {
    const res = await fetch(
      `/api/building?address=${encodeURIComponent(address)}`
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Viga päringus');
    return data;
  }

  async function search() {
    const address = addressInput.value.trim();
    if (!address) {
      setMessage('Sisesta aadress.', 'error');
      return;
    }

    searchBtn.disabled = true;
    setMessage('Otsin aadressi ja hoone jalajälge…', 'muted');

    try {
      const data = await fetchBuilding(address);
      if (buildings.length === 0) {
        buildings = [data];
      } else if (buildings.length === 1) {
        buildings[0] = data;
      } else {
        buildings[0] = data;
      }
      overlayCenter = null;
      drawAllFootprints();
      updateLegend();
      // Clear status text on success to avoid noisy confirmations
      setMessage('', 'muted');
      compareInput.value = '';
    } catch (err) {
      setMessage(err.message || 'Viga päringus', 'error');
    } finally {
      searchBtn.disabled = false;
    }
  }

  async function addCompare() {
    const address = compareInput.value.trim();
    if (!address) {
      setMessage('Sisesta võrdlusaadress.', 'error');
      return;
    }

    addCompareBtn.disabled = true;
    setMessage(buildings.length === 0 ? 'Otsin hoone…' : 'Otsin teist hoone…', 'muted');

    try {
      const data = await fetchBuilding(address);
      addBuilding(data);
      compareInput.value = '';
    } catch (err) {
      setMessage(err.message || 'Viga päringus', 'error');
    } finally {
      addCompareBtn.disabled = false;
    }
  }

  // Simple debounced autocomplete using backend suggestions
  const addressSuggestionsEl = document.getElementById('address-suggestions');
  const compareSuggestionsEl = document.getElementById('compare-suggestions');

  function attachAutocomplete(inputEl, suggestionsEl, onSelect) {
    let timeoutId = null;

    async function loadSuggestions(value) {
      try {
        const res = await fetch(
          `/api/suggest?text=${encodeURIComponent(value)}`
        );
        const data = await res.json();
        const list = data && Array.isArray(data.suggestions)
          ? data.suggestions
          : [];
        if (!list.length) {
          suggestionsEl.style.display = 'none';
          suggestionsEl.innerHTML = '';
          return;
        }
        suggestionsEl.innerHTML = list
          .map(
            (s) =>
              `<div class="suggestion-item" data-value="${s.address.replace(/"/g, '&quot;')}">${s.address}</div>`
          )
          .join('');
        suggestionsEl.style.display = 'block';
      } catch {
        suggestionsEl.style.display = 'none';
        suggestionsEl.innerHTML = '';
      }
    }

    inputEl.addEventListener('input', function () {
      const value = inputEl.value.trim();
      if (timeoutId) clearTimeout(timeoutId);
      if (value.length < 3) {
        suggestionsEl.style.display = 'none';
        suggestionsEl.innerHTML = '';
        return;
      }
      timeoutId = setTimeout(() => loadSuggestions(value), 200);
    });

    suggestionsEl.addEventListener('click', function (e) {
      const target = e.target;
      if (!target || !target.classList || !target.classList.contains('suggestion-item')) {
        return;
      }
      const value = target.getAttribute('data-value') || target.textContent;
      inputEl.value = value;
      suggestionsEl.style.display = 'none';
      suggestionsEl.innerHTML = '';
      if (typeof onSelect === 'function') {
        onSelect();
      }
    });

    inputEl.addEventListener('blur', function () {
      setTimeout(() => {
        suggestionsEl.style.display = 'none';
      }, 150);
    });
  }

  attachAutocomplete(addressInput, addressSuggestionsEl, function () {
    search();
  });
  attachAutocomplete(compareInput, compareSuggestionsEl, function () {
    addCompare();
  });

  searchBtn.addEventListener('click', search);
  addressInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') search();
  });
  addCompareBtn.addEventListener('click', addCompare);
  compareInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') addCompare();
  });

  // Remove single building from legend when clicking its X or swap primary/secondary
  legendEl.addEventListener('click', function (e) {
    const target = e.target;
    if (!target || !target.classList) return;

    if (target.classList.contains('legend-remove')) {
      const index = parseInt(target.getAttribute('data-index'), 10);
      if (Number.isNaN(index)) return;
      buildings.splice(index, 1);
      if (buildings.length === 0) {
        clearAll();
        return;
      }
      overlayCenter = null;
      drawAllFootprints();
      updateLegend();
      return;
    }

    if (target.classList.contains('legend-swap') && buildings.length === 2) {
      const tmp = buildings[0];
      buildings[0] = buildings[1];
      buildings[1] = tmp;
      overlayCenter = null;
      drawAllFootprints();
      updateLegend();
    }
  });

  // Click on map to select building by location
  map.on('click', function (e) {
    const { lat, lng } = e.latlng;
    addBuildingFromMapClick(lat, lng);
  });
})();
