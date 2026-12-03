import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { formatDistance } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { ChevronsUpDown, CircleArrowDown, CircleCheck, CircleQuestionMark, ExternalLink } from 'lucide-react';

import type { VersionInfoFragmentFragment } from '@/graphql/types';

import { Badge } from '@/components/ui/badge';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarMenuButton } from '@/components/ui/sidebar';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { UpdateState } from '@/graphql/types';
import { cn } from '@/lib/utils';
import { useVersionInfo } from '@/providers/version-info-provider';

export const PENTAGI_RELEASES_URL = 'https://github.com/vxcontrol/pentagi/releases';

export const UPDATE_INSTRUCTION =
    '请在部署 PentAGI 的主机上运行安装程序，选择“维护 → 更新 PentAGI”。';

export interface VersionFact {
    isAccented?: boolean;
    isMono?: boolean;
    label: string;
    value: string;
}

export type VersionIndicator = 'none' | 'question' | 'update';

export interface VersionPresentation {
    action: null | string;
    detail: string;
    headline: string;
    indicator: VersionIndicator;
    label: string;
    latest: null | string;
    tooltip: string;
}

// The revision follows the edition after a dot and carries an "h" that keeps it
// an alphanumeric semver identifier (2.1.0-ce.h93e99748). The prefix is optional
// and the hyphen is kept, so a build stamped before either still splits, and the
// captured group is the bare hash the panel shows.
const REVISION_SUFFIX = /^(.+)[-.]h?([0-9a-f]{7,40})$/i;

// The edition is a prerelease marker on the build, not part of the release it
// names, so it is stripped before anything looks the release up.
const EDITION_SUFFIX = /-(?:ce|ee)$/i;

interface VersionPanelProps {
    icon: ReactNode;
    title: string;
}

export function describeTiming(info: VersionInfoFragmentFragment, now: Date = new Date()): VersionFact[] {
    const facts: VersionFact[] = [];

    if (info.checkedAt) {
        facts.push({ label: '检查时间', value: formatDistance(new Date(info.checkedAt), now, { addSuffix: true, locale: zhCN }) });
    }

    if (info.failedAt) {
        facts.push({
            label: '上次检查失败',
            value: formatDistance(new Date(info.failedAt), now, { addSuffix: true, locale: zhCN }),
        });
    }

    return facts;
}

const UPDATE_CHANNEL_LABELS: Record<string, string> = {
    beta: '测试',
    edge: '开发',
    latest: '最新',
    nightly: '每日构建',
    stable: '稳定',
};

const formatUpdateChannel = (channel: string): string =>
    UPDATE_CHANNEL_LABELS[channel.toLowerCase()] ?? channel;

export function describeVersion(info: VersionInfoFragmentFragment): VersionPresentation {
    const { version } = splitVersion(info.current);
    const label = formatVersionLabel(version);
    const latest = info.latest && isVersionNumber(info.latest) ? formatVersionLabel(info.latest) : null;
    const base = { action: null, label, latest };

    switch (info.state) {
        case UpdateState.Disabled:
            return {
                ...base,
                detail: '服务器配置已关闭自动更新检查。',
                headline: '已禁用更新检查',
                indicator: 'question',
                tooltip: '已禁用更新检查 in the server configuration.',
            };
        case UpdateState.Pending:
            return {
                ...base,
                detail: '首次更新检查尚未完成，服务器启动后不久将自动执行。',
                headline: '正在检查更新',
                indicator: 'question',
                tooltip: '正在检查更新…',
            };
        case UpdateState.Unreachable:
            return {
                ...base,
                detail: '无法连接更新服务，暂时无法确认是否存在新版本。',
                headline: '更新状态未知',
                indicator: 'question',
                tooltip: '更新状态未知: the update service could not be reached.',
            };
        case UpdateState.UpdateAvailable:
            if (latest) {
                return {
                    ...base,
                    action: UPDATE_INSTRUCTION,
                    detail: '更新以获取最新修复和功能。',
                    headline: `发现新版本 ${latest}`,
                    indicator: 'update',
                    tooltip: `发现新版本 ${latest}，请运行安装程序完成更新。`,
                };
            }

            return describeUnknown(base);
        case UpdateState.UpToDate:
            return {
                ...base,
                detail: `当前版本 ${label} 已是“${formatUpdateChannel(info.strategy)}”通道的最新版本。`,
                headline: 'PentAGI 已是最新版本',
                indicator: 'none',
                tooltip: `PentAGI ${label} 已是最新版本。`,
            };
        case UpdateState.Unknown:
        default:
            return describeUnknown(base);
    }
}

export function formatVersionLabel(version: string): string {
    return /^\d/.test(version) ? `v${version}` : version;
}

export function releaseNotesUrl(version: string): null | string {
    if (!isVersionNumber(version)) {
        return null;
    }

    // The tag is the release, not the build: v2.1.0-ce is not a tag that exists.
    const release = version.replace(EDITION_SUFFIX, '');
    const tag = release.startsWith('v') ? release : `v${release}`;

    return `${PENTAGI_RELEASES_URL}/tag/${encodeURIComponent(tag)}`;
}

export function splitVersion(current: string): { revision: null | string; version: string } {
    const match = REVISION_SUFFIX.exec(current);
    const version = match?.[1];
    const revision = match?.[2];

    if (version && revision) {
        return { revision, version };
    }

    return { revision: null, version: current };
}

function describeUnknown(base: Pick<VersionPresentation, 'action' | 'label' | 'latest'>) {
    const newest = base.latest ? ` 最新发布版本为 ${base.latest}。` : '';

    return {
        ...base,
        detail: `更新服务无法确认此构建版本是否存在更新。${newest}`,
        headline: '更新状态未知',
        indicator: 'question' as const,
        tooltip: '更新状态未知: the update service could not tell whether a newer version exists.',
    };
}

function isVersionNumber(value: string): boolean {
    return /^v?\d/.test(value);
}

const markWrapper =
    'flex aspect-square size-8 shrink-0 items-center justify-center group-data-[collapsible=icon]:[&>svg]:size-6';

const indicatorIcons: Record<VersionIndicator, { className: string; icon: LucideIcon; tint: string }> = {
    none: { className: 'text-green-500', icon: CircleCheck, tint: 'bg-green-500/15' },
    question: { className: 'text-muted-foreground', icon: CircleQuestionMark, tint: 'bg-muted' },
    update: { className: 'text-yellow-500', icon: CircleArrowDown, tint: 'bg-yellow-500/15' },
};

export function VersionPanel({ icon, title }: VersionPanelProps) {
    const { isLoading, versionInfo } = useVersionInfo();

    if (!versionInfo) {
        return (
            <SidebarMenuButton
                asChild
                className="pointer-events-none"
                size="lg"
            >
                <div>
                    <div className={markWrapper}>{icon}</div>
                    <div className="grid flex-1 text-left leading-tight">
                        <span className="truncate font-semibold">{title}</span>
                        {isLoading && <Skeleton className="mt-1 h-3 w-20" />}
                    </div>
                </div>
            </SidebarMenuButton>
        );
    }

    const presentation = describeVersion(versionInfo);
    const { className: indicatorClass, icon: Indicator, tint } = indicatorIcons[presentation.indicator];
    const hasUpdate = presentation.indicator === 'update';

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                    aria-label={`${title} ${presentation.label}. ${presentation.tooltip}`}
                    className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                    size="lg"
                    tooltip={presentation.tooltip}
                >
                    <div className={cn('relative', markWrapper)}>
                        {icon}
                        {hasUpdate && (
                            <span
                                aria-hidden
                                className={cn(
                                    'ring-sidebar absolute top-0 right-0 hidden size-2 rounded-full bg-current ring-2 group-data-[collapsible=icon]:block',
                                    indicatorClass,
                                )}
                                data-slot="version-attention-dot"
                            />
                        )}
                    </div>
                    <div className="grid flex-1 text-left leading-tight">
                        <span className="truncate font-semibold">{title}</span>
                        <span className="truncate text-xs">{presentation.label}</span>
                    </div>
                    {hasUpdate && (
                        <Indicator
                            aria-hidden
                            className={cn('size-5! shrink-0 rounded-full p-0.5', indicatorClass, tint)}
                            data-slot="version-indicator-update"
                        />
                    )}
                    <ChevronsUpDown className="ml-auto size-4" />
                </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="start"
                className="w-72"
                side="bottom"
            >
                <VersionDetails
                    presentation={presentation}
                    versionInfo={versionInfo}
                />
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function ExternalLinkRow({ children, href }: { children: React.ReactNode; href: string }) {
    return (
        <DropdownMenuItem asChild>
            <a
                href={href}
                rel="noreferrer"
                target="_blank"
            >
                <span className="truncate">{children}</span>
                <ExternalLink
                    aria-hidden
                    className="text-muted-foreground ml-auto shrink-0"
                />
            </a>
        </DropdownMenuItem>
    );
}

function VersionDetails({
    presentation,
    versionInfo,
}: {
    presentation: VersionPresentation;
    versionInfo: VersionInfoFragmentFragment;
}) {
    const { className: statusClass, icon: StatusIcon } = indicatorIcons[presentation.indicator];
    const facts: VersionFact[] = [
        { isMono: true, label: '已安装', value: presentation.label },
        ...(presentation.indicator === 'update' && presentation.latest
            ? [{ isAccented: true, isMono: true, label: '可用版本', value: presentation.latest }]
            : []),
        ...describeTiming(versionInfo),
    ];
    const releaseNotes =
        presentation.indicator === 'update' && versionInfo.latest ? releaseNotesUrl(versionInfo.latest) : null;

    return (
        <>
            <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-start justify-between gap-2 px-1 py-1.5">
                    <div className="min-w-0">
                        <div className="truncate font-semibold">PentAGI {presentation.label}</div>
                        <div className="text-muted-foreground truncate font-mono text-xs">
                            构建版本：{versionInfo.build}
                        </div>
                    </div>
                    {versionInfo.strategy && (
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Badge
                                    aria-label={`更新通道：${formatUpdateChannel(versionInfo.strategy)}`}
                                    className="shrink-0 cursor-help capitalize"
                                    variant="secondary"
                                >
                                    {formatUpdateChannel(versionInfo.strategy)}
                                </Badge>
                            </TooltipTrigger>
                            <TooltipContent className="max-w-64">
                                Updates are offered from the {formatUpdateChannel(versionInfo.strategy)} channel, and the installer pulls its
                                images from the same one. UPDATE_STRATEGY on the host sets which channel that is.
                            </TooltipContent>
                        </Tooltip>
                    )}
                </div>
            </DropdownMenuLabel>

            <DropdownMenuSeparator />

            <div className="px-2 py-2">
                <div className="flex items-center gap-2">
                    <StatusIcon
                        aria-hidden
                        className={cn('size-4 shrink-0', statusClass)}
                    />
                    <span className="text-sm leading-snug font-medium">{presentation.headline}</span>
                </div>
                <p className="text-muted-foreground mt-1.5 text-sm">{presentation.action ?? presentation.detail}</p>
                <dl className="mt-3 flex flex-col gap-1.5">
                    {facts.map((fact) => (
                        <div
                            className="flex items-baseline justify-between gap-3"
                            key={fact.label}
                        >
                            <dt className="text-muted-foreground shrink-0 text-xs font-medium">{fact.label}</dt>
                            <dd
                                className={cn(
                                    'truncate text-xs',
                                    fact.isMono && 'font-mono tabular-nums',
                                    fact.isAccented ? 'text-foreground font-semibold' : 'text-muted-foreground',
                                )}
                            >
                                {fact.value}
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>

            <DropdownMenuSeparator />

            {releaseNotes && (
                <ExternalLinkRow href={releaseNotes}>版本 {presentation.latest} 的发行说明</ExternalLinkRow>
            )}
            <ExternalLinkRow href={PENTAGI_RELEASES_URL}>所有版本</ExternalLinkRow>
        </>
    );
}
