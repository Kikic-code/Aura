# Aura Frontend - Multi-Page Dashboard

## Directory Structure

````
src/
├── pages/              # Page components (one per route)
│   ├── Login.jsx       # Authentication page
│   ├── Dashboard.jsx   # Home dashboard (protected)
│   ├── Sentiment.jsx   # Sentiment analysis page (coming soon)
│   ├── Aspects.jsx     # Aspect analysis page (coming soon)
│   ├── Alerts.jsx      # Alerts & AI suggestions (coming soon)
│   └── Compare.jsx     # Brand comparison (coming soon)
│
├── components/         # Reusable React components
│   ├── ProtectedRoute.jsx   # Route guard for authenticated pages
│   ├── Sidebar.jsx         # Navigation sidebar
│   ├── Chart*.jsx          # Chart components (Recharts)
│   └── Card*.jsx           # UI card components
│
├── styles/             # CSS stylesheets
│   ├── theme.css       # Global variables & theme
│   ├── login.css       # Login page styles
│   ├── dashboard.css   # Dashboard styles
│   └── components.css  # Component styles
│
├── App.jsx             # Router setup
├── main.jsx            # Vite entry point
└── index.css           # Base styles

## Installation

### 1. Install Dependencies

```bash
npm install
npm install react-router-dom recharts lucide-react
````

### 2. Environment Setup

```bash
cp .env.example .env
```

Then update `.env` with:

- `VITE_GOOGLE_CLIENT_ID` (from Google Cloud Console)
- `VITE_API_BASE_URL` (usually http://localhost:8000)

### 3. Run Development Server

```bash
npm run dev
```

Visit: **http://localhost:5173**

## Pages Overview

| Route        | Component | Purpose                 | Auth Required |
| ------------ | --------- | ----------------------- | ------------- |
| `/`          | Login     | Google OAuth login      | ❌ No         |
| `/dashboard` | Dashboard | Home, metrics, alerts   | ✅ Yes        |
| `/sentiment` | Sentiment | Pie/timeline charts     | ✅ Yes        |
| `/aspects`   | Aspects   | Heatmap, bar charts     | ✅ Yes        |
| `/alerts`    | Alerts    | AI alerts & suggestions | ✅ Yes        |
| `/compare`   | Compare   | Multi-brand comparison  | ✅ Yes        |

## Authentication Flow

1. User visits `/` → sees Login page
2. User clicks "Sign in with Google"
3. Google OAuth popup → user grants permission
4. Frontend sends user data to backend `/auth/google`
5. Backend returns JWT token
6. Token stored in localStorage
7. User redirected to `/dashboard`
8. Protected routes check token validity

## Component Anatomy

### Protected Route

```jsx
<ProtectedRoute>
  <Dashboard />
</ProtectedRoute>
```

### Sidebar (All pages except Login)

- Logo + navigation links
- User avatar + logout button

### Page Layout Pattern

```
Sidebar | Main Content
        ├─ Header
        ├─ Content Area
        └─ Footer
```

## Styling Strategy

- **theme.css**: CSS variables for colors, spacing, typography
- **Component-specific**: Each page has its own CSS file
- **Responsive**: Mobile-first design (320px and up)

## Next Steps

1. Build Dashboard page (Page 2)
2. Build Sentiment Analysis page (Page 3)
3. Build Aspect Analysis page (Page 4)
4. Build Alerts page (Page 5)
5. Build Compare Brands page (Page 6)
6. Integrate real data from backend
7. Add data visualization with Recharts
