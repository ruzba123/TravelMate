
const $ = id => document.getElementById(id);
const KEY = "travelMateTripsV1";

let mode = "single";
let stops = [];
let saved = [];
let matches = [];

const escapeHTML = value =>
  String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

const currency = () => $("currency").value;

const money = n =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: currency()
  }).format(Number(n) || 0);

function notify(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");

  clearTimeout(notify.timer);

  notify.timer = setTimeout(() => {
    $("toast").classList.remove("show");
  }, 2300);
}

function category(place) {
  const s = (
    (place.type || "") + " " +
    (place.class || "") + " " +
    place.display_name
  ).toLowerCase();

  if (/museum|gallery|historic|monument|art/.test(s)) return "Culture";
  if (/park|garden|beach|nature|forest|waterfall/.test(s)) return "Nature";
  if (/restaurant|cafe|food|bakery|bar/.test(s)) return "Food";
  if (/shop|market|mall/.test(s)) return "Shopping";

  return "Places";
}

// Switch between Single Mode and Group Mode
document.querySelectorAll(".mode").forEach(button => {
  button.addEventListener("click", () => {
    mode = button.dataset.mode;

    document.querySelectorAll(".mode").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    $("groupFields").classList.toggle("hidden", mode !== "group");
  });
});

// Search for destinations
async function searchPlaces() {
  const query = $("placeSearch").value.trim();

  if (!query) {
    $("searchStatus").textContent = "Enter a place to search.";
    return;
  }

  $("searchStatus").textContent = "Searching...";
  $("searchResults").innerHTML = "";

  try {
    const response = await fetch(
      "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=" +
      encodeURIComponent(query),
      {
        headers: {
          "Accept-Language": "en"
        }
      }
    );

    if (!response.ok) {
      throw Error("Place search is unavailable. Try again later.");
    }

    matches = await response.json();

    if (!matches.length) {
      $("searchStatus").textContent =
        "No results found. Try a more specific search.";
      return;
    }

    $("searchStatus").textContent = "Choose the correct result:";

    $("searchResults").innerHTML = matches.map((place, index) => `
      <div class="result">
        <div>
          <strong>${escapeHTML(place.name || place.display_name.split(",")[0])}</strong>
          <small>${escapeHTML(place.display_name)}</small>
        </div>
        <button data-add="${index}">Add +</button>
      </div>
    `).join("");

    $("searchResults").querySelectorAll("[data-add]").forEach(button => {
      button.addEventListener("click", () => {
        const place = matches[Number(button.dataset.add)];

        if (stops.some(stop => stop.id === place.place_id)) {
          notify("That destination is already added.");
          return;
        }

        stops.push({
          id: place.place_id,
          name: place.name || place.display_name.split(",")[0],
          address: place.display_name,
          lat: Number(place.lat),
          lon: Number(place.lon),
          category: category(place)
        });

        $("placeSearch").value = "";
        $("searchResults").innerHTML = "";
        $("searchStatus").textContent = "Destination added.";

        renderPlanner();
      });
    });

  } catch (error) {
    $("searchStatus").textContent = error.message;
  }
}

$("searchBtn").addEventListener("click", searchPlaces);

$("placeSearch").addEventListener("keydown", event => {
  if (event.key === "Enter") searchPlaces();
});

// Format travel duration
function duration(seconds) {
  const minutes = Math.round(seconds / 60);
  const hours = Math.floor(minutes / 60);

  return hours
    ? `${hours} hr ${minutes % 60} min`
    : `${minutes} min`;
}

// Get driving route between two places
async function route(a, b) {
  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${a.lon},${a.lat};${b.lon},${b.lat}?overview=false`;

  const response = await fetch(url);

  if (!response.ok) {
    throw Error("Route unavailable");
  }

  const data = await response.json();

  if (data.code !== "Ok" || !data.routes.length) {
    throw Error("No route found");
  }

  return data.routes[0];
}

// Calculate total travel time and distance
async function routeSummary() {
  const signature = stops.map(stop => stop.id).join(",");

  if (stops.length < 2) {
    $("travelTime").textContent = "—";
    $("distance").textContent = "—";
    return;
  }

  $("travelTime").textContent = "Calculating...";

  let points = stops;

  const start = $("startLocation").value.trim();

  if (start) {
    try {
      const response = await fetch(
        "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=" +
        encodeURIComponent(start)
      );

      const data = await response.json();

      if (data[0]) {
        points = [
          {
            lat: Number(data[0].lat),
            lon: Number(data[0].lon)
          },
          ...stops
        ];
      }
    } catch {}
  }

  let seconds = 0;
  let meters = 0;
  let failed = false;

  for (let i = 0; i < points.length - 1; i++) {
    try {
      const result = await route(points[i], points[i + 1]);

      seconds += result.duration;
      meters += result.distance;
    } catch {
      failed = true;
    }
  }

  if (signature !== stops.map(stop => stop.id).join(",")) return;

  $("travelTime").textContent = failed
    ? "Some routes unavailable"
    : duration(seconds);

  $("distance").textContent = failed
    ? "—"
    : (meters / 1000).toFixed(1) + " km";
}

// Update itinerary and budget information
function renderPlanner() {
  $("stopCount").textContent =
    `${stops.length} stop${stops.length === 1 ? "" : "s"}`;

  $("totalStops").textContent = stops.length;

  $("stopList").innerHTML = stops.length
    ? stops.map((stop, index) => `
      <div class="stop">
        <span class="number">${index + 1}</span>

        <div class="stop-info">
          <strong>${escapeHTML(stop.name)}</strong>
          <small>${escapeHTML(stop.address)}</small>
        </div>

        <button class="remove" data-remove="${index}"
          aria-label="Remove stop">×</button>
      </div>
    `).join("")
    : '<div class="empty">Your itinerary is empty. Add your first destination above.</div>';

  $("stopList").querySelectorAll("[data-remove]").forEach(button => {
    button.addEventListener("click", () => {
      stops.splice(Number(button.dataset.remove), 1);
      renderPlanner();
    });
  });

  const costs = Number($("costs").value) || 0;
  const budget = Number($("budget").value) || 0;

  $("totalCost").textContent = money(costs);

  $("progressBar").style.width =
    (budget ? Math.min(100, costs / budget * 100) : 0) + "%";

  $("budgetText").textContent = budget
    ? `${money(costs)} of ${money(budget)} entered.`
    : "Add a budget to track spending.";

  routeSummary();
}

["budget", "costs", "currency", "startLocation"].forEach(id => {
  $(id).addEventListener("input", renderPlanner);
});

// Create a trip object
function currentTrip() {
  return {
    id: Date.now(),
    name: $("tripName").value.trim() || "Untitled trip",
    mode,
    groupName: $("groupName").value.trim(),
    travellers: Number($("travellers").value) || 2,
    start: $("startLocation").value,
    currency: currency(),
    budget: Number($("budget").value) || 0,
    costs: Number($("costs").value) || 0,
    stops: stops.map(stop => ({ ...stop })),
    savedAt: new Date().toISOString()
  };
}

// Save trip
$("saveBtn").addEventListener("click", () => {
  if (!stops.length) {
    notify("Add at least one destination first.");
    return;
  }

  saved.unshift(currentTrip());

  localStorage.setItem(KEY, JSON.stringify(saved));

  renderSaved();
  renderIdeas();

  notify("Trip saved on this device.");
});

// Clear planner
$("clearBtn").addEventListener("click", () => {
  if (!confirm("Clear the current planner?")) return;

  stops = [];

  [
    "tripName",
    "groupName",
    "startLocation",
    "budget",
    "costs",
    "placeSearch"
  ].forEach(id => {
    $(id).value = "";
  });

  $("travellers").value = 3;

  mode = "single";

  document.querySelectorAll(".mode").forEach(button => {
    button.classList.toggle("active", button.dataset.mode === "single");
  });

  $("groupFields").classList.add("hidden");
  $("searchResults").innerHTML = "";

  renderPlanner();
});

// Display saved trips
function renderSaved() {
  $("savedTrips").innerHTML = saved.length
    ? saved.map(trip => `
      <article class="saved-card">
        <p class="eyebrow">
          ${trip.mode === "group" ? "GROUP TRIP" : "SINGLE TRIP"}
          · ${new Date(trip.savedAt).toLocaleDateString()}
        </p>

        <h3>${escapeHTML(trip.name)}</h3>

        <p>
          ${trip.stops.length} destinations ·
          ${trip.mode === "group"
            ? escapeHTML(trip.groupName || "Group") +
              " · " + trip.travellers + " travellers"
            : "Individual plan"}
        </p>

        <p>${trip.stops.map(stop => escapeHTML(stop.name)).join(" · ")}</p>

        <p>
          Budget:
          ${new Intl.NumberFormat(undefined, {
            style: "currency",
            currency: trip.currency
          }).format(trip.budget)}
        </p>

        <div class="card-actions">
          <button class="small-btn" data-load="${trip.id}">Load trip</button>
          <button class="small-btn" data-delete="${trip.id}">Delete</button>
        </div>
      </article>
    `).join("")
    : '<div class="empty">Your saved trips will appear here.</div>';

  $("savedTrips").querySelectorAll("[data-load]").forEach(button => {
    button.addEventListener("click", () => {
      loadTrip(Number(button.dataset.load));
    });
  });

  $("savedTrips").querySelectorAll("[data-delete]").forEach(button => {
    button.addEventListener("click", () => {
      saved = saved.filter(
        trip => trip.id !== Number(button.dataset.delete)
      );

      localStorage.setItem(KEY, JSON.stringify(saved));

      renderSaved();
      renderIdeas();
    });
  });
}

// Load a saved trip back into the planner
function loadTrip(id) {
  const trip = saved.find(item => item.id === id);

  if (!trip) return;

  stops = trip.stops.map(stop => ({ ...stop }));

  $("tripName").value = trip.name;
  $("groupName").value = trip.groupName || "";
  $("travellers").value = trip.travellers || 3;
  $("startLocation").value = trip.start || "";
  $("currency").value = trip.currency || "AUD";
  $("budget").value = trip.budget || "";
  $("costs").value = trip.costs || "";

  mode = trip.mode || "single";

  document.querySelectorAll(".mode").forEach(button => {
    button.classList.toggle("active", button.dataset.mode === mode);
  });

  $("groupFields").classList.toggle("hidden", mode !== "group");

  renderPlanner();

  location.hash = "#planner";

  notify("Trip loaded.");
}

// Generate suggestions from saved destination categories
function renderIdeas() {
  const counts = {};

  saved.flatMap(trip => trip.stops).forEach(stop => {
    counts[stop.category] = (counts[stop.category] || 0) + 1;
  });

  const ideas = {
    Culture: "history museums, art galleries and heritage districts",
    Nature: "national parks, gardens and coastal walks",
    Food: "food markets, local cafés and food streets",
    Shopping: "weekend markets and independent shopping streets",
    Places: "local landmarks, day trips and hidden spots"
  };

  const top = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  $("recommendations").innerHTML = top.length
    ? top.map(([categoryName, count]) => `
      <article class="idea-card">
        <p class="eyebrow">YOU SAVED ${count} ${count === 1 ? "PLACE" : "PLACES"}</p>
        <h3>${escapeHTML(categoryName)} experiences</h3>
        <p>
          For your next trip, try exploring
          ${ideas[categoryName] || ideas.Places}.
        </p>
      </article>
    `).join("")
    : `
      <div class="idea-card">
        <h3>Your travel pattern will show here.</h3>
        <p>Save destinations to get ideas based on the categories you visit most.</p>
      </div>
    `;
}

// Print saved places
function printPlaces() {
  const places = saved.flatMap(trip =>
    trip.stops.map(stop => ({
      trip: trip.name,
      ...stop
    }))
  );

  if (!places.length) {
    notify("Save a trip first.");
    return;
  }

  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    notify("Allow pop-ups to print.");
    return;
  }

  printWindow.document.write(`
    <title>Travel Mate saved places</title>
    <h1>Travel Mate — Saved places</h1>
    <ol>
      ${places.map(place => `
        <li>
          <b>${escapeHTML(place.name)}</b> — ${escapeHTML(place.trip)}
          <br>
          <small>${escapeHTML(place.address)}</small>
        </li>
      `).join("")}
    </ol>
    <script>
      window.onload = () => window.print();
    <\/script>
  `);

  printWindow.document.close();
}

$("printSaved").addEventListener("click", printPlaces);
$("printBtn").addEventListener("click", () => window.print());

// Load saved data when the website opens
try {
  saved = JSON.parse(localStorage.getItem(KEY) || "[]");
} catch {
  saved = [];
}

renderPlanner();
renderSaved();
renderIdeas();
