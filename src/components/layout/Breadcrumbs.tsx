import Link from "next/link";
import { House } from "lucide-react";

export interface Crumb {
  label: string;
  href?: string;
}

/** "⌂ Ana Sayfa / Hastalar": the first item carries the home icon, the last one is the current page. */
export default function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Sayfa yolu" className="mb-2 flex flex-wrap items-center gap-2 text-sm text-text-secondary">
      {items.map((crumb, i) => (
        <span key={crumb.label} className="flex items-center gap-2">
          {i > 0 && <span className="opacity-60">/</span>}
          {i === 0 && <House className="h-3.5 w-3.5" aria-hidden />}
          {crumb.href ? (
            <Link href={crumb.href} className="font-medium transition-colors hover:text-text-primary">
              {crumb.label}
            </Link>
          ) : (
            <span aria-current="page" className="font-medium text-text-primary">
              {crumb.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
