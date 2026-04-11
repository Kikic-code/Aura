# Aura Frontend

This folder contains the React frontend for the Aura project.

## What is included

- React + Vite application
- Google OAuth login flow using `@react-oauth/google`
- `src/App.jsx` with a simple login/ logout UX

## Setup

1. Open a terminal in `frontend`
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy the example environment file:

   ```bash
   copy .env.example .env
   ```

4. Add your Google OAuth client ID to `.env`:

   ```text
   VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
   ```

5. Start the dev server:

   ```bash
   npm run dev
   ```

## Google OAuth setup

- Create a Google Cloud project
- Configure an OAuth 2.0 Client ID for a Web application
- Set `Authorized JavaScript origins` to `http://localhost:5173`
- Use that client ID in `.env`

## Notes

- This is a frontend-only OAuth flow using Google Identity Services
- If you want GitHub or server-side OAuth later, I can add a backend route for it
