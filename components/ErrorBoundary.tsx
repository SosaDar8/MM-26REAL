import React, { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children?: ReactNode;
  onRetry?: () => void;
  compact?: boolean;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

const isDynamicImportError = (error: Error | null): boolean => {
  if (!error) return false;
  const msg = String(error.message || error).toLowerCase();
  return (
    msg.includes("failed to fetch dynamically imported module") ||
    msg.includes("importing a module script failed") ||
    msg.includes("loading chunk") ||
    error.name === "ChunkLoadError"
  );
};

export class ErrorBoundary extends Component<Props, State> {
  // Explicitly defining props if TS context requires it for 'this.props'
  public readonly props: Readonly<Props>;

  public state: State = {
    hasError: false,
    error: null
  };

  constructor(props: Props) {
    super(props);
    this.props = props;
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  private handleInPlaceRetry = () => {
    (this as unknown as { setState: (nextState: State) => void }).setState({
      hasError: false,
      error: null
    });
    this.props.onRetry?.();
  };

  public render() {
    if (this.state.hasError) {
      const chunkErr = isDynamicImportError(this.state.error);
      if (this.props.compact) {
        return (
          <div className="fixed inset-0 z-[1000] bg-black/85 backdrop-blur-sm flex items-center justify-center p-6 font-mono">
            <div className="max-w-md w-full bg-slate-950 border-2 border-red-500 p-6 text-center shadow-2xl">
              <div className="text-red-400 font-bold text-lg uppercase mb-2">
                {chunkErr ? "Module Load Interrupted" : "Panel Error"}
              </div>
              <p className="text-xs text-gray-300 mb-5">
                {chunkErr
                  ? "A temporary connection hiccup prevented this panel from loading."
                  : "This panel encountered an unexpected error."}
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={this.handleInPlaceRetry}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs uppercase cursor-pointer"
                >
                  Retry
                </button>
                <button
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 font-bold text-xs uppercase cursor-pointer"
                >
                  Reload App
                </button>
              </div>
            </div>
          </div>
        );
      }

      return (
        <div className="h-screen w-full bg-black text-red-500 font-mono flex flex-col items-center justify-center p-8 z-50 relative">
            <div className="absolute inset-0 bg-red-900/10 pointer-events-none"></div>
            <h1 className="text-4xl font-bold mb-4 glitch-text">
              {chunkErr ? "MODULE LOAD INTERRUPTED" : "SYSTEM FAILURE"}
            </h1>
            <p className="mb-4 text-gray-400 text-center max-w-xl">
              {chunkErr
                ? "A game module failed to download due to a temporary server or network hiccup."
                : "The marching simulation encountered a critical error."}
            </p>
            <div className="bg-black/80 p-4 border border-red-500 rounded text-xs font-mono max-w-2xl w-full overflow-auto mb-8 whitespace-pre-wrap shadow-[0_0_20px_rgba(220,38,38,0.5)]">
                {this.state.error?.toString()}
            </div>
            <div className="flex gap-4 flex-wrap justify-center">
                {this.props.onRetry && (
                  <button
                      onClick={this.handleInPlaceRetry}
                      className="px-8 py-4 bg-amber-500 text-black font-bold hover:bg-amber-400 border-2 border-amber-300 uppercase tracking-widest shadow-lg transition-transform hover:scale-105 cursor-pointer"
                  >
                      RETRY SCREEN
                  </button>
                )}
                <button 
                    onClick={() => window.location.reload()}
                    className="px-8 py-4 bg-red-600 text-white font-bold hover:bg-red-500 border-2 border-red-400 uppercase tracking-widest shadow-lg transition-transform hover:scale-105 cursor-pointer"
                >
                    REBOOT SYSTEM
                </button>
                <button 
                    onClick={() => {
                        try {
                            localStorage.removeItem('MF_GAME_STATE');
                        } catch (e) {}
                        window.location.reload();
                    }}
                    className="px-8 py-4 bg-gray-800 text-yellow-400 font-bold hover:bg-gray-700 border-2 border-yellow-500 uppercase tracking-widest shadow-lg transition-transform hover:scale-105 cursor-pointer"
                >
                    RESET SAVE DATA & REBOOT
                </button>
            </div>
        </div>
      );
    }

    return this.props.children;
  }
}