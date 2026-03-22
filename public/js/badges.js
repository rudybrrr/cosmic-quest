document.addEventListener("DOMContentLoaded", function () {
    const token = localStorage.getItem("token");
    // Removed strict token check to allow guest access



    const allBadgesContainer = document.getElementById("allBadgesList");
    const myBadgesContainer = document.getElementById("myBadgesList");
    let currentUserId = null;
    let allBadges = [];
    let myBadges = [];

    // 1. Get Current User (EP31) - OPTIONAL
    function handleMeResult(status, data) {
        if (status === 200) {
            currentUserId = data.user.user_id;
            fetchAllBadges();
        } else {
            console.error("Auth failed", data);
            // Guest mode: just fetch all badges, no user ID
            currentUserId = null;
            fetchAllBadges();
        }
    }

    if (token) {
        fetchMethod(currentUrl + "/api/auth/me", handleMeResult, "GET", null, token);
    } else {
        // Guest mode
        currentUserId = null;
        fetchAllBadges();
    }

    // 2. Fetch All Badges (EP26)
    function handleAllBadgesResult(status, data) {
        if (status === 200) {
            allBadges = data;
            if (currentUserId) {
                fetchMyBadges(); // Only fetch my badges if logged in
            } else {
                myBadges = []; // No badges for guest
                renderBadges();
            }
        } else {
            allBadgesContainer.innerHTML = `<div class="col text-danger">Error loading badges: ${data.message}</div>`;
        }
    }

    function fetchAllBadges() {
        // Works without token too
        fetchMethod(currentUrl + "/api/badges", handleAllBadgesResult, "GET", null, token);
    }

    // 3. Fetch My Badges (EP27)
    function handleMyBadgesResult(status, data) {
        if (status === 200) {
            myBadges = data;
        } else if (status === 404) {
            myBadges = [];
        } else {
            console.error("Error fetching user badges:", data);
        }
        renderBadges();
    }

    function fetchMyBadges() {
        fetchMethod(`${currentUrl}/api/users/${currentUserId}/badges`, handleMyBadgesResult, "GET", null, token);
    }

    function renderBadges() {
        allBadgesContainer.innerHTML = "";
        myBadgesContainer.innerHTML = "";

        // Set of earned badge IDs for quick lookup
        const earnedBadgeIds = new Set(myBadges.map(b => b.badge_id));

        // Render "All Badges" Tab
        if (allBadges.length === 0) {
            allBadgesContainer.innerHTML = `<div class="col text-muted">No badges found in the system.</div>`;
        } else {
            allBadges.forEach(badge => {
                const isEarned = earnedBadgeIds.has(badge.badge_id);
                const card = createBadgeCard(badge, isEarned);
                allBadgesContainer.appendChild(card);
            });
        }

        // Render "My Collection" Tab
        if (!currentUserId) {
            myBadgesContainer.innerHTML = `<div class="col text-center text-muted py-5">
                <i class="bi bi-lock display-4 text-secondary opacity-50"></i>
                <p class="mt-3">Log in to track your badge collection!</p>
                <a href="login.html" class="btn btn-primary btn-sm mt-2">Login Now</a>
            </div>`;
        } else if (myBadges.length === 0) {
            myBadgesContainer.innerHTML = `<div class="col text-center text-muted py-5">
                <i class="bi bi-award display-1 text-secondary opacity-25"></i>
                <p class="mt-3">You haven't earned any badges yet. Complete challenges to earn them!</p>
            </div>`;
        } else {
            myBadges.forEach(badge => {
                // myBadges has extra field 'earned_at', passing true for isEarned
                const card = createBadgeCard(badge, true, true); 
                myBadgesContainer.appendChild(card);
            });
        }
    }



    function createBadgeCard(badge, isEarned, showDate = false) {
        const col = document.createElement("div");
        col.className = "col";

        // Visual styling: grayscaled and slightly transparent if not earned
        const filterStyle = isEarned ? "" : "filter: grayscale(100%); opacity: 0.7;";
        const borderClass = isEarned ? "border-primary" : "border-secondary";
        const bgClass = ""; // Removed bg-light to let default dark card style show
        const iconColor = isEarned ? "text-primary" : "text-secondary";
        
        // Use custom emoji mapping instead of generic bootstrap icon
        const iconDisplay = getBadgeIcon(badge.code); 

        let footerHtml = "";
        if (isEarned) {
             if (showDate && badge.earned_at) {
                const date = new Date(badge.earned_at).toLocaleDateString();
                footerHtml = `<div class="card-footer bg-transparent border-0 text-muted small">Earned: ${date}</div>`;
             } else {
                footerHtml = `<div class="card-footer bg-transparent border-0 text-success small fw-bold">Earned</div>`;
             }
        } else {
            footerHtml = `<div class="card-footer bg-transparent border-0 text-secondary small">Locked</div>`;
        }

        col.innerHTML = `
            <div class="card h-100 ${borderClass} ${bgClass}" style="${filterStyle}">
                <div class="card-body text-center">
                    <div class="display-4 mb-3 ${iconColor}">
                        ${iconDisplay}
                    </div>
                    <h5 class="card-title">${badge.name}</h5>
                    <p class="card-text small text-muted">${badge.description}</p>
                </div>
                ${footerHtml}
            </div>
        `;
        return col;
    }
});

