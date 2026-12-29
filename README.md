# Ninja Creamy

Application de partage de recettes de glaces et desserts glacés.

- **Backend** : FastAPI, SQLAlchemy 2, Alembic, MySQL 8 (pilote PyMySQL), Pillow, JWT
- **Frontend** : React 19, TypeScript, Vite 6, React Router 7

Ce document décrit l'installation complète sur un serveur Linux (Ubuntu / Debian), puis le lancement en local sous Windows.

## Architecture en production

```mermaid
flowchart LR
    Client[Navigateur] -->|HTTPS 443| Nginx
    Nginx -->|fichiers statiques| Dist[frontend/dist]
    Nginx -->|api et uploads| Uvicorn[Uvicorn 127.0.0.1:8000]
    Uvicorn --> MySQL[(MySQL 8)]
    Uvicorn --> Uploads[backend/uploads]
```

Le frontend appelle l'API avec des chemins relatifs (`/api`, `/uploads`). Nginx doit donc servir le frontend et relayer l'API **sur le même domaine**. Aucune URL n'est codée en dur.

## Prérequis

- Serveur Linux Ubuntu 22.04 / 24.04 ou Debian 12, avec accès `sudo`
- Un nom de domaine pointant vers l'IP du serveur (nécessaire pour HTTPS)
- Python 3.10 ou plus récent (3.12 utilisé en développement), Node.js 22 LTS (20 LTS accepté), MySQL 8.0, Nginx, Git
- Ports ouverts sur le pare-feu : 22 (SSH), 80 et 443 (HTTP / HTTPS)
- Les ports 3306 (MySQL) et 8000 (API) ne doivent **pas** être exposés publiquement

## Structure du projet

```
ninja_creamy/
├── backend/              API FastAPI
│   ├── app/              code de l'application (routes, modèles, schémas, services)
│   ├── alembic/          migrations de base de données
│   ├── tests/            tests pytest
│   ├── uploads/          images des recettes (créé à l'installation, non versionné)
│   ├── requirements.txt  dépendances Python
│   └── .env              configuration secrète (à créer, non versionné)
└── frontend/             application React / Vite
    └── dist/             build de production (généré par npm run build)
```

## 1. Installer les paquets système

```bash
sudo apt update
sudo apt install -y git python3 python3-venv python3-pip nginx mysql-server
```

Node.js 22 LTS (le paquet `nodejs` d'Ubuntu est souvent trop ancien) :

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v
npm -v
```

## 2. Créer la base de données MySQL

```bash
sudo systemctl enable --now mysql
sudo mysql
```

Dans le shell MySQL, remplacer `MOT_DE_PASSE_FORT` par un mot de passe robuste :

```sql
CREATE DATABASE ninja_creamy CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'ninja'@'localhost' IDENTIFIED BY 'MOT_DE_PASSE_FORT';
CREATE USER 'ninja'@'127.0.0.1' IDENTIFIED BY 'MOT_DE_PASSE_FORT';
GRANT ALL PRIVILEGES ON ninja_creamy.* TO 'ninja'@'localhost';
GRANT ALL PRIVILEGES ON ninja_creamy.* TO 'ninja'@'127.0.0.1';
FLUSH PRIVILEGES;
EXIT;
```

- Les deux utilisateurs sont nécessaires : l'application se connecte en TCP à `127.0.0.1`, et MySQL peut associer cette connexion à `localhost` ou à `127.0.0.1`.
- Si le mot de passe contient des caractères spéciaux (`@ : / # %`), les encoder dans `DATABASE_URL` : `@` devient `%40`, `:` devient `%3A`, `/` devient `%2F`, `#` devient `%23`, `%` devient `%25`.

## 3. Récupérer le projet

```bash
sudo mkdir -p /var/www/ninja_creamy
sudo chown "$USER":"$USER" /var/www/ninja_creamy
git clone https://github.com/wlomet/ninja_creamy.git /var/www/ninja_creamy
```

## 4. Installer le backend

```bash
cd /var/www/ninja_creamy/backend
python3 -m venv .venv
.venv/bin/python -m pip install --upgrade pip
.venv/bin/python -m pip install -r requirements.txt
mkdir -p uploads
cp .env.example .env
```

Générer une clé secrète pour les tokens JWT et la copier :

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(48))"
```

Éditer le fichier de configuration :

```bash
nano .env
```

Contenu minimal pour la production :

```env
DATABASE_URL=mysql+pymysql://ninja:MOT_DE_PASSE_FORT@127.0.0.1:3306/ninja_creamy
JWT_SECRET_KEY=valeur_generee_ci_dessus
JWT_EXPIRE_MINUTES=60
UPLOAD_DIR=uploads
CORS_ORIGINS=["https://ninja.example.com"]
```

### Variables d'environnement

Le fichier `backend/.env` est lu automatiquement. Il ne doit jamais être versionné (il est déjà ignoré par `.gitignore`).

| Variable | Obligatoire | Défaut | Description |
|---|---|---|---|
| `DATABASE_URL` | oui | aucun | URL SQLAlchemy de la base : `mysql+pymysql://utilisateur:motdepasse@127.0.0.1:3306/ninja_creamy` |
| `JWT_SECRET_KEY` | oui | aucun | Clé de signature des tokens JWT. Longue et aléatoire. Ne jamais la partager. |
| `JWT_ALGORITHM` | non | `HS256` | Algorithme de signature JWT |
| `JWT_EXPIRE_MINUTES` | non | `60` | Durée de validité d'un token de connexion, en minutes |
| `TEST_DATABASE_URL` | non | aucun | Base dédiée aux tests pytest. Obligatoire uniquement pour lancer les tests. |
| `UPLOAD_DIR` | non | `uploads` | Dossier des images. Chemin relatif à `backend/` ou chemin absolu. |
| `CORS_ORIGINS` | non | `["http://localhost:5173"]` | Liste JSON des origines autorisées à appeler l'API |

### Appliquer les migrations

Toujours depuis le dossier `backend/` :

```bash
.venv/bin/python -m alembic upgrade head
```

Les quatre révisions doivent être appliquées dans l'ordre :

1. `56847c58aec0` : schéma initial (utilisateurs, recettes, ingrédients, étapes, images, commentaires, catégories)
2. `7c2e9b41d0a5` : catégories de glaces et colonne `serve_type`. Cette migration insère les six catégories par défaut.
3. `b4e7d2a19c6f` : suppression des colonnes `prep_time_min` et `cook_time_min`
4. `e3a9c15d7b20` : type d'ingrédient (`kind`) et quantités numériques des ingrédients (poids en kg, liquides en L). Cette migration supprime la colonne texte `quantity` et ses valeurs : ne l'appliquer que sur une base sans recette existante.

Le script de seed n'est pas nécessaire après les migrations. Il est idempotent et peut servir à rétablir des catégories manquantes :

```bash
.venv/bin/python -m app.seed
```

### Vérification rapide

```bash
.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Dans un second terminal, `curl http://127.0.0.1:8000/api/categories` doit renvoyer la liste JSON des catégories. Arrêter ensuite le serveur avec `Ctrl+C`.

## 5. Construire le frontend

```bash
cd /var/www/ninja_creamy/frontend
npm ci
npm run build
```

Le build génère le dossier `frontend/dist/`, servi ensuite par Nginx. Aucune variable d'environnement n'est nécessaire.

## 6. Lancer l'API comme service systemd

Créer un utilisateur système sans accès shell, puis restreindre les droits sur les fichiers qu'il doit écrire ou lire. Le `.env` reste lisible par votre utilisateur (propriétaire) et par le groupe `ninja`, ce qui permet aussi de lancer les migrations manuellement :

```bash
sudo useradd --system --no-create-home --shell /usr/sbin/nologin ninja
sudo chown -R ninja:ninja /var/www/ninja_creamy/backend/uploads
sudo chown "$USER":ninja /var/www/ninja_creamy/backend/.env
sudo chmod 640 /var/www/ninja_creamy/backend/.env
```

Créer le service :

```bash
sudo nano /etc/systemd/system/ninja-creamy-api.service
```

```ini
[Unit]
Description=Ninja Creamy API (FastAPI / Uvicorn)
After=network.target mysql.service

[Service]
User=ninja
Group=ninja
WorkingDirectory=/var/www/ninja_creamy/backend
ExecStart=/var/www/ninja_creamy/backend/.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Démarrer et activer le service au démarrage du serveur :

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now ninja-creamy-api
sudo systemctl status ninja-creamy-api --no-pager
curl -s http://127.0.0.1:8000/api/categories
```

L'API écoute uniquement sur `127.0.0.1:8000`. Elle n'est accessible de l'extérieur qu'à travers Nginx.

## 7. Configurer Nginx

```bash
sudo nano /etc/nginx/sites-available/ninja-creamy
```

Remplacer `ninja.example.com` par votre domaine :

```nginx
server {
    listen 80;
    server_name ninja.example.com;

    root /var/www/ninja_creamy/frontend/dist;
    index index.html;

    # Les images sont limitées à 5 Mo par l'API. La marge couvre l'en-tête multipart.
    client_max_body_size 10M;

    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /uploads/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
    }

    # Redirige vers index.html les routes du frontend (React Router), par exemple /recipes/3.
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

Activer la configuration :

```bash
sudo ln -s /etc/nginx/sites-available/ninja-creamy /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

## 8. Activer HTTPS (recommandé)

Le domaine doit déjà pointer vers le serveur.

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d ninja.example.com
sudo certbot renew --dry-run
```

Certbot ajoute le bloc HTTPS à Nginx et configure le renouvellement automatique du certificat. Vérifier que `CORS_ORIGINS` dans `backend/.env` utilise bien `https://`.

## 9. Configurer le pare-feu

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

Autoriser SSH avant d'activer `ufw`, sinon la connexion SSH sera coupée.

## 10. Vérifier l'installation

- Ouvrir `https://ninja.example.com` : la page d'accueil doit s'afficher.
- Créer un compte depuis la page d'inscription, puis se connecter.
- Ajouter une recette avec une image. L'image doit être accessible via `https://ninja.example.com/uploads/<nom_du_fichier>`.
- Suivre les journaux de l'API : `sudo journalctl -u ninja-creamy-api -f`

## 11. Mettre à jour l'application

```bash
cd /var/www/ninja_creamy
git pull

cd backend
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m alembic upgrade head
sudo systemctl restart ninja-creamy-api

cd ../frontend
npm ci
npm run build
```

Nginx sert les fichiers de `frontend/dist/` directement : aucun rechargement n'est nécessaire après un `npm run build`.

## 12. Sauvegardes

La base de données et le dossier `backend/uploads/` doivent être sauvegardés ensemble, car la base référence les images.

```bash
mkdir -p ~/backups/ninja_creamy
mysqldump -u ninja -p --single-transaction ninja_creamy > ~/backups/ninja_creamy/db_$(date +%F).sql
tar -czf ~/backups/ninja_creamy/uploads_$(date +%F).tar.gz -C /var/www/ninja_creamy/backend uploads
```

Restauration de la base :

```bash
mysql -u ninja -p ninja_creamy < ~/backups/ninja_creamy/db_AAAA-MM-JJ.sql
```

## 13. Dépannage

| Symptôme | Cause probable | Solution |
|---|---|---|
| `502 Bad Gateway` | L'API est arrêtée ou ne démarre pas | `sudo journalctl -u ninja-creamy-api -n 100 --no-pager` pour lire l'erreur |
| `Access denied for user 'ninja'@...` | Mot de passe incorrect, ou utilisateur absent pour l'hôte utilisé | Vérifier `DATABASE_URL`, puis recréer les utilisateurs `localhost` et `127.0.0.1` (étape 2) |
| `Unknown database 'ninja_creamy'` | Base non créée | Refaire l'étape 2 |
| Erreur de validation au démarrage (champ requis manquant) | `.env` absent ou placé hors de `backend/` | Vérifier `backend/.env` et les variables obligatoires |
| `Permission denied` sur les uploads | Le dossier `uploads/` n'appartient pas à `ninja` | `sudo chown -R ninja:ninja /var/www/ninja_creamy/backend/uploads` |
| Erreur `413` à l'envoi d'une image | Limite de taille trop basse dans Nginx | Vérifier `client_max_body_size`, puis `sudo systemctl reload nginx` |
| Erreur `404` après rafraîchissement d'une page | Absence de `try_files` dans Nginx | Vérifier le bloc `location /` |
| Erreur CORS dans le navigateur | Origine absente de `CORS_ORIGINS` | Ajouter l'URL dans `.env`, puis `sudo systemctl restart ninja-creamy-api` |
| La migration `7c2e9b41d0a5` échoue (contrainte de clé étrangère) | Des recettes existantes utilisent les anciennes catégories (Entrée, Plat principal, Dessert, Boisson, Apéritif), protégées par `ON DELETE RESTRICT` | Réaffecter ces recettes à une catégorie de glace, puis relancer `alembic upgrade head` |

## 14. Développement local (Windows)

Prérequis : Python 3.10+, Node.js 22 LTS, MySQL 8.0.

Créer la base de développement avec les mêmes commandes SQL que l'étape 2, en remplaçant le nom si besoin. Pour les tests, créer aussi une base dédiée :

```sql
CREATE DATABASE ninja_creamy_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON ninja_creamy_test.* TO 'ninja'@'localhost';
GRANT ALL PRIVILEGES ON ninja_creamy_test.* TO 'ninja'@'127.0.0.1';
```

Backend (PowerShell) :

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
# Adapter DATABASE_URL et TEST_DATABASE_URL dans backend\.env
.venv\Scripts\python.exe -m alembic upgrade head
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Frontend (second terminal PowerShell) :

```powershell
cd frontend
npm install
npm run dev
```

L'application est accessible sur `http://localhost:5173`. Vite redirige `/api` et `/uploads` vers `127.0.0.1:8000` (voir `frontend/vite.config.ts`). Dans VS Code, la tâche « Lancer back + front » démarre les deux serveurs.

### Tests

```powershell
cd backend
.venv\Scripts\python.exe -m pytest
```

Les tests suppriment et recréent toutes les tables de `TEST_DATABASE_URL`. Cette URL doit pointer vers `ninja_creamy_test`, **jamais** vers la base de production. Pour cette raison, les tests se lancent en local et non sur le serveur.
