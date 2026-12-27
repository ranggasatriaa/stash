<?php

namespace App\Stash\Enums;

enum ResourceType: string
{
    case Link = 'link';
    case Image = 'image';
    case Video = 'video';
    case Note = 'note';

    /** A link is its URL; uploads and notes only carry an optional source URL. */
    public function requiresUrl(): bool
    {
        return $this === self::Link;
    }

    /** Resources whose content is an uploaded file rather than a source URL. */
    public function isUpload(): bool
    {
        return $this === self::Image || $this === self::Video;
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_map(fn (self $t) => $t->value, self::cases());
    }
}
