# Eesti hoone jalajälg (Estonian building footprint)

Enter an Estonian address (e.g. **Raua 24**) and see the building footprint on the map. Data comes from public Estonian registers.

## Data sources

- **Address geocoding**: [Maa-amet In-ADS Geocoder API](https://geoportaal.maaamet.ee/eng/Services/Address-Data-Geocoding-p873.html) (`inaadress.maaamet.ee`)
- **Building footprint**: ETAK WFS (Estonian Topographic Database) via [gsavalik.envir.ee](https://gsavalik.envir.ee/geoserver/etak/wfs) — layer `etak:e_401_hoone_ka`

## Run locally

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000), enter an address (e.g. **Raua 24, Tallinn**) and click **Otsi**.

## API

- **GET** `/api/building?address=<address>`  
  Returns `{ address, center: [lat, lon], footprint: GeoJSON Polygon (WGS84), properties }`  
  Or `404` / `4xx` with `{ error, ... }` if not found or request failed.

## License / attribution

When using the data, refer to the source: **Base map / address data: Republic of Estonia Land and Spatial Development Board (Maa-amet)**.  
Open data licence: [geoportaal.maaamet.ee](https://geoportaal.maaamet.ee/avaandmete-litsents).
