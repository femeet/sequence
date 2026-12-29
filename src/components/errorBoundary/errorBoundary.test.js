import {render, screen} from '@testing-library/react';
import ErrorBoundary from './errorBoundary';

const Crash = () => { throw new Error("boom"); };

test("shows a reload message instead of a blank page when a page crashes", () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    render(<ErrorBoundary><Crash/></ErrorBoundary>);
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
    expect(screen.getByRole("button", {name: "Reload"})).toBeInTheDocument();
    console.error.mockRestore();
});

test("renders the page normally when nothing goes wrong", () => {
    render(<ErrorBoundary><p>Board</p></ErrorBoundary>);
    expect(screen.getByText("Board")).toBeInTheDocument();
});
