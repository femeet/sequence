import { useRef, useState } from "react";
import db from "../../index";
import { doc, setDoc } from "firebase/firestore";
import toast from "react-hot-toast";
import { remaining_cards } from "../../shared/remaining_cards";
import appRoutes from "../../shared/appRoutes";
import newRound from "../../utils/newRound";
import updateGame from "../../utils/updateGame";
import { botLevels } from "../../utils/bot";
import { getAnalytics, logEvent } from "firebase/analytics";

import './home.css';
import { Link, useNavigate } from "react-router-dom";

import { Board, Suits } from "../../shared/board";
import RedCoin from '../../assets/images/red-coin.png';
import BlueCoin from '../../assets/images/blue-coin.png';
import GreenCoin from '../../assets/images/green-coin.png';
import youtube from '../../assets/icons/youtube.png';
import linkedin from '../../assets/icons/linkedin.png';
import instagram from '../../assets/icons/instagram.png';
import github from '../../assets/icons/github.png';

const Coins = {red: RedCoin, blue: BlueCoin, green: GreenCoin};

// A diagonal sequence of four and a corner, with a few other chips around it
const previewChips = {"11": "red", "22": "red", "33": "red", "44": "red", "13": "blue", "31": "blue", "24": "blue", "42": "green", "03": "green"};

const botChoices = {
    normal: "Relaxed, sometimes misses things",
    sharp: "Plans ahead and blocks well",
};

const features = [
    ["One link, no accounts", "Share the game link and friends join from any browser."],
    ["Two or three teams", "Play one on one or in teams of up to 12 players."],
    ["Practise with a bot", "Learn the game against a Normal or Sharp bot."],
    ["Made for phones too", "The board fits your screen, from a phone to a laptop."],
];

const developers = [
    {
        name: "Femin Dharamshi",
        site: "https://femindharamshi.com/",
        photo: "https://femindharamshi.com/static/media/favicon.df59357d43584154d3d1.png",
        links: [[youtube, "https://www.youtube.com/c/FeminDharamshi", "YouTube"], [instagram, "https://www.instagram.com/beyondhelloworld/", "Instagram"],
            [github, "https://github.com/fdharamshi", "GitHub"], [linkedin, "https://www.linkedin.com/in/femindharamshi/", "LinkedIn"]],
    },
    {
        name: "Meet Shah",
        site: "https://meetshah.tech",
        photo: "https://avatars.githubusercontent.com/u/26139149?v=4",
        links: [[github, "https://github.com/meetshah15", "GitHub"], [instagram, "https://www.instagram.com/roaad_runner/", "Instagram"],
            [linkedin, "https://www.linkedin.com/in/meetshah15/", "LinkedIn"]],
    },
];

const NAME_KEY = "playerName";

const Home = () => {

    const textRef = useRef();
    const creating = useRef(false);
    const navigator = useNavigate();
    const [busy, setBusy] = useState(null);
    const savedName = window.localStorage.getItem(NAME_KEY) || "";

    async function setupFirestore(botLevel) {
        const userName = textRef.current.value.trim();

        if(userName.length === 0) {
            toast.error("Please enter your name");
            textRef.current.focus();
            return;
        }
        window.localStorage.setItem(NAME_KEY, userName);

        if(creating.current) return;
        creating.current = true;

        let newGameDoc = {};
        let currentBoard = {};

        for (let i = 0; i < 10; i++) {
            let temp = [];
            for (let j = 0; j < 10; j++) {
                temp.push(-1);
            }
            currentBoard[i] = temp;
        }

        newGameDoc['currentBoard'] = currentBoard;

        currentBoard = {};
        for (let i = 0; i < 10; i++) {
            let temp = [];
            for (let j = 0; j < 10; j++) {
                temp.push({
                    "scoreOfTeam": -1
                });
            }
            currentBoard[i] = temp;
        }

        newGameDoc['scoreMatrix'] = currentBoard;
        newGameDoc['status'] = 0;

        // Randomly generate a 6 digit hex for player ID
        let playerID = Math.floor(Math.random() * 0xFFFFFF).toString(16).padStart(6, '0').toString();

        newGameDoc['players'] = {
            [playerID]: userName
        }

        newGameDoc['teams'] = {
            0: [],
            1: [],
            2: [],
            3: [playerID] // 3 means that player hasn't chosen a team yet
        }

        if(botLevel) {
            const botID = `bot-${botLevel}`;
            newGameDoc['players'][botID] = botLevels[botLevel].name;
            newGameDoc['teams'] = {0: [playerID], 1: [botID], 2: [], 3: []};
        }

        newGameDoc['gameCreator'] = playerID;


        // newGameDoc['remaining_cards'] = [...remaining_cards, ...remaining_cards];

        const gameID = Date.now().toString();

        let remainingCards = [...remaining_cards, ...remaining_cards];

        newGameDoc['gameID'] = gameID;
        newGameDoc['remainingCards'] = remainingCards;

        // Create a new game document in Firestore
        try {
            await setDoc(doc(db, "games", gameID), newGameDoc);
        } catch (error) {
            console.error(error);
            toast.error("Something went wrong. Please try again.");
            creating.current = false;
            return;
        }

        // Save game ID, and player number in the localstorage
        // Done: Change this structure and combine it. (Like a dictionary)
        window.localStorage.setItem(gameID.toString(), playerID);
        // window.localStorage.setItem("playerID", 1);

        if(botLevel) {
            const game = await updateGame(gameID, (game) => {
                Object.assign(game, newRound(game['teams']));
            });
            if(game) {
                logEvent(getAnalytics(), `bot_game_start`, {level: botLevel});
                navigator(`/game/${gameID}`);
                return;
            }
        }

        navigator(`/joinGame/${gameID}`)
    }

    const create = (botLevel) => async (event) => {
        if (event) event.preventDefault();
        setBusy(botLevel || "friends");
        await setupFirestore(botLevel);
        setBusy(null);
    }

    return (
        <div className="landing">
            <nav className="landing-nav">
                <Link to={appRoutes.home} className="landing-brand">
                    <img src={RedCoin} alt=""/> The Sequence Game
                </Link>
                <div className="landing-links">
                    <Link to={appRoutes.rules}>How to play</Link>
                    <a href="https://github.com/femeet/sequence">GitHub</a>
                </div>
            </nav>

            <header className="landing-hero">
                <div className="landing-intro">
                    <p className="landing-eyebrow">Free · No sign-up · 2 to 12 players</p>
                    <h1>The five-in-a-row card game, online with friends</h1>
                    <p className="landing-lead">
                        Play a card, place a chip and race to five in a row. Start a game, share the link,
                        and play in two or three teams on any phone or computer.
                    </p>

                    <form className="landing-start" onSubmit={create()}>
                        <label htmlFor="name-input-home">Your name</label>
                        <div className="landing-row">
                            <input type="text" ref={textRef} id="name-input-home" placeholder="e.g. Alex"
                                   maxLength={20} autoComplete="nickname" defaultValue={savedName}/>
                            <button type="submit" className="landing-primary" disabled={Boolean(busy)}>
                                {busy === "friends" ? "Creating…" : "Create a game"}
                            </button>
                        </div>
                        <div className="landing-divider"><span>or practise against a bot</span></div>
                        <div className="landing-bots">
                            {Object.entries(botChoices).map(([level, about]) => (
                                <button type="button" key={level} className="landing-bot" disabled={Boolean(busy)}
                                        onClick={create(level)}>
                                    <strong>{busy === level ? "Starting…" : botLevels[level].name}</strong>
                                    <span>{about}</span>
                                </button>
                            ))}
                        </div>
                    </form>
                </div>

                <div className="landing-board" aria-hidden="true">
                    {Board.slice(0, 5).map((row, r) => row.slice(0, 5).map((square, c) => {
                        const chip = previewChips[`${r}${c}`];
                        return (
                            <div key={`${r}-${c}`} className={`landing-square ${chip === "red" ? "in-sequence" : ""}`}>
                                {square.image ?
                                    <img className={square.corner ? "corner" : "face"} src={square.image} alt=""/> :
                                    <span className={square.suit}>{square.number}<img src={Suits[square.suit]} alt=""/></span>}
                                {chip && <img className="landing-chip" src={Coins[chip]} alt=""/>}
                            </div>
                        );
                    }))}
                </div>
            </header>

            <section className="landing-features">
                {features.map(([title, text]) => (
                    <div key={title}><h3>{title}</h3><p>{text}</p></div>
                ))}
            </section>

            <section className="landing-steps">
                <h2>Start playing in under a minute</h2>
                <ol>
                    <li><h3>Create a game</h3><p>Type your name and choose Create a game.</p></li>
                    <li><h3>Share the link</h3><p>Send it to friends. They only need to type a name.</p></li>
                    <li><h3>Pick teams and play</h3><p>Everyone joins Red, Blue or Green and the cards are dealt.</p></li>
                </ol>
                <Link to={appRoutes.rules} className="landing-secondary">Read the full rules</Link>
            </section>

            <section className="landing-devs">
                <h2>Made by</h2>
                <div className="landing-dev-list">
                    {developers.map(dev => (
                        <div key={dev.name} className="landing-dev">
                            <a href={dev.site}><img src={dev.photo} alt={dev.name}/></a>
                            <div>
                                <h3>{dev.name}</h3>
                                <div className="landing-socials">
                                    {dev.links.map(([icon, href, label]) => (
                                        <a key={href} href={href} aria-label={`${dev.name} on ${label}`}><img src={icon} alt=""/></a>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <footer className="landing-footer">
                <p>Developed at <strong>Carnegie Mellon University</strong></p>
                {/* Plain links, not router Links: these are static pages outside the app */}
                <nav className="landing-guides" aria-label="Guides">
                    <a href="/how-to-play/">How to play</a>
                    <a href="/strategy/">Strategy tips</a>
                    <a href="/play-vs-computer/">Play vs computer</a>
                    <a href="/faq/">FAQ</a>
                    <a href="https://github.com/femeet/sequence">Source on GitHub</a>
                </nav>
                <p className="landing-disclaimer">
                    An independent fan project. Not affiliated with, endorsed or sponsored by the makers of the
                    SEQUENCE board game. SEQUENCE is a trademark of its respective owner.
                </p>
            </footer>
        </div>
    )
}

export default Home;