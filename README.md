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

El archivo `.env.example` ya tiene los valores por defecto para levantar el proyecto localmente. Solo es necesario completar las credenciales de servicios externos.

Las credenciales necesarias se encuentran en el archivo `credenciales.txt` dentro del siguiente enlace de Drive -> https://drive.google.com/drive/folders/1Imo5IqLxzm4tGckW2zuQl97KzAfCedtR?usp=drive_link. 
Copiá los valores indicados en ese archivo en las variables correspondientes del `.env`.

> **Nota sobre notificaciones WhatsApp:** Las variables `TWILIO_*` son opcionales para correr el proyecto localmente. Cuando `NODE_ENV=development`, los mensajes de WhatsApp **no se envían realmente** — en su lugar se imprimen en los logs del servidor con el texto completo que le llegaría al cliente. Esto permite verificar el comportamiento sin necesidad de configurar Twilio ni unir ningún número al sandbox.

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

### Video demostrativo

https://drive.google.com/file/d/1br_hfMMOofYxGsjqoHFESzKVcFElube3/view?usp=sharing
