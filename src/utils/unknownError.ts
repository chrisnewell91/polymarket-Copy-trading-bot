/**
 * Read fields off an unknown thrown value without using `any`.
 */

export function errorMessage(error: unknown): string {
    if (error instanceof Error && error.message) {
        return error.message;
    }
    if (typeof error === 'object' && error !== null && 'message' in error) {
        const message = (error as { message?: unknown }).message;
        if (typeof message === 'string' && message.length > 0) {
            return message;
        }
    }
    return String(error);
}

export function errorCode(error: unknown): string | undefined {
    if (typeof error === 'object' && error !== null && 'code' in error) {
        const code = (error as { code?: unknown }).code;
        return typeof code === 'string' ? code : undefined;
    }
    return undefined;
}

export function apiErrorDetail(error: unknown): string | undefined {
    if (typeof error !== 'object' || error === null) {
        return undefined;
    }
    const response = (error as { response?: { data?: { error?: unknown } } }).response;
    const apiMessage = response?.data?.error;
    if (typeof apiMessage === 'string' && apiMessage.length > 0) {
        return apiMessage;
    }
    const message = (error as { message?: unknown }).message;
    return typeof message === 'string' && message.length > 0 ? message : undefined;
}
