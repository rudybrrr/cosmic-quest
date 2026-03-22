document.addEventListener("DOMContentLoaded", function () {
    const leaderboardTableBody = document.querySelector("#leaderboardTable tbody");

    const token = localStorage.getItem("token");
    let currentUserId = null;

    // 1. Check Auth (EP31) - ensures valid token/user
    function handleLeaderboardResult(status, data) {
        if (status === 200) {
            renderLeaderboard(data.leaderboard);
        } else {
            leaderboardTableBody.innerHTML = `<tr><td colspan="3" class="text-center text-danger">Error loading rankings: ${data.message || "Unknown error"}</td></tr>`;
        }
    }

    const fetchLeaderboard = () => {
        fetchMethod(currentUrl + "/api/users/leaderboard", handleLeaderboardResult);
    };

    function handleMeResult(status, data) {
        if (status === 200) {
            currentUserId = data.user.user_id;
        }
        fetchLeaderboard();
    }

    if (token) {
        fetchMethod(currentUrl + "/api/auth/me", handleMeResult, "GET", null, token);
    } else {
        fetchLeaderboard();
    }

    // 2. Render Function
    function renderLeaderboard(leaderboard) {
        leaderboardTableBody.innerHTML = "";

        if (leaderboard.length === 0) {
            leaderboardTableBody.innerHTML = '<tr><td colspan="3" class="text-center text-muted">No explorers have risen to the ranks yet.</td></tr>';
            return;
        }

        leaderboard.forEach((player) => {
            // loose equality to match string vs number ID
            const isMe = (currentUserId && player.user_id == currentUserId); 
            const rowClass = isMe ? "table-active border-primary" : "";
            const badge = isMe ? ' <span class="badge bg-primary ms-1">(You)</span>' : "";

            const row = document.createElement("tr");
            if (isMe) row.className = rowClass;
            
            row.innerHTML = `
                <td>${player.rank}</td>
                <td>
                    <a href="player.html?user_id=${player.user_id}" class="text-decoration-none ${isMe ? 'fw-bold' : ''}">
                        ${player.username}
                    </a>
                    ${badge}
                </td>
                <td>${player.points}</td>
            `;
            leaderboardTableBody.appendChild(row);
        });
    }
});

