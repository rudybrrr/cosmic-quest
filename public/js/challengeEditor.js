document.addEventListener("DOMContentLoaded", function () {
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "login.html";
        return;
    }

    // UI Elements
    const challengesList = document.getElementById("myChallengesList");
    const challengeSearch = document.getElementById("challengeSearch");
    const createNewBtn = document.getElementById("createNewBtn");
    
    // Form Elements
    const editorTitle = document.getElementById("pageTitle"); 
    const modeBadge = document.getElementById("editorModeBadge");
    
    const challengeForm = document.getElementById("challengeForm");
    const challengeIdField = document.getElementById("selectedChallengeId");
    
    const descriptionField = document.getElementById("challengeDescription");
    const pointsField = document.getElementById("challengePoints");
    const planetSelect = document.getElementById("planetSelect");
    
    const savePlanetAssignmentBtn = document.getElementById("savePlanetAssignmentBtn");

    // Delete Elements
    const deleteBtn = document.getElementById("deleteChallengeBtn");
    const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
    const deleteModalEl = document.getElementById("deleteConfirmModal");
    const deleteModal = new bootstrap.Modal(deleteModalEl);

    let currentUserId = null;
    let myChallenges = [];
    let allPlanets = [];

    // 1. Auth & Init
    function handleMeResult(status, data) {
        if (status === 200) {
            currentUserId = data.user.user_id;
            loadPlanets();
            loadMyChallenges();
        } else {
            localStorage.removeItem("token");
            window.location.href = "login.html";
        }
    }
    fetchMethod(currentUrl + "/api/auth/me", handleMeResult, "GET", null, token);

    // 2. Load Planets (EP11)
    function handlePlanetsResult(status, data) {
        if (status === 200) {
            allPlanets = data;
            populatePlanetDropdown();
        } else {
            console.error("Error loading planets:", data);
        }
    }

    function loadPlanets() {
        fetchMethod(currentUrl + "/api/planets", handlePlanetsResult, "GET", null, token);
    }

    function populatePlanetDropdown() {
        if (!planetSelect) return;
        planetSelect.innerHTML = '<option value="">-- Select a Planet (Optional) --</option>';
        allPlanets.forEach(planet => {
            const option = document.createElement("option");
            option.value = planet.planet_id;
            option.textContent = planet.name; 
            planetSelect.appendChild(option);
        });
    }

    // 3. Load Challenges (EP6 + Filter)
    function handleMyChallengesResult(status, data) {
        if (status === 200) {
            // Filter client-side
            myChallenges = data.filter(c => c.creator_id == currentUserId);
            renderChallengeList();
            
            // Check Deep Link
            const urlParams = new URLSearchParams(window.location.search);
            const linkedId = urlParams.get("challenge_id");
            if (linkedId) {
                const target = myChallenges.find(c => c.challenge_id == linkedId);
                if (target) {
                    selectChallenge(target);
                }
            }
        } else {
            if (challengesList) challengesList.innerHTML = `<div class="list-group-item text-danger">Error loading challenges.</div>`;
        }
    }

    function loadMyChallenges() {
        fetchMethod(currentUrl + "/api/challenges", handleMyChallengesResult, "GET", null, token);
    }

    function renderChallengeList() {
        const listContainer = document.getElementById("myChallengeList");
        if (!listContainer) return;
        listContainer.innerHTML = "";
        const term = document.getElementById("myChallengeSearch") ? document.getElementById("myChallengeSearch").value.toLowerCase() : "";
        
        // Filter by creator AND search term
        const filtered = myChallenges.filter(c => 
            (c.creator_id == currentUserId) && 
            (c.description.toLowerCase().includes(term))
        );

        if (filtered.length === 0) {
            listContainer.innerHTML = `<div class="list-group-item text-muted">No challenges found.</div>`;
            return;
        }

        filtered.forEach(c => {
            const btn = document.createElement("button");
            btn.className = "list-group-item list-group-item-action";
            btn.innerHTML = `
                <div class="d-flex w-100 justify-content-between">
                    <h6 class="mb-0 text-truncate" style="max-width: 150px;">Challenge #${c.challenge_id}</h6>
                    <small>${c.points} pts</small>
                </div>
                <small class="text-muted text-truncate d-block" style="max-width: 200px;">${c.description}</small>
            `;
            btn.addEventListener("click", () => selectChallenge(c));
            listContainer.appendChild(btn);
        });
    }

    // Filter Listener
    const searchInput = document.getElementById("myChallengeSearch");
    if (searchInput) {
        searchInput.addEventListener("input", renderChallengeList);
    }

    // 4. Form Handling
    const newBtn = document.getElementById("newChallengeBtn");
    if (newBtn) {
        newBtn.addEventListener("click", resetForm);
    }

    function resetForm() {
        if (modeBadge) modeBadge.textContent = "Create Mode";
        if (challengeForm) challengeForm.reset();
        if (challengeIdField) challengeIdField.value = "";
        if (deleteBtn) deleteBtn.classList.add("d-none"); // Hide delete for new
        
        // Clear query param
        const url = new URL(window.location);
        url.searchParams.delete("challenge_id");
        window.history.pushState({}, "", url);
    }

    function selectChallenge(challenge) {
        if (modeBadge) modeBadge.textContent = "Edit Mode";
        if (challengeIdField) challengeIdField.value = challenge.challenge_id;
        if (descriptionField) descriptionField.value = challenge.description;
        if (pointsField) pointsField.value = challenge.points;
        if (pointsField) pointsField.value = challenge.points;
        if (planetSelect) planetSelect.value = challenge.planet_id || ""; 

        if (deleteBtn) deleteBtn.classList.remove("d-none");
    }

    function handleUpdateChallengeResult(status, data) {
        if (status === 200) {
            alert("Challenge updated!");
            window.location.reload(); 
        } else {
            alert("Error updating: " + (data.message || status));
        }
    }

    function handleCreateChallengeResult(status, data) {
        if (status === 201) {
            const newId = data.challenge_id; 
            
            // Handle Planet Link immediately for Create workflow
            const planetId = planetSelect.value;
            if (planetId) {
                linkPlanet(newId, planetId, true);
            } else {
                alert("Challenge created!");
                window.location.reload();
            }
        } else {
            alert("Error creating: " + (data.message || status));
        }
    }

    if (challengeForm) {
        challengeForm.addEventListener("submit", function (e) {
            e.preventDefault();
            const id = challengeIdField.value;
            const description = descriptionField.value;
            const points = pointsField.value;
            const body = { description: description, points: points }; 

            // Client-Side Validation
            if (description.length <= 3) {
                alert("Description must be at least 4 characters long.");
                return;
            }
            if (points < 5 || points > 30) {
                alert("Points must be between 5 and 30.");
                return;
            } 

            if (id) {
                // UPDATE (EP8)
                fetchMethod(currentUrl + `/api/challenges/${id}`, handleUpdateChallengeResult, "PUT", body, token);
            } else {
                // CREATE (EP5)
                fetchMethod(currentUrl + "/api/challenges", handleCreateChallengeResult, "POST", body, token);
            }
        });
    }

    // Manual Planet Link Button
    if (savePlanetAssignmentBtn) {
        savePlanetAssignmentBtn.addEventListener("click", function() {
            const id = challengeIdField.value;
            const planetId = planetSelect.value;
            if (!id) return alert("Select or create a challenge first.");
            if (!planetId) return alert("Select a planet to assign.");
            
            linkPlanet(id, planetId, false);
        });
    }

    function handleLinkPlanetResult(status, data, isCreateFlow) {
        if (status === 200 || status === 201) {
            alert(isCreateFlow ? "Challenge created and linked!" : "Planet assigned successfully!");
            window.location.reload();
        } else { // 409 etc
            alert("Assignment failed: " + (data.message || status));
            if (isCreateFlow) {
                 window.location.reload(); // Still reload to show the created challenge even if link failed
            }
        }
    }

    function linkPlanet(challengeId, planetId, isCreateFlow) {
        const callback = (status, data) => handleLinkPlanetResult(status, data, isCreateFlow);
        fetchMethod(currentUrl + `/api/challenges/${challengeId}/planets/${planetId}`, callback, "POST", null, token);
    }

    // 5. Delete (EP7)
    if (deleteBtn) {
        deleteBtn.addEventListener("click", function () {
            deleteModal.show();
        });
    }

    function handleDeleteChallengeResult(status, data) {
        if (status === 204) {
            alert("Challenge deleted.");
            window.location.reload();
        } else {
            alert("Error deleting: " + (data.message || status));
        }
    }

    if (confirmDeleteBtn) {
        confirmDeleteBtn.addEventListener("click", function () {
            const id = challengeIdField.value;
            if (!id) return;
            fetchMethod(currentUrl + `/api/challenges/${id}`, handleDeleteChallengeResult, "DELETE", null, token);
        });
    }
});

