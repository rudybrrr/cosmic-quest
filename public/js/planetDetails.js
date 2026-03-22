document.addEventListener("DOMContentLoaded", function () {
    const token = localStorage.getItem("token");
    // Removed strict token check to allow guest access



    // Get Planet ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    const planetId = urlParams.get("planet_id");

    if (!planetId) {
        document.getElementById("messageArea").innerHTML = `<div class="alert alert-danger">No planet specified. <a href="planets.html">Go back</a></div>`;
        return;
    }

    let currentUserId = null;
    let planetData = null;

    // UI Elements
    const nameEl = document.getElementById("planetName");
    const descEl = document.getElementById("planetDescription");
    const statusText = document.getElementById("explorationStatus");
    const unlockBtn = document.getElementById("unlockPlanetBtn");
    
    // Colony Buttons
    const buildBtn = document.getElementById("buildColonyBtn");
    const upgradeBtn = document.getElementById("upgradeColonyBtn"); 
    const renameBtn = document.getElementById("renameColonyBtn"); // Not standard req, but good for completeness

    // 1. Get User ID (EP31) - OPTIONAL for Guest View
    function handleInitResult(status, data) {
        if (status === 200) {
            currentUserId = data.user.user_id;
            // Logged in: Load everything
            loadPlanetDetails();
        } else {
            // Guest: Load only public details
            currentUserId = null;
            loadPlanetDetails();
        }
    }

    // Try to authenticate, but don't force redirect if it fails
    if (token) {
        fetchMethod(currentUrl + "/api/auth/me", handleInitResult, "GET", null, token);
    } else {
        // No token = Guest Mode immediately
        currentUserId = null;
        loadPlanetDetails();
    }

    function handlePlanetDetailsResult(status, data) {
        if (status === 200) {
            planetData = data;
            renderPlanetInfo(data);
            
            // Only check status if logged in
            if (currentUserId) {
                checkUserStatus(); 
            } else {
                renderGuestStatus(); // New function for guest UI
            }
            
            loadChallenges(); // EP12 is public
        } else {
            nameEl.textContent = "Error";
            statusText.textContent = "Could not load planet details.";
        }
    }

    function loadPlanetDetails() {
        // EP16 GET /api/planets/:id
        // Pass token if we have it, but it works without it too
        fetchMethod(currentUrl + `/api/planets/${planetId}`, handlePlanetDetailsResult, "GET", null, token);
    }

    function renderPlanetInfo(planet) {
        const emoji = getPlanetEmoji(planet.name);
        nameEl.innerHTML = `<span class="me-2">${emoji}</span>${planet.name}`;
        descEl.textContent = planet.lore || "A mysterious world.";
    }
    
    function renderGuestStatus() {
        // Show "Locked" or generic message with Login prompt
        statusText.innerHTML = `<span class="text-muted">Login to unlock and build colonies.</span> (Cost: ${planetData.unlock_cost} pts)`;
        
        // Hide/Show Buttons
        unlockBtn.classList.add("d-none");
        buildBtn.classList.add("d-none");
        upgradeBtn.classList.add("d-none");
        renameBtn.classList.add("d-none");
        
        // Create or show a Login button if needed, or just rely on the text
        // For now, let's create a temporary login button in the message area if user tries to interact? 
        // Simpler: Just replace unlockBtn with a Login link
        
        const container = unlockBtn.parentElement; // Assuming buttons are in a container
        // But unlockBtn is distinct. Let's just repurpose unlockBtn for visual simplicity?
        // No, better to keep it clean.
        
        // Let's add a "Login to Explore" button
        unlockBtn.classList.remove("d-none");
        unlockBtn.textContent = "Login to Explore";
        unlockBtn.className = "btn btn-outline-primary btn-lg"; // Reset style
        // Remove old event listeners? Cloning is a way, or just changing behavior.
        // Easiest is to replace the element to strip listeners
        const newBtn = unlockBtn.cloneNode(true);
        unlockBtn.parentNode.replaceChild(newBtn, unlockBtn);
        
        newBtn.addEventListener("click", () => {
             window.location.href = "login.html";
        });
    }

    function handleUserStatusResult(status, data) {
        if (status === 200) {
            // Unlocked
            statusText.innerHTML = `<span class="text-success fw-bold">Unlocked</span>`;
            unlockBtn.classList.add("d-none");
            
            // Check Colony Status
            if (data.colony_level && data.colony_level > 0) {
                statusText.innerHTML += ` | Colony: <span class="text-primary">${data.colony_name} (Lvl ${data.colony_level})</span>`;
                buildBtn.classList.add("d-none");
                
                // Upgrade Button with Cost
                upgradeBtn.innerHTML = `Upgrade Colony <span class="badge bg-dark border border-secondary ms-2"><i class="bi bi-stars text-stardust"></i> 3 <i class="bi bi-hexagon-fill text-ore ms-1"></i> 2</span>`;
                upgradeBtn.classList.remove("d-none");
                
                renameBtn.classList.remove("d-none");
            } else {
                statusText.innerHTML += ` | No Colony`;
                
                // Build Button with Cost
                buildBtn.innerHTML = `Build Colony <span class="badge bg-dark border border-secondary ms-2"><i class="bi bi-stars text-stardust"></i> 5 <i class="bi bi-hexagon-fill text-ore ms-1"></i> 2</span>`;
                buildBtn.classList.remove("d-none");
                
                upgradeBtn.classList.add("d-none");
                renameBtn.classList.add("d-none");
            }
        } else if (status === 404) {
            // Locked
            statusText.innerHTML = `<span class="text-danger fw-bold">Locked</span> (Cost: ${planetData.unlock_cost} pts)`;
            unlockBtn.classList.remove("d-none");
            unlockBtn.textContent = `Unlock for ${planetData.unlock_cost} pts`;
            
            buildBtn.classList.add("d-none");
            upgradeBtn.classList.add("d-none");
            renameBtn.classList.add("d-none");
        }
    }

    function checkUserStatus() {
        // EP32 GET /api/users/:uid/planets/:pid
        fetchMethod(currentUrl + `/api/users/${currentUserId}/planets/${planetId}`, handleUserStatusResult, "GET", null, token);
    }
    
    // Unlock Handler (EP14)
    function handleUnlockResult(status, data) {
        if (status === 201) {
            alert("Planet Unlocked! Welcome to " + planetData.name);
            window.location.reload();
        } else if (status === 400) {
             alert("Not enough points! You need " + data.unlock_cost);
        } else {
            alert("Error unlocking: " + (data.message || status));
        }
    }

    unlockBtn.addEventListener("click", () => {
        fetchMethod(currentUrl + `/api/users/${currentUserId}/planets/${planetId}/unlock`, handleUnlockResult, "POST", null, token);
    });

    // Build Colony Handler (EP24)
    function handleBuildResult(status, data) {
        if (status === 201) {
             alert("Colony established!");
             window.location.reload();
        } else {
            alert("Build failed: " + (data.message || status));
        }
    }

    if (buildBtn) {
        buildBtn.addEventListener("click", () => {
            const name = prompt("Enter a name for your new colony:");
            if (!name) return;
            fetchMethod(currentUrl + `/api/users/${currentUserId}/planets/${planetId}/colony`, handleBuildResult, "POST", { colony_name: name }, token);
        });
    }

    // Upgrade Colony Handler (EP25)
    function handleUpgradeResult(status, data) {
        if (status === 200) {
             alert("Colony Upgraded!");
             window.location.reload();
        } else {
            alert("Upgrade failed: " + (data.message || status));
        }
    }

    if (upgradeBtn) {
        upgradeBtn.addEventListener("click", () => {
             fetchMethod(currentUrl + `/api/users/${currentUserId}/planets/${planetId}/colony`, handleUpgradeResult, "PUT", { upgrade: true }, token);
        });
    }

    // Rename Colony Handler (EP25)
    function handleRenameResult(status, data) {
        if (status === 200) {
             alert("Colony Renamed!");
             window.location.reload();
        } else {
            alert("Rename failed: " + (data.message || status));
        }
    }

    if (renameBtn) {
        renameBtn.addEventListener("click", () => {
             const name = prompt("Enter a new name for your colony:");
             if (!name) return;
             fetchMethod(currentUrl + `/api/users/${currentUserId}/planets/${planetId}/colony`, handleRenameResult, "PUT", { colony_name: name }, token);
        });
    }

    // Load Challenges (EP12)
    function handleLoadChallengesResult(status, data) {
        const list = document.getElementById("challengesList");
        if (status === 200) {
            renderChallenges(data);
        } else {
            list.innerHTML = `<div class="col-12 text-center text-danger">Failed to load challenges.</div>`;
        }
    }

    function loadChallenges() {
        // EP12 GET /api/planets/:pid/challenges
        fetchMethod(currentUrl + `/api/planets/${planetId}/challenges`, handleLoadChallengesResult, "GET", null, token);
    }

    function renderChallenges(challenges) {
        const list = document.getElementById("challengesList");
        list.innerHTML = "";
        
        if (challenges.length === 0) {
            list.innerHTML = `<div class="col-12 text-center text-muted">No challenges available on this planet yet.</div>`;
            return;
        }

        challenges.forEach(c => {
             const col = document.createElement("div");
             col.className = "col-md-6 mb-3";
             col.innerHTML = `
                <div class="card h-100 border-primary">
                    <div class="card-body">
                        <h5 class="card-title">${c.description}</h5> 
                        <div class="d-flex justify-content-between align-items-center mt-3">
                            <span class="badge bg-warning text-dark">${c.points} pts</span>
                            <a href="challenges.html" class="btn btn-sm btn-outline-primary">View in Hub</a>
                        </div>
                    </div>
                </div>
             `;
             list.appendChild(col);
        });
    }
});

