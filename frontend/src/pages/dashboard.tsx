import { Wallet, TrendingUp, LayoutList, Target } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/stat-card';
import { PositionsTable } from '@/components/positions-table';
import { ActivityFeed } from '@/components/activity-feed';
import { PerformanceChart } from '@/components/performance-chart';
import { useDashboardStats, usePositions, useActivityFeed } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';

export function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: positions = [], isLoading: positionsLoading } = usePositions();
  const { data: activities = [], isLoading: activitiesLoading } = useActivityFeed(10);

  if (statsLoading || positionsLoading || activitiesLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">Loading dashboard...</p>
      </div>
    );
  }

  if (!stats) {
    return <div>Error loading dashboard</div>;
  }

  return (
    <div className="space-y-6 p-6">
      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total P&L"
          value={formatCurrency(stats.totalPnL)}
          change={stats.totalPnLPercentage}
          changeLabel="vs last period"
          icon={TrendingUp}
        />
        <StatCard
          title="Balance"
          value={formatCurrency(stats.balance)}
          icon={Wallet}
        />
        <StatCard
          title="Active Positions"
          value={stats.activePositions}
          icon={LayoutList}
        />
        <StatCard
          title="Success Rate"
          value={`${stats.successRate}%`}
          icon={Target}
        />
      </div>

      {/* Performance Chart */}
      <PerformanceChart />

      {/* Two Column Layout */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Active Positions */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Active Positions</CardTitle>
            </CardHeader>
            <CardContent>
              <PositionsTable positions={positions} />
            </CardContent>
          </Card>
        </div>

        {/* Activity Feed */}
        <div>
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <ActivityFeed activities={activities} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
