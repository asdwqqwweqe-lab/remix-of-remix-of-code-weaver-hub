import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Catches render-time errors so a single broken screen cannot blank the whole
 * app (before this, any exception inside a lazy route unmounted the entire
 * React tree and the user was left with a white page).
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  private reset = () => this.setState({ error: null });

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-background">
        <div className="max-w-md w-full text-center space-y-4">
          <h1 className="text-2xl font-bold">حدث خطأ غير متوقع</h1>
          <p className="text-sm text-muted-foreground">
            تعذّر عرض هذه الصفحة. بياناتك المحفوظة لم تتأثر.
          </p>
          <pre
            dir="ltr"
            className="text-xs text-start bg-muted p-3 rounded overflow-auto max-h-40"
          >
            {error.message}
          </pre>
          <div className="flex gap-2 justify-center">
            <button
              className="px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm"
              onClick={() => window.location.reload()}
            >
              إعادة تحميل الصفحة
            </button>
            <button
              className="px-4 py-2 rounded-md border text-sm"
              onClick={this.reset}
            >
              محاولة مرة أخرى
            </button>
          </div>
        </div>
      </div>
    );
  }
}
