
// ========================================
// CHRONERY - MOTEUR PRINCIPAL
// ========================================

const pages = Object.freeze({
    accueil: "Accueil",
    agenda: "Agenda",
    taches: "Tâches",
    planification: "Planification",
    statistiques: "Statistiques",
    parametres: "Paramètres"
});

const navigation = document.getElementById("navigation");
const pageTitle = document.getElementById("page-title");
const pageContent = document.getElementById("page-content");
const currentDate = document.getElementById("current-date");

let navigationId = 0;
let cleanup = null;

// DATE DYNAMIQUE

function updateDate() {

    const today = new Date();

    currentDate.textContent = today.toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    currentDate.dateTime = `${year}-${month}-${day}`;

}

// NAVIGATION ACTIVE

function updateNavigation(page) {

    navigation.querySelectorAll("[data-page]").forEach(link => {

        const active = link.dataset.page === page;

        link.classList.toggle("active", active);

        if (active) {
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }

    });

}

// CHARGEMENT DYNAMIQUE DES MODULES

async function loadPage(page) {

    if (!Object.hasOwn(pages, page)) {
        page = "accueil";
    }

    const requestId = ++navigationId;

    if (typeof cleanup === "function") {
        cleanup();
        cleanup = null;
    }

    pageTitle.textContent = pages[page];

    document.title = `CHRONERY - ${pages[page]}`;

    updateNavigation(page);

    pageContent.textContent = "Chargement…";

    try {

        const module = await import(`./modules/${page}.js`);

        if (requestId !== navigationId) {
            return;
        }

        const container = document.createElement("div");

        const dispose = await module.render({
            container,
            navigate
        });

        if (requestId !== navigationId) {
            if (typeof dispose === "function") dispose();
            return;
        }

        pageContent.replaceChildren(container);

        cleanup = typeof dispose === "function"
            ? dispose
            : null;

    } catch (error) {

        if (requestId !== navigationId) {
            return;
        }

        console.error("Erreur de chargement :", error);

        const card = document.createElement("div");
        card.className = "card";

        const title = document.createElement("h3");
        title.textContent = pages[page];

        const message = document.createElement("p");
        message.textContent =
            "Ce module n'est pas encore disponible ou n'a pas pu être chargé.";

        card.append(title, message);
        pageContent.replaceChildren(card);

    }

}

// CHANGEMENT DE PAGE

function navigate(page) {

    if (!Object.hasOwn(pages, page)) {
        page = "accueil";
    }

    if (window.location.hash === `#${page}`) {
        loadPage(page);
    } else {
        window.location.hash = page;
    }

}

function handleRoute() {

    const page = window.location.hash.slice(1) || "accueil";

    loadPage(page);

}

window.addEventListener("hashchange", handleRoute);

// INITIALISATION

function init() {

    updateDate();

    setInterval(updateDate, 60000);

    handleRoute();

}

init();
