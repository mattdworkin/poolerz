import axios from "axios";

export async function getCoordinatesFromAddress(
    street: string,
    city: string,
    state: string,
    zip: string,
    apiKey: string
): Promise<{ lat: number; lng: number }> {
    const address = encodeURIComponent(`${street}, ${city}, ${state} ${zip}`);

    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${address}&key=${encodeURIComponent(apiKey)}`;

    try {
        const response = await axios.get(url, { timeout: 15000 });
        const { status, results } = response.data ?? {};

        // Google reports quota/key problems (OVER_QUERY_LIMIT,
        // REQUEST_DENIED, ...) in `status` with an empty results array;
        // surface that instead of the misleading "No results found."
        if (status && status !== "OK" && status !== "ZERO_RESULTS") {
            throw new Error(`Google returned status ${status}.`);
        }

        const location = results?.[0]?.geometry?.location;
        // A malformed location would otherwise hand NaN/undefined
        // coordinates to the optimizer, failing far from the cause.
        if (location && Number.isFinite(location.lat) && Number.isFinite(location.lng)) {
            return { lat: location.lat, lng: location.lng };
        }
        throw new Error("No results found.");
    } catch (error) {
        throw new Error(`Geocoding failed: ${(error as Error).message}`);
    }
}


