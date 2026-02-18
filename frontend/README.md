# Polymarket Copy Trading Bot - Frontend Dashboard

A modern, professional web dashboard for monitoring and controlling the Polymarket copy trading bot.

## Features

- **Real-time Dashboard**: Monitor bot status, P&L, active positions, and success rate
- **Performance Charts**: Visualize trading performance over different time periods (24h, 7d, 30d, All)
- **Position Management**: View and manage active trading positions
- **Activity Feed**: Track recent trades, orders, and system events
- **Bot Controls**: Start/stop the trading bot with a simple toggle
- **Dark Theme**: Professional dark theme optimized for trading data

## Tech Stack

- **React 19** with TypeScript
- **Vite** - Fast build tool
- **Tailwind CSS v4** - Utility-first styling
- **shadcn/ui** - High-quality component library
- **TanStack Query** - Data fetching and caching
- **React Router v7** - Client-side routing
- **Recharts** - Data visualization
- **Lucide Icons** - Beautiful icons

## Getting Started

### Prerequisites

- Node.js 20+ installed
- npm or yarn package manager

### Installation

```bash
cd frontend
npm install
```

### Development

Start the development server:

```bash
npm run dev
```

The dashboard will be available at `http://localhost:5173`

### Build

Build for production:

```bash
npm run build
```

Preview production build:

```bash
npm run preview
```

## Project Structure

```
frontend/
├── src/
│   ├── components/        # Reusable UI components
│   │   ├── ui/           # shadcn/ui components
│   │   ├── stat-card.tsx
│   │   ├── positions-table.tsx
│   │   ├── activity-feed.tsx
│   │   ├── performance-chart.tsx
│   │   ├── app-sidebar.tsx
│   │   └── app-header.tsx
│   ├── pages/            # Page components
│   │   └── dashboard.tsx
│   ├── lib/              # Utilities and configs
│   │   ├── types.ts      # TypeScript types
│   │   ├── api.ts        # API hooks
│   │   ├── mock-data.ts  # Mock data for development
│   │   └── utils.ts      # Utility functions
│   ├── App.tsx           # Main app component
│   └── index.css         # Global styles and theme
└── package.json
```

## API Integration

Currently using mock data. To connect to the actual backend:

1. Update the API functions in `src/lib/api.ts`
2. Replace mock data fetching with actual API calls to `http://localhost:3000/api`
3. The proxy is already configured in `vite.config.ts`

Example:

```typescript
export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: async (): Promise<DashboardStats> => {
      const response = await fetch('/api/dashboard/stats');
      return response.json();
    },
    refetchInterval: 5000,
  });
}
```

## Features Overview

### Dashboard Page
- **Stats Cards**: Total P&L, Balance, Active Positions, Success Rate
- **Performance Chart**: Interactive chart with time range selection
- **Positions Table**: Live view of all active positions with P&L
- **Activity Feed**: Real-time updates of bot actions

### Theme Customization

The app uses a dark trading theme with custom colors defined in `src/index.css`:

- Primary: Blue (`#3b82f6`)
- Success/Profit: Green (`#10b981` / `#22c55e`)
- Danger/Loss: Red (`#ef4444`)
- Warning: Yellow (`#f59e0b` / `#fbbf24`)

Modify these values in the CSS variables to customize the theme.

## Development Notes

- All components use TypeScript for type safety
- Data fetching uses TanStack Query for caching and real-time updates
- shadcn/ui components are customizable and built on Radix UI
- The app automatically refreshes data every 3-5 seconds
- Responsive design works on desktop, tablet, and mobile

## Future Enhancements

- [ ] Complete Positions, History, Traders, and Settings pages
- [ ] Add authentication/login
- [ ] Implement WebSocket for real-time updates
- [ ] Add position close/edit functionality
- [ ] Export data to CSV
- [ ] Add more detailed charts and analytics
- [ ] Notifications and alerts system
- [ ] Multi-language support

## License

ISC
