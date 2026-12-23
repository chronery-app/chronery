
// ========================================
// CHRONERY - GESTION DES DONNEES
// ========================================

const STORAGE_KEY = "chronery.database";
const DATABASE_VERSION = 1;

// STRUCTURE INITIALE

function createDatabase() {

    return {

        version: DATABASE_VERSION,

        events: [],

        tasks: [],

        objectives: [],

        calendars: [
            {
                id: "personal",
                name: "Personnel",
                color: "#368b78",
                visible: true
            },
            {
                id: "work",
                name: "Professionnel",
                color: "#3578c9",
                visible: true
            },
            {
                id: "projects",
                name: "Projets",
                color: "#e5a84b",
                visible: true
            }
        ],

        settings: {
            language: "fr-FR",
            theme: "light",
            defaultView: "month",
            weekStart: 1,
            timezone: "Europe/Paris"
        },

        updatedAt: null

    };

}

// VERIFICATION DE LA STRUCTURE

function validateDatabase(database) {

    if (
        !database ||
        database.version !== DATABASE_VERSION
    ) {
        throw new Error("Version de données incompatible.");
    }

    const collections = [
        "events",
        "tasks",
        "objectives",
        "calendars"
    ];

    for (const name of collections) {

        if (!Array.isArray(database[name])) {
            throw new Error(`Collection invalide : ${name}`);
        }

        const ids = new Set();

        for (const item of database[name]) {

            if (
                !item ||
                typeof item.id !== "string" ||
                !item.id ||
                ids.has(item.id)
            ) {
                throw new Error(`Identifiant invalide : ${name}`);
            }

            ids.add(item.id);

        }

    }

    if (
        !database.settings ||
        typeof database.settings !== "object" ||
        Array.isArray(database.settings)
    ) {
        throw new Error("Paramètres invalides.");
    }

    return true;

}

// CHARGEMENT DES DONNEES

export function loadDatabase() {

    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored === null) {
        return createDatabase();
    }

    const database = JSON.parse(stored);

    validateDatabase(database);

    return database;

}

// ENREGISTREMENT DES DONNEES

export function saveDatabase(database) {

    validateDatabase(database);

    const data = structuredClone(database);

    data.updatedAt = new Date().toISOString();

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(data)
    );

    window.dispatchEvent(
        new CustomEvent("chronery:data-changed")
    );

    return data;

}

// MODIFICATION DE LA BASE

export function updateDatabase(callback) {

    const database = loadDatabase();

    callback(database);

    return saveDatabase(database);

}

// GENERATION D'IDENTIFIANTS

export function generateId() {

    return crypto.randomUUID();

}

// VERIFICATION DES COLLECTIONS

function checkCollection(collection) {

    const allowed = [
        "events",
        "tasks",
        "objectives",
        "calendars"
    ];

    if (!allowed.includes(collection)) {
        throw new Error("Collection inconnue.");
    }

}

// RECUPERATION DES ELEMENTS

export function getItems(collection) {

    checkCollection(collection);

    return loadDatabase()[collection];

}

// AJOUT D'UN ELEMENT

export function addItem(collection, item) {

    checkCollection(collection);

    const newItem = {
        ...item,
        id: generateId(),
        createdAt: new Date().toISOString()
    };

    updateDatabase(database => {

        database[collection].push(newItem);

    });

    return newItem;

}

// MODIFICATION D'UN ELEMENT

export function updateItem(collection, id, changes) {

    checkCollection(collection);

    return updateDatabase(database => {

        const item = database[collection].find(
            entry => entry.id === id
        );

        if (!item) {
            throw new Error("Élément introuvable.");
        }

        Object.assign(item, changes, {
            id,
            updatedAt: new Date().toISOString()
        });

    });

}

// SUPPRESSION D'UN ELEMENT

export function deleteItem(collection, id) {

    checkCollection(collection);

    return updateDatabase(database => {

        database[collection] = database[collection].filter(
            item => item.id !== id
        );

    });

}

// EXPORT DES DONNEES

export function exportDatabase() {

    return JSON.stringify(
        loadDatabase(),
        null,
        4
    );

}

// IMPORT DES DONNEES

export function importDatabase(json) {

    const database = JSON.parse(json);

    validateDatabase(database);

    return saveDatabase(database);

}

// SYNCHRONISATION ENTRE ONGLETS DU NAVIGATEUR

window.addEventListener("storage", event => {

    if (event.key === STORAGE_KEY) {

        window.dispatchEvent(
            new CustomEvent("chronery:data-changed")
        );

    }

});
