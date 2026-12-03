import { describe, expect, it } from 'vitest';

import { formatPromptId } from './format-prompt-id';

describe('formatPromptId', () => {
    it.each([
        ['assistant', '助手'],
        ['primaryAgent', '主控智能体'],
        ['primary_agent', '主控智能体'],
        ['toolCallFixer', '工具调用修复'],
        ['getShortExecutionContext', '精简执行上下文'],
        ['detectToolCallIdPattern', '工具调用 ID 检测规则'],
    ])('turns the prompt key %s into %s', (key, expected) => {
        expect(formatPromptId(key)).toBe(expected);
    });

    it.each(['99999', '__typename', 'Assistant', ''])(
        'falls back to a generic label for %j, which is not a prompt key',
        (key) => {
            expect(formatPromptId(key)).toBe('提示词');
        },
    );
});
