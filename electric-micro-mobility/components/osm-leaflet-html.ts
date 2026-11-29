import type { MapCameraRegion, MapUserLocation, StationMarkerMode } from './osm-map-types';
import type { StationRow } from '@/types/entities';

/** OSM-derived raster tiles (Leaflet) — no Google / Apple map SDK. */
export const OSM_LEAFLET_HTML = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body { margin:0; padding:0; height:100%; width:100%; overflow:hidden; }
    #map { position:absolute; top:0; left:0; right:0; bottom:0; }
    .leaflet-control-attribution { font-size:10px; max-width:100%; white-space:normal; border-radius:8px; padding:3px 6px; }
    .leaflet-top.leaflet-left { top: 200px; left: 10px; }
    .leaflet-top.leaflet-right { top: 188px; }
    body.ride .leaflet-top.leaflet-right { top: 0; }
    .leaflet-control-zoom { border:0 !important; border-radius:12px; overflow:hidden; box-shadow:0 3px 18px #12121218 !important; }
    .leaflet-control-zoom a { background:var(--surface); color:var(--text); }
    .leaflet-marker-icon:focus-visible { outline:3px solid var(--accent); outline-offset:6px; border-radius:16px; }
    body.ride .leaflet-control-zoom { display: none; }
    body { --surface:#FAF9F6; --text:#121212; --muted:#5E5B55; --accent:#FF4B41; --on-accent:#121212; --halo:rgba(255,75,65,0.22); background:#E7E4DD; }
    body.dark { --surface:#1C1B19; --text:#F1EFEA; --muted:#A39F97; --accent:#FF5A4F; --halo:rgba(255,90,79,0.25); background:#181816; }
    body.dark .leaflet-tile-pane { filter: invert(1) hue-rotate(180deg) brightness(0.82) contrast(0.86) saturate(0.55); }
    body.dark .leaflet-container { background:#181816; }
    .station-pin {
      box-sizing: border-box;
      width: 48px;
      height: 48px;
      border-radius: 16px;
      background: var(--surface);
      border: 2px solid var(--text);
      color: var(--text);
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      user-select: none;
      position: relative;
      box-shadow: 0 4px 12px #12121224;
      transition: background-color 180ms ease, box-shadow 180ms ease;
    }
    .station-pin::after { content:''; position:absolute; width:10px; height:10px; bottom:-7px; left:16px; transform:rotate(45deg); background:var(--surface); border-right:2px solid var(--text); border-bottom:2px solid var(--text); }
    .station-pin svg { width:29px; height:29px; }
    .station-pin.empty { border-style: dashed; border-color: var(--muted); color: var(--muted); }
    .station-pin.empty::after { border-color:var(--muted); }
    .station-pin.selected {
      background: var(--accent);
      border-color:var(--on-accent);
      color: var(--on-accent);
      box-shadow: 0 0 0 6px var(--halo), 0 6px 16px #12121224;
    }
    .station-pin.selected::after { background:var(--accent); border-color:var(--on-accent); }
    .station-pin.parking { background: var(--text); color: var(--surface); }
    .station-pin.parking::after { background:var(--text); }
    .station-pin.parking .parking-letter { font-size:26px; }
    .station-pin-badge {
      position: absolute;
      top: -9px;
      right: -10px;
      min-width: 24px;
      height: 24px;
      padding: 0 5px;
      box-sizing: border-box;
      border-radius: 12px;
      border:2px solid var(--surface);
      background: var(--accent);
      color: var(--on-accent);
      font-size: 12px;
      line-height: 20px;
      text-align: center;
    }
    .station-pin.empty .station-pin-badge { background:var(--surface); color:var(--muted); border-color:var(--muted); }
    @media (prefers-reduced-motion: reduce) { .station-pin { transition:none; } }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    (function () {
      var DEFAULT_CENTER = [40.7128, -74.006];
      var DEFAULT_ZOOM = 13;
      var map = L.map('map', { zoomControl: true }).setView(DEFAULT_CENTER, DEFAULT_ZOOM);
      map.attributionControl.setPosition('topright');
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
      }).addTo(map);
      var stationsLayer = L.layerGroup().addTo(map);
      var userLayer = L.layerGroup().addTo(map);
      function sendStationToHost(id) {
        var payload = JSON.stringify({ type: 'station', id: id });
        try {
          if (window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(payload);
          }
        } catch (e) {}
        try {
          if (window.parent && window.parent !== window) {
            window.parent.postMessage(payload, '*');
          }
        } catch (e) {}
      }
      function finiteNumber(value) {
        return typeof value === 'number' && isFinite(value);
      }
      function fitRegion(region) {
        if (!region) return;
        if (!finiteNumber(region.latitude) || !finiteNumber(region.longitude)) return;
        var lat = region.latitude, lng = region.longitude;
        var latd = finiteNumber(region.latitudeDelta) && region.latitudeDelta > 0 ? region.latitudeDelta : 0.06;
        var lngd = finiteNumber(region.longitudeDelta) && region.longitudeDelta > 0 ? region.longitudeDelta : 0.06;
        var south = lat - latd / 2, north = lat + latd / 2;
        var west = lng - lngd / 2, east = lng + lngd / 2;
        try {
          var size = map.getSize();
          var ride = !!payloadRideMode;
          var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          map.fitBounds([[south, west], [north, east]], {
            animate: !reduceMotion,
            paddingTopLeft: ride ? [32, Math.min(120, size.y * 0.18)] : [40, Math.min(200, size.y * 0.28)],
            paddingBottomRight: ride ? [32, Math.min(320, size.y * 0.48)] : [40, Math.min(300, size.y * 0.4)],
            maxZoom: 17
          });
        } catch (e) {
          map.setView(DEFAULT_CENTER, DEFAULT_ZOOM);
        }
      }
      var payloadStationMarkerMode = 'browse';
      var payloadRideMode = false;
      var payloadSelectedStationId = null;
      function stationIcon(station) {
        var isParking = (payloadStationMarkerMode || 'browse') === 'parking';
        var classes = 'station-pin';
        var label = '';
        var badge = '';
        if (isParking) {
          classes += ' parking';
          label = '<span class="parking-letter">P</span>';
          var spots = station.available_parking_spots;
          if (typeof spots === 'number' && spots > 0) badge = '<div class="station-pin-badge">' + spots + '</div>';
        } else {
          var available = typeof station.available_vehicles === 'number' ? station.available_vehicles : 0;
          label = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8l10-5 10 5M4 8v13M20 8v13M2 21h20" stroke-width="1.7"/><circle cx="8" cy="16" r="2.2" stroke-width="1.5"/><circle cx="16" cy="16" r="2.2" stroke-width="1.5"/><path d="M8 16l3-6 5 6H8l2-4M10 10h3M15 10h2" stroke-width="1.5"/></svg>';
          badge = '<div class="station-pin-badge">' + available + '</div>';
          if (available === 0) classes += ' empty';
          if (station.station_id === payloadSelectedStationId) classes += ' selected';
        }
        return L.divIcon({
          className: '',
          html: '<div class="' + classes + '">' + label + badge + '</div>',
          iconSize: [48, 56],
          iconAnchor: [24, 56]
        });
      }
      function setStations(stations) {
        stationsLayer.clearLayers();
        if (!stations || !stations.length) return;
        stations.forEach(function (s) {
          if (s.lat == null || s.lng == null) return;
          var parking = payloadStationMarkerMode === 'parking';
          var count = parking ? s.available_parking_spots : s.available_vehicles;
          var description = (s.name || 'Station') + ', ' + (count || 0) + (parking ? ' free parking spots' : ' vehicles available');
          var m = L.marker([s.lat, s.lng], {
            icon: stationIcon(s), title: description, alt: description, keyboard: true,
            zIndexOffset: s.station_id === payloadSelectedStationId ? 500 : 0
          });
          m.on('click', function () {
            if (s.station_id) sendStationToHost(s.station_id);
          });
          m.addTo(stationsLayer);
          var element = m.getElement();
          if (element) { element.setAttribute('role', 'button'); element.setAttribute('aria-label', description); }
        });
      }
      function setUserLocation(userLocation) {
        userLayer.clearLayers();
        if (!userLocation) return;
        if (!finiteNumber(userLocation.latitude) || !finiteNumber(userLocation.longitude)) return;
        var ride = !!payloadRideMode;
        L.circleMarker([userLocation.latitude, userLocation.longitude], {
          radius: ride ? 10 : 8,
          fillColor: ride ? '#FF4B41' : (document.body.classList.contains('dark') ? '#6E97FF' : '#2F6BFF'),
          color: '#FFFFFF',
          weight: ride ? 3 : 3,
          opacity: 1,
          fillOpacity: 1
        }).addTo(userLayer);
      }
      function applyPayload(payload) {
        // Reframe for refresh or a ride phase change. Routine GPS
        // updates send userLocation without fitCamera — otherwise watchPositionAsync
        // retriggers fitBounds every few seconds and the map looks like it “refreshes”.
        if (payload.stationMarkerMode === 'parking' || payload.stationMarkerMode === 'browse') {
          payloadStationMarkerMode = payload.stationMarkerMode;
        }
        var rideModeChanged = payloadRideMode !== (payload.rideMode === true);
        payloadRideMode = payload.rideMode === true;
        payloadSelectedStationId = payload.selectedStationId || null;
        document.body.classList.toggle('dark', payload.isDark === true);
        document.body.classList.toggle('ride', payloadRideMode);
        if ((payload.fitCamera || rideModeChanged) && payload.region) fitRegion(payload.region);
        if (payload.stations) setStations(payload.stations);
        setUserLocation(payload.userLocation || null);
      }
      window.__mapReady = false;
      window.__osmPending = null;
      window.__osmReceive = function (jsonStr) {
        try {
          if (!window.__mapReady) {
            window.__osmPending = jsonStr;
            return;
          }
          applyPayload(JSON.parse(jsonStr));
        } catch (e) {}
      };
      window.addEventListener('message', function (ev) {
        try {
          var d = ev.data;
          if (d && typeof d === 'object' && d != null && typeof d.__osmUpdate === 'string') {
            window.__osmReceive(d.__osmUpdate);
          }
        } catch (e) {}
      });
      map.whenReady(function () {
        window.__mapReady = true;
        map.invalidateSize();
        if (window.__osmPending) {
          window.__osmReceive(window.__osmPending);
          window.__osmPending = null;
        }
      });
      window.addEventListener('resize', function () {
        map.invalidateSize();
      });
    })();
  </script>
</body>
</html>`;

export type MapPayloadOptions = {
  /** When true, Leaflet fits bounds to `region`. Use for first paint and explicit recenter (refresh). */
  fitCamera?: boolean;
  stationMarkerMode?: StationMarkerMode;
  /** Active ride map: stronger user location styling. */
  rideMode?: boolean;
  isDark?: boolean;
  selectedStationId?: string | null;
};

export function serializeMapPayload(
  region: MapCameraRegion,
  stations: StationRow[],
  userLocation: MapUserLocation | null,
  options?: MapPayloadOptions
) {
  const markers = stations
    .filter((s) => s.lat != null && s.lng != null)
    .map((s) => ({
      station_id: s.station_id,
      name: s.name,
      lat: s.lat,
      lng: s.lng,
      available_vehicles: s.available_vehicles,
      available_parking_spots: s.available_parking_spots ?? null,
    }));
  return JSON.stringify({
    action: 'update',
    fitCamera: options?.fitCamera === true,
    stationMarkerMode: options?.stationMarkerMode ?? 'browse',
    rideMode: options?.rideMode === true,
    isDark: options?.isDark === true,
    selectedStationId: options?.selectedStationId ?? null,
    region: {
      latitude: region.latitude,
      longitude: region.longitude,
      latitudeDelta: region.latitudeDelta,
      longitudeDelta: region.longitudeDelta,
    },
    stations: markers,
    userLocation: userLocation
      ? {
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
        }
      : null,
  });
}
