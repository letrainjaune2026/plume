# Plume – application de bureau

Plume est un traitement de texte qui fonctionne comme une vraie application, avec son logo, sa fenêtre et son icône.

## Créer l'application (une seule fois)

1. Installez **Node.js** (version LTS) : https://nodejs.org
2. **Windows** : double-cliquez sur `Creer-application-Windows.bat`.
   **Mac ou Linux** : ouvrez un terminal dans ce dossier et lancez `bash creer-application-mac-linux.sh`.
3. Au bout de quelques minutes, ouvrez le dossier `dist` :
   - Windows : `Plume Setup 1.0.0.exe` (installateur) et une version portable.
   - Mac : `Plume-1.0.0.dmg` (à créer depuis un Mac).
   - Linux : `Plume-1.0.0.AppImage` et un paquet `.deb`.

Chaque système se crée depuis ce même système : l'installateur Windows se fabrique sous Windows, le .dmg sous macOS.

## Essayer sans installer

Dans ce dossier : `npm install` puis `npm start`.

## Ce que l'application de bureau ajoute

- Fenêtre indépendante avec le logo Plume (icône du bureau, de la barre des tâches et de l'installateur).
- **Imprimer** (Ctrl+P) ouvre la vraie boîte d'impression.
- **Fichier → Exporter** enregistre un vrai fichier PDF où vous voulez.
- Correcteur orthographique en français, avec suggestions par clic droit.
- Les liens s'ouvrent dans votre navigateur.
- Vos documents sont enregistrés automatiquement sur l'ordinateur.

## Remarques

- Windows peut afficher « Windows a protégé votre ordinateur » : l'application n'est pas signée par un éditeur. Cliquez sur « Informations complémentaires » puis « Exécuter quand même ».
- Le logo se trouve dans `build/` (`plume-logo.svg` et `icon.png`). Remplacez `icon.png` (1024×1024) pour changer l'icône.

## Mises à jour automatiques

Au démarrage, Plume vérifie s'il existe une nouvelle version. Si oui, une fenêtre propose de l'installer. On peut aussi la demander à tout moment : menu **Aide → Rechercher les mises à jour…** (touche Alt pour afficher le menu), ou onglet **Aide → Mises à jour**.

- **Windows (version installée)** et **Linux AppImage** : téléchargement et installation dans l'application, avec redémarrage.
- **Mac, version portable Windows, paquet .deb** : la fenêtre ouvre la page de téléchargement de la nouvelle version.

### Mise en place (une seule fois)

1. Créez un compte gratuit sur https://github.com puis un dépôt **public** nommé `plume`.
2. Dans `package.json`, remplacez `VOTRE-COMPTE-GITHUB` par votre nom d'utilisateur GitHub.
3. Envoyez tout le contenu de ce dossier dans le dépôt, y compris le dossier caché `.github` (avec GitHub Desktop, c'est automatique).
4. Publiez la première version (voir ci-dessous), puis installez Plume depuis cette version.

### À chaque nouvelle version

1. Remplacez les fichiers du dépôt par ceux de la nouvelle archive, avec un numéro de `version` plus grand dans `package.json` (par exemple 1.1.1).
2. Sur GitHub : **Releases → Draft a new release**, créez l'étiquette `v1.1.1` (le même numéro, précédé de `v`), puis **Publish release**.
3. Après 10 à 15 minutes, les installateurs Windows, Mac et Linux sont ajoutés à la version. Les personnes qui ouvrent Plume voient alors la proposition de mise à jour.

Tant que `VOTRE-COMPTE-GITHUB` n'est pas remplacé, la vérification reste silencieuse. Les mises à jour ne fonctionnent que dans l'application installée, pas avec `npm start`.
