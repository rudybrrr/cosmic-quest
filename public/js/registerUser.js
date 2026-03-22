// registerUser.js
document.addEventListener("DOMContentLoaded", function () {
    const registerForm = document.getElementById("registerForm");
    const messageArea = document.getElementById("messageArea");

    if (!registerForm) return;

    function handleRegisterResult(responseStatus, responseData) {
        if (responseStatus === 200 || responseStatus === 201) {
            // Success
            if (responseData.token) {
                // Auto-login
                localStorage.setItem("token", responseData.token);
                // Redirect to dashboard as requested
                window.location.href = "dashboard.html";
            } else {
                // Fallback if no token returned (unlikely given routes)
                if (messageArea) {
                    messageArea.innerHTML = `
                        <div class="alert alert-success">
                            Registration successful! <a href="login.html">Login here</a>.
                        </div>
                    `;
                }
                registerForm.reset();
            }
        } else {
            // Error
            if (messageArea) {
                const errorMsg = responseData.message || "Registration failed";
                messageArea.innerHTML = `<div class="alert alert-danger">${errorMsg}</div>`;
            }
        }
    }

    registerForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const username = document.getElementById("username").value;
        const email = document.getElementById("email").value;
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        // Client-side validation
        if (password !== confirmPassword) {
            if (messageArea) {
                messageArea.innerHTML = '<div class="alert alert-warning">Passwords do not match!</div>';
            }
            return;
        }

        const data = {
            username: username,
            email: email,
            password: password
        };

        fetchMethod(currentUrl + "/api/auth/register", handleRegisterResult, "POST", data);
    });
});

