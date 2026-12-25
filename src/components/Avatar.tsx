import { useState, useCallback } from 'react';

interface AvatarProps {
  /** Person's name (for alt text and fallback initial) */
  name: string;
  /** Avatar image URL */
  src: string;
  /** Small avatar URL (64px) for chip sizes */
  srcSmall?: string;
  /** Size variant controlling dimensions */
  size?: 'chip' | 'card' | 'panel' | 'settings' | 'signin';
  /** Explicit pixel size override */
  customPx?: number;
  /** Ring color (usually the person's accent color or status color) */
  ringColor?: string;
  /** Ring width in px */
  ringWidth?: number;
  /** Optional status label text shown as a tiny badge */
  statusLabel?: string;
  /** Optional status icon (emoji or single char) */
  statusIcon?: string;
  /** Additional CSS class */
  className?: string;
}

/** Pixel sizes for each variant (significantly enlarged for clear visibility) */
const SIZES = {
  chip: 44,
  card: 58,
  panel: 72,
  settings: 84,
  signin: 110,
} as const;

/**
 * Avatar — Circular profile photo with status ring and fallback.
 */
export function Avatar({
  name,
  src,
  srcSmall,
  size = 'chip',
  customPx,
  ringColor = '#5B4FED',
  ringWidth = 3.5,
  statusLabel,
  statusIcon,
  className = '',
}: AvatarProps) {
  const [hasError, setHasError] = useState(false);
  const px = customPx || SIZES[size];

  // For sizes >= 40px, prefer the full 256px webp image for crystal clear sharpness
  const imgSrc = px <= 40 && srcSmall ? srcSmall : src;

  const handleError = useCallback(() => setHasError(true), []);

  const initial = name.charAt(0).toUpperCase();

  return (
    <div
      className={`avatar avatar--${size} ${className}`}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: px,
        height: px,
        borderRadius: '50%',
        border: `${ringWidth}px solid ${ringColor}`,
        flexShrink: 0,
        boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
      }}
      role="img"
      aria-label={`${name}'s avatar`}
    >
      {hasError ? (
        /* Fallback: initial on accent color background */
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            backgroundColor: ringColor,
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: px * 0.45,
            fontWeight: 800,
            lineHeight: 1,
          }}
          aria-hidden="true"
        >
          {initial}
        </div>
      ) : (
        <img
          src={imgSrc}
          alt={`${name}'s photo`}
          width={px - ringWidth * 2}
          height={px - ringWidth * 2}
          loading="lazy"
          onError={handleError}
          style={{
            borderRadius: '50%',
            objectFit: 'cover',
            width: px - ringWidth * 2,
            height: px - ringWidth * 2,
            display: 'block',
          }}
        />
      )}

      {/* Status badge */}
      {(statusLabel || statusIcon) && (
        <span
          className="avatar__status-badge"
          style={{
            position: 'absolute',
            bottom: -3,
            right: -3,
            fontSize: Math.max(10, px * 0.22),
            lineHeight: 1,
            backgroundColor: ringColor,
            color: '#FFFFFF',
            borderRadius: 8,
            padding: '2px 5px',
            fontWeight: 800,
            border: '2px solid var(--surface-color, #FFFFFF)',
            whiteSpace: 'nowrap',
            boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
          }}
          aria-label={statusLabel || statusIcon}
        >
          {statusIcon || statusLabel}
        </span>
      )}
    </div>
  );
}

/**
 * OverlappingAvatars — Header component with prominent profile photos
 */
export function OverlappingAvatars({
  avatars,
  size = 48,
}: {
  avatars: Array<{ name: string; src: string; srcSmall?: string; accentColor: string }>;
  size?: number;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
      }}
    >
      {avatars.map((avatar, i) => (
        <div
          key={avatar.name}
          style={{
            marginLeft: i > 0 ? -14 : 0,
            zIndex: avatars.length - i,
            position: 'relative',
          }}
          title={avatar.name}
        >
          <Avatar
            name={avatar.name}
            src={avatar.src}
            srcSmall={avatar.srcSmall}
            customPx={size}
            ringWidth={3}
            ringColor={avatar.accentColor}
          />
        </div>
      ))}
    </div>
  );
}
