"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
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
import { library, config } from "@fortawesome/fontawesome-svg-core";
import { faFileExcel, faDownload, faHourglass, faCircleInfo, faClipboardList, faUpload, faFileArrowDown } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import RadarChart from "@/components/RadarChart";

config.autoReplaceSvg = "nest";

const labels = [
  "Lengua y Literatura",
  "Matemática",
  "C. Naturales",
  "E. Sociales",
  "E. Física",
  "ECA",
  "Inglés",
];

type StudentWithObservations = {
  Nombre: string;
  Curso?: string;
  "Lengua y Literatura"?: number;
  "Matemática"?: number;
  "C. Naturales"?: number;
  "E. Sociales"?: number;
  "E. Física"?: number;
  ECA?: number;
  Inglés?: number;
  [key: string]: unknown;
} & { observations: Record<string, string> };

type Student = {
  Nombre: string;
  "Lengua y Literatura"?: number;
  "Matemática"?: number;
  "C. Naturales"?: number;
  "E. Sociales"?: number;
  "E. Física"?: number;
  ECA?: number;
  Inglés?: number;
};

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

async function generateRadarImage(student: StudentWithObservations): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = 500;
  canvas.height = 500;

  const chart = new ChartJS(canvas, {
    type: "radar",
    data: {
      labels,
      datasets: labels.map((label, i) => ({
        label,
        data: labels.map((_, j) =>
          i === j
            ? (Number(student[label as keyof Student]) || 0)
            : (Number(student[label as keyof Student]) || 0) * 0.2
        ),
        backgroundColor: getColorByScore(Number(student[label as keyof Student]) || 0).bg,
        borderColor: getColorByScore(Number(student[label as keyof Student]) || 0).border,
        fill: true,
        borderWidth: 1,
        pointRadius: 0,
      })),
    },
    options: {
      responsive: false,
      animation: false,
      devicePixelRatio: 1,
      scales: {
        r: {
          suggestedMin: 0,
          suggestedMax: 5,
          ticks: {
            stepSize: 1,
            color: "#666",
            backdropColor: "transparent",
            font: { size: 12 },
          },
          grid: { color: "rgba(0,0,0,0.1)", circular: true },
          angleLines: { color: "rgba(0,0,0,0.2)" },
          pointLabels: { font: { size: 13 }, color: "#333" },
        },
      },
      plugins: {
        legend: { position: "top", labels: { font: { size: 11 }, padding: 10 } },
        tooltip: { enabled: false },
      },
      elements: { line: { tension: 0 } },
    },
  });

  await new Promise((resolve) => setTimeout(resolve, 500));
  const imageData = canvas.toDataURL("image/png");
  chart.destroy();
  return imageData;
}

ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  RadarController
);

const faIcons = [faFileExcel, faDownload, faHourglass, faCircleInfo, faClipboardList, faUpload, faFileArrowDown];

export default function Home() {
  const [students, setStudents] = useState<StudentWithObservations[]>([]);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);
  const [iconsLoaded, setIconsLoaded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    library.add(...faIcons);
    setIconsLoaded(true);
  }, []);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const data = new Uint8Array(evt.target?.result as ArrayBuffer);
      const workbook = XLSX.read(data, { type: "array" });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(firstSheet) as StudentWithObservations[];

      const filteredStudents = jsonData
        .filter((student) => {
          if (!student.Nombre || student.Nombre.trim() === "") return false;
          const values = labels.map((label) => student[label]);
          return values.some((val) => typeof val === "number" && val > 0);
        })
        .slice(0, 10);

      filteredStudents.forEach((s) => {
        s.observations = {
          "Lengua y Literatura": "",
          Matemática: "",
          "C. Naturales": "",
          "E. Sociales": "",
          "E. Física": "",
          ECA: "",
          Inglés: "",
        };
        s.Curso = "";
      });

      setStudents(filteredStudents);
      setShowInstructions(false);
    };
    reader.readAsArrayBuffer(file);
  }, []);

  const updateStudentName = useCallback((index: number, field: "Nombre" | "Curso", value: string) => {
    setStudents((prev) =>
      prev.map((s, i) => (i === index ? { ...s, [field]: value } : s))
    );
  }, []);

  const handleScoreChange = useCallback(
    (index: number, label: string, value: string) => {
      const numValue = parseFloat(value);
      if (value !== "" && isNaN(numValue)) return;
      if (numValue < 0 || numValue > 10) return;
      
      setStudents((prev) =>
        prev.map((s, i) =>
          i === index
            ? { ...s, [label]: value === "" ? undefined : numValue }
            : s
        )
      );
    },
    []
  );

  const updateObservation = useCallback(
    (index: number, label: string, value: string) => {
      setStudents((prev) =>
        prev.map((s, i) =>
          i === index
            ? { ...s, observations: { ...s.observations, [label]: value } }
            : s
        )
      );
    },
    []
  );

  const downloadTemplate = useCallback(() => {
    const templateData = [
      {
        Nombre: "Ejemplo Estudiante",
        "Lengua y Literatura": 8,
        "Matemática": 7,
        "C. Naturales": 9,
        "E. Sociales": 8,
        "E. Física": 6,
        ECA: 7,
        Inglés: 9,
      },
    ];
    
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Estudiantes");
    XLSX.writeFile(wb, "formato_estudiantes.xlsx");
  }, []);

  const downloadPDF = async () => {
    if (isGeneratingPDF || students.length === 0) return;
    setIsGeneratingPDF(true);

    try {
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "px",
        format: "a4",
        compress: true,
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      for (let i = 0; i < students.length; i++) {
        const s = students[i];
        if (i > 0) pdf.addPage();

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(20);
        pdf.setTextColor(30, 58, 138);
        pdf.text(s.Nombre || "Estudiante sin nombre", pageWidth / 2, 35, {
          align: "center",
        });

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(14);
        pdf.setTextColor(50, 50, 50);
        pdf.text(s.Curso || "Sin curso", pageWidth / 2, 55, {
          align: "center",
        });

        const chartImg = await generateRadarImage(s);
        const chartSize = 280;
        const chartX = (pageWidth - chartSize) / 2;
        pdf.addImage(chartImg, "PNG", chartX, 70, chartSize, chartSize, undefined, "FAST");

        let yPos = 370;
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(13);
        pdf.setTextColor(0, 0, 0);
        pdf.text("Observaciones por Habilidad:", 40, yPos);
        yPos += 18;

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);

        for (const label of labels) {
          pdf.setFont("helvetica", "bold");
          pdf.text(`${label}:`, 40, yPos);
          pdf.setFont("helvetica", "normal");

          const observation = s.observations[label] || "Sin observaciones";
          const lines = pdf.splitTextToSize(observation, pageWidth - 80);
          yPos += 13;
          pdf.text(lines, 40, yPos);
          yPos += lines.length * 11 + 6;

          if (yPos > pageHeight - 50 && label !== labels[labels.length - 1]) {
            pdf.addPage();
            yPos = 40;
            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(12);
            pdf.text(`${s.Nombre} (continuación)`, pageWidth / 2, 25, {
              align: "center",
            });
            yPos += 15;
          }
        }
      }

      pdf.save("evaluacion_estudiantes.pdf");
    } catch (error) {
      console.error("Error al generar PDF:", error);
      alert("Error al generar el PDF. Intenta nuevamente.");
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  if (!iconsLoaded) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-500">Cargando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Sidebar con instrucciones */}
      <div className={`fixed left-0 top-0 h-full bg-white shadow-xl z-50 transform transition-transform duration-300 ${showInstructions ? 'translate-x-0' : '-translate-x-full'} lg:relative lg:translate-x-0 w-80`}>
        <div className="p-6 h-full overflow-y-auto">
          <h2 className="text-xl font-bold text-blue-900 mb-6 flex items-center gap-2">
            <FontAwesomeIcon icon={faCircleInfo} className="text-blue-600" />
            Cómo usar
          </h2>
          
          <div className="space-y-6">
            <div className="bg-blue-50 p-4 rounded-xl">
              <h3 className="font-semibold text-blue-800 mb-3 flex items-center gap-2">
                <span className="bg-blue-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm">1</span>
                Descarga la plantilla
              </h3>
              <p className="text-sm text-blue-700 mb-3">
                Descarga el archivo Excel con el formato requerido. Las calificaciones deben ser del 1 al 10.
              </p>
              <button
                onClick={downloadTemplate}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition flex items-center justify-center gap-2 text-sm"
              >
                <FontAwesomeIcon icon={faFileArrowDown} />
                Descargar plantilla
              </button>
            </div>

            <div className="bg-green-50 p-4 rounded-xl">
              <h3 className="font-semibold text-green-800 mb-3 flex items-center gap-2">
                <span className="bg-green-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm">2</span>
                Sube el archivo
              </h3>
              <p className="text-sm text-green-700">
                Haz clic en el área de subida o arrastra tu archivo Excel con los datos de los estudiantes.
              </p>
            </div>

            <div className="bg-purple-50 p-4 rounded-xl">
              <h3 className="font-semibold text-purple-800 mb-3 flex items-center gap-2">
                <span className="bg-purple-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm">3</span>
                Revisa y edita
              </h3>
              <p className="text-sm text-purple-700">
                Verás las dianas de cada estudiante. Puedes editar sus nombres, cursos y agregar observaciones.
              </p>
            </div>

            <div className="bg-orange-50 p-4 rounded-xl">
              <h3 className="font-semibold text-orange-800 mb-3 flex items-center gap-2">
                <span className="bg-orange-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm">4</span>
                Genera el PDF
              </h3>
              <p className="text-sm text-orange-700">
                Descarga un PDF con todas las dianas y observaciones para compartir o imprimir.
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowInstructions(false)}
            className="lg:hidden mt-6 w-full bg-gray-200 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-300 transition"
          >
            Cerrar instrucciones
          </button>
        </div>
      </div>

      {/* Botón para mostrar instrucciones en móvil */}
      {showInstructions && (
        <button
          onClick={() => setShowInstructions(false)}
          className="lg:hidden fixed top-4 left-4 z-50 bg-blue-600 text-white p-2 rounded-lg shadow-lg"
        >
          <FontAwesomeIcon icon={faClipboardList} />
        </button>
      )}

      {!showInstructions && (
        <button
          onClick={() => setShowInstructions(true)}
          className="lg:hidden fixed top-4 left-4 z-50 bg-blue-600 text-white p-2 rounded-lg shadow-lg"
        >
          <FontAwesomeIcon icon={faCircleInfo} />
        </button>
      )}

      {/* Contenido principal */}
      <div className="flex-1 p-6 overflow-x-hidden">
        <h1 className="text-3xl font-bold text-blue-900 mb-8 text-center">
          Evaluación de Estudiantes
        </h1>

        <div className="bg-white p-6 rounded-2xl shadow-md w-full max-w-2xl mx-auto mb-6">
          <h2 className="text-xl font-semibold mb-6 text-gray-700 flex items-center gap-2">
            <FontAwesomeIcon icon={faFileExcel} className="text-green-500 text-2xl" />
            Subir archivo Excel
          </h2>

          <label
            htmlFor="excelUpload"
            className="flex flex-col items-center justify-center w-full border-2 border-dashed border-gray-300 rounded-xl p-8 cursor-pointer hover:border-green-500 hover:bg-green-50 transition-all duration-200 text-gray-600"
          >
            <FontAwesomeIcon
              icon={faFileExcel}
              className="text-green-500 text-4xl mb-4 transition-transform hover:scale-110"
            />
            <span className="text-gray-700 font-medium">
              Haz clic o arrastra tu archivo aquí
            </span>
            <input
              id="excelUpload"
              ref={fileInputRef}
              type="file"
              accept=".xlsx, .xls"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        {students.length > 0 && (
          <div className="mt-4 flex gap-4 justify-center flex-wrap">
            <button
              onClick={downloadPDF}
              disabled={isGeneratingPDF}
              className="bg-blue-600 text-white font-semibold px-6 py-3 rounded-xl hover:bg-blue-700 shadow-md transition disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <FontAwesomeIcon
                icon={isGeneratingPDF ? faHourglass : faDownload}
                className="text-white"
              />
              {isGeneratingPDF ? "Generando PDF..." : "Descargar PDF"}
            </button>
          </div>
        )}

        {students.length > 0 && (
          <div className="grid md:grid-cols-2 lg:grid-cols-2 gap-6 mt-10 w-full max-w-6xl mx-auto">
            {students.map((student, index) => (
              <div
                key={`student-${index}-${student.Nombre}`}
                className="print-zone bg-white p-4 rounded-2xl shadow-md"
              >
                <div className="flex flex-col mb-4">
                  <label className="text-sm font-semibold text-gray-700 mb-1">
                    Nombre
                  </label>
                  <input
                    type="text"
                    value={student.Nombre}
                    onChange={(e) =>
                      updateStudentName(index, "Nombre", e.target.value)
                    }
                    className="border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-400 focus:outline-none bg-white text-gray-900"
                  />
                </div>

                <div className="flex flex-col mb-4">
                  <label className="text-sm font-semibold text-gray-700 mb-1">
                    Curso
                  </label>
                  <input
                    type="text"
                    value={student.Curso || ""}
                    onChange={(e) =>
                      updateStudentName(index, "Curso", e.target.value)
                    }
                    placeholder="Ej: 3ºA"
                    className="border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-400 focus:outline-none bg-white text-gray-900 placeholder-gray-400"
                  />
                </div>

                {/* Scores */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  {labels.map((label) => (
                    <div key={label} className="flex flex-col">
                      <label className="text-xs font-medium text-gray-600 mb-1 truncate">
                        {label}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        step={0.1}
                        value={student[label as keyof StudentWithObservations] as number ?? ""}
                        onChange={(e) =>
                          handleScoreChange(index, label, e.target.value)
                        }
                        placeholder="1-10"
                        className="border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-400 focus:outline-none bg-white text-gray-900"
                      />
                    </div>
                  ))}
                </div>

                <RadarChart student={student} />

                <div className="mt-4 space-y-3">
                  {labels.map((label) => (
                    <div key={label}>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {label}
                      </label>
                      <textarea
                        value={student.observations[label]}
                        onChange={(e) =>
                          updateObservation(index, label, e.target.value)
                        }
                        placeholder={`Escribe una observación para ${label}...`}
                        className="w-full border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-400 focus:outline-none resize-none bg-white text-gray-900 placeholder-gray-400"
                        rows={2}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {students.length === 0 && (
          <p className="text-gray-500 mt-10 text-center">
            Sube un archivo Excel para generar las dianas de evaluación.
          </p>
        )}
      </div>
    </div>
  );
}