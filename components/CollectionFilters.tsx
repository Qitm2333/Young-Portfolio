import React from 'react';
import './collection-filters.css';

/** Shared spacing and horizontal scrolling for project and exploration filters. */
export function CollectionFilters({ label, className = '', children }: {
  label: string; className?: string; children: React.ReactNode;
}) {
  return <nav className={`collection-filters ${className}`} aria-label={label}>{children}</nav>;
}
