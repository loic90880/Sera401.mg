import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";

window.addEventListener("error", (event) => {
  const detail = event.error?.stack || event.error?.message || "";
  if (!detail && (!event.message || event.message === "Script error.")) {
    return;
  }
  document.body.innerHTML = `<pre style="padding:16px;color:#b91c1c;background:#fef2f2;white-space:pre-wrap;">Erreur JS : ${detail || event.message}\n${event.filename || ""}:${event.lineno || ""}</pre>`;
});

window.addEventListener("unhandledrejection", (event) => {
  const detail = event.reason?.stack || event.reason?.message || event.reason || "";
  if (!detail) return;
});

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { err: null, info: null };
  }
  static getDerivedStateFromError(err) {
    return { err };
  }
  componentDidCatch(err, info) {
    this.setState({ err, info });
    console.error("React ErrorBoundary:", err, info?.componentStack);
  }
  render() {
    if (this.state.err) {
      return React.createElement(
        "pre",
        {
          style: {
            padding: "16px",
            color: "#b91c1c",
            background: "#fef2f2",
            whiteSpace: "pre-wrap",
            fontSize: "12px"
          }
        },
        "Erreur React : " +
          (this.state.err?.message || String(this.state.err)) +
          "\n\nComponent Stack:\n" +
          (this.state.info?.componentStack || "(non disponible)")
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
