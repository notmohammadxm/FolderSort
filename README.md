# FolderSort

FolderSort is a Windows desktop app that uses an OpenAI-compatible AI API to propose a clean folder structure and safe file moves. It is built with Electron, React, TypeScript, Vite, and Framer Motion.

## What it does

1. Select one folder on your computer.
2. Describe the organization you want.
3. FolderSort scans file and folder names plus basic metadata.
4. Your configured AI provider proposes folders and file moves.
5. Review the complete plan, then explicitly approve it.

## Safety model

The AI never receives unrestricted filesystem access. The Electron main process owns all filesystem operations and exposes only a small, allowlisted set of actions.

- The model receives relative paths, entry types, and file sizes. File contents are never read or sent.
- The model can only propose new folders and moves for files found in the selected folder.
- Every move is validated again by the main process before it runs.
- Paths are normalized and checked to remain inside the selected folder.
- Symbolic links are skipped during scans and rejected in operation paths.
- Destination collisions are rejected; existing files are never overwritten.
- The app has no delete tool, shell tool, arbitrary code execution, or external move operation.
- No changes are made until the user approves the plan.

File moves use an exclusive hard-link operation followed by removal of the original directory entry. This avoids overwriting an existing destination. If the second step fails, the original is retained and the duplicate destination is reported for manual review.

## AI provider setup

Open **AI Settings** in the app and enter:

- **API Base URL** — for example, `https://api.openai.com/v1`
- **Model** — for example, `gpt-4o-mini`
- **API Key** — the key for your provider

The API must support the OpenAI-compatible `/chat/completions` endpoint and function/tool calling. The API key is stored using Electron's operating-system secure storage when available. It is never included in the renderer's local storage or sent to any provider other than the configured endpoint.

The provider receives file and folder names and metadata needed to make the plan. Avoid selecting folders containing names you do not want to share with that provider.

## Development

Requirements: Node.js 22 and npm.

```bash
npm install
npm run dev
```

## Windows installer

On Windows:

```bash
npm install
npm run dist:win
```

The installer is written to `release/`.

GitHub Actions also builds the Windows x64 NSIS installer on every push to `main`. The workflow uploads the installer as an artifact and publishes it as a GitHub Release.

## Project structure

- `src/main` — Electron main process, AI client, safe filesystem broker
- `src/preload` — narrow context-bridge API
- `src/renderer` — React interface and animations
- `.github/workflows/build-windows.yml` — Windows installer pipeline

## License

See [LICENSE](LICENSE).
