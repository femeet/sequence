import './App.css';
import React, {Component, useEffect} from "react";
import {Routes, Route, HashRouter, Navigate, useParams} from 'react-router-dom';

import ControlContext from "./contexts/control-context";
import Game from "./components/game/game";
import Home from "./components/home/home";
import appRoutes from "./shared/appRoutes";
import db from "./index";
import JoinGame from "./components/join/joinGame";
import Rules from "./components/rules/rules";
import {Toaster} from "react-hot-toast";
import ErrorBoundary from "./components/errorBoundary/errorBoundary";

// Start fresh when the link changes to another game
const PerGame = ({page: Page}) => <Page key={useParams().id} />;

class App extends Component {

    state = {
        board: undefined
    }

    constructor() {
        super();
        console.log('app starts');
    }

    componentDidMount() {

        // Runs when the component mounts. Similar to useEffect Hook, but for a Component style class.

        // db.collection("games").get().then(querySnapshot => {
        //     console.log(querySnapshot.docs.map(doc => doc.id)); // doc.id gives the ID
        //     // doc.data() returns the data.
        // })

    }

    render() {
        const {
            board,
        } = this.state;

        return (
            <React.Fragment>
                <Toaster
                    position="top-center"
                    toastOptions={{
                        duration: 3000,
                        style: {
                            background: "#1f2d3a",
                            color: "#fff",
                            border: "1px solid rgba(255, 255, 255, 0.16)",
                            borderRadius: "12px",
                            padding: "10px 14px",
                            boxShadow: "0 12px 30px rgba(0, 0, 0, 0.35)",
                            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                            fontSize: "15px",
                        },
                        success: {iconTheme: {primary: "#22c55e", secondary: "#1f2d3a"}},
                        error: {iconTheme: {primary: "#f87171", secondary: "#1f2d3a"}},
                    }}
                />
                <ControlContext.Provider
                    value={{
                        board
                    }}
                    >
                    <ErrorBoundary>
                    <HashRouter>
                        <Routes>
                            <Route path={appRoutes.home} element={<Home />}></Route>
                            <Route path={appRoutes.gameWithID} element={<PerGame page={Game} />}></Route>
                            <Route path={appRoutes.joinGame} element={<PerGame page={JoinGame} />}></Route>
                            <Route path={appRoutes.rules} element={<Rules />}></Route>
                            <Route path="*" element={<Navigate to={appRoutes.home} replace />}></Route>
                        </Routes>
                    </HashRouter>
                    </ErrorBoundary>
                </ControlContext.Provider>
            </React.Fragment>
        )
    }
}

export default App;
