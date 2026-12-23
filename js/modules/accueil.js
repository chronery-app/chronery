
// ========================================
// CHRONERY - MODULE ACCUEIL
// ========================================

import { loadDatabase } from "./storage.js";

// OUTILS

function dateKey(date) {

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}

function createElement(tag, className = "", text = "") {

    const element = document.createElement(tag);

    element.className = className;
    element.textContent = text;

    return element;

}

function createButton(text, action) {

    const button = createElement(
        "button",
        "btn-primary",
        text
    );

    button.type = "button";
    button.addEventListener("click", action);

    return button;

}

// CARTES STATISTIQUES

function createStat(label, value, icon) {

    const card = createElement("article", "card stat-card");

    card.append(
        createElement("span", "stat-icon", icon),
        createElement("div", "stat-value", value),
        createElement("div", "stat-label", label)
    );

    return card;

}

// CALCUL DES DONNEES DU JOUR

function calculateDashboard(database) {

    const now = new Date();
    const today = dateKey(now);

    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const eventsToday = database.events.filter(event => {

        const start = new Date(event.start);
        const end = new Date(event.end);

        return start < endOfDay && end > startOfDay;

    });

    const pendingTasks = database.tasks.filter(
        task => !task.completed
    );

    const overdueTasks = pendingTasks.filter(
        task => task.dueDate && task.dueDate < today
    );

    const duration = eventsToday.reduce((total, event) => {

        if (event.allDay) return total;

        const start = Math.max(
            new Date(event.start).getTime(),
            startOfDay.getTime()
        );

        const end = Math.min(
            new Date(event.end).getTime(),
            endOfDay.getTime()
        );

        return total + Math.max(0, end - start);

    }, 0);

    const upcomingEvents = database.events
        .filter(event => new Date(event.end) > now)
        .sort((a, b) => new Date(a.start) - new Date(b.start))
        .slice(0, 5);

    return {

        eventsToday,
        pendingTasks,
        overdueTasks,
        upcomingEvents,

        plannedHours: (duration / 3600000).toLocaleString(
            "fr-FR",
            {
                maximumFractionDigits: 2
            }
        )

    };

}

// LISTE DES EVENEMENTS

function renderEvents(events, navigate) {

    const card = createElement("article", "card dashboard-panel");

    card.append(
        createElement("h3", "panel-title", "Prochains événements")
    );

    if (events.length === 0) {

        card.append(
            createElement(
                "p",
                "empty-state",
                "Aucun événement à venir."
            )
        );

    } else {

        events.forEach(event => {

            const row = createElement("div", "dashboard-row");

            const date = new Date(event.start);

            row.append(
                createElement("strong", "", event.title),
                createElement(
                    "p",
                    "muted",
                    date.toLocaleString("fr-FR", {
                        dateStyle: "long",
                        timeStyle: event.allDay ? undefined : "short"
                    })
                )
            );

            card.append(row);

        });

    }

    card.append(
        createButton(
            "Ouvrir l’agenda",
            () => navigate("agenda")
        )
    );

    return card;

}

// LISTE DES TACHES

function renderTasks(tasks, navigate) {

    const card = createElement("article", "card dashboard-panel");

    card.append(
        createElement("h3", "panel-title", "Tâches à terminer")
    );

    if (tasks.length === 0) {

        card.append(
            createElement(
                "p",
                "empty-state",
                "Aucune tâche en attente."
            )
        );

    } else {

        const sorted = [...tasks].sort((a, b) =>
            (a.dueDate || "9999-12-31").localeCompare(
                b.dueDate || "9999-12-31"
            )
        );

        sorted.slice(0, 5).forEach(task => {

            const row = createElement("div", "dashboard-row");

            row.append(
                createElement("strong", "", task.title),
                createElement(
                    "p",
                    "muted",
                    task.dueDate
                        ? new Date(
                            `${task.dueDate}T12:00:00`
                          ).toLocaleDateString("fr-FR")
                        : "Sans échéance"
                )
            );

            card.append(row);

        });

    }

    card.append(
        createButton(
            "Gérer mes tâches",
            () => navigate("taches")
        )
    );

    return card;

}

// AFFICHAGE PRINCIPAL

export function render({ container, navigate }) {

    function refresh() {

        container.replaceChildren();

        try {

            const database = loadDatabase();
            const data = calculateDashboard(database);

            const dashboard = createElement(
                "div",
                "dashboard"
            );

            const welcome = createElement(
                "section",
                "dashboard-welcome"
            );

            welcome.append(
                createElement("h2", "", "Votre journée"),
                createElement(
                    "p",
                    "muted",
                    new Date().toLocaleDateString("fr-FR", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                        year: "numeric"
                    })
                )
            );

            const statistics = createElement(
                "section",
                "grid dashboard-stats"
            );

            statistics.append(
                createStat(
                    "Événements aujourd’hui",
                    data.eventsToday.length,
                    "▦"
                ),
                createStat(
                    "Temps planifié",
                    `${data.plannedHours} h`,
                    "◷"
                ),
                createStat(
                    "Tâches en attente",
                    data.pendingTasks.length,
                    "☑"
                ),
                createStat(
                    "Tâches en retard",
                    data.overdueTasks.length,
                    "!"
                )
            );

            const panels = createElement(
                "section",
                "grid dashboard-panels"
            );

            panels.append(
                renderEvents(data.upcomingEvents, navigate),
                renderTasks(data.pendingTasks, navigate)
            );

            dashboard.append(
                welcome,
                statistics,
                panels
            );

            container.append(dashboard);

        } catch (error) {

            const message = createElement(
                "div",
                "card",
                "Impossible de charger les données de l’accueil."
            );

            container.append(message);

            console.error(error);

        }

    }

    refresh();

    window.addEventListener(
        "chronery:data-changed",
        refresh
    );

    const timer = setInterval(refresh, 60000);

    // Nettoyage lors du changement de page

    return function cleanup() {

        clearInterval(timer);

        window.removeEventListener(
            "chronery:data-changed",
            refresh
        );

    };

}
