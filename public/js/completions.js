document.addEventListener("DOMContentLoaded", function () {
    const completionsTableBody = document.getElementById("completionsTableBody");

    const messageArea = document.getElementById("messageArea");

    // Modals
    const editCompletionModal = new bootstrap.Modal(document.getElementById("editCompletionModal"));
    const deleteConfirmModal = new bootstrap.Modal(document.getElementById("deleteConfirmModal"));

    // Form Inputs
    const editCompletionId = document.getElementById("editCompletionId");
    const editNotes = document.getElementById("editNotes");
    const saveCompletionBtn = document.getElementById("saveCompletionBtn");

    const deleteCompletionId = document.getElementById("deleteCompletionId");
    const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

    const token = localStorage.getItem("token");
    let currentUserId = null;

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    // Decode token to get current user ID (Standard Pattern)
    // 1. Get Current User (EP31)
    function handleMeResult(status, data) {
        if (status === 200) {
            currentUserId = data.user.user_id;
            loadCompletions();
        } else {
            window.location.href = "login.html";
        }
    }

    fetchMethod(currentUrl + "/api/auth/me", handleMeResult, "GET", null, token);

    // 2. Load Completions (EP18)
    function handleLoadCompletionsResult(status, data) {
        if (status === 200) {
            renderTable(data);
        } else {
            completionsTableBody.innerHTML = `<tr><td colspan="4" class="text-center text-danger">Error loading completions: ${data.message}</td></tr>`;
        }
    }

    function loadCompletions() {
        // No filter support needed as per request
        let url = `${currentUrl}/api/completions?user_id=${currentUserId}`;
        fetchMethod(url, handleLoadCompletionsResult, "GET", null, token);
    }

    function renderTable(completions) {
        completionsTableBody.innerHTML = "";
        
        if (completions.length === 0) {
            completionsTableBody.innerHTML = `<tr><td colspan="4" class="text-center text-muted">No completions found.</td></tr>`;
            return;
        }

        completions.forEach(completion => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td>${actionDateFormatter(completion.completed_at)}</td>
                <td>${completion.challenge_title || "Unknown Challenge"}</td>
                <td>${completion.notes || "-"}</td>
                <td>
                    <button class="btn btn-sm btn-outline-secondary me-1 btn-edit" data-id="${completion.completion_id}">
                        <i class="bi bi-pencil"></i> Edit
                    </button>
                    <button class="btn btn-sm btn-outline-danger btn-delete" data-id="${completion.completion_id}">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            `;
            completionsTableBody.appendChild(row);
        });

        // Attach event listeners to new buttons
        document.querySelectorAll(".btn-edit").forEach(btn => {
            btn.addEventListener("click", function() {
                openEditModal(this.getAttribute("data-id"));
            });
        });

        document.querySelectorAll(".btn-delete").forEach(btn => {
            btn.addEventListener("click", function() {
                openDeleteModal(this.getAttribute("data-id"));
            });
        });
    }

    // 3. Edit Flow (EP20 PUT)
    function handleOpenEditModalResult(status, data) {
        if (status === 200) {
            editCompletionId.value = data.completion_id;
            editNotes.value = data.notes || "";
            editCompletionModal.show();
        } else {
            alert("Error fetching details: " + data.message);
        }
    }

    function openEditModal(id) {
        fetchMethod(`${currentUrl}/api/completions/${id}`, handleOpenEditModalResult, "GET", null, token);
    }

    function handleUpdateCompletionResult(status, data) {
        if (status === 200) {
            editCompletionModal.hide();
            loadCompletions();
            showMessage("success", "Completion updated successfully.");
        } else {
            alert("Error updating: " + data.message);
        }
    }

    saveCompletionBtn.addEventListener("click", function() {
        const id = editCompletionId.value;
        const newNotes = editNotes.value;
        fetchMethod(`${currentUrl}/api/completions/${id}`, handleUpdateCompletionResult, "PUT", { details: newNotes }, token);
    });

    // 4. Delete Flow (EP21 DELETE)
    function openDeleteModal(id) {
        deleteCompletionId.value = id;
        deleteConfirmModal.show();
    }

    function handleDeleteCompletionResult(status, data) {
        if (status === 204 || status === 200) {
            deleteConfirmModal.hide();
            loadCompletions();
            showMessage("success", "Completion deleted successfully.");
        } else {
            alert("Error deleting: " + data.message);
        }
    }

    confirmDeleteBtn.addEventListener("click", function() {
        const id = deleteCompletionId.value;
        fetchMethod(`${currentUrl}/api/completions/${id}`, handleDeleteCompletionResult, "DELETE", null, token);
    });

    function showMessage(type, text) {
        messageArea.innerHTML = `
            <div class="alert alert-${type} alert-dismissible fade show" role="alert">
                ${text}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            </div>
        `;
    }

    // Standard Date Formatter
    function actionDateFormatter(dateString) {
        if (!dateString) return "";
        const date = new Date(dateString);
        return date.toLocaleDateString() + " " + date.toLocaleTimeString();
    }
});

