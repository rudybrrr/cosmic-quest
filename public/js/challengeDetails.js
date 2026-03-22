document.addEventListener("DOMContentLoaded", function () {
    const challengeTitle = document.getElementById("challengeTitle");
    const challengeSubtitle = document.getElementById("challengeSubtitle");
    const challengePointsBadge = document.getElementById("challengePointsBadge");
    const challengeDescription = document.getElementById("challengeDescription");
    const challengeCreatedBy = document.getElementById("challengeCreatedBy");
    const completeChallengeBtn = document.getElementById("completeChallengeBtn");
    const challengeCompletedArea = document.getElementById("challengeCompletedArea");
    const creatorControls = document.getElementById("creatorControls");
    const editChallengeLink = document.getElementById("editChallengeLink");
    const attemptsList = document.getElementById("attemptsList");
    const messageArea = document.getElementById("messageArea");

    const urlParams = new URLSearchParams(window.location.search);
    const challengeId = urlParams.get("challenge_id");
    const token = localStorage.getItem("token");

    if (!challengeId) {
        challengeTitle.textContent = "Error";
        challengeSubtitle.textContent = "No challenge ID provided.";
        return;
    }

    // Decode token to get current user ID (if logged in)
    let currentUserId = null;
    if (token) {
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            currentUserId = payload.userId;
        } catch (e) {
            console.error("Invalid token:", e);
        }
    }
    
    // User Cache for resolving IDs to Names
    const userMap = new Map();

    function handleCompletionsCheck(compStatus, compData) {
        if (compStatus === 200 && Array.isArray(compData)) {
            const isCompleted = compData.some(c => c.challenge_id == challengeId);
            if (isCompleted) {
                if (completeChallengeBtn) completeChallengeBtn.classList.add("d-none");
                if (challengeCompletedArea) challengeCompletedArea.classList.remove("d-none");
            } else {
                if (completeChallengeBtn) completeChallengeBtn.classList.remove("d-none");
            }
        }
        // Start main fetches
        getChallengeDetails(challengeId);
        getRecentAttempts(challengeId);
    }

    function handleUserNamesResult(status, data) {
        if (status === 200 && Array.isArray(data)) {
            data.forEach(user => userMap.set(user.user_id, user.username));
        }
        
        // If logged in, check if this challenge is already completed
        if (currentUserId) {
            fetchMethod(`${currentUrl}/api/completions?user_id=${currentUserId}`, handleCompletionsCheck);
        } else {
            // Not logged in
            getChallengeDetails(challengeId);
            getRecentAttempts(challengeId);
        }
    }

    function fetchUserNamesAndStart() {
        fetchMethod(`${currentUrl}/api/users`, handleUserNamesResult);
    }

    // 1. Fetch Challenge Details (EP17)
    function getChallengeDetails(id) {
        const callback = (status, data) => {
            if (status === 200) {
                const challenge = data;
                // Use description as title since name column doesn't exist
                challengeTitle.textContent = `Challenge #${challenge.challenge_id}`; 
                challengeSubtitle.textContent = "Details";
                
                // Rewards Display
                const stardustReward = 1;
                const oreReward = challenge.points >= 20 ? 1 : 0;
                
                let rewardsHtml = `<span class="badge bg-primary me-2">${challenge.points} pts</span>`;
                rewardsHtml += `<span class="badge bg-warning text-dark me-2"><i class="bi bi-stars"></i> +${stardustReward} Stardust</span>`;
                if (oreReward > 0) {
                    rewardsHtml += `<span class="badge bg-dark border border-warning text-warning me-2"><i class="bi bi-hexagon-fill"></i> +${oreReward} Ore</span>`;
                }
                
                challengePointsBadge.innerHTML = rewardsHtml; // Replaced textContent with innerHTML for badges
                challengeDescription.textContent = challenge.description;
                
                const creatorName = userMap.get(challenge.creator_id) || `User #${challenge.creator_id}`;
                challengeCreatedBy.innerHTML = `Created by <a href="player.html?user_id=${challenge.creator_id}">${creatorName}</a>`;
    
                // Creator Check
                if (currentUserId && currentUserId == challenge.creator_id) {
                    if (creatorControls) creatorControls.classList.remove("d-none");
                    if (editChallengeLink) editChallengeLink.href = `challenge-editor.html?challenge_id=${id}`;
                }
    
            } else {
                challengeTitle.textContent = "Error";
                challengeSubtitle.textContent = data.message || "Challenge not found.";
                challengeDescription.textContent = "Could not load challenge details.";
            }
        };
    
        fetchMethod(`${currentUrl}/api/challenges/${id}/details`, callback); 
    }

    // 2. Fetch Recent Attempts (EP10)
    function getRecentAttempts(id) {
        const callback = (status, data) => {
            if (status === 200 && Array.isArray(data)) {
                attemptsList.innerHTML = "";
                if (data.length === 0) {
                    attemptsList.innerHTML = '<li class="list-group-item text-muted">No attempts yet.</li>';
                    return;
                }
                // Show last 5
                data.slice(0, 5).forEach(attempt => {
                    const li = document.createElement("li");
                    li.className = "list-group-item";
                    
                    const explorerName = userMap.get(attempt.user_id) || `User #${attempt.user_id}`;
                    li.innerHTML = `
                        <div class="d-flex justify-content-between">
                            <span><a href="player.html?user_id=${attempt.user_id}">${explorerName}</a></span>
                            <small class="text-muted">${actionDateFormatter(attempt.completed_at)}</small>
                        </div>
                        <p class="mb-0 small text-muted">${attempt.details || ""}</p>
                    `;
                    attemptsList.appendChild(li);
                });
            } else {
                 attemptsList.innerHTML = '<li class="list-group-item text-muted">No attempts found.</li>';
            }
        };
    
        fetchMethod(`${currentUrl}/api/challenges/${id}`, callback);
    }

    // Initial Fetches
    fetchUserNamesAndStart();

    // 3. Handle Completion
    function completeChallenge(id, details) {
        const callback = (status, data) => {
            if (status === 201) {
                alert("Challenge Completed! Points & Resources awarded.");
                window.location.reload();
            } else if (status === 409) {
                alert("You have already completed this challenge!");
            } else {
                alert(`Error: ${data.message}`);
            }
        };

        fetchMethod(`${currentUrl}/api/challenges/${id}`, callback, "POST", { details: details }, token);
    }

    if (completeChallengeBtn) {
        completeChallengeBtn.addEventListener("click", () => {
             const details = prompt("Start/Complete this mission! Enter your completion notes:");
             if (details === null) return; // Cancelled
             if (details.trim() === "") {
                 alert("Details are required.");
                 return;
             }
             completeChallenge(challengeId, details);
        });
    }

    function actionDateFormatter(dateString) {
        if (!dateString) return "";
        const date = new Date(dateString);
        return date.toLocaleDateString() + " " + date.toLocaleTimeString();
    }

});

