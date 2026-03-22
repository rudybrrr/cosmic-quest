document.addEventListener("DOMContentLoaded", function () {
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "login.html";
        return;
    }

    const settingUsername = document.getElementById("settingUsername");
    const settingEmail = document.getElementById("settingEmail");
    const updateProfileForm = document.getElementById("updateProfileForm");
    const messageArea = document.getElementById("messageArea");
    
    // Delete Account Elements
    const confirmDeleteAccountBtn = document.getElementById("confirmDeleteAccountBtn");
    // We need the modal instance to hide it if needed
    // const deleteAccountModal = new bootstrap.Modal(document.getElementById("deleteAccountModal")); 
    // Actually, button data-bs-dismiss handles close usually, but for API call we might want manual control?
    // The HTML has data-bs-dismiss on cancel, but confirm button doesn't close it automatically unless we do it.

    let currentUserId = null;

    // 1. Fetch Current User (EP31)
    function handleMeResult(status, data) {
        if (status === 200) {
            currentUserId = data.user.user_id;
            // Populate Form
            if (settingUsername) settingUsername.value = data.user.username;
            if (settingEmail) settingEmail.value = data.user.email;
        } else {
            // Token invalid or other error
            localStorage.removeItem("token");
            window.location.href = "login.html";
        }
    }
    fetchMethod(currentUrl + "/api/auth/me", handleMeResult, "GET", null, token);

    // 2. Update Profile Handler (EP4)
    function handleUpdateProfileResult(status, data) {
        if (status === 200) {
            alert("Profile updated successfully!");
            window.location.reload();
        } else if (status === 409) {
            showMessage("danger", "Username already taken.");
        } else {
            showMessage("danger", "Error updating profile: " + (data.message || status));
        }
    }

    if (updateProfileForm) {
        updateProfileForm.addEventListener("submit", function (e) {
            e.preventDefault();
            
            const newUsername = settingUsername.value.trim();
            if (!newUsername) return; 

            const body = { username: newUsername };
            fetchMethod(currentUrl + `/api/users/${currentUserId}`, handleUpdateProfileResult, "PUT", body, token);
        });
    }

    // 3. Delete Account Handler (EP28)
    function handleDeleteAccountResult(status, data) {
        if (status === 204 || status === 200) {
            localStorage.removeItem("token");
            alert("Your account has been deleted. Goodbye, explorer.");
            window.location.href = "index.html";
        } else {
            alert("Error deleting account: " + (data.message || status));
        }
    }

    if (confirmDeleteAccountBtn) {
        confirmDeleteAccountBtn.addEventListener("click", function () {
            fetchMethod(currentUrl + `/api/users/${currentUserId}`, handleDeleteAccountResult, "DELETE", null, token);
        });
    }

    function showMessage(type, text) {
        if (messageArea) {
            messageArea.innerHTML = `
                <div class="alert alert-${type} alert-dismissible fade show" role="alert">
                    ${text}
                    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                </div>
            `;
        }
    }
});

