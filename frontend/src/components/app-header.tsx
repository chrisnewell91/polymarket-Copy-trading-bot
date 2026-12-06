import { Wallet } from 'lucide-react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Switch } from '@/components/ui/switch';
import { useBotConfig, useDashboardStats, useToggleBotStatus } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import type { BotStatus } from '@/lib/types';

const statusLabel: Record<BotStatus, string> = {
  running: 'Running',
  stopped: 'Stopped',
  paused: 'Paused',
  error: 'Error',
};

const statusColor: Record<BotStatus, string> = {
  running: 'bg-green-500',
  stopped: 'bg-gray-500',
  paused: 'bg-yellow-500',
  error: 'bg-red-500',
};

export function AppHeader() {
  const { data: config } = useBotConfig();
  const { data: stats } = useDashboardStats();
  const toggleStatus = useToggleBotStatus();
  const status: BotStatus = config?.status ?? 'stopped';

  const handleToggle = (checked: boolean) => {
    toggleStatus.mutate(checked ? 'running' : 'stopped');
  };

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-card px-6">
      <SidebarTrigger />
      
      <div className="flex-1 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className={`h-2 w-2 rounded-full ${statusColor[status]}`} />
            <span className="text-sm font-medium">
              {statusLabel[status]}
            </span>
          </div>
          
          <div className="h-6 w-px bg-border" />
          
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm data-text font-semibold">
              {stats ? formatCurrency(stats.balance) : '—'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Bot Status</span>
            <Switch
              checked={status === 'running'}
              onCheckedChange={handleToggle}
              disabled={toggleStatus.isPending || !config}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
