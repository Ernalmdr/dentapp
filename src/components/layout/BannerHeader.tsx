"use client";

import { ReactNode } from "react";

interface BannerHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: { label: string; href?: string }[];
  actions?: ReactNode;
}

export default function BannerHeader({
  title,
  description,
  breadcrumbs,
  actions,
}: BannerHeaderProps) {
  return (
    <div className="relative mb-6 pb-2">
      {/* Breadcrumbs */}
      {breadcrumbs && (
        <div className="relative mb-2 flex flex-wrap items-center gap-2 text-sm text-text-secondary">
          {breadcrumbs.map((crumb, i) => (
            <span key={i} className="flex items-center gap-2">
              {i > 0 && <span className="opacity-60">/</span>}
              {crumb.href ? (
                <a
                  href={crumb.href}
                  className="font-medium text-green-500 transition-colors hover:underline dark:text-status-success-text"
                >
                  {crumb.label}
                </a>
              ) : (
                <span className="font-semibold text-text-primary">{crumb.label}</span>
              )}
            </span>
          ))}
        </div>
      )}

      {/* Title & Description: tablette (md) sol menü yer kapladığı için yan yana düzen lg'de başlar */}
      <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl md:text-[44px] lg:text-[48px] font-normal tracking-tight font-serif leading-[1.1] text-text-primary">
            {title}
          </h1>
          {description && (
            <p className="mt-2 text-sm leading-relaxed max-w-2xl font-normal text-text-secondary">
              {description}
            </p>
          )}
        </div>

        {actions && <div className="relative z-10 flex flex-wrap items-center gap-3 lg:shrink-0">{actions}</div>}
      </div>
    </div>
  );
}
