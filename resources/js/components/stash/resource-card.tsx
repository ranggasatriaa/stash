import { ExternalLink, Play } from 'lucide-react';
import type { MouseEvent } from 'react';
import {
    ArchivedBadge,
    ProcessingBadge,
    ReadingBadge,
    TrashBadge,
    TypeBadge,
    TypeIcon,
} from '@/components/stash/badges';
import { TimeAgo } from '@/components/stash/time-ago';
import { cn } from '@/lib/utils';
import type { StashResource } from '@/types/stash';

const VIDEO_HOSTS =
    /^(?:[a-z0-9-]+\.)*(?:youtube\.com|youtu\.be|youtube-nocookie\.com|vimeo\.com|dailymotion\.com|twitch\.tv|tiktok\.com|loom\.com)$/i;

function isVideoUrl(url: string | null): boolean {
    if (!url) {
        return false;
    }
    try {
        return VIDEO_HOSTS.test(new URL(url).hostname);
    } catch {
        return false;
    }
}

export function ResourcePreview({ resource }: { resource: StashResource }) {
    const image = resource.thumbnail;

    if (resource.type === 'note' && !image && resource.excerpt) {
        return (
            <div className="nb-card__fallback nb-card__note">
                <p>{resource.excerpt}</p>
            </div>
        );
    }

    return image ? (
        <img
            src={image.url}
            alt=""
            loading="lazy"
            decoding="async"
            width={image.width ?? undefined}
            height={image.height ?? undefined}
        />
    ) : (
        <div className="nb-card__fallback">
            <TypeIcon type={resource.type} />
            {resource.host ? (
                <span className="nb-card__fallback-host">
                    {resource.host.replace(/^www\./, '')}
                </span>
            ) : (
                <span className="nb-card__fallback-host">
                    {resource.processing.status === 'ready' ||
                    resource.processing.status === 'none'
                        ? 'No preview'
                        : 'Preparing previewâ€¦'}
                </span>
            )}
        </div>
    );
}

export function ResourceCard({
    resource,
    href,
    selected,
    selectable,
    onOpen,
    onToggleSelect,
    onContextMenu,
}: {
    resource: StashResource;
    href: string;
    selected: boolean;
    selectable: boolean;
    onOpen: (e: MouseEvent<HTMLAnchorElement>) => void;
    onToggleSelect: (shift: boolean) => void;
    onContextMenu?: (e: MouseEvent<HTMLElement>) => void;
}) {
    const tags = resource.tags.slice(0, 4);
    const extra = resource.tags.length - tags.length;

    return (
        <article
            className={cn(
                'nb-card nb-card--interactive',
                selected && 'nb-card--selected',
            )}
            aria-labelledby={`card-title-${resource.id}`}
            data-testid="resource-card"
            onContextMenu={onContextMenu}
        >
            <div className="nb-card__media">
                <ResourcePreview resource={resource} />
                {(resource.type === 'video' || isVideoUrl(resource.url)) &&
                    resource.thumbnail && (
                    <span
                        className="pointer-events-none absolute inset-0 grid place-items-center"
                        aria-hidden="true"
                    >
                        <span className="grid size-11 place-items-center rounded-md border-2 border-ink bg-white/95">
                            <Play className="ml-0.5 size-5 fill-ink text-ink" />
                        </span>
                    </span>
                )}
                <div className="nb-card__overlay nb-card__overlay--tl">
                    <TypeBadge type={resource.type} />
                </div>
                {selectable && (
                    <div className="nb-card__overlay nb-card__overlay--tr">
                        <label
                            className="nb-card__select"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <input
                                type="checkbox"
                                className="nb-checkbox"
                                checked={selected}
                                onClick={(e) => e.stopPropagation()}
                                onChange={() => onToggleSelect(false)}
                                aria-label={`Select ${resource.title}`}
                            />
                        </label>
                    </div>
                )}
            </div>
            <div className="nb-card__body">
                <h3
                    className="nb-card__title nb-clamp-2"
                    id={`card-title-${resource.id}`}
                >
                    <a href={href} onClick={onOpen}>
                        {resource.title}
                    </a>
                </h3>
                {resource.url && resource.type !== 'image' && (
                    <a
                        href={resource.url}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="nb-card__host relative z-[3] w-fit"
                        aria-label={`Open ${resource.host ?? 'source'} in a new tab`}
                    >
                        <span>
                            {resource.site_name ||
                                resource.host?.replace(/^www\./, '')}
                        </span>
                        <ExternalLink aria-hidden="true" />
                    </a>
                )}
                {resource.description && (
                    <p className="nb-card__desc nb-clamp-2">
                        {resource.description}
                    </p>
                )}
                {(tags.length > 0 || resource.project) && (
                    <div className="nb-tags">
                        {tags.map((t, i) => (
                            <span
                                key={t.id}
                                className={cn(
                                    'nb-tag',
                                    i % 2 === 1 && 'nb-tag--orange',
                                )}
                            >
                                <span>{t.name}</span>
                            </span>
                        ))}
                        {extra > 0 && (
                            <span className="nb-tag nb-tag--white">
                                +{extra}
                            </span>
                        )}
                    </div>
                )}
                <div className="nb-card__meta">
                    {resource.project && (
                        <span className="inline-flex max-w-full min-w-0 items-center gap-1 font-bold text-ink">
                            <span
                                className="size-2.5 shrink-0 rounded-[3px] border-[1.5px] border-ink"
                                style={{
                                    background:
                                        resource.project.color ?? 'transparent',
                                }}
                                aria-hidden="true"
                            />
                            <span className="truncate">
                                {resource.project.name}
                            </span>
                        </span>
                    )}
                    <ReadingBadge status={resource.reading_status} />
                    <ProcessingBadge status={resource.processing.status} />
                    {resource.archived_at && !resource.deleted_at && (
                        <ArchivedBadge />
                    )}
                    {resource.deleted_at && <TrashBadge />}
                    <span className="ml-auto">
                        <TimeAgo iso={resource.created_at} />
                    </span>
                </div>
            </div>
        </article>
    );
}

export function ResourceCardSkeleton() {
    return (
        <div className="nb-card nb-card--loading" aria-hidden="true">
            <div className="nb-card__media nb-skeleton !rounded-none" />
            <div className="nb-card__body">
                <div className="nb-skeleton h-5 w-4/5" />
                <div className="nb-skeleton h-4 w-2/5" />
                <div className="nb-skeleton h-4 w-3/5" />
            </div>
        </div>
    );
}
