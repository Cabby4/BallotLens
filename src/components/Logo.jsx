
import "./logo.css";

function Logo({ className = "", alt = "ElectraWatch logo" }) {
  return (
    <img
      src="/MainLogo22.png"
      alt={alt}
      className={`brand-logo ${className}`}
    />
  );
}

export default Logo;
