import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { EllipsisVertical } from 'lucide-react';
import type { Position } from '@/lib/types';
import { formatCurrency, formatPercentage, formatDate } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface PositionsTableProps {
  positions: Position[];
}

export function PositionsTable({ positions }: PositionsTableProps) {

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Market</TableHead>
            <TableHead>Side</TableHead>
            <TableHead className="text-right">Size</TableHead>
            <TableHead className="text-right">Entry</TableHead>
            <TableHead className="text-right">Current</TableHead>
            <TableHead className="text-right">P&L</TableHead>
            <TableHead className="text-right">Time</TableHead>
            <TableHead className="w-[40px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {positions.map((position) => (
            <TableRow key={position.id}>
              <TableCell className="font-medium max-w-[200px] truncate">
                {position.market}
              </TableCell>
              <TableCell>
                <Badge variant={position.side === 'YES' ? 'default' : 'secondary'}>
                  {position.side}
                </Badge>
              </TableCell>
              <TableCell className="text-right data-text">
                {formatCurrency(position.size)}
              </TableCell>
              <TableCell className="text-right data-text">
                {position.entryPrice.toFixed(2)}
              </TableCell>
              <TableCell className="text-right data-text">
                {position.currentPrice.toFixed(2)}
              </TableCell>
              <TableCell className={cn("text-right data-text font-semibold", position.pnl >= 0 ? "profit" : "loss")}>
                <div>{formatCurrency(position.pnl)}</div>
                <div className="text-xs">
                  {formatPercentage(position.pnlPercentage)}
                </div>
              </TableCell>
              <TableCell className="text-right text-sm text-muted-foreground">
                {formatDate(position.timestamp)}
              </TableCell>
              <TableCell>
                <button className="hover:bg-accent p-1 rounded">
                  <EllipsisVertical className="h-4 w-4" />
                </button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
