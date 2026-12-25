// EmptyState component
import { AppLogo } from './AppLogo';

interface EmptyStateProps {
  /** Title text */
  title: string;
  /** Description text */
  description: string;
  /** Optional action button */
  action?: {
    label: string;
    onClick: () => void;
  };
}

/**
 * EmptyState — Shown when a list is empty (e.g., no jobs yet).
 * Features the app logo as a visual anchor.
 */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <AppLogo size={64} className="empty-state__logo" />
      <h2 className="empty-state__title">{title}</h2>
      <p className="empty-state__description">{description}</p>
      {action && (
        <button
          className="empty-state__action"
          onClick={action.onClick}
          type="button"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
