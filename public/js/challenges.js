document.addEventListener("DOMContentLoaded", function () {
    const challengeList = document.getElementById("challengeList");
    const challengeSearch = document.getElementById("challengeSearch");
    const manageChallengesBtn = document.getElementById("manageChallengesBtn");
    const token = localStorage.getItem("token");

    let currentUserId = null;
    let completedChallengeIds = [];

    // 1. Initial Auth & Completions Fetch
    function handleMeResult(status, data) {
        if (status === 200) {
            currentUserId = data.user.user_id;
            fetchCompletions();
        } else {
            fetchAllChallenges(); // Fallback to public view
        }
    }

    if (token) {
        if (manageChallengesBtn) manageChallengesBtn.classList.remove("d-none");
        fetchMethod(currentUrl + "/api/auth/me", handleMeResult, "GET", null, token);
    } else {
        fetchAllChallenges();
    }

    function handleCompletionsResult(status, data) {
        if (status === 200) {
            completedChallengeIds = data.map(c => c.challenge_id);
        }
        fetchAllChallenges();
    }

    function fetchCompletions() {
        fetchMethod(currentUrl + `/api/completions?user_id=${currentUserId}`, handleCompletionsResult);
    }

    // 2. Fetch & Render Challenges
    function handleChallengesResult(status, data) {
        if (status === 200) {
            challengeList.innerHTML = "";
            const challenges = data;
            
            if (challenges.length === 0) {
                 challengeList.innerHTML = '<p class="text-muted">No challenges found.</p>';
                 return;
            }

            challenges.forEach((challenge) => {
                const isCompleted = completedChallengeIds.includes(challenge.challenge_id);
                
                // Reward Logic for UI
                const stardustReward = 1; 
                const oreReward = challenge.points >= 20 ? 1 : 0;

                let rewardsHtml = `<span class="badge bg-secondary me-1">${challenge.points} pts</span>`;
                rewardsHtml += `<span class="badge bg-warning text-dark me-1" title="Stardust"><i class="bi bi-stars"></i> +${stardustReward}</span>`;
                if (oreReward > 0) {
                    rewardsHtml += `<span class="badge bg-dark border border-warning text-warning me-1" title="Ore"><i class="bi bi-hexagon-fill"></i> +${oreReward}</span>`;
                }

                const statusHtml = isCompleted 
                    ? '<span class="badge bg-success">Completed</span>' 
                    : `<div class="d-flex align-items-center">${rewardsHtml}</div>`;

                const displayItem = document.createElement("div");
                displayItem.className = "card mb-3 challenge-item";
                displayItem.setAttribute("data-name", challenge.description.toLowerCase());
                displayItem.innerHTML = `
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start">
                            <h5 class="card-title">Challenge #${challenge.challenge_id}</h5>
                            ${statusHtml}
                        </div>
                        <p class="card-text">${challenge.description}</p>
                        <a href="challenge-details.html?challenge_id=${challenge.challenge_id}" class="btn btn-primary btn-sm">View Details</a>
                    </div>
                `;
                challengeList.appendChild(displayItem);
            });
        } else {
            challengeList.innerHTML = `<p class="text-danger">Error loading challenges: ${data.message || "Unknown error"}</p>`;
        }
    }

    function fetchAllChallenges() {
        fetchMethod(currentUrl + "/api/challenges", handleChallengesResult);
    }

    // 3. Filter Logic
    if (challengeSearch) {
        challengeSearch.addEventListener("keyup", function(e) {
            const term = e.target.value.toLowerCase();
            const items = document.querySelectorAll(".challenge-item");
            
            items.forEach(item => {
                const name = item.getAttribute("data-name");
                if (name.includes(term)) {
                    item.classList.remove("d-none");
                } else {
                    item.classList.add("d-none");
                }
            });
        });
    }
});

