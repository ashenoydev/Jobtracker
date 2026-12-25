import { useState, useEffect, useRef } from 'react';
import { AppLogo } from './AppLogo';
import { Avatar } from './Avatar';
import type { UserProfile } from '../config/profiles';
import {
  requestNotificationPermission,
  isNotificationPermissionGranted,
} from '../utils/notification';

export interface UnseenActivityItem {
  id: string;
  title: string;
  description: string;
  type: 'job' | 'internship' | 'event' | 'date' | 'note';
  createdAt: string;
  authorName?: string;
}

interface AppHeaderProps {
  currentProfile: UserProfile;
  onSignOut?: () => void;
  currentUserEmail?: string | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  unseenCount?: number;
  recentActivities?: UnseenActivityItem[];
  onClearUnseen?: () => void;
}

function formatRelativeTime(dateStr: string): string {
  try {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;
    return new Date(dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

function getActivityBadge(type: UnseenActivityItem['type']): { label: string; bg: string; color: string } {
  switch (type) {
    case 'job':
      return { label: 'JOB', bg: 'rgba(59, 130, 246, 0.15)', color: '#3B82F6' };
    case 'internship':
      return { label: 'INTERN', bg: 'rgba(139, 92, 246, 0.15)', color: '#8B5CF6' };
    case 'event':
      return { label: 'EVENT', bg: 'rgba(16, 185, 129, 0.15)', color: '#10B981' };
    case 'date':
      return { label: 'DATE', bg: 'rgba(245, 158, 11, 0.15)', color: '#F59E0B' };
    case 'note':
      return { label: 'NOTE', bg: 'rgba(236, 72, 153, 0.15)', color: '#EC4899' };
    default:
      return { label: 'UPDATE', bg: 'rgba(107, 114, 128, 0.15)', color: '#9CA3AF' };
  }
}

/**
 * AppHeader — Single logged-in user avatar with notification badge and activity popover.
 */
export function AppHeader({
  currentProfile,
  onSignOut,
  currentUserEmail,
  theme,
  onToggleTheme,
  unseenCount = 0,
  recentActivities = [],
  onClearUnseen,
}: AppHeaderProps) {
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 640);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(() => isNotificationPermissionGranted());
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 640);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Click outside to close notifications popover
  useEffect(() => {
    if (!isPopoverOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isPopoverOpen]);

  const handleTogglePopover = () => {
    setIsPopoverOpen((prev) => !prev);
  };

  const handleMarkAllRead = () => {
    if (onClearUnseen) onClearUnseen();
    setIsPopoverOpen(false);
  };

  return (
    <header className="app-header">
      <div className="app-header__left">
        <AppLogo size={isMobile ? 38 : 50} />
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <h1 className="app-header__title">
            Job Tracker
          </h1>
        </div>
      </div>

      <div className="app-header__right">
        {/* Light / Dark Mode Toggle */}
        <button
          onClick={onToggleTheme}
          type="button"
          className="app-header__theme-btn"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          <span>{theme === 'dark' ? 'LIGHT' : 'DARK'}</span>
        </button>

        {/* Enable Mobile/Desktop Alerts button if not granted */}
        {!permissionGranted && (
          <button
            onClick={async () => {
              const ok = await requestNotificationPermission();
              setPermissionGranted(ok);
            }}
            type="button"
            title="Enable notifications on this device"
            style={{
              padding: '6px 12px',
              borderRadius: '20px',
              border: '1.5px solid #F59E0B',
              backgroundColor: 'rgba(245, 158, 11, 0.12)',
              color: '#F59E0B',
              fontWeight: 800,
              fontSize: '12px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              transition: 'all 0.15s ease',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
            {!isMobile && 'Enable Alerts'}
          </button>
        )}

        {/* Logged-In User Profile Image with Notification Badge */}
        <div ref={popoverRef} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
          <button
            onClick={handleTogglePopover}
            type="button"
            title={`${currentProfile.name}'s profile (${unseenCount} unseen updates)`}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              position: 'relative',
              display: 'inline-flex',
              alignItems: 'center',
              borderRadius: '50%',
            }}
          >
            <Avatar
              name={currentProfile.name}
              src={currentProfile.avatar}
              srcSmall={currentProfile.avatarSmall}
              customPx={isMobile ? 36 : 46}
              ringWidth={3}
              ringColor={currentProfile.accentColor}
            />

            {/* Notification Badge on Profile Image */}
            {unseenCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  backgroundColor: '#EF4444',
                  color: '#FFFFFF',
                  fontSize: '11px',
                  fontWeight: 900,
                  minWidth: '20px',
                  height: '20px',
                  borderRadius: '10px',
                  padding: '0 4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '2px solid var(--color-surface)',
                  boxShadow: '0 2px 6px rgba(239, 68, 68, 0.5)',
                  boxSizing: 'border-box',
                }}
              >
                {unseenCount > 9 ? '9+' : unseenCount}
              </span>
            )}
          </button>

          {/* Activity / Notifications Dropdown Popover */}
          {isPopoverOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 10px)',
                right: 0,
                width: isMobile ? '300px' : '360px',
                maxWidth: '90vw',
                backgroundColor: 'var(--color-surface)',
                borderRadius: '18px',
                border: '1.5px solid var(--color-border)',
                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.25)',
                zIndex: 1000,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Popover Header */}
              <div
                style={{
                  padding: '14px 16px',
                  borderBottom: '1px solid var(--color-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: 'var(--color-surface)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '15px', fontWeight: 900, color: 'var(--color-text)' }}>
                    Activity &amp; Updates
                  </span>
                  {unseenCount > 0 && (
                    <span
                      style={{
                        backgroundColor: 'rgba(239, 68, 68, 0.15)',
                        color: '#EF4444',
                        fontSize: '11px',
                        fontWeight: 900,
                        padding: '2px 7px',
                        borderRadius: '10px',
                      }}
                    >
                      {unseenCount} new
                    </span>
                  )}
                </div>

                {unseenCount > 0 && onClearUnseen && (
                  <button
                    onClick={handleMarkAllRead}
                    type="button"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--color-primary)',
                      fontSize: '12px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      padding: '2px 6px',
                    }}
                  >
                    Mark as read
                  </button>
                )}
              </div>

              {/* Notification Permission Request Banner inside Popover */}
              {!permissionGranted && (
                <div
                  style={{
                    padding: '10px 16px',
                    backgroundColor: 'rgba(245, 158, 11, 0.12)',
                    borderBottom: '1px solid var(--color-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                        <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                      </svg>
                      <span style={{ fontSize: '12px', fontWeight: 800, color: '#F59E0B' }}>
                        Mobile Alerts Disabled
                      </span>
                    </div>
                    <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                      Enable to receive instant updates on Android/iOS
                    </span>
                  </div>
                  <button
                    onClick={async () => {
                      const ok = await requestNotificationPermission();
                      setPermissionGranted(ok);
                    }}
                    type="button"
                    style={{
                      padding: '5px 12px',
                      borderRadius: '12px',
                      border: 'none',
                      backgroundColor: '#F59E0B',
                      color: '#FFFFFF',
                      fontSize: '12px',
                      fontWeight: 900,
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    Enable
                  </button>
                </div>
              )}

              {/* Popover Body List */}
              <div
                style={{
                  maxHeight: '340px',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {recentActivities.length === 0 ? (
                  <div
                    style={{
                      padding: '36px 20px',
                      textAlign: 'center',
                      color: 'var(--color-text-secondary)',
                      fontSize: '13px',
                      fontWeight: 600,
                    }}
                  >
                    No unseen updates. All caught up!
                  </div>
                ) : (
                  recentActivities.slice(0, 15).map((item, idx) => {
                    const badge = getActivityBadge(item.type);
                    return (
                      <div
                        key={item.id || idx}
                        style={{
                          padding: '12px 16px',
                          borderBottom: '1px solid var(--color-border)',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '12px',
                          backgroundColor: 'transparent',
                          transition: 'background-color 0.15s ease',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '9px',
                            fontWeight: 900,
                            padding: '3px 6px',
                            borderRadius: '6px',
                            backgroundColor: badge.bg,
                            color: badge.color,
                            letterSpacing: '0.04em',
                            flexShrink: 0,
                            marginTop: '2px',
                            border: `1px solid ${badge.color}30`,
                            lineHeight: 1.2,
                          }}
                        >
                          {badge.label}
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                            <span
                              style={{
                                fontSize: '13px',
                              fontWeight: 800,
                              color: 'var(--color-text)',
                              whiteSpace: 'normal',
                              lineHeight: 1.35,
                              wordBreak: 'break-word',
                            }}
                          >
                            {item.title}
                          </span>
                          <span
                            style={{
                              fontSize: '11px',
                              color: 'var(--color-text-secondary)',
                              fontWeight: 600,
                              flexShrink: 0,
                              whiteSpace: 'nowrap',
                              marginTop: '2px',
                            }}
                          >
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </div>
                        {item.description ? (
                          <p
                            style={{
                              margin: '3px 0 0 0',
                              fontSize: '12px',
                              color: 'var(--color-text-secondary)',
                              fontWeight: 600,
                              lineHeight: 1.35,
                            }}
                          >
                            {item.description}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  );
                })
              )}
              </div>
            </div>
          )}
        </div>

        {onSignOut && (
          <button
            onClick={onSignOut}
            className="app-header__signout-btn"
            title={currentUserEmail ? `Signed in as ${currentUserEmail}. Click to sign out.` : 'Sign out'}
          >
            Sign out
          </button>
        )}
      </div>
    </header>
  );
}
