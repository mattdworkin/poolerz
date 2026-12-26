import axios from 'axios';


/**
 * Returns the Euclidean distance between two points on a 2D plane.
 * @param x1 - x-coordinate of the first point
 * @param y1 - y-coordinate of the first point
 * @param x2 - x-coordinate of the second point
 * @param y2 - y-coordinate of the second point
 * @returns distance - the straight-line distance between the two points
 */
export function euclideanDistance(x1: number, y1: number, x2: number, y2: number): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy); // the result is in the same units as the coordinates, so idk if too useful really
}


/**
 * Returns the great-circle distance (in kilometers) between two points using the haversine formula.
 * If you want miles, you can convert the final result (1 km ~= 0.621371 mi).
 */
export function haversineDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
    ): number {
    const R = 6371; // Radius of the Earth in km
    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);
  
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRadians(lat1)) *
        Math.cos(toRadians(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
    // Clamp: floating-point rounding can push `a` slightly above 1 for
    // near-antipodal points, which would make sqrt(1 - a) NaN.
    const clampedA = Math.min(1, Math.max(0, a));
    const c = 2 * Math.atan2(Math.sqrt(clampedA), Math.sqrt(1 - clampedA));
    const distance = R * c; // in kilometers
    return distance;
}
  
function toRadians(deg: number): number {
    return deg * (Math.PI / 180);
}
  


//Google API driving distance and duration
export async function getDrivingDistance(
    originLat: number,
    originLon: number,
    destLat: number,
    destLon: number,
    apiKey: string
  ): Promise<{ distanceText: string; distanceValue: number; durationText: string; durationValue: number }> {
    try {
      const origins = `${originLat},${originLon}`;
      const destinations = `${destLat},${destLon}`;
      
      // mode=driving for driving distance
      // units=imperial if you want miles/feet, otherwise 'metric' for km
      const url = `https://maps.googleapis.com/maps/api/distancematrix/json?units=imperial&origins=${encodeURIComponent(origins)}&destinations=${encodeURIComponent(destinations)}&mode=driving&key=${encodeURIComponent(apiKey)}`;
      
      const response = await axios.get(url, { timeout: 15000 });
      const data = response.data ?? {};

      // Google reports quota/key problems (OVER_QUERY_LIMIT,
      // REQUEST_DENIED, ...) in the top-level `status`, and per-route
      // problems (ZERO_RESULTS, NOT_FOUND) in the element status; surface
      // either instead of the misleading "No distance data returned."
      // (same pattern as getCoordinatesFromAddress in coords.ts).
      if (data.status && data.status !== 'OK') {
        throw new Error(`Google returned status ${data.status}.`);
      }

      // Optional chaining: an empty rows/elements array previously threw a
      // TypeError on elements[0].status instead of reaching the error below.
      const element = data.rows?.[0]?.elements?.[0];
      if (element?.status && element.status !== 'OK') {
        throw new Error(`Google returned element status ${element.status}.`);
      }
      if (
        element?.status === 'OK' &&
        typeof element.distance?.text === 'string' &&
        Number.isFinite(element.distance?.value) &&
        typeof element.duration?.text === 'string' &&
        Number.isFinite(element.duration?.value)
      ) {
        return {
          distanceText: element.distance.text,     // e.g. "43.1 mi"
          distanceValue: element.distance.value,   // e.g. 69307 (in meters)
          durationText: element.duration.text,     // e.g. "45 mins"
          durationValue: element.duration.value    // e.g. 2700 (in seconds)
        };
      } else {
        throw new Error('No distance data returned.');
      }
    } catch (error) {
      throw new Error(`Error fetching driving distance: ${(error as Error).message}`);
    }
  }
  
  



