import type { ColumnDef, Row } from '@tanstack/react-table';

import { useMutation, useQuery } from '@apollo/client/react';
import { ChevronDown, Copy, Ellipsis, Pencil, Plug, Plus, Settings, Trash } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import type { ProviderConfigFragmentFragment } from '@/graphql/types';

import { providerIcons } from '@/components/icons/provider-icon';
import { AppHeader, AppHeaderActions, AppHeaderContent, AppHeaderTitle } from '@/components/layouts/app/app-header';
import ConfirmationDialog from '@/components/shared/confirmation-dialog';
import { ErrorState } from '@/components/shared/error-state';
import { LoadingState } from '@/components/shared/loading-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ContextMenuItem, ContextMenuSeparator } from '@/components/ui/context-menu';
import { DataTable, DataTableColumnHeader } from '@/components/ui/data-table';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Spinner } from '@/components/ui/spinner';
import { DeleteProviderDocument, ProviderType, SettingsProvidersDocument } from '@/graphql/types';
import { useTableState } from '@/hooks/use-table-state';
import { routes } from '@/lib/routes';
import { formatTableDate } from '@/lib/utils/format';
type Provider = ProviderConfigFragmentFragment;

// Exhaustive Record so a newly-added ProviderType is a compile error here, not a
// provider silently missing from the create-provider menu.
const providerLabels: Record<ProviderType, string> = {
    [ProviderType.Anthropic]: 'Anthropic',
    [ProviderType.Bedrock]: 'Bedrock',
    [ProviderType.Custom]: '自定义',
    [ProviderType.Deepseek]: 'DeepSeek',
    [ProviderType.Gemini]: 'Gemini',
    [ProviderType.Glm]: 'GLM',
    [ProviderType.Kimi]: 'Kimi',
    [ProviderType.Minimax]: 'MiniMax',
    [ProviderType.Mistral]: 'Mistral',
    [ProviderType.Ollama]: 'Ollama',
    [ProviderType.Openai]: 'OpenAI',
    [ProviderType.Qwen]: 'Qwen',
    [ProviderType.Xai]: 'xAI',
};

const providerTypes = (Object.keys(providerLabels) as ProviderType[]).map((type) => ({
    label: providerLabels[type],
    type,
}));

export function SettingsProvidersHeader() {
    const navigate = useNavigate();
    // Cached: the list above already fetched this query, so the read is local.
    const { data } = useQuery(SettingsProvidersDocument);
    const enabled = data?.settingsProviders?.enabled;
    // Only offer types whose API key is configured — a disabled-type provider is unusable
    // for flows (the create form guards the same against a hand-typed ?type=). Empty while
    // the query is in flight or when no key is configured anywhere.
    const availableTypes = providerTypes.filter(({ type }) => enabled?.[type as keyof typeof enabled]);

    const handleProviderCreate = (providerType: string) => {
        navigate(routes.settings.newProvider({ type: providerType }));
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    aria-label="创建模型供应商 — 选择类型"
                    className="w-8 shrink-0 px-0 md:w-auto md:px-3"
                    size="sm"
                    variant="secondary"
                >
                    <Plus />
                    <span className="hidden md:inline">创建模型供应商</span>
                    <ChevronDown className="hidden size-4 md:inline-flex" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {availableTypes.length === 0 ? (
                    <DropdownMenuItem disabled>没有可用的供应商类型</DropdownMenuItem>
                ) : (
                    availableTypes.map(({ label, type }) => {
                        const Icon = providerIcons[type]?.icon;

                        return (
                            <DropdownMenuItem
                                key={type}
                                onClick={() => handleProviderCreate(type)}
                            >
                                {Icon && <Icon />}
                                {label}
                            </DropdownMenuItem>
                        );
                    })
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function SettingsProviders() {
    const { data, error, loading: isLoading, refetch } = useQuery(SettingsProvidersDocument);
    const [deleteProvider, { loading: isDeleteLoading }] = useMutation(DeleteProviderDocument);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [deletingProvider, setDeletingProvider] = useState<null | Provider>(null);
    const navigate = useNavigate();

    const { filter, pageIndex: currentPage, setFilter, setPage: handlePageChange } = useTableState();

    const handleProviderDelete = useCallback(
        async (providerId: string | undefined) => {
            if (!providerId) {
                return;
            }

            try {
                await deleteProvider({
                    refetchQueries: ['settingsProviders'],
                    variables: { providerId: providerId.toString() },
                });

                setDeletingProvider(null);
            } catch (error) {
                toast.error('删除模型供应商失败', {
                    description: error instanceof Error ? error.message : undefined,
                });
            }
        },
        [deleteProvider],
    );

    const handleProviderEdit = useCallback(
        (providerId: string) => {
            navigate(routes.settings.provider(providerId));
        },
        [navigate],
    );

    const handleProviderClone = useCallback(
        (providerId: string) => {
            navigate(routes.settings.newProvider({ id: providerId }));
        },
        [navigate],
    );

    const handleProviderDeleteDialogOpen = useCallback((provider: Provider) => {
        setDeletingProvider(provider);
        setIsDeleteDialogOpen(true);
    }, []);

    const columns: ColumnDef<Provider>[] = useMemo(
        () => [
            {
                accessorKey: 'name',
                cell: ({ row }) => <div className="truncate font-medium">{row.getValue('name')}</div>,
                enableHiding: false,
                header: ({ column }) => (
                    <DataTableColumnHeader
                        column={column}
                        title="名称"
                    />
                ),
                // Name flexes to fill remaining width — fixed `size` would push
                // the Type column off-screen on narrow viewports (e.g. 375px).
                meta: { searchable: true },
            },
            {
                accessorKey: 'type',
                cell: ({ row }) => {
                    const providerType = row.getValue('type') as ProviderType;
                    const Icon = providerIcons[providerType]?.icon;
                    const label = providerTypes.find((p) => p.type === providerType)?.label || providerType;

                    return (
                        <Badge
                            className="max-w-full whitespace-nowrap"
                            variant="outline"
                        >
                            {Icon && <Icon className="mr-1 size-3 shrink-0" />}
                            <span className="truncate">{label}</span>
                        </Badge>
                    );
                },
                header: ({ column }) => (
                    <DataTableColumnHeader
                        column={column}
                        title="类型"
                    />
                ),
                meta: { searchable: true },
                minSize: 110,
                size: 160,
            },
            {
                accessorKey: 'createdAt',
                cell: ({ row }) => {
                    const dateString = row.getValue('createdAt') as string;

                    return <div className="text-sm whitespace-nowrap">{formatTableDate(new Date(dateString))}</div>;
                },
                header: ({ column }) => (
                    <DataTableColumnHeader
                        column={column}
                        title="创建时间"
                    />
                ),
                meta: { columnMenuLabel: '创建时间' },
                size: 120,
                sortingFn: (rowA, rowB) => {
                    const dateA = new Date(rowA.getValue('createdAt') as string);
                    const dateB = new Date(rowB.getValue('createdAt') as string);

                    return dateA.getTime() - dateB.getTime();
                },
            },
            {
                accessorKey: 'updatedAt',
                cell: ({ row }) => {
                    const dateString = row.getValue('updatedAt') as string;

                    return <div className="text-sm whitespace-nowrap">{formatTableDate(new Date(dateString))}</div>;
                },
                header: ({ column }) => (
                    <DataTableColumnHeader
                        column={column}
                        title="更新时间"
                    />
                ),
                size: 120,
                sortingFn: (rowA, rowB) => {
                    const dateA = new Date(rowA.getValue('updatedAt') as string);
                    const dateB = new Date(rowB.getValue('updatedAt') as string);

                    return dateA.getTime() - dateB.getTime();
                },
            },
            {
                cell: ({ row }) => {
                    const provider = row.original;

                    return (
                        <div className="flex justify-end opacity-0 transition-opacity group-hover:opacity-100">
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        aria-label="打开菜单"
                                        className="size-8 p-0"
                                        variant="ghost"
                                    >
                                        <Ellipsis />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                    align="end"
                                    className="min-w-24"
                                >
                                    <DropdownMenuItem onClick={() => handleProviderEdit(provider.id)}>
                                        <Pencil className="size-3" />
                                        编辑
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleProviderClone(provider.id)}>
                                        <Copy />
                                        克隆
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        disabled={isDeleteLoading && deletingProvider?.id === provider.id}
                                        onClick={() => handleProviderDeleteDialogOpen(provider)}
                                    >
                                        {isDeleteLoading && deletingProvider?.id === provider.id ? (
                                            <>
                                                <Spinner variant="circle" />
                                                正在删除…
                                            </>
                                        ) : (
                                            <>
                                                <Trash />
                                                删除
                                            </>
                                        )}
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    );
                },
                enableHiding: false,
                header: () => null,
                id: 'actions',
                meta: { preventRowClick: true },
                size: 48,
            },
        ],
        [handleProviderClone, handleProviderDeleteDialogOpen, handleProviderEdit, isDeleteLoading, deletingProvider],
    );

    const renderSubComponent = ({ row }: { row: Row<Provider> }) => {
        const provider = row.original;
        const { agents } = provider;

        if (!agents) {
            return <div className="text-muted-foreground p-4 text-sm">暂无智能体配置</div>;
        }

        const displayNames: Record<string, string> = {
            adviser: '顾问智能体',
            assistant: '助手智能体',
            apiKey: 'API 密钥',
            baseURL: 'API 地址',
            browser: '浏览器智能体',
            cacheRead: '缓存读取',
            cacheWrite: '缓存写入',
            coder: '编码智能体',
            enricher: '信息增强智能体',
            generator: '生成智能体',
            executor: '执行智能体',
            extraBody: '附加请求体',
            effort: '推理强度',
            maxRetries: '最大重试次数',
            mode: '推理模式',
            responseMimeType: '响应 MIME 类型',
            timeout: '超时时间',,
            input: '输入',
            json: 'JSON 模式',
            frequencyPenalty: '频率惩罚',
            installer: '安装智能体',
            memorist: '记忆智能体',
            maxLength: '最大长度',
            maxOutputTokens: '最大输出 Token 数',
            maxTokens: '最大 Token 数',
            minP: '最小 P 值',
            n: '候选数量',
            minLength: '最小长度',
            model: '模型',
            pentester: '渗透测试智能体',
            primaryAgent: '主控智能体',
            output: '输出',
            price: '价格',
            presencePenalty: '存在惩罚',
            reasoning: '推理配置',
            refiner: '优化智能体',
            repetitionPenalty: '重复惩罚',
            reflector: '反思智能体',
            researcher: '研究智能体',
            searcher: '搜索智能体',
            summarizer: '总结智能体',
            simple: '通用智能体',
            simpleJson: 'JSON 输出智能体',
            temperature: '温度',
            topK: 'Top K',
            topP: 'Top P',
            vectorStore: '向量存储',
        };
        const getName = (key: string): string =>
            displayNames[key] ?? key.replaceAll(/([A-Z])/g, ' $1').replace(/^./, (item) => item.toUpperCase());

        const formatValue = (value: boolean | number | string): string =>
            typeof value === 'boolean' ? (value ? '是' : '否') : String(value);

        const getFields = (obj: unknown, prefix = '', isPrice = false): { label: string; value: string }[] => {
            if (!obj || typeof obj !== 'object') {
                return [];
            }

            return Object.entries(obj as Record<string, unknown>)
                .filter(
                    ([key, value]) =>
                        key !== '__typename' && value != null && value !== '' && !(isPrice && value === 0),
                )
                .flatMap(([key, value]) => {
                    const label = `${prefix ? `${prefix} ` : ''}${getName(key)}`;

                    return typeof value === 'object'
                        ? getFields(value, label, key === 'price')
                        : [{ label, value: formatValue(value as boolean | number | string) }];
                });
        };

        const agentTypes = Object.entries(agents)
            .filter(([key]) => key !== '__typename')
            .map(([key, data]) => ({
                data,
                key,
                name: getName(key),
            }))
            .sort((a, b) => a.name.localeCompare(b.name));

        return (
            <div className="bg-muted/20 border-t p-4">
                <h4 className="font-medium">智能体配置</h4>
                <hr className="border-muted-foreground/20 my-4" />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
                    {agentTypes.map(({ data, key, name }) => {
                        const fields = data ? getFields(data) : [];

                        return (
                            <div
                                className="flex flex-col gap-2"
                                key={key}
                            >
                                <div className="text-sm font-medium">{name}</div>
                                {fields.length > 0 ? (
                                    <div className="flex flex-col gap-1 text-sm">
                                        {fields.map(({ label, value }) => (
                                            <div key={label}>
                                                <span className="text-muted-foreground">{label}:</span> {value}
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-muted-foreground text-sm">暂无配置</div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    const renderRowContextMenu = useCallback(
        (provider: Provider) => (
            <>
                <ContextMenuItem onClick={() => handleProviderEdit(provider.id)}>
                    <Pencil />
                    编辑
                </ContextMenuItem>
                <ContextMenuItem onClick={() => handleProviderClone(provider.id)}>
                    <Copy />
                    克隆
                </ContextMenuItem>
                <ContextMenuSeparator />
                <ContextMenuItem
                    disabled={isDeleteLoading && deletingProvider?.id === provider.id}
                    onClick={() => handleProviderDeleteDialogOpen(provider)}
                >
                    <Trash />
                    {isDeleteLoading && deletingProvider?.id === provider.id ? '正在删除…' : '删除'}
                </ContextMenuItem>
            </>
        ),
        [deletingProvider, handleProviderClone, handleProviderDeleteDialogOpen, handleProviderEdit, isDeleteLoading],
    );

    const pageHeader = (
        <AppHeader>
            <AppHeaderContent>
                <AppHeaderTitle icon={<Plug className="size-4 shrink-0" />}>模型供应商</AppHeaderTitle>
            </AppHeaderContent>
            <AppHeaderActions>
                <SettingsProvidersHeader />
            </AppHeaderActions>
        </AppHeader>
    );

    if (isLoading && !data) {
        return (
            <>
                {pageHeader}
                <div className="flex flex-1 flex-col gap-4 p-4">
                    <LoadingState
                        description="正在获取模型供应商配置，请稍候"
                        title="正在加载模型供应商…"
                    />
                </div>
            </>
        );
    }

    // Error surface only when there's no data — a failed background refetch must not blank a working list.
    if (error && !data) {
        return (
            <>
                {pageHeader}
                <div className="flex flex-1 flex-col gap-4 p-4">
                    <ErrorState
                        message={error.message}
                        onRetry={refetch}
                        title="加载模型供应商失败"
                    />
                </div>
            </>
        );
    }

    const providers = data?.settingsProviders?.userDefined || [];

    if (providers.length === 0) {
        return (
            <>
                {pageHeader}
                <div className="flex flex-1 flex-col gap-4 p-4">
                    <Empty>
                        <EmptyHeader>
                            <EmptyMedia variant="icon">
                                <Settings />
                            </EmptyMedia>
                            <EmptyTitle>尚未配置模型供应商</EmptyTitle>
                            <EmptyDescription>
                                添加第一个大语言模型供应商
                            </EmptyDescription>
                        </EmptyHeader>
                        <EmptyContent>
                            <Button
                                onClick={() => navigate(routes.settings.newProvider())}
                                variant="secondary"
                            >
                                <Plus />
                                添加模型供应商
                            </Button>
                        </EmptyContent>
                    </Empty>
                </div>
            </>
        );
    }

    return (
        <>
            {pageHeader}
            <div className="flex flex-1 flex-col gap-4 p-4">
                <DataTable<Provider>
                    columns={columns}
                    data={providers}
                    empty={{ entityName: '模型供应商' }}
                    filterPlaceholder="搜索模型供应商…"
                    filterValue={filter}
                    label="模型供应商"
                    onFilterChange={setFilter}
                    onPageChange={handlePageChange}
                    pageIndex={currentPage}
                    renderRowContextMenu={renderRowContextMenu}
                    renderSubComponent={renderSubComponent}
                />

                <ConfirmationDialog
                    cancelText="取消"
                    confirmText="删除"
                    handleConfirm={() => handleProviderDelete(deletingProvider?.id)}
                    handleOpenChange={setIsDeleteDialogOpen}
                    isOpen={isDeleteDialogOpen}
                    itemName={deletingProvider?.name}
                    itemType="模型供应商"
                />
            </div>
        </>
    );
}

export default SettingsProviders;
