document.addEventListener("DOMContentLoaded", function () {
    const token = localStorage.getItem("token");
    
    // UI
    const planetList = document.getElementById("planetList");

    let currentUserId = null;
    let unlockedPlanetIds = new Set();

    if (token) {
        // Decode token to get userId
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            currentUserId = payload.userId;
        } catch (e) {
            console.error("Invalid token:", e);
        }
    }

    // Start by fetching user's unlocked planets if logged in
    function handleUnlockedPlanetsResult(status, data) {
        if (status === 200 && Array.isArray(data)) {
            data.forEach(p => unlockedPlanetIds.add(p.planet_id));
        }
        // Proceed to fetch all planets regardless of outcome
        fetchPlanets();
    }

    if (currentUserId) {
        fetchMethod(currentUrl + `/api/users/${currentUserId}/planets`, handleUnlockedPlanetsResult, "GET", null, token);
    } else {
        // Not logged in, just fetch planets
        fetchPlanets();
    }

    function handleAllPlanetsResult(status, data) {
        if (status === 200) {
            renderPlanets(data);
        } else {
            planetList.innerHTML = `<p class="text-danger text-center">Error loading planets: ${status}</p>`;
        }
    }

    function fetchPlanets() {
        // EP11 GET /api/planets
        fetchMethod(currentUrl + "/api/planets", handleAllPlanetsResult, "GET", null, token);
    }

    function renderPlanets(planets) {
        planetList.innerHTML = "";
        
        if (planets.length === 0) {
            planetList.innerHTML = `<p class="text-center">No planets discovered yet.</p>`;
            return;
        }

        const row = document.createElement("div");
        row.className = "row g-4";

        planets.forEach(planet => {
            const col = document.createElement("div");
            col.className = "col-md-4";
            
            const isUnlocked = unlockedPlanetIds.has(planet.planet_id);
            let statusBadge = `<span class="badge bg-info">Unlock Cost: ${planet.unlock_cost} pts</span>`;
            
            if (isUnlocked) {
                statusBadge = `<span class="badge bg-success">Status: Unlocked</span>`;
            }

            // Card
            const emoji = getPlanetEmoji(planet.name);
            col.innerHTML = `
                <div class="card h-100 shadow-sm planet-card">
                    <div class="card-body text-center">
                        <div class="mb-3" style="font-size: 4rem;">${emoji}</div>
                        <h4 class="card-title text-primary">${planet.name}</h4>
                        <p class="card-text text-muted">${planet.lore || "No description available."}</p>
                        <div class="mb-3">
                            ${statusBadge}
                        </div>
                        <a href="planet-details.html?planet_id=${planet.planet_id}" class="btn btn-outline-primary stretched-link">Explore</a>
                    </div>
                </div>
            `;
            row.appendChild(col);
        });

        planetList.appendChild(row);
    }
});

