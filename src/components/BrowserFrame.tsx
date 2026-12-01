type BrowserFrameProps = { src: string; srcSet?: string; sizes?: string; alt: string; url: string; eager: boolean; width: number; height: number };

// Marco de navegador sencillo para las capturas reales del portal: sin inclinación ni brillo.
// La barra de arriba es decorativa y va toda en CSS (clase marco-barra en src/index.css): los tres puntos y la
// dirección son contenido generado sin texto alternativo, así no hay contenido visible escondido con aria-hidden.
const BrowserFrame = ({ src, srcSet, sizes, alt, url, eager, width, height }: BrowserFrameProps) => (
  <figure className="overflow-hidden rounded-lg border border-line bg-white shadow-[0_1px_2px_rgba(23,44,68,0.08),0_12px_32px_rgba(23,44,68,0.12)]">
    <div data-url={url} className="marco-barra flex h-7 items-center border-b border-line bg-mist px-3" />
    <img src={src} srcSet={srcSet} sizes={sizes} alt={alt} width={width} height={height} loading={eager ? "eager" : "lazy"} decoding="async" className="block h-auto w-full" />
  </figure>
);

export default BrowserFrame;
