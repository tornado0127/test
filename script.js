const form = document.getElementById("route-form");
const startInput = document.getElementById("start-input");
const endInput = document.getElementById("end-input");
const startName = document.getElementById("start-name");
const endName = document.getElementById("end-name");
const distanceText = document.getElementById("distance-text");
const mapLink = document.getElementById("map-link");
const resultPanel = document.getElementById("result-panel");
const errorPanel = document.getElementById("error-panel");
const calculateBtn = document.getElementById("calculate-btn");

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearMessages();
  const startQuery = startInput.value.trim();
  const endQuery = endInput.value.trim();

  if (!startQuery || !endQuery) {
    showError("출발지와 도착지를 모두 입력하세요.");
    return;
  }

  calculateBtn.disabled = true;
  calculateBtn.textContent = "계산 중...";

  try {
    const [startLocation, endLocation] = await Promise.all([
      geocodeLocation(startQuery),
      geocodeLocation(endQuery),
    ]);

    if (!startLocation) {
      showError(`출발지 "${startQuery}"를 찾을 수 없습니다.`);
      return;
    }

    if (!endLocation) {
      showError(`도착지 "${endQuery}"를 찾을 수 없습니다.`);
      return;
    }

    const distanceKm = computeDistance(startLocation, endLocation);
    showResult(startLocation, endLocation, distanceKm);
  } catch (error) {
    showError("검색 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.");
    console.error(error);
  } finally {
    calculateBtn.disabled = false;
    calculateBtn.textContent = "거리 계산";
  }
});

async function geocodeLocation(query) {
  const params = new URLSearchParams({
    q: query,
    format: "json",
    addressdetails: "1",
    limit: "1",
  });

  const response = await fetch(`${NOMINATIM_URL}?${params.toString()}`, {
    headers: { "Accept-Language": "ko" },
  });

  if (!response.ok) {
    throw new Error("Geocoding API error");
  }

  const results = await response.json();
  return results[0] || null;
}

function computeDistance(origin, destination) {
  const lat1 = parseFloat(origin.lat);
  const lon1 = parseFloat(origin.lon);
  const lat2 = parseFloat(destination.lat);
  const lon2 = parseFloat(destination.lon);

  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const R = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function showResult(origin, destination, kilometers) {
  startName.textContent = origin.display_name;
  endName.textContent = destination.display_name;
  distanceText.textContent = `${kilometers.toFixed(2)} km`;
  resultPanel.classList.remove("hidden");

  const routeUrl = new URL("https://www.openstreetmap.org/directions");
  routeUrl.searchParams.set("engine", "fossgis_osrm_car");
  routeUrl.searchParams.set(
    "route",
    `${origin.lat},${origin.lon};${destination.lat},${destination.lon}`
  );
  mapLink.href = routeUrl.toString();
}

function showError(message) {
  errorPanel.textContent = message;
  errorPanel.classList.remove("hidden");
}

function clearMessages() {
  resultPanel.classList.add("hidden");
  errorPanel.classList.add("hidden");
  errorPanel.textContent = "";
}
