# Sistema de Gestión Integral para Taller de Chapa y Pintura

Plataforma web desarrollada como Trabajo Final de Graduación (TFG) para la carrera
de Ingeniería en Software en la Universidad Empresarial Siglo 21.

---

## Levantar el backend localmente

### Requisitos previos

- [Node.js](https://nodejs.org/) (v20 o superior)
- [Docker](https://www.docker.com/) y Docker Compose

### 1. Clonar el repositorio

```bash
git clone https://github.com/razielgaitan/TFG-Gaitan-Raziel.git
cd TFG-Gaitan-Raziel/tfg-backend
```

### 2. Configurar variables de entorno

```bash
cp .env.example .env
```

Completar el archivo `.env` con los valores correspondientes. Las variables obligatorias son:

| Variable | Descripción |
|---|---|
| `DB_USERNAME` / `DB_PASSWORD` / `DB_NAME` | Credenciales de PostgreSQL |
| `MONGO_URI` | URI de conexión a MongoDB |
| `REDIS_PASSWORD` | Contraseña de Redis |
| `JWT_SECRET` | Clave secreta para tokens JWT |
| `SEED_OWNER_EMAIL` / `SEED_OWNER_PASSWORD` / `SEED_OWNER_USERNAME` | Usuario dueño inicial (para el seed) |

### 3. Levantar las bases de datos con Docker

```bash
docker compose up -d
```

Esto levanta PostgreSQL, MongoDB y Redis en contenedores usando los valores del `.env`.

### 4. Instalar dependencias

```bash
npm install
```

### 5. Ejecutar el seed inicial

```bash
npm run seed:init
```

Esto crea el usuario dueño y los datos base necesarios para usar el sistema.

### 6. Iniciar el servidor en modo desarrollo

```bash
npm run start:dev
```

El servidor queda disponible en `http://localhost:3000` (o el puerto definido en `PORT`).

---

## Levantar el frontend localmente

### Requisitos previos

- [Node.js](https://nodejs.org/) (v20 o superior)
- Angular CLI (`npm install -g @angular/cli`)
- El backend corriendo en `http://localhost:3000`

### 1. Moverse a la carpeta del frontend

```bash
cd TFG-Gaitan-Raziel/tfg-front
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar la URL del backend

El archivo `src/environments/environment.development.ts` apunta por defecto a `http://localhost:3000/api/v1`. Si el backend corre en otro puerto, actualizarlo ahí.

### 4. Iniciar la aplicación en modo desarrollo

```bash
npm start
```

La aplicación queda disponible en `http://localhost:4200`.
