import type { AnchorHTMLAttributes } from 'react';

export function PrimaryLink({ className = '', children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...props} className={`button primary ${className}`.trim()}><span className="primary-button__face">{children}</span></a>;
}
