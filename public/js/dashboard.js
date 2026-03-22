document.addEventListener("DOMContentLoaded", function () {
    const token = localStorage.getItem("token");
    if (!token) return; // authCheck.js handles redirect

    // ----------------------------------------------------
    // Feature: Load User Stats
    // ----------------------------------------------------
    function handleStatsResult(responseStatus, responseData) {
        if (responseStatus === 200) {
            document.getElementById("userPoints").innerText = responseData.usable_points || 0;
            document.getElementById("statCompletions").innerText = responseData.stats.completions || 0;
            document.getElementById("statPlanets").innerText = responseData.stats.unlocked_planets || 0;
            document.getElementById("statColonies").innerText = responseData.stats.colonies_built || 0;
            document.getElementById("statBadges").innerText = responseData.stats.badges_earned || 0;
        }
    }

    function loadStats(userId) {
        fetchMethod(currentUrl + `/api/users/${userId}/stats`, handleStatsResult);
    }

    // ----------------------------------------------------
    // Feature: Load Unlocked Planets Preview
    // ----------------------------------------------------
    function handlePlanetsResult(responseStatus, responseData) {
        const container = document.getElementById("planetsPreview");
        if (responseStatus === 200 && Array.isArray(responseData)) {
            container.innerHTML = "";
            const planets = responseData; // Show all unlocked planets
            
            if (planets.length === 0) {
                container.innerHTML = '<small class="text-muted">No planets unlocked yet.</small>';
            } else {
                planets.forEach(planet => {
                    const badge = document.createElement("div");
                    badge.className = "text-center";
                    const emoji = getPlanetEmoji(planet.name);
                    badge.innerHTML = `
                        <div class="rounded-circle border border-2 border-primary d-flex align-items-center justify-content-center bg-dark mx-auto" 
                             style="width: 64px; height: 64px; font-size: 2rem;">
                            ${emoji}
                        </div>
                        <div style="font-size: 0.8rem;" class="mt-1">${planet.name}</div>
                    `;
                    container.appendChild(badge);
                });
            }
        } else {
             container.innerHTML = '<small class="text-muted">No planets unlocked yet.</small>';
        }
    }

    function loadPlanets(userId) {
        fetchMethod(currentUrl + `/api/users/${userId}/planets`, handlePlanetsResult);
    }

    // ----------------------------------------------------
    // Feature: Load Badges Preview
    // ----------------------------------------------------


    function handleBadgesResult(responseStatus, responseData) {
        const container = document.getElementById("badgesPreview");
        if (responseStatus === 200 && Array.isArray(responseData)) {
            container.innerHTML = "";
            const top3 = responseData.slice(0, 3);
            if (top3.length === 0) {
                container.innerHTML = '<small class="text-muted">No badges earned yet.</small>';
            } else {
                top3.forEach(badge => {
                    const icon = getBadgeIcon(badge.code);
                    const div = document.createElement("div");
                    div.className = "text-center";
                    div.innerHTML = `
                         <div class="rounded-circle border border-2 border-warning d-flex align-items-center justify-content-center bg-dark mx-auto" 
                             style="width: 48px; height: 48px; font-size: 1.5rem;" title="${badge.name}">
                            ${icon}
                         </div>
                         <div style="font-size: 0.7rem;" class="mt-1 text-truncate" style="max-width: 80px;">
                            ${badge.name}
                         </div>
                    `;
                    container.appendChild(div);
                });
            }
        } else {
            container.innerHTML = '<small class="text-muted">No badges earned yet.</small>';
        }
    }

    function loadBadges(userId) {
        fetchMethod(currentUrl + `/api/users/${userId}/badges`, handleBadgesResult);
    }

    // ----------------------------------------------------
    // Main Flow: Identify User -> Load All Data
    // ----------------------------------------------------
    function handleIdentificationResult(responseStatus, responseData) {
        if (responseStatus === 200) {
            const user = responseData.user;
            const userId = user.user_id;

            // Update Welcome Message
            document.getElementById("welcomeName").innerText = user.username;
            
            // Populate Resources (from auth/me response)
            const stardustEl = document.getElementById("statStardust");
            const oreEl = document.getElementById("statOre");
            if(stardustEl) stardustEl.innerText = user.stardust || 0;
            if(oreEl) oreEl.innerText = user.ore || 0;

            // Fire parallel fetches
            loadStats(userId);
            loadPlanets(userId);
            loadBadges(userId);
        } else {
            // Token likely invalid or expired
            localStorage.removeItem("token");
            window.location.href = "login.html";
        }
    }

    // Initiate Sequence
    fetchMethod(currentUrl + "/api/auth/me", handleIdentificationResult, "GET", null, token);
});

