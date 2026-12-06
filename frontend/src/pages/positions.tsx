import { LayoutList, DollarSign, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/stat-card';
import { PositionsTable } from '@/components/positions-table';
import { usePositions } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';

export function Positions() {
  const { data: positions = [], isLoading, isError, refetch } = usePositions();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">Loading positions...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3">
        <p className="text-muted-foreground">Could not load positions.</p>
        <button className="text-sm underline" onClick={() => refetch()}>Retry</button>
      </div>
    );
  }

  const totalInvested = positions.reduce((sum, p) => sum + p.size, 0);
  const totalPnl = positions.reduce((sum, p) => sum + p.pnl, 0);

  return (
    <div className="space-y-6 p-6">
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          title="Total Positions"
          value={positions.length}
          icon={LayoutList}
        />
        <StatCard
          title="Total Invested"
          value={formatCurrency(totalInvested)}
          icon={DollarSign}
        />
        <StatCard
          title="Total P&L"
          value={formatCurrency(totalPnl)}
          change={totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0}
          changeLabel="overall"
          icon={TrendingUp}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Positions</CardTitle>
        </CardHeader>
        <CardContent>
          {positions.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No open positions
            </p>
          ) : (
            <PositionsTable positions={positions} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
