import { useState } from 'react';
import { Save } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useBotConfig, useUpdateBotConfig } from '@/lib/api';
import type { BotConfig, CopyStrategy } from '@/lib/types';

export function Settings() {
  const { data: config, isLoading, isError, refetch } = useBotConfig();
  const updateConfig = useUpdateBotConfig();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">Loading settings...</p>
      </div>
    );
  }

  if (isError || !config) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3">
        <p className="text-muted-foreground">Could not load settings.</p>
        <Button variant="outline" onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  const formKey = `${config.strategy}:${config.copySize}:${config.maxOrderSize}:${config.minOrderSize}`;

  return (
    <SettingsForm
      key={formKey}
      config={config}
      isPending={updateConfig.isPending}
      onSave={(next) => updateConfig.mutate(next)}
    />
  );
}

function SettingsForm({
  config,
  isPending,
  onSave,
}: {
  config: BotConfig;
  isPending: boolean;
  onSave: (next: Partial<BotConfig>) => void;
}) {
  const [strategy, setStrategy] = useState<CopyStrategy>(config.strategy);
  const [copySize, setCopySize] = useState(String(config.copySize));
  const [maxOrderSize, setMaxOrderSize] = useState(String(config.maxOrderSize));
  const [minOrderSize, setMinOrderSize] = useState(String(config.minOrderSize));
  const [formError, setFormError] = useState<string | null>(null);

  function handleSave() {
    const copySizeNum = Number(copySize);
    const maxOrderNum = Number(maxOrderSize);
    const minOrderNum = Number(minOrderSize);
    if (!Number.isFinite(copySizeNum) || copySizeNum < 0) {
      setFormError('Copy size must be a number zero or greater.');
      return;
    }
    if (!Number.isFinite(maxOrderNum) || maxOrderNum <= 0) {
      setFormError('Max order size must be a positive number.');
      return;
    }
    if (!Number.isFinite(minOrderNum) || minOrderNum <= 0) {
      setFormError('Min order size must be a positive number.');
      return;
    }
    if (minOrderNum > maxOrderNum) {
      setFormError('Min order size cannot be greater than max order size.');
      return;
    }
    setFormError(null);
    onSave({
      strategy,
      copySize: copySizeNum,
      maxOrderSize: maxOrderNum,
      minOrderSize: minOrderNum,
    });
  }

  return (
    <div className="space-y-6 p-6">
      <Card>
        <CardHeader>
          <CardTitle>Copy Strategy</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">
              Strategy
            </label>
            <Select value={strategy} onValueChange={(v) => setStrategy(v as CopyStrategy)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PERCENTAGE">Percentage</SelectItem>
                <SelectItem value="FIXED">Fixed</SelectItem>
                <SelectItem value="ADAPTIVE">Adaptive</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">
              Copy Size (%)
            </label>
            <Input
              type="number"
              value={copySize}
              onChange={(e) => setCopySize(e.target.value)}
              min={0}
              step={1}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Order Limits</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">
              Max Order Size ($)
            </label>
            <Input
              type="number"
              value={maxOrderSize}
              onChange={(e) => setMaxOrderSize(e.target.value)}
              min={0}
              step={1}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">
              Min Order Size ($)
            </label>
            <Input
              type="number"
              value={minOrderSize}
              onChange={(e) => setMinOrderSize(e.target.value)}
              min={0}
              step={1}
            />
          </div>
        </CardContent>
      </Card>

      {formError && <p className="text-sm text-destructive">{formError}</p>}

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={isPending}>
          <Save className="h-4 w-4" />
          {isPending ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>
    </div>
  );
}
