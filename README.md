# AaliyaTraders

A mobile-first village ordering application built with Angular 19, Bootstrap 5, Firebase Authentication, Cloud Firestore, and Firebase Storage. Customers order without an account; store staff use a protected admin workspace.

## Install and run

1. Install Node.js 20.11+ and Firebase CLI: `npm install -g firebase-tools`.
2. Install project packages: `npm install`.
3. Copy your Firebase web configuration into `src/environments/environment.ts`.
4. Run locally: `npm start` and open `http://localhost:4200`.
5. Build production files: `npm run build`.

## Project structure

`src/app/core` holds Firebase services, data models, and route guards. `src/app/features/customer` provides the storefront, cart, checkout and order tracking. `src/app/features/admin` contains the staff workspace. `src/app/shared` contains global reusable UI.

## Firebase setup

1. Create a Firebase project, then add a Web app.
2. Create a Cloud Firestore database in Production mode.
3. In Authentication, enable Email/Password sign-in for admins.
4. Enable Storage.
5. In Project settings, copy the Firebase configuration values.
6. Paste values into `src/environments/environment.ts`.
7. Install Firebase CLI, sign in with `firebase login`, then attach the project using `firebase use --add`.
8. Deploy rules and indexes with `firebase deploy --only firestore:rules,firestore:indexes,storage`.
9. Create an Authentication user for each administrator. In Firestore create `admins/{uid}` with `uid`, `name`, `email`, and `role: "admin"`.
10. Deploy the application with `npm run build` followed by `firebase deploy --only hosting`.

## Testing

Run unit tests with `npm test`. Run end-to-end tests with `npx playwright install` once, then `npm run e2e`. Firestore streams provide real-time catalog, dashboard, and order updates.
"# AaliyaTraders" 
