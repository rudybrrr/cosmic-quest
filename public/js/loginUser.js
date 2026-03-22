// loginUser.js
document.addEventListener("DOMContentLoaded", function () {
    const loginForm = document.getElementById("loginForm");
    const messageArea = document.getElementById("messageArea");

    if (!loginForm) return;

    function handleLoginResult(responseStatus, responseData) {
        if (responseStatus === 200) {
            // Success
            if (responseData.token) {
                localStorage.setItem("token", responseData.token);
                // Redirect to dashboard as requested
                window.location.href = "dashboard.html"; 
            } else {
                if (messageArea) {
                    messageArea.innerHTML = '<div class="alert alert-warning">Login successful but no token received.</div>';
                }
            }
        } else {
            // Error
            if (messageArea) {
                const errorMsg = responseData.message || "Login failed";
                messageArea.innerHTML = `<div class="alert alert-danger">${errorMsg}</div>`;
            }
            const passwordField = document.getElementById("password");
            if (passwordField) passwordField.value = ""; // Clear password on failure
        }
    }

    loginForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const identifier = document.getElementById("identifier").value;
        const password = document.getElementById("password").value;

        const data = {
            identifier: identifier,
            password: password
        };

        fetchMethod(currentUrl + "/api/auth/login", handleLoginResult, "POST", data);
    });
});

