// AppLogo component

interface AppLogoProps {
  /** Size in pixels */
  size?: number;
  /** Additional CSS class */
  className?: string;
}

/**
 * AppLogo — The SS Jobtracker logo image.
 *
 * Adds a subtle ring/background plate so the logo looks good on both
 * light and dark themes (the logo has a white background that would
 * clash in dark mode without this treatment).
 */
export function AppLogo({ size = 40, className = '' }: AppLogoProps) {
  return (
    <div
      className={`app-logo ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.22, // Squircle-ish
        overflow: 'hidden',
        flexShrink: 0,
        backgroundColor: 'transparent',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <img
        src="/logo.png"
        alt="Job Tracker logo"
        width={size}
        height={size}
        loading="eager"
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
          objectFit: 'contain',
        }}
      />
    </div>
  );
}
