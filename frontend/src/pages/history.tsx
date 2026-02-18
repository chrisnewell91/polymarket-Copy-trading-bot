import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ActivityFeed } from '@/components/activity-feed';
import { useTradeHistory, useActivityFeed } from '@/lib/api';
import { formatCurrency, formatDate, shortenAddress } from '@/lib/utils';

const statusVariant: Record<string, 'default' | 'destructive' | 'secondary'> = {
  success: 'default',
  failed: 'destructive',
  pending: 'secondary',
};

export function History() {
  const { data: trades = [], isLoading: tradesLoading } = useTradeHistory();
  const { data: activities = [], isLoading: activitiesLoading } = useActivityFeed();

  if (tradesLoading || activitiesLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">Loading history...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <Card>
        <CardHeader>
          <CardTitle>Trade History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Trader</TableHead>
                  <TableHead>Market</TableHead>
                  <TableHead>Side</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trades.map((trade) => (
                  <TableRow key={trade.id}>
                    <TableCell className="font-mono text-sm">
                      {shortenAddress(trade.trader)}
                    </TableCell>
                    <TableCell className="font-medium max-w-[200px] truncate">
                      {trade.market}
                    </TableCell>
                    <TableCell>
                      <Badge variant={trade.side === 'YES' ? 'default' : 'secondary'}>
                        {trade.side}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right data-text">
                      {formatCurrency(trade.amount)}
                    </TableCell>
                    <TableCell className="text-right data-text">
                      {trade.price.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[trade.status]}>
                        {trade.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {formatDate(trade.timestamp)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Activity Log</CardTitle>
        </CardHeader>
        <CardContent>
          <ActivityFeed activities={activities} />
        </CardContent>
      </Card>
    </div>
  );
}
