# HIMS

HIMS is a multi-hospital information system. This repository contains the initial React frontend and Express API workspace.

## Requirements

- Node.js 26.13.0 or a later Node.js 26 release
- npm bundled with Node.js

The repository pins the expected Node.js version in `.nvmrc` and checks the supported major in the root package manifest.

## Install

From the repository root:

```sh
npm install
```

## Develop

Run each workspace in a separate terminal from the repository root.

Frontend:

```sh
npm run dev:frontend
```

Backend:

```sh
npm run dev:backend
```

The frontend runs at `http://localhost:5173`. The API listens on port `3000` by default; set `PORT` to use another local port.

The backend scripts load an optional root `.env` file using Node.js. `PORT` is optional and must be an integer from `1` to `65535`; no other runtime settings are required yet. Copy `.env.example` to `.env` to configure a local port.

## Build and smoke check

Build the frontend:

```sh
npm run build
```

Run the API startup and request smoke test:

```sh
npm test
```

The test uses Node.js's built-in test runner. No separate test framework is required for the scaffold.
