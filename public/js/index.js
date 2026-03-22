// index.js - Public Landing Page Logic

document.addEventListener("DOMContentLoaded", function () {
    const token = localStorage.getItem("token");
    const featuredChallengesList = document.getElementById("featuredChallengesList");
    const leaderboardPreviewList = document.getElementById("leaderboardPreviewList");
    // 1. Guest Buttons Visibility Check
    const guestBtns = document.getElementById("guestAuthBtns");
    if (token && guestBtns) {
        guestBtns.classList.add("d-none");
    }

    // 2. Fetch Featured Challenges (EP6)
    function handleChallengesResult(status, data) {
        if (status === 200 && featuredChallengesList) {
            featuredChallengesList.innerHTML = "";
            const top3 = data.slice(0, 3);
            if (top3.length === 0) {
                featuredChallengesList.innerHTML = '<li class="list-group-item text-muted">No challenges available.</li>';
                return;
            }
            top3.forEach((c) => {
                const li = document.createElement("li");
                li.className = "list-group-item list-group-item-action d-flex justify-content-between align-items-center";
                li.innerHTML = `
                    <div>
                        <strong>${c.description}</strong>
                        <br><small class="text-muted">${c.points} pts</small>
                    </div>
                    <span class="badge bg-primary rounded-pill">View</span>
                `;
                li.style.cursor = "pointer";
                li.onclick = () => window.location.href = `challenge-details.html?challenge_id=${c.challenge_id}`;
                featuredChallengesList.appendChild(li);
            });
        }
    }
    fetchMethod(currentUrl + "/api/challenges", handleChallengesResult);

    // 3. Fetch Leaderboard Preview (EP23)
    function handleLeaderboardResult(status, data) {
        if (status === 200 && leaderboardPreviewList) {
            leaderboardPreviewList.innerHTML = "";
            const top3 = data.leaderboard.slice(0, 3);
            if (top3.length === 0) {
                leaderboardPreviewList.innerHTML = '<li class="list-group-item text-muted">No players yet.</li>';
                return;
            }
            top3.forEach((user, index) => {
                const li = document.createElement("li");
                li.className = "list-group-item d-flex justify-content-between align-items-center";
                li.innerHTML = `
                    <span>
                        <strong>#${index + 1}</strong> 
                        <a href="player.html?user_id=${user.user_id}" class="text-decoration-none ms-2">${user.username}</a>
                    </span>
                    <span class="badge bg-warning text-dark rounded-pill">${user.points} pts</span>
                `;
                leaderboardPreviewList.appendChild(li);
            });
        }
    }
    fetchMethod(currentUrl + "/api/users/leaderboard", handleLeaderboardResult);
});

