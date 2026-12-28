import { createEffect, createSignal, onCleanup, onMount, Show } from 'solid-js';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface MapPickerProps {
  latitude: string;
  longitude: string;
  addressQuery: string;
  onChange: (lat: string, lng: string) => void;
}

const DEFAULT_LAT = 26.8467;
const DEFAULT_LNG = 80.9462;

function createPinIcon() {
  return L.divIcon({
    className: 'map-pin-icon',
    html: `<svg width="30" height="40" viewBox="0 0 30 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M15 0C6.716 0 0 6.716 0 15c0 10.5 15 25 15 25s15-14.5 15-25C30 6.716 23.284 0 15 0Z" fill="#0f766e"/>
      <circle cx="15" cy="15" r="6" fill="#ffffff"/>
    </svg>`,
    iconSize: [30, 40],
    iconAnchor: [15, 40],
  });
}

function parseCoord(raw: string): number | null {
  const n = parseFloat(raw);
  return Number.isFinite(n) ? n : null;
}

export function MapPicker(props: MapPickerProps) {
  let containerEl: HTMLDivElement | undefined;
  let map: L.Map | undefined;
  let marker: L.Marker | undefined;
  const [locating, setLocating] = createSignal(false);
  const [searching, setSearching] = createSignal(false);
  const [mapMsg, setMapMsg] = createSignal('');

  function placePin(lat: number, lng: number, zoom?: number) {
    if (!map) return;
    const clampedLat = Math.max(-90, Math.min(90, lat));
    const clampedLng = Math.max(-180, Math.min(180, lng));
    if (!marker) {
      marker = L.marker([clampedLat, clampedLng], { draggable: true, icon: createPinIcon() }).addTo(map);
      marker.on('dragend', () => {
        const pos = marker?.getLatLng();
        if (pos) {
          props.onChange(pos.lat.toFixed(6), pos.lng.toFixed(6));
        }
      });
    } else {
      marker.setLatLng([clampedLat, clampedLng]);
    }
    if (zoom) map.setView([clampedLat, clampedLng], zoom);
    else map.panTo([clampedLat, clampedLng]);
  }

  onMount(() => {
    if (!containerEl) return;
    const initLat = parseCoord(props.latitude);
    const initLng = parseCoord(props.longitude);
    const hasCoords = initLat !== null && initLng !== null;

    map = L.map(containerEl, {
      center: [hasCoords ? initLat! : DEFAULT_LAT, hasCoords ? initLng! : DEFAULT_LNG],
      zoom: hasCoords ? 16 : 7,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    if (hasCoords) {
      placePin(initLat!, initLng!, 16);
    }

    map.on('click', (e: L.LeafletMouseEvent) => {
      placePin(e.latlng.lat, e.latlng.lng);
      props.onChange(e.latlng.lat.toFixed(6), e.latlng.lng.toFixed(6));
      setMapMsg('');
    });

    // Ensure proper layout after tab switch
    setTimeout(() => map?.invalidateSize(), 120);

    onCleanup(() => {
      map?.remove();
      map = undefined;
      marker = undefined;
    });
  });

  createEffect(() => {
    const lat = parseCoord(props.latitude);
    const lng = parseCoord(props.longitude);
    if (map && lat !== null && lng !== null) {
      const current = marker?.getLatLng();
      if (!current || Math.abs(current.lat - lat) > 0.00001 || Math.abs(current.lng - lng) > 0.00001) {
        placePin(lat, lng, 16);
      }
    } else if (map && marker && (lat === null || lng === null)) {
      marker.remove();
      marker = undefined;
    }
  });

  function handleUseMyLocation() {
    setMapMsg('');
    if (!navigator.geolocation) {
      setMapMsg('Location access is not supported in this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        placePin(latitude, longitude, 17);
        props.onChange(latitude.toFixed(6), longitude.toFixed(6));
        setLocating(false);
      },
      () => {
        setMapMsg('Could not get your current location. Allow location permission or click on the map.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function handleSearchAddress() {
    const query = props.addressQuery.trim();
    if (!query) {
      setMapMsg('Enter your address, city, or pincode above first.');
      return;
    }
    setMapMsg('');
    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(query)}`,
      );
      if (!res.ok) throw new Error('search failed');
      const data = (await res.json()) as { lat: string; lon: string }[];
      if (!data.length) {
        setMapMsg('No exact match found. Click on the map to drop your pin manually.');
        return;
      }
      const lat = parseFloat(data[0].lat);
      const lng = parseFloat(data[0].lon);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        placePin(lat, lng, 16);
        props.onChange(lat.toFixed(6), lng.toFixed(6));
      }
    } catch {
      setMapMsg('Map search is temporarily unavailable. Click directly on the map to place your pin.');
    } finally {
      setSearching(false);
    }
  }

  const hasPin = () => parseCoord(props.latitude) !== null && parseCoord(props.longitude) !== null;
  const mapsLink = () =>
    hasPin()
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${props.latitude},${props.longitude}`)}`
      : '';

  return (
    <div class="map-picker">
      <div class="map-picker-actions">
        <button type="button" class="btn" disabled={locating()} onClick={handleUseMyLocation}>
          {locating() ? 'Locating…' : 'Use My Location'}
        </button>
        <button type="button" class="btn" disabled={searching()} onClick={() => void handleSearchAddress()}>
          {searching() ? 'Searching…' : 'Find Address on Map'}
        </button>
        <Show when={hasPin()}>
          <button
            type="button"
            class="btn"
            onClick={() => {
              props.onChange('', '');
              setMapMsg('');
            }}
          >
            Clear Pin
          </button>
          <a class="btn" href={mapsLink()} target="_blank" rel="noopener noreferrer">
            Open in Google Maps
          </a>
        </Show>
      </div>

      <div ref={containerEl} class="map-picker-canvas" aria-label="Interactive pharmacy location map" />

      <div class="map-picker-meta">
        <Show when={hasPin()} fallback={<span>Click anywhere on the map to pin your exact pharmacy location.</span>}>
          <span>
            Pinned: <strong>{props.latitude}, {props.longitude}</strong> (drag pin to adjust)
          </span>
        </Show>
        <Show when={mapMsg()}>
          <span class="map-picker-msg">{mapMsg()}</span>
        </Show>
      </div>
    </div>
  );
}
