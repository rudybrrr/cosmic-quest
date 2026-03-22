// profile.js
document.addEventListener("DOMContentLoaded", function () {
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "login.html";
        return;
    }

    // 1. Fetch User Data (EP31)
    function handleUserDetailsResult(status, data) {
        if (status === 200) {
            const user = data.user;
            fetchStats(user);
            fetchLifetimePoints(user);
            fetchRank(user);
            fetchUnlockedPlanets(user);
            fetchRecentActivity(user);
            fetchBadges(user);
            
            const profileUsername = document.getElementById("profileUsername");
            if(profileUsername) profileUsername.innerText = user.username;

            const profileEmail = document.getElementById("profileEmail");
            if(profileEmail) profileEmail.innerText = user.email || "";

            // Render Resources
            const stardustEl = document.getElementById("statStardust");
            const oreEl = document.getElementById("statOre");
            if(stardustEl) stardustEl.innerText = user.stardust || 0;
            if(oreEl) oreEl.innerText = user.ore || 0;
        } else if (status === 401 || status === 403) {
            localStorage.removeItem("token");
            window.location.href = "login.html";
        }
    }

    fetchMethod(currentUrl + "/api/auth/me", handleUserDetailsResult, "GET", null, token);

    // 2. Fetch Full Stats (EP22)
    function handleStatsResult(status, data) {
        if (status === 200) {
            renderStats(data);
        } else {
            // Fallback if needed
            const usablePointsEl = document.getElementById("statUsablePoints");
            if (usablePointsEl && !usablePointsEl.innerText) {
                 usablePointsEl.innerText = "0";
            }
        }
    }

    function fetchStats(user) {
        fetchMethod(`${currentUrl}/api/users/${user.user_id}/stats`, handleStatsResult, "GET", null, token);
    }

    function renderStats(statsData) {
        document.getElementById("statUsablePoints").innerText = statsData.usable_points || 0;
        document.getElementById("statCompletions").innerText = statsData.stats.completions || 0;
        document.getElementById("statPlanets").innerText = statsData.stats.unlocked_planets || 0;
        
        // Calculate Account Age
        if (statsData.created_at) {
            const created = new Date(statsData.created_at);
            const now = new Date();
            const diffTime = Math.abs(now - created);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
            
            let ageText = "";
            if (diffDays <= 1) {
                ageText = "1 day"; // or "New"
            } else if (diffDays < 30) {
                ageText = diffDays + " days";
            } else if (diffDays < 365) {
                const months = Math.floor(diffDays / 30);
                ageText = months + (months === 1 ? " month" : " months");
            } else {
                const years = Math.floor(diffDays / 365);
                ageText = years + (years === 1 ? " year" : " years");
            }
            
            const ageEl = document.getElementById("statAccountAge");
            if (ageEl) ageEl.innerText = ageText;
        }
    }

    // 2.5 Fetch Lifetime Points (EP33)
    function handleLifetimePointsResult(status, data) {
        const el = document.getElementById("statTotalPoints");
        if (status === 200 && data.total_points !== undefined) {
            el.innerText = data.total_points;
        } else {
            el.innerText = "--";
        }
    }

    function fetchLifetimePoints(user) {
        fetchMethod(`${currentUrl}/api/users/${user.user_id}/total-points`, handleLifetimePointsResult, "GET", null, token);
    }

    // 3. Fetch & Calculate Global Rank (EP23)
    function handleRankResult(status, data, userId) {
        const rankEl = document.getElementById("statRank");
        if (status === 200 && data.leaderboard) {
            const myEntry = data.leaderboard.find(u => u.user_id === userId);
            if (myEntry) {
                rankEl.innerText = "#" + myEntry.rank;
            } else {
                rankEl.innerText = "N/A";
            }
        } else {
            rankEl.innerText = "--";
        }
    }

    function fetchRank(user) {
        // We need to pass user.user_id to the callback. 
        // We can use a small anonymous wrapper here as it's not nested, or define it locally.
        // To be strictly flat and named:
        const callback = (status, data) => handleRankResult(status, data, user.user_id);
        fetchMethod(currentUrl + "/api/users/leaderboard", callback, "GET", null, token);
    }

    // 4. Fetch Unlocked Planets (EP13)
    function handleUnlockedPlanetsResult(status, data) {
        const container = document.getElementById("profilePlanets");
        container.innerHTML = "";
        if (status === 200 && data.length > 0) {
            data.forEach(planet => {
                container.innerHTML += `
                    <a href="planet-details.html?planet_id=${planet.planet_id}" class="list-group-item list-group-item-action d-flex justify-content-between align-items-center">
                        <div>
                            <h6 class="mb-0 text-primary">${planet.name}</h6>
                            <small class="text-muted">Colony Level: ${planet.colony_level || 0}</small>
                        </div>
                        <span class="badge bg-primary rounded-pill">View</span>
                    </a>
                `;
            });
        } else {
            container.innerHTML = `<div class="text-center text-muted py-3">No planets unlocked yet.</div>`;
        }
    }

    function fetchUnlockedPlanets(user) {
        fetchMethod(`${currentUrl}/api/users/${user.user_id}/planets`, handleUnlockedPlanetsResult, "GET", null, token);
    }

    // 5. Fetch Recent Activity (EP18)
    function handleRecentActivityResult(status, data) {
        const container = document.getElementById("recentActivityList");
        container.innerHTML = "";
        if (status === 200 && data.length > 0) {
            data.slice(0, 5).forEach(log => {
                const date = new Date(log.completed_at).toLocaleDateString();
                container.innerHTML += `
                    <li class="list-group-item">
                        <div class="d-flex w-100 justify-content-between">
                            <h6 class="mb-1">${log.challenge_title}</h6>
                            <small class="text-muted">${date}</small>
                        </div>
                        <p class="mb-1 small text-muted">${log.notes || "No notes."}</p>
                    </li>
                `;
            });
        } else {
            container.innerHTML = `<li class="list-group-item text-center text-muted py-3">No activity recorded.</li>`;
        }
    }

    function fetchRecentActivity(user) {
        fetchMethod(currentUrl + "/api/completions?user_id=" + user.user_id, handleRecentActivityResult, "GET", null, token);
    }

    // 6. Fetch Badges (EP27)


    function handleBadgesResult(status, data) {
        const container = document.getElementById("profileBadges");
        container.innerHTML = "";
        if (status === 200 && data.length > 0) {
            data.forEach(badge => {
                const icon = getBadgeIcon(badge.code);
                container.innerHTML += `
                    <div class="col">
                        <div class="card h-100 border-0 shadow-sm text-center p-2" title="${badge.description}">
                            <div class="card-body p-1">
                                <div class="fs-1">${icon}</div> 
                                <small class="fw-bold d-block text-truncate">${badge.name}</small>
                            </div>
                        </div>
                    </div>
                `;
            });
        } else {
            container.innerHTML = `<div class="col-12 text-center text-muted py-3">No badges earned yet.</div>`;
        }
    }

    function fetchBadges(user) {
        fetchMethod(`${currentUrl}/api/users/${user.user_id}/badges`, handleBadgesResult, "GET", null, token);
    }
});

