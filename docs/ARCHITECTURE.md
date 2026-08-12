# Tipit Architecture

## Backend

- FastAPI REST under `/api/v1`
- JWT auth (email + mock SSO Google/Apple/X)
- SQLAlchemy models mapped to MySQL
- Tip service creates immediate payout splits (`tip_splits`) according to venue `tip_mode`

## Frontend

- Expo Router file-based navigation
- Auth context + AsyncStorage token
- Tipper: onboarding → home → tip flow → history
- Owner: venue CRUD-lite, tipees, reports

## Branding

- Primary red `#E30613`
- Navy `#1A2332`
- Wordmark Tipit with red **i**
- Fonts: Outfit (display) + Nunito (UI)
