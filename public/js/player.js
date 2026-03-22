document.addEventListener("DOMContentLoaded", function () {
    const profileUsername = document.getElementById("profileUsername");
    const profileEmail = document.getElementById("profileEmail");
    const badgesContainer = document.getElementById("badgesContainer");
    const statsPoints = document.getElementById("statsPoints");

    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get("user_id");

    if (!userId) {
        profileUsername.textContent = "Error";
        profileEmail.textContent = "No User ID provided.";
        return;
    }

    // 1. Fetch User Info (EP3)
    function handleMeCheckResult(authStatus, authData, currentUserIdParam) {
        if (authStatus === 200 && authData.user.user_id == currentUserIdParam) {
            const badge = document.createElement("span");
            badge.className = "badge bg-primary fs-6 ms-2 align-middle";
            badge.textContent = "(You)";
            profileUsername.appendChild(badge);
        }
    }

    function handleUserInfoResult(status, data) {
        if (status === 200) {
            profileUsername.textContent = data.username;
            profileEmail.textContent = data.email;
            
            const token = localStorage.getItem("token");
            if (token) {
                const callback = (authStatus, authData) => handleMeCheckResult(authStatus, authData, data.user_id);
                fetchMethod(currentUrl + "/api/auth/me", callback, "GET", null, token);
            }

            fetchTotalPoints(data.user_id);
        } else {
            const root = document.getElementById("contentRoot");
            if (root) {
                root.innerHTML = `
                    <div class="alert alert-danger text-center mt-5" role="alert">
                        <h4 class="alert-heading">Explorer Not Found</h4>
                        <p>The text you are looking for does not exist or has been removed.</p>
                        <hr>
                        <p class="mb-0"><a href="players.html" class="alert-link">Return to Directory</a></p>
                    </div>
                `;
            }
            const header = document.querySelector(".card.mb-4.text-center");
            if (header) header.style.display = "none";
        }
    }

    function getUserInfo() {
        fetchMethod(`${currentUrl}/api/users/${userId}`, handleUserInfoResult);
    }

    function handleTotalPointsResult(status, data) {
        if (status === 200) {
            statsPoints.textContent = data.total_points;
        }
    }

    function fetchTotalPoints(id) {
        fetchMethod(`${currentUrl}/api/users/${id}/total-points`, handleTotalPointsResult);
    }

    // 2. Fetch Badges (EP27)
    function handleUserBadgesResult(status, data) {
        if (status === 200) {
            badgesContainer.innerHTML = "";
            if (data.length === 0) {
                badgesContainer.innerHTML = '<p class="text-muted">No badges earned yet.</p>';
                return;
            }
            data.forEach(badge => {
                const badgeElem = document.createElement("span");
                badgeElem.className = "badge bg-info text-dark me-2 mb-2 p-2";
                badgeElem.textContent = badge.name;
                badgeElem.title = badge.description;
                badgesContainer.appendChild(badgeElem);
            });
        } else {
            badgesContainer.innerHTML = '<p class="text-danger">Error loading badges.</p>';
        }
    }

    function getUserBadges() {
        fetchMethod(`${currentUrl}/api/users/${userId}/badges`, handleUserBadgesResult);
    }

    // Initial load
    getUserInfo();
    getUserBadges();
});

