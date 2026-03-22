// authCheck.js - Enforce session on Protected Pages
(function() {
    const token = localStorage.getItem("token");
    if (!token) {
        // Not logged in -> Redirect to login
        // Use replace to avoid history loops
        window.location.replace("login.html");
    }
})();

