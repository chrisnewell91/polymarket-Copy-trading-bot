import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { DashboardStats, Position, Trade, ActivityEvent, PerformanceData, BotConfig, TimeRange, BotStatus } from './types';
import {  mockStats, mockPositions, mockTrades, mockActivity, mockPerformance, mockBotConfig } from './mock-data';

// Using mock data for now - replace with actual API calls later

export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: async (): Promise<DashboardStats> => {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));
      return mockStats;
    },
    refetchInterval: 5000,
  });
}

export function usePositions() {
  return useQuery({
    queryKey: ['positions'],
    queryFn: async (): Promise<Position[]> => {
      await new Promise(resolve => setTimeout(resolve, 300));
      return mockPositions;
    },
    refetchInterval: 5000,
  });
}

export function useTradeHistory(limit = 50) {
  return useQuery({
    queryKey: ['trades', limit],
    queryFn: async (): Promise<Trade[]> => {
      await new Promise(resolve => setTimeout(resolve, 400));
      return mockTrades;
    },
  });
}

export function useActivityFeed(limit = 20) {
  return useQuery({
    queryKey: ['activity', limit],
    queryFn: async (): Promise<ActivityEvent[]> => {
      await new Promise(resolve => setTimeout(resolve, 200));
      return mockActivity;
    },
    refetchInterval: 3000,
  });
}

export function usePerformanceData(range: TimeRange) {
  return useQuery({
    queryKey: ['performance', range],
    queryFn: async (): Promise<PerformanceData[]> => {
      await new Promise(resolve => setTimeout(resolve, 600));
      return mockPerformance[range];
    },
  });
}

export function useBotConfig() {
  return useQuery({
    queryKey: ['bot', 'config'],
    queryFn: async (): Promise<BotConfig> => {
      await new Promise(resolve => setTimeout(resolve, 300));
      return mockBotConfig;
    },
  });
}

export function useUpdateBotConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (config: Partial<BotConfig>) => {
      await new Promise(resolve => setTimeout(resolve, 500));
      return { success: true, config };
    },
    onSuccess: (_data, config) => {
      // The fetch still returns the static mock. Writing the cache here is what
      // keeps add/remove trader and saved settings on screen after the mutation.
      queryClient.setQueryData<BotConfig>(['bot', 'config'], (current) =>
        current ? { ...current, ...config } : current
      );
    },
  });
}

export function useToggleBotStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (status: BotStatus) => {
      await new Promise(resolve => setTimeout(resolve, 500));
      return { success: true, status };
    },
    onSuccess: (_data, status) => {
      queryClient.setQueryData<BotConfig>(['bot', 'config'], (current) =>
        current ? { ...current, status } : current
      );
    },
  });
}
