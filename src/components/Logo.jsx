
import "./logo.css";

function Logo({ className = "", alt = "ElectraWatch logo" }) {
  return (
    <img
      src="/MainLogo8.jpeg"
      alt={alt}
      className={`brand-logo ${className}`}
    />
  );
}

export default Logo;
