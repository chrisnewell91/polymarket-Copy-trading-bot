import {
    calculateOrderSize,
    getTradeMultiplier,
    validateCopyStrategyConfig,
    validateLegacyCopyPercentage,
    parseCopyStrategyName,
    getRecommendedConfig,
    parseTieredMultipliers,
    CopyStrategy,
    type CopyStrategyConfig,
    type OrderSizeCalculation,
} from '../../config/copyStrategy';

describe('Copy Strategy Configuration', () => {
    describe('calculateOrderSize', () => {
        const baseConfig: CopyStrategyConfig = {
            strategy: CopyStrategy.PERCENTAGE,
            copySize: 10.0,
            maxOrderSizeUSD: 100.0,
            minOrderSizeUSD: 1.0,
        };

        it('should calculate percentage-based order size correctly', () => {
            const result: OrderSizeCalculation = calculateOrderSize(
                baseConfig,
                100.0, // traderOrderSize
                50.0, // availableBalance
                0 // currentPositionSize
            );

            expect(result.traderOrderSize).toBe(100.0);
            expect(result.baseAmount).toBe(10.0); // 10% of 100
            expect(result.finalAmount).toBe(10.0);
            expect(result.strategy).toBe(CopyStrategy.PERCENTAGE);
            expect(result.cappedByMax).toBe(false);
            expect(result.reducedByBalance).toBe(false);
            expect(result.belowMinimum).toBe(false);
            expect(result.reasoning).toContain("10% of trader's $100.00 = $10.00");
        });

        it('should calculate fixed amount correctly', () => {
            const fixedConfig: CopyStrategyConfig = {
                ...baseConfig,
                strategy: CopyStrategy.FIXED,
                copySize: 25.0,
            };

            const result = calculateOrderSize(fixedConfig, 100.0, 50.0, 0);

            expect(result.baseAmount).toBe(25.0);
            expect(result.finalAmount).toBe(25.0);
            expect(result.reasoning).toContain('Fixed amount: $25.00');
        });

        it('should calculate adaptive percentage correctly', () => {
            const adaptiveConfig: CopyStrategyConfig = {
                ...baseConfig,
                strategy: CopyStrategy.ADAPTIVE,
                copySize: 10.0,
                adaptiveMinPercent: 5.0,
                adaptiveMaxPercent: 15.0,
                adaptiveThreshold: 200.0,
            };

            // Small order ($50 < $200 threshold): percentage scales toward 15%.
            // 10% of $50 would be $5; the higher adaptive percentage is above that.
            const smallOrder = calculateOrderSize(adaptiveConfig, 50.0, 100.0, 0);
            expect(smallOrder.baseAmount).toBeGreaterThan(5.0);

            // Large order ($500 is 2.5x the $200 threshold): percentage is already minPercent (5%).
            // 5% of $500 = $25, which is below the flat 10% ($50) and not below $5.
            const largeOrder = calculateOrderSize(adaptiveConfig, 500.0, 100.0, 0);
            expect(largeOrder.baseAmount).toBeCloseTo(25.0);
            expect(largeOrder.baseAmount).toBeLessThan(50.0);
        });

        it('should apply maximum order size limit', () => {
            const result = calculateOrderSize(
                { ...baseConfig, maxOrderSizeUSD: 5.0 },
                100.0, // traderOrderSize
                50.0, // availableBalance
                0 // currentPositionSize
            );

            expect(result.finalAmount).toBe(5.0);
            expect(result.cappedByMax).toBe(true);
            expect(result.reasoning).toContain('Capped at max $5.00');
        });

        it('should apply balance reduction', () => {
            const result = calculateOrderSize(
                baseConfig,
                100.0, // traderOrderSize
                5.0, // availableBalance (insufficient)
                0 // currentPositionSize
            );

            expect(result.finalAmount).toBe(4.95); // 5.0 * 0.99
            expect(result.reducedByBalance).toBe(true);
            expect(result.reasoning).toContain('Reduced to fit balance');
        });

        it('should apply position size limit', () => {
            const configWithPositionLimit: CopyStrategyConfig = {
                ...baseConfig,
                maxPositionSizeUSD: 50.0,
            };

            const result = calculateOrderSize(
                configWithPositionLimit,
                100.0, // traderOrderSize
                100.0, // availableBalance
                45.0 // currentPositionSize (45 + 10 > 50)
            );

            expect(result.finalAmount).toBe(5.0); // 50 - 45
            expect(result.reasoning).toContain('Reduced to fit position limit');
        });

        it('should skip orders below minimum size', () => {
            const result = calculateOrderSize(
                { ...baseConfig, minOrderSizeUSD: 20.0 },
                100.0, // traderOrderSize
                50.0, // availableBalance
                0 // currentPositionSize
            );

            expect(result.finalAmount).toBe(0);
            expect(result.belowMinimum).toBe(true);
            expect(result.reasoning).toContain('Below minimum $20.00');
        });

        it('should apply tiered multipliers', () => {
            const configWithTiers: CopyStrategyConfig = {
                ...baseConfig,
                tieredMultipliers: [
                    { min: 0, max: 50, multiplier: 2.0 },
                    { min: 50, max: 200, multiplier: 1.0 },
                    { min: 200, max: null, multiplier: 0.5 },
                ],
            };

            // Small trade: 10% of $25 = $2.50, times the 2x tier = $5
            const smallTrade = calculateOrderSize(configWithTiers, 25.0, 100.0, 0);
            expect(smallTrade.finalAmount).toBe(5.0);

            // Medium trade: 10% of $100 = $10, times the 1x tier = $10
            const mediumTrade = calculateOrderSize(configWithTiers, 100.0, 100.0, 0);
            expect(mediumTrade.finalAmount).toBe(10.0);

            // Large trade: 10% of $300 = $30, times the 0.5x tier = $15
            const largeTrade = calculateOrderSize(configWithTiers, 300.0, 100.0, 0);
            expect(largeTrade.finalAmount).toBe(15.0);
        });
    });

    describe('getTradeMultiplier', () => {
        it('should return 1.0 when no multipliers configured', () => {
            const config: CopyStrategyConfig = {
                strategy: CopyStrategy.PERCENTAGE,
                copySize: 10.0,
                maxOrderSizeUSD: 100.0,
                minOrderSizeUSD: 1.0,
            };

            expect(getTradeMultiplier(config, 100.0)).toBe(1.0);
        });

        it('should use legacy single multiplier', () => {
            const config: CopyStrategyConfig = {
                strategy: CopyStrategy.PERCENTAGE,
                copySize: 10.0,
                maxOrderSizeUSD: 100.0,
                minOrderSizeUSD: 1.0,
                tradeMultiplier: 1.5,
            };

            expect(getTradeMultiplier(config, 100.0)).toBe(1.5);
        });

        it('should apply tiered multipliers correctly', () => {
            const config: CopyStrategyConfig = {
                strategy: CopyStrategy.PERCENTAGE,
                copySize: 10.0,
                maxOrderSizeUSD: 100.0,
                minOrderSizeUSD: 1.0,
                tieredMultipliers: [
                    { min: 0, max: 50, multiplier: 2.0 },
                    { min: 50, max: 200, multiplier: 1.0 },
                    { min: 200, max: null, multiplier: 0.5 },
                ],
            };

            expect(getTradeMultiplier(config, 25.0)).toBe(2.0);
            expect(getTradeMultiplier(config, 100.0)).toBe(1.0);
            expect(getTradeMultiplier(config, 300.0)).toBe(0.5);
        });

        it('should prioritize tiered multipliers over legacy multiplier', () => {
            const config: CopyStrategyConfig = {
                strategy: CopyStrategy.PERCENTAGE,
                copySize: 10.0,
                maxOrderSizeUSD: 100.0,
                minOrderSizeUSD: 1.0,
                tradeMultiplier: 1.5,
                tieredMultipliers: [{ min: 0, max: 100, multiplier: 2.0 }],
            };

            expect(getTradeMultiplier(config, 50.0)).toBe(2.0);
        });
    });

    describe('validateCopyStrategyConfig', () => {
        it('should validate valid configuration', () => {
            const config: CopyStrategyConfig = {
                strategy: CopyStrategy.PERCENTAGE,
                copySize: 10.0,
                maxOrderSizeUSD: 100.0,
                minOrderSizeUSD: 1.0,
            };

            const errors = validateCopyStrategyConfig(config);
            expect(errors).toHaveLength(0);
        });

        it('should reject invalid copySize', () => {
            const config: CopyStrategyConfig = {
                strategy: CopyStrategy.PERCENTAGE,
                copySize: -5.0,
                maxOrderSizeUSD: 100.0,
                minOrderSizeUSD: 1.0,
            };

            const errors = validateCopyStrategyConfig(config);
            expect(errors).toContain('copySize must be positive');
        });

        it('should reject percentage > 100', () => {
            const config: CopyStrategyConfig = {
                strategy: CopyStrategy.PERCENTAGE,
                copySize: 150.0,
                maxOrderSizeUSD: 100.0,
                minOrderSizeUSD: 1.0,
            };

            const errors = validateCopyStrategyConfig(config);
            expect(errors).toContain('copySize for PERCENTAGE strategy should be <= 100');
        });

        it('should reject invalid limits', () => {
            const config: CopyStrategyConfig = {
                strategy: CopyStrategy.PERCENTAGE,
                copySize: 10.0,
                maxOrderSizeUSD: -10.0,
                minOrderSizeUSD: 1.0,
            };

            const errors = validateCopyStrategyConfig(config);
            expect(errors).toContain('maxOrderSizeUSD must be positive');
        });

        it('should reject min > max order size', () => {
            const config: CopyStrategyConfig = {
                strategy: CopyStrategy.PERCENTAGE,
                copySize: 10.0,
                maxOrderSizeUSD: 50.0,
                minOrderSizeUSD: 100.0,
            };

            const errors = validateCopyStrategyConfig(config);
            expect(errors).toContain('minOrderSizeUSD cannot be greater than maxOrderSizeUSD');
        });

        it('should require adaptive parameters for ADAPTIVE strategy', () => {
            const config: CopyStrategyConfig = {
                strategy: CopyStrategy.ADAPTIVE,
                copySize: 10.0,
                maxOrderSizeUSD: 100.0,
                minOrderSizeUSD: 1.0,
            };

            const errors = validateCopyStrategyConfig(config);
            expect(errors).toContain(
                'ADAPTIVE strategy requires adaptiveMinPercent and adaptiveMaxPercent'
            );
        });

        it('should reject invalid adaptive parameters', () => {
            const config: CopyStrategyConfig = {
                strategy: CopyStrategy.ADAPTIVE,
                copySize: 10.0,
                adaptiveMinPercent: 15.0,
                adaptiveMaxPercent: 5.0,
                maxOrderSizeUSD: 100.0,
                minOrderSizeUSD: 1.0,
            };

            const errors = validateCopyStrategyConfig(config);
            expect(errors).toContain(
                'adaptiveMinPercent cannot be greater than adaptiveMaxPercent'
            );
        });

        it('should reject non-finite copy size from a bad env value', () => {
            const config: CopyStrategyConfig = {
                strategy: CopyStrategy.PERCENTAGE,
                copySize: Number.NaN,
                maxOrderSizeUSD: 100.0,
                minOrderSizeUSD: 1.0,
            };

            const errors = validateCopyStrategyConfig(config);
            expect(errors).toContain('copySize must be positive');
        });

        it('should reject a non-finite order limit', () => {
            const config: CopyStrategyConfig = {
                strategy: CopyStrategy.PERCENTAGE,
                copySize: 10.0,
                maxOrderSizeUSD: Number.NaN,
                minOrderSizeUSD: 1.0,
            };

            const errors = validateCopyStrategyConfig(config);
            expect(errors).toContain('maxOrderSizeUSD must be positive');
        });
    });

    describe('parseCopyStrategyName', () => {
        it('should accept known strategy names regardless of case', () => {
            expect(parseCopyStrategyName('percentage')).toBe(CopyStrategy.PERCENTAGE);
            expect(parseCopyStrategyName('FIXED')).toBe(CopyStrategy.FIXED);
            expect(parseCopyStrategyName(' adaptive ')).toBe(CopyStrategy.ADAPTIVE);
        });

        it('should reject an unknown strategy instead of falling back to PERCENTAGE', () => {
            expect(() => parseCopyStrategyName('ADAPTIV')).toThrow(/Invalid COPY_STRATEGY/);
        });
    });

    describe('validateLegacyCopyPercentage', () => {
        it('accepts a raw percentage at or under 100 after the multiplier is folded in', () => {
            const errors = validateLegacyCopyPercentage(60, 2, {
                strategy: CopyStrategy.PERCENTAGE,
                copySize: 120,
                maxOrderSizeUSD: 100,
                minOrderSizeUSD: 1,
                tradeMultiplier: 2,
            });

            expect(errors).toHaveLength(0);
        });

        it('still rejects a raw percentage above 100', () => {
            const errors = validateLegacyCopyPercentage(150, 1, {
                strategy: CopyStrategy.PERCENTAGE,
                copySize: 150,
                maxOrderSizeUSD: 100,
                minOrderSizeUSD: 1,
            });

            expect(errors).toContain('copySize for PERCENTAGE strategy should be <= 100');
        });
    });

    describe('getRecommendedConfig', () => {
        it('should return conservative config for small balance', () => {
            const config = getRecommendedConfig(300.0);
            expect(config.strategy).toBe(CopyStrategy.PERCENTAGE);
            expect(config.copySize).toBe(5.0);
            expect(config.maxOrderSizeUSD).toBe(20.0);
            expect(config.minOrderSizeUSD).toBe(1.0);
        });

        it('should return balanced config for medium balance', () => {
            const config = getRecommendedConfig(1500.0);
            expect(config.strategy).toBe(CopyStrategy.PERCENTAGE);
            expect(config.copySize).toBe(10.0);
            expect(config.maxOrderSizeUSD).toBe(50.0);
        });

        it('should return adaptive config for large balance', () => {
            const config = getRecommendedConfig(3000.0);
            expect(config.strategy).toBe(CopyStrategy.ADAPTIVE);
            expect(config.copySize).toBe(10.0);
            expect(config.adaptiveMinPercent).toBe(5.0);
            expect(config.adaptiveMaxPercent).toBe(15.0);
        });
    });

    describe('parseTieredMultipliers', () => {
        it('should parse valid tier string', () => {
            const tiers = parseTieredMultipliers('1-10:2.0,10-100:1.0,100+:0.5');
            expect(tiers).toHaveLength(3);
            expect(tiers[0]).toEqual({ min: 1, max: 10, multiplier: 2.0 });
            expect(tiers[1]).toEqual({ min: 10, max: 100, multiplier: 1.0 });
            expect(tiers[2]).toEqual({ min: 100, max: null, multiplier: 0.5 });
        });

        it('should sort tiers by min value', () => {
            const tiers = parseTieredMultipliers('100-200:1.0,1-10:2.0,50-100:1.5');
            expect(tiers[0].min).toBe(1);
            expect(tiers[1].min).toBe(50);
            expect(tiers[2].min).toBe(100);
        });

        it('should handle empty string', () => {
            const tiers = parseTieredMultipliers('');
            expect(tiers).toHaveLength(0);
        });

        it('should throw on invalid format', () => {
            expect(() => parseTieredMultipliers('invalid')).toThrow('Invalid tier format');
        });

        it('should throw on invalid multiplier', () => {
            expect(() => parseTieredMultipliers('1-10:abc')).toThrow('Invalid multiplier');
        });

        it('should throw on negative multiplier', () => {
            expect(() => parseTieredMultipliers('1-10:-1.0')).toThrow('Invalid multiplier');
        });

        it('should throw on overlapping tiers', () => {
            expect(() => parseTieredMultipliers('1-10:1.0,5-15:2.0')).toThrow('Overlapping tiers');
        });

        it('should throw on infinite tier not being last', () => {
            // Input is sorted by min before validation, so the open-ended tier must
            // still not be last after that sort (50+ comes before 100-200).
            expect(() => parseTieredMultipliers('50+:1.0,100-200:2.0')).toThrow(
                'Tier with infinite upper bound must be last'
            );
        });
    });
});
