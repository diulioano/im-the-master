import "@fontsource/londrina-solid/latin-400.css";
import "@fontsource/londrina-solid/latin-900.css";
import "@fontsource-variable/shantell-sans/index.css";
import "@fontsource-variable/atkinson-hyperlegible-next/index.css";
import "./index.css";
import "./ui/motion";
import { createRoot } from "react-dom/client";

const root = createRoot(document.getElementById("root")!);
// O tabuleiro escreve no canvas, que não espera fonte: pede antes de abrir.
void document.fonts?.load("600 14px 'Shantell Sans Variable'");
if (import.meta.env.MODE === "demo") void import("./demo").then(({ Demo }) => root.render(<Demo />));
else void import("./app").then(({ App }) => root.render(<App />));
