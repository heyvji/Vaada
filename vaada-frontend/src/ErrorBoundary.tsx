
import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  crashed: boolean;
}

class ErrorBoundary extends Component<Props, State> {
  state: State = { crashed: false };

  static getDerivedStateFromError(): State {
    return { crashed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Vaada crashed:", error, info.componentStack);
  }

  handleReset = () => {
    localStorage.removeItem("vaada_onboarding");
    this.setState({ crashed: false });
    window.location.href = "/";
  };

  render() {
    if (this.state.crashed) {
      return (
        <div style={{
          minHeight: "100vh",
          background: "#080808",
          color: "#fff",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "16px",
          fontFamily: "Arial, sans-serif",
          padding: "24px",
          textAlign: "center",
        }}>
          <span style={{ fontSize: "32px" }}>⚠</span>
          <h2 style={{ margin: 0, fontSize: "20px", color: "#fff" }}>
            Something went wrong
          </h2>
          <p style={{ color: "#999", margin: 0, maxWidth: "340px" }}>
            Vaada ran into an unexpected error.
            Tap below to reset and start fresh.
          </p>
          <button
            onClick={this.handleReset}
            style={{
              marginTop: "8px",
              padding: "14px 28px",
              background: "#19bd50",
              color: "#fff",
              border: "none",
              borderRadius: "30px",
              fontSize: "15px",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            Reset and restart
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
