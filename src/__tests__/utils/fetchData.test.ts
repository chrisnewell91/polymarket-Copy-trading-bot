import axios from 'axios';
import fetchData from '../../utils/fetchData';
import { ENV } from '../../config/env';
import { NetworkError, ApiError } from '../../errors';

jest.mock('../../utils/logger', () => ({
    __esModule: true,
    default: {
        info: jest.fn(),
        warning: jest.fn(),
        error: jest.fn(),
        critical: jest.fn(),
    },
}));

// Mock axios
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

// Mock environment
jest.mock('../../config/env', () => ({
    ENV: {
        NETWORK_RETRY_LIMIT: 3,
        REQUEST_TIMEOUT_MS: 5000,
    },
}));

/**
 * axios.get rejects with AxiosError. jest.mock('axios') replaces isAxiosError
 * with a stub that returns undefined, so restore the real check.
 */
const asAxiosError = (error: {
    code?: string;
    message?: string;
    response?: { status: number };
}) => ({
    isAxiosError: true,
    ...error,
});

describe('fetchData', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockedAxios.get.mockReset();
        ENV.NETWORK_RETRY_LIMIT = 3;
        (axios.isAxiosError as unknown as jest.Mock).mockImplementation(
            (error: unknown) =>
                typeof error === 'object' &&
                error !== null &&
                (error as { isAxiosError?: boolean }).isAxiosError === true
        );
        jest.spyOn(Math, 'random').mockReturnValue(0);
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.restoreAllMocks();
        jest.useRealTimers();
    });

    const advanceRetryDelays = async (delaysMs: number[]) => {
        for (const delay of delaysMs) {
            await jest.advanceTimersByTimeAsync(delay);
        }
    };

    it('should return data on successful request', async () => {
        const mockData = { test: 'data' };
        mockedAxios.get.mockResolvedValueOnce({ data: mockData });

        const result = await fetchData('https://api.example.com/test');

        expect(result).toEqual(mockData);
        expect(mockedAxios.get).toHaveBeenCalledWith('https://api.example.com/test', {
            timeout: 5000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            },
            family: 4,
        });
    });

    it('should retry on network errors', async () => {
        const networkError = asAxiosError({ code: 'ETIMEDOUT', message: 'Network timeout' });

        mockedAxios.get
            .mockRejectedValueOnce(networkError)
            .mockRejectedValueOnce(networkError)
            .mockResolvedValueOnce({ data: { success: true } });

        const pending = fetchData('https://api.example.com/test');
        await advanceRetryDelays([1000, 2000]);
        const result = await pending;

        expect(result).toEqual({ success: true });
        expect(mockedAxios.get).toHaveBeenCalledTimes(3);
    });

    it('should throw NetworkError after max retries on network errors', async () => {
        const networkError = asAxiosError({ code: 'ECONNREFUSED', message: 'Connection refused' });

        mockedAxios.get.mockRejectedValue(networkError);

        const pending = fetchData('https://api.example.com/test');
        const assertion = expect(pending).rejects.toThrow(NetworkError);
        await advanceRetryDelays([1000, 2000]);

        await assertion;
        expect(mockedAxios.get).toHaveBeenCalledTimes(3);
    });

    it('should retry on 5xx server errors', async () => {
        const serverError = asAxiosError({
            response: { status: 500 },
            message: 'Server error',
        });

        mockedAxios.get
            .mockRejectedValueOnce(serverError)
            .mockResolvedValueOnce({ data: { success: true } });

        const pending = fetchData('https://api.example.com/test');
        await advanceRetryDelays([1000]);
        const result = await pending;

        expect(result).toEqual({ success: true });
        expect(mockedAxios.get).toHaveBeenCalledTimes(2);
    });

    it('should throw ApiError on 4xx client errors without retry', async () => {
        const clientError = asAxiosError({
            response: { status: 404 },
            message: 'Not Found',
        });

        mockedAxios.get.mockRejectedValue(clientError);

        await expect(fetchData('https://api.example.com/test')).rejects.toThrow(ApiError);
        expect(mockedAxios.get).toHaveBeenCalledTimes(1);
    });

    it('should implement exponential backoff with jitter', async () => {
        const networkError = asAxiosError({ code: 'ETIMEDOUT', message: 'Timeout' });

        mockedAxios.get
            .mockRejectedValueOnce(networkError)
            .mockRejectedValueOnce(networkError)
            .mockResolvedValueOnce({ data: { success: true } });

        const fetchPromise = fetchData('https://api.example.com/test');

        // Jitter is stubbed to 0, so the delays are exactly 1s then 2s.
        await jest.advanceTimersByTimeAsync(1000);
        await jest.advanceTimersByTimeAsync(2000);

        await fetchPromise;

        expect(mockedAxios.get).toHaveBeenCalledTimes(3);
    });

    it('should respect maximum delay limit', async () => {
        const networkError = asAxiosError({ code: 'ETIMEDOUT', message: 'Timeout' });
        // Enough attempts for exponential delay to pass the 30s cap (2^(n-1) seconds).
        ENV.NETWORK_RETRY_LIMIT = 8;

        mockedAxios.get.mockRejectedValue(networkError);

        const fetchPromise = fetchData('https://api.example.com/test');
        const assertion = expect(fetchPromise).rejects.toThrow(NetworkError);

        // Uncapped delays would be 1, 2, 4, 8, 16, 32, 64 seconds. The last two are capped at 30s.
        await advanceRetryDelays([1000, 2000, 4000, 8000, 16000, 30000, 30000]);

        await assertion;
        expect(mockedAxios.get).toHaveBeenCalledTimes(8);
    });

    it('should handle non-axios errors', async () => {
        mockedAxios.get.mockRejectedValue(new Error('Unknown error'));

        await expect(fetchData('https://api.example.com/test')).rejects.toThrow();
        expect(mockedAxios.get).toHaveBeenCalledTimes(1);
    });

    it('should handle axios errors without response', async () => {
        const axiosError = asAxiosError({
            code: 'ENOTFOUND',
            message: 'DNS lookup failed',
        });

        mockedAxios.get.mockRejectedValue(axiosError);

        const pending = fetchData('https://api.example.com/test');
        const assertion = expect(pending).rejects.toThrow(NetworkError);
        await advanceRetryDelays([1000, 2000]);

        await assertion;
        expect(mockedAxios.get).toHaveBeenCalledTimes(3);
    });
});
