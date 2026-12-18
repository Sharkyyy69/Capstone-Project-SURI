import { Link } from 'react-router-dom';
import { Icon } from '@iconify/react';

export default function BackButton({ to = '/dashboard', label = 'Back to dashboard', className = '' }) {
  return (
    <Link to={to} className={`inline-flex items-center gap-1.5 font-semibold text-muted hover:text-ink ${className}`}>
      <Icon icon="lucide:arrow-left" className="h-4 w-4" />
      {label}
    </Link>
  );
}
