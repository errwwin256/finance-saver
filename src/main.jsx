import React from "react";
import ReactDOM from "react-dom/client";
import App from "./app/App.jsx";
import "./styles/index.css";
import { ThemeProvider } from "./app/providers/ThemeProvider.jsx";
import { seedIfEmpty } from "./db/seeds.js";
import { ToastProvider } from "./components/ui/ToastProvider.jsx";
import { SearchProvider } from "./app/providers/SearchProvider.jsx";

seedIfEmpty();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider>
      <ToastProvider>
        <SearchProvider>
          <App />
        </SearchProvider>
      </ToastProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
