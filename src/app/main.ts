import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource/outfit/latin-400.css";
import "@fontsource/outfit/latin-500.css";
import { startApp } from "./app";

const root = document.querySelector<HTMLElement>("#app");
if (root) startApp(root);
