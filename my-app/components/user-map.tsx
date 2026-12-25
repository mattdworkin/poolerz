import Image from "next/image";
import React, { useEffect, useState } from "react";
import { GoogleMap, Marker, InfoWindow, useJsApiLoader } from "@react-google-maps/api";

interface UserMapProps {
  addressMap: Record<string, string>;
}

const UserMap: React.FC<UserMapProps> = ({ addressMap }) => {
  const [locations, setLocations] = useState<{ lat: number; lng: number; address: string }[]>([]);
  const [activeMarker, setActiveMarker] = useState<number | null>(null);
  const [pending, setPending] = useState(true);
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_USER_MAP_API_KEY || "",
  });

  useEffect(() => {
    const controller = new AbortController();
    setPending(true);
    setActiveMarker(null);
    const fetchCoordinates = async () => {
      const geocodedLocations: { lat: number; lng: number; address: string }[] = [];
      for (const address of Object.values(addressMap)) {
        try {
          const response = await fetch(
            `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
              address
            )}&key=${process.env.NEXT_PUBLIC_USER_MAP_API_KEY}`, { signal: controller.signal }
          );
          const data = await response.json();
          if (data.results && data.results[0]) {
            const { lat, lng } = data.results[0].geometry.location;
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
            const formattedAddress = data.results[0].formatted_address;
            geocodedLocations.push({ lat, lng, address: formattedAddress });
          }
        } catch {
          if (controller.signal.aborted) return;
        }
      }
      if (!controller.signal.aborted) {
        setLocations(geocodedLocations);
        setPending(false);
      }
    };

    fetchCoordinates();
    return () => controller.abort();
  }, [addressMap]);

  // Generate Google Maps Directions URL
  const generateGoogleMapsUrl = () => {
    const baseUrl = "https://www.google.com/maps/dir/";
    const addresses = locations.map((location) => encodeURIComponent(location.address));
    return `${baseUrl}${addresses.join("/")}`;
  };

  if (loadError || (!pending && !locations.length)) {
    return <p role="status">Map unavailable. No locations to display.</p>;
  }
  if (!isLoaded || pending) return <p role="status">Loading map…</p>;

  return (
    <div>
      <GoogleMap
        mapContainerStyle={{
          width: "100%",
          height: window.innerWidth < 768 ? "200px" : "350px",
          borderRadius: "8px",
          border: "3px solid #4B859F",
        }}
        center={locations[0] || { lat: 0, lng: 0 }}
        zoom={15}
      >
        {locations.map((location, index) => {
          return (
            <Marker
              key={index}
              position={{ lat: location.lat, lng: location.lng }}
              onMouseOver={() => setActiveMarker(index)}
              onMouseOut={() => setActiveMarker(null)}
            >
              {activeMarker === index && (
                <InfoWindow position={{ lat: location.lat, lng: location.lng }}>
                  <div>{location.address || "Unknown Address"}</div>
                </InfoWindow>
              )}
            </Marker>
          );
        })}
      </GoogleMap>
      <div style={{ marginTop: "5px", textAlign: "left" }}>
        <a
          href={generateGoogleMapsUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 p-2 font-medium text-brand hover:underline"
        >
          View on Google Maps
          <Image src="/diagonal-arrow.svg" alt="" width={24} height={24} />
        </a>
      </div>
    </div>
  );
};

export default UserMap;