# Project Structure

## Root Layout

```
AI character frontend/
├── .kiro/                    # Kiro config and steering
├── frontend-design/          # Main application source (Vite + React)
├── docx_extracted/           # Extracted content from the technical doc
├── doc_text.txt              # Plain text version of technical documentation
└── Frontend Technical Documentation...docx  # Product requirements document
```

## Application Source (`frontend-design/`)

```
frontend-design/
├── src/
│   ├── main.tsx              # Entry point, mounts App
│   ├── app/
│   │   ├── App.tsx           # Root component (all views currently in one file)
│   │   └── components/
│   │       ├── ui/           # shadcn/ui primitives (button, card, dialog, etc.)
│   │       └── figma/        # Figma-imported helper components
│   ├── styles/
│   │   ├── tailwind.css      # Tailwind v4 entry point
│   │   ├── theme.css         # Design tokens (CSS custom properties)
│   │   ├── fonts.css         # Font imports
│   │   ├── globals.css       # Global overrides (currently empty)
│   │   └── index.css         # Style aggregation
│   └── imports/              # Static image assets and pasted content
├── guidelines/
│   └── Guidelines.md         # Design system guidelines template
├── index.html                # Vite HTML entry
├── package.json
├── postcss.config.mjs        # PostCSS (empty, Tailwind v4 handles it)
└── pnpm-workspace.yaml
```

## Key Conventions

- All application code lives under `frontend-design/src/`
- UI primitives (shadcn pattern) go in `src/app/components/ui/`
- Feature/page components should go in `src/app/components/` or dedicated page folders
- Design tokens are centralized in `src/styles/theme.css` using CSS custom properties
- The main App.tsx currently contains all views inline — plan is to extract into separate page/component files
- Static assets and images are in `src/imports/`

## Design Token Architecture

Colors are defined as CSS variables in `:root` (dark theme by default):
- `--primary`: `#ec4899` (pink)
- `--background`: `#131313` (near-black)
- `--card`: `#1e1e1e`
- `--foreground`: `#ffffff`
- `--muted-foreground`: `#9ca3af`
- `--border`: `rgba(255, 255, 255, 0.08)`

The App.tsx also defines a local `C` design token object for inline styles with values like `primary`, `primaryHover`, `gradient`, `customBlack`, `bodyColor`, `paraColor`.
