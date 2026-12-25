"use client";

import React, { useState, useSyncExternalStore } from "react";
import { ResponsiveContainer, PieChart, Pie, Cell, Sector } from "recharts";
import { treatmentColors } from "@/lib/figma-tokens";
import type { ReportPeriod } from "@/lib/reports";
import { useTreatmentDistribution } from "@/lib/reports-client";
import LoadState from "@/legacy-phone/components/ui/LoadState";

// Figma treatment colors, darkest for the largest share.
const COLORS = [
  treatmentColors.dolgu,
  treatmentColors.kanal,
  treatmentColors.cekimi,
  treatmentColors.protez,
  treatmentColors.diger,
];

function subscribe() {
  return () => {};
}

/** Completed treatments of the period by category. */
export default function TreatmentDistributionChart({ period }: { period: ReportPeriod }) {
  const { data, status } = useTreatmentDistribution(period);
  const treatmentDistribution = data ?? [];
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const totalCases = treatmentDistribution.reduce((acc, curr) => acc + curr.value, 0);

  return (
    <div
      className="flex flex-col justify-between rounded-[20px] p-6 shadow-xs h-full bg-neutral-surface border border-neutral-border"
    >
      {/* Title */}
      <h2
        className="text-xl md:text-[22px] font-normal tracking-tight font-serif mb-4 text-text-primary"
      >
        Tedavi Dağılımı
      </h2>

      {/* Donut Chart + Legend */}
      {!status.ready ? (
        <LoadState {...status} title="Tedavi Dağılımı Yüklenemedi" size="card" className="my-auto" />
      ) : (
      <div className="flex flex-col sm:flex-row items-center justify-between gap-6 my-auto pt-1 sm:pt-0">
        {/* Donut with Center Text: `${totalCases} Vaka` */}
        <div className="relative h-40 w-40 sm:h-44 sm:w-44 flex items-center justify-center shrink-0">
          {mounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={treatmentDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={74}
                  paddingAngle={2.5}
                  dataKey="value"
                  strokeWidth={0}
                  onMouseEnter={(_, index) => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(null)}
                >
                  {treatmentDistribution.map((entry, index) => (
                    <Cell
                      key={`cell-${entry.name}`}
                      fill={COLORS[index % COLORS.length]}
                      opacity={activeIndex === null || activeIndex === index ? 1 : 0.6}
                      className="transition-all duration-200 cursor-pointer"
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          ) : (
            // Donut-shaped placeholder until the chart can measure its box
            <div role="status" aria-label="Yükleniyor" className="h-full w-full animate-pulse rounded-full border-[20px] border-neutral-soft" />
          )}

          {/* Donut Center Text: Figma Node 7:2709 Total Case Count */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span
              className="text-3xl font-normal font-serif leading-none transition-all text-text-primary"
            >
              {activeIndex !== null ? treatmentDistribution[activeIndex].value : totalCases}
            </span>
            <span
              className="text-xs font-medium mt-1.5 transition-colors text-text-secondary"
            >
              {activeIndex !== null ? treatmentDistribution[activeIndex].name : `${totalCases} Vaka`}
            </span>
          </div>
        </div>

        {/* Legend List on Right matching Figma node 7:2709 */}
        <div className="flex-1 w-full space-y-2.5">
          {totalCases === 0 && (
            <p className="text-xs text-text-secondary">Bu dönemde tamamlanan tedavi yok.</p>
          )}
          {treatmentDistribution.map((item, index) => {
            const isHovered = activeIndex === index;
            return (
              <div
                key={item.name}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
                className={`flex items-center justify-between text-xs p-1.5 rounded-xl transition-all cursor-pointer ${
                  isHovered
                    ? "bg-neutral-track/60 dark:bg-neutral-track scale-[1.02]"
                    : "hover:bg-neutral-track/40 dark:hover:bg-neutral-track/60"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0 transition-transform"
                    style={{
                      backgroundColor: COLORS[index % COLORS.length],
                      border:
                        COLORS[index % COLORS.length] === "#DCE2DC"
                          ? "1px solid #CFCAC0"
                          : "none",
                      transform: isHovered ? "scale(1.2)" : "scale(1)",
                    }}
                  />
                  <span
                    className={`font-medium transition-colors ${
                      isHovered
                        ? "text-text-primary font-semibold"
                        : "text-text-body"
                    }`}
                  >
                    {item.name}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="text-[11px] tabular-nums text-text-placeholder"
                  >
                    {item.value} vaka
                  </span>
                  <span
                    className="font-bold min-w-[32px] text-right text-text-primary"
                  >
                    %{item.percentage}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}
    </div>
  );
}
