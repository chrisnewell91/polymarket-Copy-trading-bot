import { useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { TimeRange } from '@/lib/types';
import { usePerformanceData } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';

export function PerformanceChart() {
  const [timeRange, setTimeRange] = useState<TimeRange>('7d');
  const { data: performanceData = [], isLoading } = usePerformanceData(timeRange);

  const chartData = useMemo(
    () =>
      performanceData.reduce<Array<{ time: string; pnl: number; volume: number }>>(
        (points, item) => {
          const pnl = (points.length > 0 ? points[points.length - 1].pnl : 0) + item.pnl;
          return [
            ...points,
            {
              time: new Date(item.timestamp).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              }),
              pnl,
              volume: item.volume,
            },
          ];
        },
        []
      ),
    [performanceData]
  );

  const chartConfig = {
    pnl: {
      label: 'P&L',
      color: 'hsl(var(--chart-1))',
    },
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Performance</CardTitle>
        <Tabs value={timeRange} onValueChange={(v) => setTimeRange(v as TimeRange)}>
          <TabsList>
            <TabsTrigger value="24h">24h</TabsTrigger>
            <TabsTrigger value="7d">7d</TabsTrigger>
            <TabsTrigger value="30d">30d</TabsTrigger>
            <TabsTrigger value="all">All</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="h-[300px] flex items-center justify-center text-muted-foreground">
            Loading...
          </div>
        ) : (
          <ChartContainer config={chartConfig} className="h-[300px] w-full">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="fillPnL" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-chart-1)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="time"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                className="text-xs"
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                className="text-xs"
                tickFormatter={(value) => formatCurrency(Number(value))}
              />
              <ChartTooltip
                content={<ChartTooltipContent valueFormatter={(value) => formatCurrency(value)} />}
              />
              <Area
                dataKey="pnl"
                type="monotone"
                fill="url(#fillPnL)"
                fillOpacity={0.4}
                stroke="var(--color-chart-1)"
                strokeWidth={2}
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
