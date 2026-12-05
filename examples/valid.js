// Exemple conforme : animation GSAP qui garde les couleurs dans les tokens.
import gsap from "gsap";

gsap.to(".card", {
  y: -8,
  width: "320px",
  backgroundColor: "var(--bg-tertiary)",
  duration: 0.4,
});
