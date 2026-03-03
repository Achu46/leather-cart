import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps, reverseGeocode } from "../lib/maps";

export default function AddressMapInput({ value, onChange }) {
  const inputRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const latestValueRef = useRef(value);
  const [error, setError] = useState("");

  useEffect(() => {
    latestValueRef.current = value;
  }, [value]);

  useEffect(() => {
    let map;
    let autocomplete;

    async function init() {
      try {
        const maps = await loadGoogleMaps();
        map = new maps.Map(mapRef.current, {
          center: { lat: 40.7128, lng: -74.006 },
          zoom: 10
        });

        markerRef.current = new maps.Marker({
          map,
          draggable: true
        });

        markerRef.current.addListener("dragend", async () => {
          const pos = markerRef.current.getPosition();
          const lat = pos.lat();
          const lng = pos.lng();
          try {
            const formatted = await reverseGeocode(lat, lng);
            onChange({
              ...latestValueRef.current,
              addressLine: formatted,
              lat,
              lng
            });
          } catch (err) {
            setError(err.message);
          }
        });

        autocomplete = new maps.places.Autocomplete(inputRef.current, {
          fields: ["formatted_address", "geometry", "name"]
        });
        autocomplete.addListener("place_changed", () => {
          const place = autocomplete.getPlace();
          if (!place.geometry?.location) return;
          const lat = place.geometry.location.lat();
          const lng = place.geometry.location.lng();
          map.panTo({ lat, lng });
          map.setZoom(15);
          markerRef.current.setPosition({ lat, lng });
          onChange({
            ...latestValueRef.current,
            addressLine: place.formatted_address || place.name,
            lat,
            lng
          });
        });
      } catch (err) {
        setError(err.message);
      }
    }

    init();
  }, [onChange]);

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setError("Geolocation not supported by browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const formatted = await reverseGeocode(latitude, longitude);
          onChange({
            ...latestValueRef.current,
            addressLine: formatted,
            lat: latitude,
            lng: longitude
          });
          if (markerRef.current) {
            markerRef.current.setPosition({ lat: latitude, lng: longitude });
            markerRef.current.getMap().setCenter({ lat: latitude, lng: longitude });
            markerRef.current.getMap().setZoom(15);
          }
        } catch (err) {
          setError(err.message);
        }
      },
      () => setError("Unable to access current location.")
    );
  }

  return (
    <section className="space-y-3">
      <label htmlFor="searchAddress" className="block text-sm font-semibold">
        Search Address
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="searchAddress"
          ref={inputRef}
          type="text"
          placeholder="Search by map or place"
          defaultValue={value.addressLine || ""}
          className="input-field"
        />
        <button type="button" onClick={useCurrentLocation} className="btn-secondary whitespace-nowrap">
          Use Current
        </button>
      </div>
      <div
        className="h-72 w-full overflow-hidden rounded-2xl border border-zinc-300 dark:border-zinc-700"
        ref={mapRef}
      />
      {error && <p className="text-sm text-red-500">{error}</p>}
    </section>
  );
}
