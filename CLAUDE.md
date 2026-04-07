# CLAUDE.md

## Project Overview

Sales Prediction Dashboard — React-приложение для анализа и прогнозирования продаж. Включает загрузку данных из PDF, визуализацию конверсий, KPI, прогнозы и скоринг консультантов.

## Tech Stack

- **Framework:** React 19 + Vite 8
- **Language:** JavaScript (JSX), ES modules
- **PDF parsing:** pdfjs-dist
- **Linting:** ESLint 9 с плагинами react-hooks и react-refresh

## Project Structure

```
src/
├── App.jsx              # Main app component
├── main.jsx             # Entry point
├── index.css            # Global styles
├── constants.js         # App constants
├── components/          # UI components (ConvChart, KPIs, PdfDropZone, etc.)
├── data/                # Default data (consultants, meetings, scores)
├── hooks/               # Custom hooks (usePersistedData)
├── parsers/             # PDF/data parsers (aggregateParser, consultantParser, scoresParser)
└── utils/               # Utilities (convUtils, dateUtils, styles)
```

## Commands

- `npm run dev` — запуск dev-сервера (Vite)
- `npm run build` — сборка для продакшена
- `npm run lint` — запуск ESLint
- `npm run preview` — предпросмотр production-сборки

## Code Style

- JSX-компоненты в `.jsx` файлах
- ES modules (`import`/`export`)
- ESLint правило: неиспользуемые переменные — ошибка (кроме начинающихся с заглавной или `_`)
- Без TypeScript
- Функциональные компоненты React с хуками
