# This ChatGPT App makes ChatGPT Apps

Full project here: https://usefractal.dev

MCP server workspace for a Fractal hackathon prototype.

The primary app lives in `fractal-hackathon-project/` and exposes a planning workflow for ChatGPT/MCP apps, including a rich `plan-app` widget and Fractal project bootstrapping tools.

## Repository layout

- `fractal-hackathon-project/`: main project (active)
- `fractal-hackathon-project-backup/`: backup snapshot of an earlier iteration
- `package-lock.json`: root lockfile only (no root package scripts)

## What the main app does

`fractal-hackathon-project/index.ts` starts an MCP server named **Fractal App Planner** with these tools:

- `plan-app`: creates or updates planning widget state (`initial-plan` and `set-tool-design` modes)
- `continue-in-fractal`: creates a Fractal project from a generated plan
- `check-fractal-project-status`: polls project creation status by `statusUrl`

It also serves:

- `/.well-known/oauth-protected-resource` for OAuth protected resource metadata
- `/.well-known/openai-apps-challenge` when `OPENAI_APPS_CHALLENGE_TOKEN` is set

## Quick start

Run from the main project directory:

```bash
cd fractal-hackathon-project
npm install
npm run dev
```

Open the inspector at:

- `http://localhost:3000/inspector`

## Scripts (main project)

From `fractal-hackathon-project/`:

- `npm run dev`: start dev server with hot reload
- `npm run build`: build the server
- `npm run start`: run the built server
- `npm run deploy`: deploy with `mcp-use`

## Environment variables

Optional variables used by `fractal-hackathon-project/index.ts`:

- `MCP_URL` (default: `http://localhost:3000`)
- `FRACTAL_BACKEND_URL` (default: `https://api.usefractal.dev`)
- `FRACTAL_APP_URL` (default: `https://app.usefractal.dev`)
- `WORKOS_AUTHORIZATION_SERVER` (default: internal staging auth URL)
- `OPENAI_APPS_CHALLENGE_TOKEN` (enables challenge endpoint)

## Notes

- The backup project is useful as a reference, but development should target `fractal-hackathon-project/`.
- The UI resources and widget code live under `fractal-hackathon-project/resources/`.
