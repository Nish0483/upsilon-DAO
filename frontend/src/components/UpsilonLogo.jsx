/** Exact local Upsilon geometric mark (generated logo). */
export default function UpsilonLogo({ className = "h-12 w-12" }) {
  return (
    <img
      src="/upsilon-logo.png"
      alt="Upsilon"
      className={`${className} object-contain`}
      draggable={false}
    />
  );
}
