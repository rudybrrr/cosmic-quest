document.addEventListener("DOMContentLoaded", function () {
    const playersTableBody = document.getElementById("playersTableBody");
    const playerSearch = document.getElementById("playerSearch");

    function handlePlayersResult(status, data) {
        if (status === 200) {
            playersTableBody.innerHTML = "";
            const players = data;

            if (players.length === 0) {
                playersTableBody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No players found.</td></tr>';
                return;
            }

            // Sort players by points for a "Rank" simulation if not provided by backend
            const sortedPlayers = players.sort((a, b) => b.points - a.points);

            sortedPlayers.forEach((player, index) => {
                const row = document.createElement("tr");
                row.className = "player-item";
                row.setAttribute("data-username", player.username.toLowerCase());
                const joinedDate = new Date(player.created_at).toLocaleDateString();
                row.innerHTML = `
                    <td>${index + 1}</td>
                    <td>${player.username}</td>
                    <td>${player.points}</td>
                    <td>${joinedDate}</td>
                    <td>
                        <a href="player.html?user_id=${player.user_id}" class="btn btn-sm btn-outline-primary">
                            View Profile
                        </a>
                    </td>
                `;
                playersTableBody.appendChild(row);
            });
        } else {
            playersTableBody.innerHTML = `<tr><td colspan="4" class="text-center text-danger">Error loading players: ${data.message || "Unknown error"}</td></tr>`;
        }
    }

    fetchMethod(currentUrl + "/api/users", handlePlayersResult);

    // Filter Logic
    if (playerSearch) {
        playerSearch.addEventListener("input", function (e) {
            const term = e.target.value.toLowerCase();
            const items = document.querySelectorAll(".player-item");

            items.forEach(item => {
                const username = item.getAttribute("data-username");
                if (username.includes(term)) {
                    item.style.display = "";
                } else {
                    item.style.display = "none";
                }
            });
        });
    }
});

