"use client";

import React, { useState, useSyncExternalStore } from "react";
import { ResponsiveContainer, PieChart, Pie, Cell, Sector } from "recharts";
import { treatmentColors } from "@/lib/figma-tokens";
import type { ReportPeriod } from "@/lib/reports";
import { useTreatmentDistribution } from "@/lib/reports-client";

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
  const treatmentDistribution = useTreatmentDistribution(period) ?? [];
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const totalCases = treatmentDistribution.reduce((acc, curr) => acc + curr.value, 0);

  return (
    <div
      className="flex flex-col justify-between rounded-[20px] p-6 shadow-xs h-full bg-[#FBFAF7] border border-[#E6E1D8] dark:bg-[#15221B] dark:border-[#243B2F]"
    >
      {/* Title */}
      <h2
        className="text-xl md:text-[22px] font-normal tracking-tight font-serif mb-4 text-[#1C211E] dark:text-[#ECF3EE]"
      >
        Tedavi Dağılımı
      </h2>

      {/* Donut Chart + Legend */}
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
            <div
              className="h-full w-full flex items-center justify-center text-xs text-[#8A8F89] dark:text-[#6F8278]"
            >
              Yükleniyor...
            </div>
          )}

          {/* Donut Center Text: Figma Node 7:2709 Total Case Count */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span
              className="text-3xl font-normal font-serif leading-none transition-all text-[#1C211E] dark:text-[#ECF3EE]"
            >
              {activeIndex !== null ? treatmentDistribution[activeIndex].value : totalCases}
            </span>
            <span
              className="text-xs font-medium mt-1.5 transition-colors text-[#5F665F] dark:text-[#A2B5A8]"
            >
              {activeIndex !== null ? treatmentDistribution[activeIndex].name : `${totalCases} Vaka`}
            </span>
          </div>
        </div>

        {/* Legend List on Right matching Figma node 7:2709 */}
        <div className="flex-1 w-full space-y-2.5">
          {totalCases === 0 && (
            <p className="text-xs text-[#5F665F] dark:text-[#A2B5A8]">Bu dönemde tamamlanan tedavi yok.</p>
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
                    ? "bg-[#EEEBE4]/60 dark:bg-[#1A2B21] scale-[1.02]"
                    : "hover:bg-[#EEEBE4]/40 dark:hover:bg-[#1A2B21]/60"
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
                        ? "text-[#1C211E] dark:text-[#ECF3EE] font-semibold"
                        : "text-[#3F4540] dark:text-[#A2B5A8]"
                    }`}
                  >
                    {item.name}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="text-[11px] font-mono text-[#8A8F89] dark:text-[#6F8278]"
                  >
                    {item.value} vaka
                  </span>
                  <span
                    className="font-bold min-w-[32px] text-right text-[#1C211E] dark:text-[#ECF3EE]"
                  >
                    %{item.percentage}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
