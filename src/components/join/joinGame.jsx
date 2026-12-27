import './joinGame.css';
import {useNavigate, useParams} from "react-router-dom";
import {useEffect, useRef, useState} from "react";
import {doc, onSnapshot} from "firebase/firestore";
import db from "../../index";
import copy from '../../assets/copy.png';
import toast from "react-hot-toast";
import background from "../../assets/images/home_background.jpg";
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

    const [startDisabled, setStartDisabled] = useState(true);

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
                        console.log("Found at "+ key);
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

    const shareUI = () => {
        return (<>
            <div className="share-ui-content">
                Share Game Link:
                <div className="join-game-link">
                    <span className={`link`}>{window.location.href}</span>
                    <img src={copy} alt={"copy-icon"} onClick={()=>{navigator.clipboard.writeText(window.location.href).then(r => toast.success("Copied to Clipboard"))}} width="20px" height="20px"/>
                </div>

                {myCurrentTeam === 3 && <div className="message">
                    Please Join A Team
                </div>}

                <div className="player">
                    <div className="header" style={{backgroundColor: "#2d3436"}}>Lobby</div>
                    <div className="team-contents">
                        {
                            data != null && data["teams"][3].length > 0 && data["teams"][3].map(playerID => {
                                return <span>{data['players'][playerID]}</span>
                            })
                        }
                        {
                            (data == null || data["teams"][3].length === 0) && <span className="no-player">Lobby Empty</span>
                        }
                    </div>
                </div>

                <div className="teams">
                    <div className="player" onClick={()=>{changeTeam(0)}}>
                        <div className="header" style={{backgroundColor: "#c0392b"}}>Team Red</div>
                        <div className="team-contents">
                            {
                                data != null &&  data["teams"][0].length > 0 && data["teams"][0].map(playerID => {
                                return <span>{data['players'][playerID]}</span>
                                })
                            }
                            {
                                (data == null || data["teams"][0].length === 0) && <span className="no-player">Empty</span>
                            }
                        </div>
                    </div>
                    <div className="player" onClick={()=>{changeTeam(1)}}>
                        <div className="header" style={{backgroundColor: "#2980b9"}}>Team Blue</div>
                        <div className="team-contents">
                            {
                                data != null && data["teams"][1].length > 0 && data["teams"][1].map(playerID => {
                                    return <span>{data['players'][playerID]}</span>
                                })
                            }
                            {
                                (data == null || data["teams"][1].length === 0) && <span className="no-player">Empty</span>
                            }
                        </div>
                    </div>
                    <div className="player" onClick={()=>{changeTeam(2)}}>
                        <div className="header" style={{backgroundColor: "#27ae60"}}>Team Green</div>
                        <div className="team-contents">
                            {
                                data != null && data["teams"][2].length > 0 && data["teams"][2].map(playerID => {
                                    return <span>{data['players'][playerID]}</span>
                                })
                            }
                            {
                                (data == null || data["teams"][2].length === 0) && <span className="no-player">Empty</span>
                            }
                        </div>
                    </div>
                </div>
                <div className="message">
                    { data["gameCreator"] !== myPlayerID && `Please wait for ${data['players'][data['gameCreator']]} to start the game`}
                    { data["gameCreator"] === myPlayerID && <button className="start-game-button" onClick={start_game} disabled={!checkIfEqualPlayers(data)}>Start Game</button>}
                </div>
            </div>
        </>);
    }

    const secondPlayerNameUI = () => {
        return (<>
            <div className="second-player-name-div">
                <div>Enter Your Name:</div>
                <input type="text" ref={textRef} placeholder={"Name"}/>
                <button onClick={() => {addPlayer();}}>Join Game</button>
            </div>
        </>);
    }

    if(notice) return <Notice message={notice}/>;

    return (
        <div className="jg-main" style={{ backgroundImage: `url(${background})`, backgroundSize: "cover"}}>
            <div className="jg-wrapper-div">

                {data != null && !newPlayer && shareUI()}
                {newPlayer && secondPlayerNameUI()}

            </div>
        </div>
    );

}

export default JoinGame;