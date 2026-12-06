import { Activity, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import type { ActivityEvent } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface ActivityFeedProps {
  activities: ActivityEvent[];
}

const iconMap = {
  trade_executed: CheckCircle,
  order_placed: Activity,
  position_closed: CheckCircle,
  error: XCircle,
  system: AlertCircle,
};

const colorMap = {
  trade_executed: 'text-green-500',
  order_placed: 'text-blue-500',
  position_closed: 'text-green-500',
  error: 'text-red-500',
  system: 'text-yellow-500',
};

export function ActivityFeed({ activities }: ActivityFeedProps) {
  return (
    <div className="space-y-4">
      {activities.map((activity) => {
        const Icon = iconMap[activity.type] ?? AlertCircle;
        const color = colorMap[activity.type] ?? 'text-muted-foreground';

        return (
          <div key={activity.id} className="flex gap-3 items-start">
            <div className={cn("p-1.5 rounded-full bg-accent", color)}>
              <Icon className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm">{activity.message}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {formatDate(activity.timestamp)}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
