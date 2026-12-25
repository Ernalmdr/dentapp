"use client";

import { ReactNode } from "react";
import Breadcrumbs, { type Crumb } from "@/components/layout/Breadcrumbs";

interface BannerHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: Crumb[];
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
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}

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
