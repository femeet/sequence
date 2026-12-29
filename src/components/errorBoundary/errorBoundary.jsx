import React from "react";
import '../notice/notice.css';

/**
 * If anything on a page crashes, show a way back instead of a blank screen.
 * The game itself is saved online, so reloading picks up where it left off.
 * */
class ErrorBoundary extends React.Component {
    state = {failed: false};

    static getDerivedStateFromError() {
        return {failed: true};
    }

    componentDidCatch(error, info) {
        console.error("Page crashed", error, info.componentStack);
    }

    render() {
        if (!this.state.failed) return this.props.children;
        return (
            <div className="notice-page">
                <main className="notice-card" role="alert">
                    <h1>Something went wrong</h1>
                    <p>Your game is saved. Reloading the page usually fixes this.</p>
                    <button onClick={() => window.location.reload()}>Reload</button>
                    <p style={{marginTop: 16, marginBottom: 0}}><a href="/" style={{color: "#b9c6d1"}}>Go to the home page</a></p>
                </main>
            </div>
        );
    }
}

export default ErrorBoundary;
