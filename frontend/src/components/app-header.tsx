import { Wallet } from 'lucide-react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Switch } from '@/components/ui/switch';
import { useBotConfig, useToggleBotStatus } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { useState } from 'react';

export function AppHeader() {
  const { data: config } = useBotConfig();
  const toggleStatus = useToggleBotStatus();
  const [isRunning, setIsRunning] = useState(config?.status === 'running');

  const handleToggle = () => {
    const newStatus = isRunning ? 'stopped' : 'running';
    setIsRunning(!isRunning);
    toggleStatus.mutate(newStatus);
  };

  const statusColor = {
    running: 'bg-green-500',
    stopped: 'bg-gray-500',
    paused: 'bg-yellow-500',
    error: 'bg-red-500',
  }[config?.status || 'stopped'];

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-card px-6">
      <SidebarTrigger />
      
      <div className="flex-1 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className={`h-2 w-2 rounded-full ${statusColor}`} />
            <span className="text-sm font-medium">
              {config?.status === 'running' ? 'Running' : 'Stopped'}
            </span>
          </div>
          
          <div className="h-6 w-px bg-border" />
          
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm data-text font-semibold">
              {formatCurrency(15987.32)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Bot Status</span>
            <Switch
              checked={isRunning}
              onCheckedChange={handleToggle}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
