import { useState } from 'react';
import { Copy, Plus, X, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useBotConfig, useUpdateBotConfig } from '@/lib/api';
import { shortenAddress } from '@/lib/utils';

export function Traders() {
  const { data: config, isLoading } = useBotConfig();
  const updateConfig = useUpdateBotConfig();
  const [newAddress, setNewAddress] = useState('');

  if (isLoading || !config) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">Loading traders...</p>
      </div>
    );
  }

  function handleAdd() {
    const trimmed = newAddress.trim();
    if (!trimmed || !config) return;
    if (config.traders.includes(trimmed)) return;
    updateConfig.mutate({ traders: [...config.traders, trimmed] });
    setNewAddress('');
  }

  function handleRemove(address: string) {
    if (!config) return;
    updateConfig.mutate({ traders: config.traders.filter((t) => t !== address) });
  }

  function handleCopy(address: string) {
    navigator.clipboard.writeText(address);
  }

  return (
    <div className="space-y-6 p-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Add Trader
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              placeholder="Enter wallet address..."
              value={newAddress}
              onChange={(e) => setNewAddress(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            />
            <Button
              onClick={handleAdd}
              disabled={!newAddress.trim() || updateConfig.isPending}
            >
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            Tracked Traders ({config.traders.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {config.traders.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No traders being tracked
            </p>
          ) : (
            <div className="space-y-2">
              {config.traders.map((address) => (
                <div
                  key={address}
                  className="flex items-center justify-between rounded-md border px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-sm font-medium">
                      {shortenAddress(address)}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {address}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleCopy(address)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleRemove(address)}
                      disabled={updateConfig.isPending}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
