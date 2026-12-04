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
    adaptive: '自适应',
    adaptive_only: '仅自适应',
    advice: '建议',
    adviser: '顾问智能体',
    answer: '回答',
    anthropic: 'Anthropic',
    ask: '提问',
    assistant: '助手',
    bedrock: 'AWS Bedrock',
    browser: '浏览器',
    budget: '预算',
    code: '代码',
    coder: '编码智能体',
    configure: '配置',
    created: '已创建',
    custom: '自定义',
    deepseek: 'DeepSeek',
    detect_tool_call_id_pattern: '工具调用 ID 检测规则',
    development: '开发',
    disabled: '已禁用',
    done: '完成',
    empty_template: '模板为空',
    enricher: '信息增强智能体',
    error: '错误',
    execution_logs: '执行日志',
    expired: '已过期',
    failed: '失败',
    file: '文件',
    finished: '已完成',
    flow_descriptor: '流程描述',
    full_execution_context: '完整执行上下文',
    gemini: 'Gemini',
    generator: '生成智能体',
    get_short_execution_context: '精简执行上下文',
    github: 'GitHub',
    glm: '智谱 AI',
    google: 'Google',
    guide: '指南',
    high: '高',
    image_chooser: '图像选择',
    input: '输入',
    input_toolcall_fixer: '输入工具调用修复',
    install: '安装',
    installer: '安装智能体',
    kimi: 'Kimi',
    language_chooser: '语言选择',
    low: '低',
    markdown: 'Markdown',
    max: '最高',
    medium: '中',
    memorist: '记忆智能体',
    minimal: '最小',
    minimax: 'MiniMax',
    mistral: 'Mistral',
    month: '月',
    off: '关闭',
    ollama: 'Ollama',
    openai: 'OpenAI',
    other: '其他',
    pending: '等待中',
    pentest: '渗透测试',
    pentester: '渗透测试智能体',
    plain: '纯文本',
    primary: '主终端',
    primary_agent: '主控智能体',
    quarter: '季度',
    question_adviser: '顾问问题处理',
    question_coder: '编码问题处理',
    question_enricher: '信息增强问题处理',
    question_execution_monitor: '执行监控问题处理',
    question_installer: '安装问题处理',
    question_memorist: '记忆问题处理',
    question_pentester: '渗透测试问题处理',
    question_reflector: '反思问题处理',
    question_searcher: '搜索问题处理',
    question_task_planner: '任务规划问题处理',
    qwen: '通义千问',
    refiner: '优化智能体',
    reflector: '反思智能体',
    rendering_failed: '渲染失败',
    report: '报告',
    reporter: '报告智能体',
    retrieve: '检索',
    revoked: '已撤销',
    running: '运行中',
    search: '搜索',
    searcher: '搜索智能体',
    secondary: '辅助终端',
    short_execution_context: '精简执行上下文',
    simple: '通用智能体',
    simple_json: 'JSON 输出智能体',
    stderr: '标准错误',
    stdin: '标准输入',
    stdout: '标准输出',

    store: '存储',
    subtasks_generator: '子任务生成',
    subtasks_refiner: '子任务优化',
    success: '成功',
    summarizer: '总结智能体',
    syntax_error: '语法错误',
    task_assignment_wrapper: '任务分配',
    task_descriptor: '任务描述',
    task_reporter: '任务报告',
    terminal: '终端',
    thoughts: '思考',
    tool: '工具',
    tool_call_fixer: '工具调用修复',
    tool_call_id_collector: '工具调用 ID 收集',
    tool_call_id_detector: '工具调用 ID 检测',
    toolcall_fixer: '工具调用修复',
    unauthorized_variable: '未授权变量',
    unknown: '未知',
    unknown_type: '未知类型',
    unreachable: '无法连接',
    up_to_date: '已是最新',
    update_available: '有可用更新',
    use: '使用',
    variable_type_mismatch: '变量类型不匹配',
    vulnerability: '漏洞',
    waiting: '等待中',
    week: '周',
    xai: 'xAI',
    xhigh: '超高',
};

export const formatName = (name?: string): string => {
    const normalized = (name || '').toLowerCase();

    return (
        (Object.hasOwn(NAME_LABELS, normalized) ? NAME_LABELS[normalized] : undefined) ??
        (name || '')
            .split('_')
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ')
    );
};

export const formatDate = (date: Date) => {
    if (isToday(date)) {
        return format(date, 'HH:mm:ss');
    }

    if (isThisYear(date)) {
        return format(date, 'HH:mm, d MMM', { locale: zhCN });
    }

    return format(date, 'HH:mm, d MMM yyyy', { locale: zhCN });
};

export const formatTableDate = (date: Date) =>
    isThisYear(date) ? formatDate(date) : format(date, 'd MMM yyyy', { locale: zhCN });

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
