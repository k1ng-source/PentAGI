import { formatName } from '@/lib/utils/format';

export const formatPromptId = (key: string): string => {
    if (!/^[a-z][a-zA-Z]*$/.test(key) && !/^[a-z]+(?:_[a-z]+)*$/.test(key)) {
        return '提示词';
    }

    const normalized = key
        .replaceAll(/([a-z0-9])([A-Z])/g, '$1_$2')
        .replaceAll(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .toLowerCase();

    return normalized ? formatName(normalized) : '提示词';
};
