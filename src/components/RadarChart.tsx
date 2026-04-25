"use client";

import { useEffect, useRef } from "react";
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  RadarController,
} from "chart.js";

ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  RadarController
);

const labels = [
  "Lengua y Literatura",
  "Matemática",
  "C. Naturales",
  "E. Sociales",
  "E. Física",
  "ECA",
  "Inglés",
];

interface Student {
  Nombre: string;
  "Lengua y Literatura"?: number;
  "Matemática"?: number;
  "C. Naturales"?: number;
  "E. Sociales"?: number;
  "E. Física"?: number;
  ECA?: number;
  Inglés?: number;
}

type StudentWithObservations = {
  Nombre: string;
  "Lengua y Literatura"?: number;
  "Matemática"?: number;
  "C. Naturales"?: number;
  "E. Sociales"?: number;
  "E. Física"?: number;
  ECA?: number;
  Inglés?: number;
  [key: string]: unknown;
} & { observations: Record<string, string> };

interface RadarChartProps {
  student: StudentWithObservations;
}

const getColorByScore = (score: number) => {
  if (score >= 10)
    return { bg: "rgba(34, 197, 94, 0.3)", border: "rgba(34, 197, 94, 1)" };
  if (score >= 9)
    return { bg: "rgba(234, 179, 8, 0.3)", border: "rgba(234, 179, 8, 1)" };
  if (score >= 8)
    return { bg: "rgba(249, 115, 22, 0.3)", border: "rgba(249, 115, 22, 1)" };
  if (score >= 7)
    return { bg: "rgba(239, 68, 68, 0.3)", border: "rgba(239, 68, 68, 1)" };
  return { bg: "rgba(156, 163, 175, 0.3)", border: "rgba(156, 163, 175, 1)" };
};

export default function RadarChartStudent({ student }: RadarChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartInstance = useRef<ChartJS | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    if (chartInstance.current) {
      chartInstance.current.destroy();
    }

    const colors = labels.map((label) => getColorByScore(Number(student[label as keyof Student]) || 0));

    chartInstance.current = new ChartJS(canvasRef.current, {
      type: "radar",
      data: {
        labels,
        datasets: labels.map((label, i) => ({
          label,
          data: labels.map((_, j) =>
            i === j
              ? (Number(student[label as keyof Student]) || 0)
              : ((Number(student[label as keyof Student]) || 0) * 0.2)
          ),
          backgroundColor: colors[i].bg,
          borderColor: colors[i].border,
          fill: true,
          borderWidth: 1,
          pointRadius: 0,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            suggestedMin: 0,
            suggestedMax: 5,
            ticks: { stepSize: 1, color: "#666", backdropColor: "transparent" },
            grid: { color: "rgba(0,0,0,0.1)", circular: true },
            angleLines: { color: "rgba(0,0,0,0.2)" },
            pointLabels: { font: { size: 14 } },
          },
        },
        plugins: {
          legend: { position: "top" },
          tooltip: {
            callbacks: {
              label: (context: { dataset: { label?: string }; raw: unknown }) =>
                `${context.dataset.label}: ${Number(context.raw).toFixed(1)}`,
            },
          },
        },
        elements: { line: { tension: 0 } },
      },
    });

    return () => {
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }
    };
  }, [student]);

  const hasValidData = labels.some(
    (label) => typeof student[label as keyof Student] === "number" && (Number(student[label as keyof Student]) || 0) > 0
  );

  if (!hasValidData) return null;

  return (
    <div className="w-full h-96 mb-6">
      <canvas ref={canvasRef}></canvas>
    </div>
  );
}