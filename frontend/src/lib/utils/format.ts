import { format, isThisYear, isToday } from 'date-fns';
import { zhCN } from 'date-fns/locale';

const PROVIDER_LABELS: Record<string, string> = {
    github: 'GitHub',
    google: 'Google',
};

export const formatAccountProvider = (provider?: string): null | string =>
    provider ? (PROVIDER_LABELS[provider] ?? provider) : null;

const NAME_LABELS: Record<string, string> = {
    active: '活跃',
    advice: '建议',
    adviser: '顾问智能体',
    answer: '回答',
    ask: '提问',
    assistant: '助手',
    browser: '浏览器',
    coder: '编码智能体',
    created: '已创建',
    code: '代码',
    configure: '配置',
    custom: '自定义',
    development: '开发',
    deepseek: 'DeepSeek',
    enricher: '信息增强智能体',
    error: '错误',
    failed: '失败',
    finished: '已完成',
    generator: '生成智能体',
    github: 'GitHub',
    google: 'Google',
    installer: '安装智能体',
    install: '安装',
    input: '输入',
    guide: '指南',
    memorist: '记忆智能体',
    other: '其他',
    pentester: '渗透测试智能体',
    pentest: '渗透测试',
    primary_agent: '主控智能体',
    refiner: '优化智能体',
    reflector: '反思智能体',
    reporter: '报告智能体',
    running: '运行中',
    search: '搜索',
    searcher: '搜索智能体',
    simple: '简易智能体',
    simple_json: 'JSON 输出智能体',
    summarizer: '总结智能体',
    terminal: '终端',
    thoughts: '思考',
    tool: '工具',
    vulnerability: '漏洞',
    use: '使用',
    unknown: '未知',
    waiting: '等待中',
};

export const formatName = (name?: string): string => {
    const normalized = (name || '').toLowerCase();

    return NAME_LABELS[normalized] ?? normalized
        .split('_')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
};

export const formatDate = (date: Date) => {
    if (isToday(date)) {
        return format(date, 'HH:mm:ss');
    }

    if (isThisYear(date)) {
        return format(date, 'HH:mm, d MMM', { locale: zhCN });
    }

    return format(date, 'HH:mm, d MMM yyyy', { locale: enUS });
};

export const formatTableDate = (date: Date) =>
    isThisYear(date) ? formatDate(date) : format(date, 'd MMM yyyy', { locale: enUS });

export const formatNumber = (value: number): string => new Intl.NumberFormat('zh-CN').format(value);

export const formatTokenCount = (count: number): string => {
    if (count >= 1_000_000_000) {
        return `${(count / 1_000_000_000).toFixed(1)}B`;
    }

    if (count >= 1_000_000) {
        return `${(count / 1_000_000).toFixed(1)}M`;
    }

    if (count >= 1_000) {
        return `${(count / 1_000).toFixed(1)}K`;
    }

    return count.toString();
};

export const formatCost = (cost: number): string => {
    if (!cost) {
        return '$0';
    }

    if (cost >= 1) {
        return `$${cost.toFixed(2)}`;
    }

    if (cost >= 0.01) {
        return `$${cost.toFixed(3)}`;
    }

    return `$${cost.toFixed(4)}`;
};

export const formatDuration = (seconds: number): string => {
    if (seconds >= 3600) {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);

        return `${hours}小时 ${minutes}分钟`;
    }

    if (seconds >= 60) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);

        return `${minutes}分钟 ${remainingSeconds}秒`;
    }

    if (seconds >= 1) {
        return `${seconds.toFixed(1)}秒`;
    }

    return `${(seconds * 1000).toFixed(0)}毫秒`;
};
