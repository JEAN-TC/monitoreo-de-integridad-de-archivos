// src/components/Tutorial.tsx
import { useState, useEffect, type FC } from "react";

interface Step {
  targetId: string;
  title: string;
  desc: string;
  placement: "bottom" | "top" | "left" | "right" | "center";
}

const TUTORIAL_STEPS: Step[] = [
  {
    targetId: "tour-stats",
    title: "Panel de Métricas y Estado Global",
    desc: "Este es el panel principal de métricas de alto nivel. Aquí puedes verificar al instante la cantidad total de archivos bajo vigilancia, comprobar si el servidor backend mantiene la conexión activa ('En línea') y observar el conteo acumulado de todas las alertas, las cuales se clasifican por su nivel de riesgo: Informativo, Advertencia y Crítico.",
    placement: "bottom"
  },
  {
    targetId: "tour-chart",
    title: "Tendencias de Actividad Reciente",
    desc: "Esta gráfica dinámica ilustra el volumen de eventos a lo largo del tiempo. Te permite identificar picos inusuales de alteraciones en los archivos. Las líneas de diferentes colores separan la severidad de los incidentes, facilitando la detección visual de anomalías o modificaciones masivas que podrían indicar una intrusión.",
    placement: "right"
  },
  {
    targetId: "tour-sidepanel",
    title: "Desglose Analítico de Eventos",
    desc: "En esta barra lateral puedes analizar qué tipos de eventos predominan (por ejemplo, discrepancias de Hash, cambios de permisos o eliminaciones). Además, en la parte superior te lista de forma transparente exactamente qué rutas y directorios de tu sistema operativo se están escaneando de manera ininterrumpida.",
    placement: "left"
  },
  {
    targetId: "tour-feed",
    title: "Registro Forense en Tiempo Real",
    desc: "El núcleo del sistema de monitoreo. Este registro documenta cada incidente de forma individual. Cada fila expone la naturaleza del evento, la ruta exacta del archivo comprometido, el instante de tiempo, y el nuevo Hash SHA-256 criptográfico generado tras el cambio, lo que resulta vital para auditorías de seguridad.",
    placement: "center"
  }
];

export const Tutorial: FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setRect(null);
      return;
    }

    const updateRect = () => {
      const step = TUTORIAL_STEPS[currentStep];
      if (!step) return;
      const el = document.getElementById(step.targetId);
      if (el) {
        setRect(el.getBoundingClientRect());
        const yOffset = -100;
        const y = el.getBoundingClientRect().top + window.scrollY + yOffset;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    };

    updateRect();
    const t = setTimeout(updateRect, 400); 

    window.addEventListener('resize', updateRect);
    window.addEventListener('scroll', updateRect);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('scroll', updateRect);
    };
  }, [isOpen, currentStep]);

  const startTutorial = () => {
    setIsOpen(true);
    setCurrentStep(0);
  };

  const nextStep = () => {
    if (currentStep < TUTORIAL_STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      setIsOpen(false);
    }
  };

  let tooltipStyle: any = { display: 'none' };
  let arrowStyle: any = { display: 'none' };

  if (rect) {
    const { placement } = TUTORIAL_STEPS[currentStep];
    const margin = 28;

    tooltipStyle = {
      position: 'fixed',
      zIndex: 9999,
      width: '400px', // slightly wider for longer text
      transition: 'all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)',
      opacity: 1,
      animation: 'float 3s ease-in-out infinite'
    };

    if (placement === 'bottom') {
      tooltipStyle.top = rect.bottom + margin;
      tooltipStyle.left = rect.left + rect.width / 2;
      tooltipStyle.transform = 'translateX(-50%)';
      arrowStyle = { position: 'absolute', top: -14, left: '50%', transform: 'translateX(-50%)', borderLeft: '14px solid transparent', borderRight: '14px solid transparent', borderBottom: '14px solid var(--black)' };
    } else if (placement === 'top') {
      tooltipStyle.top = rect.top - margin;
      tooltipStyle.left = rect.left + rect.width / 2;
      tooltipStyle.transform = 'translate(-50%, -100%)';
      arrowStyle = { position: 'absolute', bottom: -14, left: '50%', transform: 'translateX(-50%)', borderLeft: '14px solid transparent', borderRight: '14px solid transparent', borderTop: '14px solid var(--black)' };
    } else if (placement === 'left') {
      tooltipStyle.top = rect.top + rect.height / 2;
      tooltipStyle.left = rect.left - margin;
      tooltipStyle.transform = 'translate(-100%, -50%)';
      arrowStyle = { position: 'absolute', right: -14, top: '50%', transform: 'translateY(-50%)', borderTop: '14px solid transparent', borderBottom: '14px solid transparent', borderLeft: '14px solid var(--black)' };
    } else if (placement === 'right') {
      tooltipStyle.top = rect.top + rect.height / 2;
      tooltipStyle.left = rect.right + margin;
      tooltipStyle.transform = 'translateY(-50%)';
      arrowStyle = { position: 'absolute', left: -14, top: '50%', transform: 'translateY(-50%)', borderTop: '14px solid transparent', borderBottom: '14px solid transparent', borderRight: '14px solid var(--black)' };
    } else if (placement === 'center') {
      tooltipStyle.top = rect.top + rect.height / 2;
      tooltipStyle.left = rect.left + rect.width / 2 + 160; // Adjusted to balance perfectly between .json and SHA column
      tooltipStyle.transform = 'translate(-50%, -50%)';
      arrowStyle = { display: 'none' };
    }
  }

  return (
    <>
      <style>{`
        @keyframes float {
          0% { margin-top: 0px; }
          50% { margin-top: -6px; }
          100% { margin-top: 0px; }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
      <button
        onClick={startTutorial}
        style={{
          padding: "6px 14px",
          border: "1px solid var(--black)",
          borderRadius: "4px",
          background: "transparent",
          color: "var(--black)",
          fontSize: "12px",
          fontWeight: 600,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          cursor: "pointer",
          transition: "background 0.2s, color 0.2s"
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "var(--black)";
          e.currentTarget.style.color = "var(--white)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "transparent";
          e.currentTarget.style.color = "var(--black)";
        }}
      >
        Cómo Funciona
      </button>

      {isOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 9998, animation: 'fadeIn 0.3s ease' }}>
          
          {/* Animated Background Cutout (Spotlight) */}
          {rect && (
            <div style={{
              position: 'fixed',
              top: rect.top - 12,
              left: rect.left - 12,
              width: rect.width + 24,
              height: rect.height + 24,
              borderRadius: '8px',
              boxShadow: '0 0 0 9999px rgba(0,0,0,0.6)',
              zIndex: 9998,
              pointerEvents: 'none',
              transition: 'all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)'
            }} />
          )}

          {/* Block clicks outside tooltip but allow interactions within */}
          <div 
            style={{ position: 'fixed', inset: 0, zIndex: 9998 }}
            onClick={(e) => e.stopPropagation()} 
          />

          {/* Floating Tooltip Card */}
          {rect && (
            <div style={tooltipStyle}>
              <div style={arrowStyle} />
              
              <div style={{
                background: "var(--white)",
                border: "2px solid var(--black)",
                padding: "26px 30px",
                boxShadow: "10px 10px 0px rgba(0,0,0,0.2)",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
                position: "relative"
              }}>
                {/* Step Counter */}
                <span style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "11px", color: "var(--gray-3)"
                }}>
                  Paso {currentStep + 1} de {TUTORIAL_STEPS.length}
                </span>

                {/* Title */}
                <h3 style={{
                  fontFamily: "'Playfair Display', serif",
                  fontSize: "20px", fontWeight: 700, color: "var(--black)", margin: 0,
                  lineHeight: 1.2
                }}>
                  {TUTORIAL_STEPS[currentStep].title}
                </h3>

                {/* Desc */}
                <p style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "13px", lineHeight: 1.6, color: "var(--gray-2)", margin: 0
                }}>
                  {TUTORIAL_STEPS[currentStep].desc}
                </p>

                {/* Controls */}
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: "16px", alignItems: "center" }}>
                  <button
                    onClick={() => setIsOpen(false)}
                    style={{
                      background: "none", border: "none", color: "var(--gray-3)",
                      fontSize: "12px", fontWeight: 600, cursor: "pointer",
                      fontFamily: "'Inter', sans-serif", transition: 'color 0.2s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.color = "var(--black)"}
                    onMouseLeave={(e) => e.currentTarget.style.color = "var(--gray-3)"}
                  >
                    Saltar Tour
                  </button>
                  <button
                    onClick={nextStep}
                    style={{
                      background: "var(--black)", border: "none", color: "var(--white)",
                      padding: "8px 24px", fontSize: "12px", fontWeight: 600,
                      cursor: "pointer", fontFamily: "'Inter', sans-serif", borderRadius: "2px",
                      transition: 'transform 0.1s, background 0.2s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = "#222"}
                    onMouseLeave={(e) => e.currentTarget.style.background = "var(--black)"}
                    onMouseDown={(e) => e.currentTarget.style.transform = "scale(0.95)"}
                    onMouseUp={(e) => e.currentTarget.style.transform = "scale(1)"}
                  >
                    {currentStep === TUTORIAL_STEPS.length - 1 ? "Finalizar" : "Siguiente"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
