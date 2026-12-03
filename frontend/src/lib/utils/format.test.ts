import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { formatAccountProvider, formatDate, formatName, formatTableDate } from './format';

describe('formatName', () => {
    it('translates known agent, prompt, provider, and status enum values', () => {
        expect(formatName('primary_agent')).toBe('主控智能体');
        expect(formatName('question_task_planner')).toBe('任务规划问题处理');
        expect(formatName('adaptive_only')).toBe('仅自适应');
        expect(formatName('up_to_date')).toBe('已是最新');
        expect(formatName('retrieve')).toBe('检索');
        expect(formatName('openai')).toBe('OpenAI');
    });
});

describe('formatAccountProvider', () => {
    it('names the providers the product knows', () => {
        expect(formatAccountProvider('github')).toBe('GitHub');
        expect(formatAccountProvider('google')).toBe('Google');
    });

    it('passes an unknown provider through rather than hiding it', () => {
        expect(formatAccountProvider('gitlab')).toBe('gitlab');
    });

    it('says nothing when the record does not name one', () => {
        expect(formatAccountProvider(undefined)).toBeNull();
        expect(formatAccountProvider('')).toBeNull();
    });
});

describe('formatTableDate', () => {
    beforeEach(() => {
        vi.useFakeTimers({ now: new Date('2026-09-21T15:30:00') });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('keeps the time for a date from this year', () => {
        const today = new Date('2026-09-21T08:39:07');
        const earlier = new Date('2026-03-04T23:59:00');

        expect(formatTableDate(today)).toBe(formatDate(today));
        expect(formatTableDate(today)).toBe('08:39:07');
        expect(formatTableDate(earlier)).toBe('23:59, 4 3月');
    });

    it('drops the time for a date from another year', () => {
        expect(formatTableDate(new Date('2025-09-30T23:59:00'))).toBe('30 9月 2025');
        expect(formatTableDate(new Date('2027-01-01T00:00:00'))).toBe('1 1月 2027');
    });
});
