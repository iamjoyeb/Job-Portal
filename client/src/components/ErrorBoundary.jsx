import { Component } from 'react';
import { RotateCcw, TriangleAlert } from 'lucide-react';
import { Button } from './ui/Button.jsx';
import { EmptyState } from './ui/EmptyState.jsx';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
    this.handleReload = this.handleReload.bind(this);
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) {
      console.error('Unexpected interface error', error, info);
    }
  }

  handleReload() {
    window.location.reload();
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center px-4 py-12">
          <EmptyState
            icon={TriangleAlert}
            eyebrow="Something went wrong"
            title="This page could not be displayed."
            description="Reload the page to try again. Your data has not been changed."
            titleAs="h1"
            action={
              <Button onClick={this.handleReload}>
                <RotateCcw aria-hidden="true" className="size-4" />
                Reload page
              </Button>
            }
          />
        </div>
      );
    }

    return this.props.children;
  }
}
