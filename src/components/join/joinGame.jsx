import './joinGame.css';
import {Link, useNavigate, useParams} from "react-router-dom";
import appRoutes from "../../shared/appRoutes";
import RedCoin from "../../assets/images/red-coin.png";
import {useEffect, useRef, useState} from "react";
import {doc, onSnapshot} from "firebase/firestore";
import db from "../../index";
import copy from '../../assets/copy.png';
import toast from "react-hot-toast";
import { getAnalytics, logEvent } from "firebase/analytics";
import newRound from "../../utils/newRound";
import updateGame from "../../utils/updateGame";
import Notice from "../notice/notice";

const MAX_PLAYERS = 12;

const JoinGame = () => {

    const {id} = useParams();

    const analytics = getAnalytics();

    const [data, setData] = useState(null);

    const [myPlayerID, setMyPlayerID] = useState("");

    const [newPlayer, setNewPlayer] = useState(false);

    const [notice, setNotice] = useState("");

    const [myCurrentTeam, setMyCurrentTeam] = useState(3);

    const navigate = useNavigate();

    async function start_game() {

        const game = await updateGame(id, (game) => {
            if(game["status"] !== 0 || !checkIfEqualPlayers(game)) return false;
            Object.assign(game, newRound(game["teams"]));
        });
        if(!game) return;

        logEvent(analytics, `game_start`, {players: Object.keys(game['players']).length});

        // Done: Navigate to board page
        navigate(`/game/${id}`)
    }

    function checkIfEqualPlayers(game) {
        // Function to get if all teams have equal number of players.
        if(game == null || game['teams'][3].length > 0) return false;

        const sizes = [0, 1, 2].map(team => game['teams'][team].length).filter(size => size > 0);
        return sizes.length >= 2 && sizes.every(size => size === sizes[0]);
    }

    async function changeTeam(newTeam) {

        if (myCurrentTeam !== newTeam) {
            await updateGame(id, (game) => {
                if(game['status'] !== 0) return false;
                for(let team = 0; team <= 3; team++) {
                    game['teams'][team] = game['teams'][team].filter(player => player !== myPlayerID);
                }
                game['teams'][newTeam].push(myPlayerID);
            });
        }

    }

    async function initialCheck(newData) {

        if(!newData) {
            setNotice("We couldn't find this game. Please check the link.");
            return;
        }

        const gameID = id;
        const playerID = window.localStorage.getItem(gameID);

        if(newData["status"] !== 0) {
            if(newData["currentCards"][playerID]) {
                navigate(`/game/${id}`);
            } else {
                setNotice("This game has already started.");
            }
            return;
        }

        setNotice("");
        await setData(newData);

        if(playerID != null) {
            setMyPlayerID(playerID);
            setNewPlayer(false);

            // Find player's current team
            for(let key = 0; key < 3; key ++) {
                newData['teams'][key].forEach(player => {
                    if(player === playerID) {
                        setMyCurrentTeam(key);
                    }
                })
            }
        } else {
            setNewPlayer(true);
        }
    }

    async function addPlayer() {
        const userName = textRef.current.value.trim();

        if(userName.length === 0) {
            toast.error("Please enter your name");
            return;
        }

        if(joining.current) return;
        joining.current = true;
        window.localStorage.setItem("playerName", userName);

        // Randomly generate a 6 digit hex for player ID
        let playerID = Math.floor(Math.random() * 0xFFFFFF).toString(16).padStart(6, '0').toString();

        window.localStorage.setItem(id.toString(), playerID);
        let isFull = false;
        const game = await updateGame(id, (game) => {
            isFull = Object.keys(game['players']).length >= MAX_PLAYERS;
            if(game['status'] !== 0 || isFull) return false;
            game['players'][playerID] = userName;
            game['teams'][3].push(playerID);
        });
        if(!game) window.localStorage.removeItem(id.toString());
        if(isFull) toast.error(`This lobby is full (${MAX_PLAYERS} players)`);
        joining.current = false;
    }

    useEffect(() => {
        // TODO: Check if ID from use params is Legit.

        const unsubscribe = onSnapshot(doc(db, "games", id), (doc) => {
            // Only proceed with checking if the status is 0.
            initialCheck(doc.data());
        });

        //remember to unsubscribe from your realtime listener on unmount or you will create a memory leak
        return () => unsubscribe()

    }, [])
    //
    const textRef = useRef();
    const joining = useRef(false);

    const link = window.location.href;

    const copyLink = () => {
        navigator.clipboard.writeText(link).then(() => toast.success("Copied to Clipboard"));
    }

    const shareLink = () => {
        navigator.share({title: "Join my game", text: "Join my five-in-a-row card game", url: link}).catch(() => {});
    }

    const teamCard = (team, name, colour) => {
        const players = data["teams"][team];
        const mine = myCurrentTeam === team;
        return (
            <button type="button" key={team} className={`player team-card ${colour} ${mine ? "mine" : ""}`}
                    onClick={() => changeTeam(team)} aria-pressed={mine}>
                <span className="header">{name}<span className="count">{players.length}</span></span>
                <span className="team-contents">
                    {players.length > 0 ?
                        players.map(playerID => (
                            <span key={playerID} className="name">
                                {data['players'][playerID]}{playerID === myPlayerID && <em> (you)</em>}
                            </span>
                        )) :
                        <span className="no-player">Empty</span>}
                </span>
                <span className="join-hint">{mine ? "Your team" : "Tap to join"}</span>
            </button>
        );
    }

    // Why the game can't start yet, in plain words
    const startStatus = () => {
        if (data["teams"][3].length > 0) return "Everyone needs to join a team first.";
        const sizes = [0, 1, 2].map(team => data["teams"][team].length).filter(size => size > 0);
        if (sizes.length < 2) return "You need at least two teams.";
        if (!sizes.every(size => size === sizes[0])) return "Each team needs the same number of players.";
        return "Ready to start!";
    }

    const shareUI = () => {
        const isCreator = data["gameCreator"] === myPlayerID;
        const ready = checkIfEqualPlayers(data);
        const playerCount = Object.keys(data["players"]).length;
        return (
            <div className="share-ui-content">
                <section className="share-panel">
                    <h2>Share Game Link</h2>
                    <p>Send this link to your friends. They only need to type a name.</p>
                    <div className="join-game-link">
                        <span className="link">{link}</span>
                        <div className="link-buttons">
                            <button type="button" className="copy" onClick={copyLink}>
                                <img src={copy} alt="" width="16" height="16"/> Copy
                            </button>
                            {navigator.share && <button type="button" className="share" onClick={shareLink}>Share</button>}
                        </div>
                    </div>
                </section>

                {myCurrentTeam === 3 && <div className="message join-prompt">Please Join A Team</div>}

                <div className="player lobby">
                    <div className="header">Lobby<span className="count">{playerCount}/{MAX_PLAYERS} players</span></div>
                    <div className="team-contents">
                        {data["teams"][3].length > 0 ?
                            data["teams"][3].map(playerID => (
                                <span key={playerID} className="name">
                                    {data['players'][playerID]}{playerID === myPlayerID && <em> (you)</em>}
                                </span>
                            )) :
                            <span className="no-player">Lobby Empty</span>}
                    </div>
                </div>

                <div className="teams">
                    {teamCard(0, "Team Red", "red")}
                    {teamCard(1, "Team Blue", "blue")}
                    {teamCard(2, "Team Green", "green")}
                </div>

                <div className="message start-row">
                    {isCreator ?
                        <>
                            <button className="start-game-button" onClick={start_game} disabled={!ready}>Start Game</button>
                            <span className={`start-status ${ready ? "ready" : ""}`}>{startStatus()}</span>
                        </> :
                        <span className="waiting">
                            <span className="pulse" aria-hidden="true"/>
                            Please wait for {data['players'][data['gameCreator']]} to start the game
                        </span>}
                </div>
            </div>
        );
    }

    const secondPlayerNameUI = () => {
        return (
            <form className="second-player-name-div" onSubmit={(e) => { e.preventDefault(); addPlayer(); }}>
                <h1>You're invited to a game</h1>
                <label htmlFor="join-name">Enter Your Name:</label>
                <input type="text" id="join-name" ref={textRef} placeholder="Name" maxLength={20}
                       autoComplete="nickname" autoFocus defaultValue={window.localStorage.getItem("playerName") || ""}/>
                <button type="submit">Join Game</button>
                <Link to={appRoutes.rules} target="_blank" rel="noopener" className="rules-link">New to the game? How to play</Link>
            </form>
        );
    }

    if(notice) return <Notice message={notice}/>;

    return (
        <div className="jg-main">
            <nav className="jg-bar">
                <Link to={appRoutes.home} className="jg-brand"><img src={RedCoin} alt=""/> The Sequence Game</Link>
                <Link to={appRoutes.rules} target="_blank" rel="noopener">How to play</Link>
            </nav>
            <div className="jg-wrapper-div">
                {data != null && !newPlayer && shareUI()}
                {newPlayer && secondPlayerNameUI()}
            </div>
        </div>
    );

}

export default JoinGame;