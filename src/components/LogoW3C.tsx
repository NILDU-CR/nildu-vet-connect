import w3cAA from "@/assets/brand/w3c-wcag22-aa.svg";

// Logo oficial de conformidad WCAG 2.2 AA del W3C (versión azul, w3.org/WAI/WCAG2-Conformance), servido desde el sitio
// porque el CSP solo permite imágenes propias. Condiciones del W3C: el mismo texto alternativo (en inglés, por eso
// lang="en") y el enlace a su explicación del nivel AA. Va en el pie y junto al estado de la declaración de
// accesibilidad porque esta dice "Totalmente conforme" (decisión del dueño, 2 dic 2026). Si se encuentra un
// incumplimiento, la declaración vuelve a "Parcialmente conforme" y el logo se quita de los dos lugares hasta corregirlo.
// Mide 88×31: más de 24 px de alto, así que cumple el tamaño mínimo de objetivo (WCAG 2.5.8).
const LogoW3C = ({ className = "" }: { className?: string }) => (
  <a href="https://www.w3.org/WAI/WCAG2AA-Conformance" className={`inline-block shrink-0 ${className}`}>
    <img src={w3cAA} width={88} height={31} lang="en" alt="Level AA conformance, W3C Web Content Accessibility Guidelines 2.2" className="block" />
  </a>
);

export default LogoW3C;
