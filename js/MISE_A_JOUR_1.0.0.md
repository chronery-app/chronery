# CHRONERY 1.0.0 — édition autonome

## Installation / Mise à jour
1. Avant mise à jour, dans Paramètres, exporter une sauvegarde JSON si vous avez déjà des données.
2. Extraire cette archive, ouvrir le dépôt https://github.com/chronery-app/chronery à sa racine.
3. Add file → Upload files. Déposer ensemble le dossier **js** (qui contient seulement app.js) et les fichiers à la racine de l'archive, sans créer un dossier CHRONERY_1.0.0 supplémentaire. Vérifier que le chemin obtenu est **js/app.js**, que sw.js, manifest.webmanifest et les deux PNG sont à la racine.
4. Commit changes. Les fichiers index.html, css/style.css, js/modules/storage.js et LICENSE doivent rester en place. Ne pas supprimer le dossier js/modules.
5. Attendre la publication GitHub Pages et actualiser https://chronery-app.github.io/chronery/. Sous Paramètres, le numéro de version doit être 1.0.0.

## Fonctions et détails
- Agenda jour/semaine/mois/année/liste, numéros ISO, filtres, recherche, déplacements non récurrents sur ordinateur.
- Récurrences quotidiennes/hebdomadaires/mensuelles/annuelles, intervalle, jours hebdomadaires, date de fin ou nombre, dates exclues. Les séries se modifient entièrement, les mois sans quantième et les années sans 29 février sont ignorés.
- Jours fériés nationaux de métropole (formule grégorienne), vacances officielles, Zone A par défaut configurable en A/B/C/toutes/masquées. Les dates connues de 2026–2027 et 2027–2028 avec une date de fin publiée sont incluses. L'API du ministère actualise les périodes selon disponibilité et conserve les données obtenues en cache. Jour de début : après classe ; jour de reprise exclu. Cas locaux (Alsace-Moselle, Corse, outre-mer) non couverts. Les repères publics ne sont pas inclus dans les statistiques ni dans les exports personnels.
- Source calendrier scolaire : https://www.service-public.gouv.fr/particuliers/vosdroits/F31952 (vérification 02/09/2026) et https://data.education.gouv.fr/explore/assets/fr-en-calendrier-scolaire/ (Licence Ouverte v2.0). Jours fériés : https://www.data.gouv.fr/dataservices/jours-feries. Aucun saint du jour.
- Tâches : durée estimée, rappels à échéance, priorités. Planifier recherche un créneau libre de 15 à 480 minutes du lundi au vendredi dans les horaires configurables, jusqu'à l'échéance ou 30 jours maximum ; le créneau est proposé avant enregistrement.
- Rappels : application ouverte, vérification toutes les 30 secondes environ. Autoriser les notifications système dans Paramètres ; dépend du navigateur et de son état. Pas de service de push ni de garantie quand l'application est fermée.
- Import ICS : Google/Outlook via export fichier, horaires locaux/UTC/fuseaux pris en charge par Intl (quelques fuseaux Windows traduits), événements d'un ou plusieurs jours, répétitions simples et personnalisées. Les séries dans un autre fuseau, règles complexes et exceptions d'occurrences sont ignorées pour éviter de créer un agenda inexact. Import sans écrasement ; doublons identifiés par UID. Export ICS en heures locales flottantes.
- Rapports : statistiques mensuelles, CSV UTF-8 séparateur point-virgule et impression/enregistrement PDF via le navigateur.
- Application installable (si le navigateur le permet) et utilisable hors ligne après chargement réussi et mise en cache. Les dates officielles nécessitent Internet pour leur actualisation.
- Stockage : même clé chronery.database, version de schéma 1, données privées conservées dans le stockage local du navigateur ; aucun compte et aucun serveur de données. Le changement d'appareil se fait par sauvegarde JSON et import manuel, qui remplace les données après confirmation. Les données ne sont pas chiffrées par CHRONERY. Ne pas utiliser un navigateur partagé pour des données sensibles sans précautions. Exporter régulièrement.
- Licence MIT du dépôt conservée. La version est candidate à validation finale sur appareils réels : tests automatisés de logique, pas de certification de compatibilité tous navigateurs.
