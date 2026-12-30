import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while loading this section. Please refresh the page.';
      if (this.state.message.includes('Quota exceeded')) {
        friendly = 'Database quota has been temporarily reached. Please try again after midnight Pacific.';
      }
      return (
        <div className="min-h-[400px] flex items-center justify-center p-8 bg-[#f3f5f7]">
          <div className="max-w-md w-full bg-white border border-[#dfe6ee] rounded-[4px] p-8 text-center">
            <h2 className="text-[24px] font-bold text-black mb-3">Unable to display content</h2>
            <p className="text-[14px] text-[#949494] mb-6">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-success text-[14px] py-3 px-6"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
