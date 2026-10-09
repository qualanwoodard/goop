import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/theme.css";
import "./styles/global.css";
import App from "./app/App";
import { getPreferredTheme } from "./app/theme/useTheme";

document.documentElement.dataset.theme = getPreferredTheme();

// Mount our React page into the root element in index.html.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
