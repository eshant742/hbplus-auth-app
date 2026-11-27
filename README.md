# HB+ Domain Auth

Cross-platform authentication application built with React Native (Expo + React Native for Web) that implements Google OAuth 2.0 login and restricts access exclusively to verified `@hbplus.fit` accounts across Mobile (Android/iOS) and Web.

## Features

- **Google OAuth 2.0 Sign-In** across Web, Android, and iOS using `expo-auth-session` and Firebase Authentication.
- **Strict Email Domain Gate** restricting access to `@hbplus.fit` accounts and rejecting personal domains (such as `@gmail.com`) with `"Access restricted. Please login using your official domain email."`
- **Protected Routes & Web URL Guard** preventing unauthenticated direct access to `/dashboard`.
- **Role-Based Access Control (Admin / User)** with a Firestore-backed Admin directory for viewing workspace users and toggling roles.
- **Database Persistence** saving authenticated user profiles, roles, platform, and login timestamps in Cloud Firestore (`users` collection).
- **Responsive UI & Session Handling** with loading states, dismissible error banners, token metadata inspection, and clean logout.

## Tech Stack

- **Framework:** React Native `0.72` with Expo SDK `49` (`react-native-web` for browser rendering)
- **Authentication:** Google OAuth 2.0 (`expo-auth-session/providers/google`) + Firebase Authentication (`firebase` v10)
- **Database:** Cloud Firestore
- **Navigation:** React Navigation v6 (`@react-navigation/native-stack`)
- **State Management:** React Context API (`AuthContext`)
- **Web Hosting:** Netlify (`npx expo export --platform web` publishing `dist/`)

## Folder Structure

```text
hbplus-auth-app/
├── App.js                        # Root providers (SafeAreaProvider, AuthProvider)
├── app.json                      # Expo app & Metro web bundler config
├── babel.config.js               # Babel configuration
├── firestore.rules               # Server-side Firestore rules enforcing @hbplus.fit
├── netlify.toml                  # Netlify build & SPA fallback redirects
├── package.json                  # Dependencies and scripts
├── .env.example                  # Required EXPO_PUBLIC_* environment variables
├── __tests__/
│   ├── domain.test.js            # Unit tests for domain validation & role helpers
│   └── screens.test.js           # Component render & ProtectedRoute tests
└── src/
    ├── components/
    │   ├── AdminUsersPanel.js    # Firestore-backed user directory (Admin only)
    │   ├── GoogleSignInButton.js # Reusable OAuth sign-in button with loading state
    │   └── ProtectedRoute.js     # Route/role guard component
    ├── config/
    │   ├── env.js                # Environment config & missing-key detection
    │   ├── firebase.js           # Firebase app + Firestore initialization
    │   ├── firebaseAuth.js       # Node/test fallback auth initializer
    │   ├── firebaseAuth.native.js# Native auth persistence via AsyncStorage
    │   └── firebaseAuth.web.js   # Web auth persistence via browser IndexedDB
    ├── constants/
    │   └── theme.js              # Colors, radii, and platform-aware shadows
    ├── context/
    │   └── AuthContext.js        # Session state, OAuth flow, domain check, token refresh
    ├── navigation/
    │   └── AppNavigator.js       # Conditional navigator + Web URL synchronization
    ├── screens/
    │   ├── LoginScreen.js        # Login screen UI
    │   └── DashboardScreen.js    # Protected dashboard UI
    ├── services/
    │   └── userService.js        # Firestore profile sync, directory fetch, role updates
    └── utils/
        └── domain.js             # Strict email domain parser, JWT decoder, role resolver
```

## Setup Instructions

### Prerequisites

- Node.js 18 LTS (recommended for Expo SDK 49)
- npm
- A Google Cloud project with OAuth 2.0 credentials
- A Firebase project with Authentication (Google provider) and Cloud Firestore enabled

### 1. Install Dependencies

```bash
git clone <your-repository-url>
cd hbplus-auth-app
npm install --legacy-peer-deps
```

### 2. Configure Firebase

1. Open the [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Under **Authentication → Sign-in method**, enable **Google**.
3. Under **Authentication → Settings → Authorized domains**, add your local host (`localhost`) and your Netlify domain (`<your-site>.netlify.app`).
4. Create a **Cloud Firestore** database and optionally deploy `firestore.rules` from the project root so Firestore enforces the `@hbplus.fit` domain server-side as well.
5. Register a Web app under **Project Settings → Your apps** to obtain your `firebaseConfig` values.

### 3. Configure Google OAuth 2.0

1. Open [Google Cloud Console → APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials).
2. Configure the **OAuth consent screen** (External or Internal) and add scopes `openid`, `email`, and `profile`.
3. Create **OAuth 2.0 Client IDs** for the platforms you plan to run:
   - **Web application:** Add `http://localhost:8081` (dev) and `https://<your-site>.netlify.app` (prod) to both **Authorized JavaScript origins** and **Authorized redirect URIs**.
   - **Android / iOS (optional for standalone native builds):** Use package/bundle ID `com.hbplus.authapp`.

### 4. Set Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Variables starting with `EXPO_PUBLIC_` are automatically inlined by Expo Metro during development and production builds:

- `EXPO_PUBLIC_ALLOWED_DOMAIN=hbplus.fit`
- `EXPO_PUBLIC_ADMIN_EMAILS=admin@hbplus.fit`
- `EXPO_PUBLIC_FIREBASE_*` (6 Firebase config keys)
- `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`

### 5. Run Locally

```bash
# Web (browser)
npm run web

# Android emulator / Expo Go
npm run android

# iOS simulator / Expo Go
npm run ios

# Run unit tests
npm test
```

## Authentication Flow

1. **Session Restore:** On startup, `AuthProvider` subscribes to Firebase `onAuthStateChanged`. While resolving, `AppNavigator` shows a loading view so protected UI never flashes before auth state is known.
2. **OAuth Prompt:** Clicking **Login with Google** invokes `Google.useIdTokenAuthRequest` (`selectAccount: true`), allowing users to pick any Google account (such as personal `@gmail.com` or official `@hbplus.fit`).
3. **JWT Pre-Check:** When an `id_token` returns from Google, `decodeJwtPayload` inspects the `email` claim immediately. Non-matching domains are rejected before creating a Firebase session.
4. **Firebase Verification:** `signInWithCredential` exchanges the Google credential with Firebase Authentication (which verifies Google's signature server-side).
5. **Post-Auth Guard & Firestore Sync:** `applyVerifiedUser` confirms `emailVerified` and domain match, resolves the user's role (`admin` or `user`), syncs their profile to Firestore `users/{uid}`, reads token timestamps via `getIdTokenResult()`, and unlocks the Dashboard.
6. **Logout:** Clicking **Log out** calls `firebaseSignOut(auth)`, clears React Context state, and returns the user to `/login`.

```text
Login Screen ("Login with Google")
       │
       ▼
Google OAuth 2.0 Account Picker
       │
       ├── Cancelled / Closed ──► Reset loading state cleanly
       │
       └── Token Returned
                 │
                 ▼
       Domain Check (@hbplus.fit)
                 │
                 ├── Invalid (e.g. @gmail.com)
                 │     └─► Reject / Sign Out ─► "Access restricted. Please login using your official domain email."
                 │
                 └── Valid (@hbplus.fit)
                       └─► Sync Firestore profile + assign role ─► Protected Dashboard (/dashboard)
```

## How Domain Restriction Works

Domain validation is intentionally enforced in multiple layers rather than a single UI check:

1. **Strict Domain Parser (`src/utils/domain.js`):**
   `extractEmailDomain()` trims and lowercases the email, verifies there is no whitespace, splits on `@`, and requires `parts.length === 2` with a valid non-empty local part and domain. This blocks spoofed addresses like `attacker@hbplus.fit@gmail.com` or lookalikes like `user@hbplus.fit.evil.com`.
2. **OAuth & Firebase Gates (`src/context/AuthContext.js`):**
   - Rejects disallowed domains right after OAuth returns (via `id_token` claim inspection).
   - Re-verifies `firebaseUser.email` and `firebaseUser.emailVerified` inside `onAuthStateChanged` on every login and page refresh. If an unauthorized session is ever detected, it immediately calls `firebaseSignOut(auth)` and surfaces the restriction error without exposing Dashboard state.
3. **Route & URL Protection (`src/navigation/AppNavigator.js` & `src/components/ProtectedRoute.js`):**
   - Unauthenticated users only have the `Login` screen registered in the navigator.
   - `DashboardScreen` is wrapped in `<ProtectedRoute>` as a component-level guard.
   - On Web, direct browser navigation to `/dashboard` while signed out triggers a `history.replaceState` redirect back to `/login`.
4. **Database Security Rules (`firestore.rules`):**
   - Firestore rules require `request.auth.token.email_verified == true` and `request.auth.token.email.matches('.*@hbplus\\.fit$')`, preventing unauthorized reads or writes directly against Firestore APIs.

## Token Handling & State Management

- Authentication tokens are never manually persisted to `localStorage` or custom storage keys.
- **Web** relies on Firebase Auth SDK's built-in IndexedDB persistence (`src/config/firebaseAuth.web.js`).
- **Mobile** initializes Firebase Auth with `getReactNativePersistence(AsyncStorage)` (`src/config/firebaseAuth.native.js`), safely handling Fast Refresh `auth/already-initialized` reloads.
- Session token status (`provider`, `issuedAt`, `expiresAt`) is queried via `getIdTokenResult()` for visibility on the Dashboard without exposing raw JWT strings.

## Deployment (Netlify)

`netlify.toml` is already configured for Expo's Metro web export:

```toml
[build]
  command = "npx expo export --platform web"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

### Deploy Steps

1. Push the repository to GitHub (`.env` is gitignored).
2. In Netlify, import the GitHub repository (build command and `dist` publish directory are picked up from `netlify.toml`).
3. Add all `EXPO_PUBLIC_*` environment variables from `.env.example` under **Site configuration → Environment variables**.
4. Trigger a deploy, then add the live `https://<your-site>.netlify.app` URL to:
   - Firebase Console → **Authentication → Settings → Authorized domains**
   - Google Cloud Console → **Credentials → Web OAuth Client** (Authorized JavaScript origins & Authorized redirect URIs)
