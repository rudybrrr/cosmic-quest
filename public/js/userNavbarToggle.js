document.addEventListener("DOMContentLoaded", function () {
  const token = localStorage.getItem("token");

    const userDropdown = document.getElementById("userDropdown");
    const loginNavItem = document.getElementById("loginNavItem");
    const registerNavItem = document.getElementById("registerNavItem");
    
    const dashboardLink = document.getElementById("dashboardLink");
    const badgesLink = document.getElementById("badgesLink");

    const guestDescription = document.getElementById("guestDescription");
    
    // Resource Container (Create if doesn't exist)
    let resourceContainer = document.getElementById("navResourceContainer");
    if (!resourceContainer) {
        const navCollapse = document.getElementById("navbarNav");
        if (navCollapse) {
            // Insert before the MS-AUTO list (right aligned list)
            const msAutoList = navCollapse.querySelector(".navbar-nav.ms-auto");
            resourceContainer = document.createElement("div");
            resourceContainer.id = "navResourceContainer";
            resourceContainer.className = "d-none d-lg-flex align-items-center me-3 gap-2";
            navCollapse.insertBefore(resourceContainer, msAutoList);
        }
    }

    if (token) {
        // Logged IN
        if (userDropdown) userDropdown.classList.remove("d-none");
        if (loginNavItem) loginNavItem.classList.add("d-none");
        if (registerNavItem) registerNavItem.classList.add("d-none");
        
        if (dashboardLink) dashboardLink.classList.remove("d-none");
        if (badgesLink) badgesLink.classList.remove("d-none");

        if (guestDescription) guestDescription.classList.add("d-none");

        // Fetch & Show Resources
        if (resourceContainer) {
            resourceContainer.classList.remove("d-none");
            // reusing same fetch from other files or a simple one here
             fetch(`${location.protocol}//${location.host}/api/auth/me`, {
                headers: { "Authorization": `Bearer ${token}` }
            })
            .then(res => res.json())
            .then(data => {
                if (data.user) {
                     resourceContainer.innerHTML = `
                        <span class="resource-pill" title="Points">
                            <i class="bi bi-lightning-charge-fill text-neon"></i> ${data.user.points} pts
                        </span>
                        <span class="resource-pill" title="Stardust">
                            <i class="bi bi-stars text-stardust"></i> ${data.user.stardust}
                        </span>
                        <span class="resource-pill" title="Ores">
                            <i class="bi bi-hexagon-fill text-ore"></i> ${data.user.ore}
                        </span>
                    `;
                }
            })
            .catch(err => console.error("Resource fetch error:", err));
        }

        if (logoutButton) {
            logoutButton.addEventListener("click", function (e) {
                e.preventDefault();
                localStorage.removeItem("token");
                window.location.href = "index.html";
            });
        }
    } else {
        // Logged OUT
        if (userDropdown) userDropdown.classList.add("d-none");
        if (loginNavItem) loginNavItem.classList.remove("d-none");
        if (registerNavItem) registerNavItem.classList.remove("d-none");

        if (dashboardLink) dashboardLink.classList.add("d-none");
        if (badgesLink) badgesLink.classList.remove("d-none");

        if (guestDescription) guestDescription.classList.remove("d-none");
        if (resourceContainer) resourceContainer.classList.add("d-none");
    }
});

