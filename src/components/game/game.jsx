import './game.css';
import GameBoard from "./board/board";
import BoardControl from "./boardControl/boardControl";
import {useEffect, useState} from "react";
import {doc, onSnapshot} from "firebase/firestore";
import toast from "react-hot-toast";
import db from "../../index";
import {Link, useNavigate, useParams} from "react-router-dom";
import appRoutes from "../../shared/appRoutes";
import RedCoin from "../../assets/images/red-coin.png";
import {Board} from "../../shared/board";
import Modal from "./modal/modal";
import resetGame from "../../utils/resetGame";
import {replaceCard} from "../../utils/deck";
import updateGame from "../../utils/updateGame";
import playCard, {getCardIndex, getCurrentPlayer, isOneEyedJack, isValidPlay} from "../../utils/playCard";
import useBot from "../../utils/useBot";
import Notice from "../notice/notice";
import Celebration from "./celebration/celebration";
import {TeamMappings} from "../../utils/constants";
import {getAnalytics, logEvent} from "firebase/analytics";

const Game = () => {
    
    const {id} = useParams();
    const [data, setData] = useState(null);
    const [board, setBoard] = useState(Board);
    const [myPlayerID, setMyPlayerID] = useState("");
    const [lastCard, setLastCard] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [modal, setModal] = useState(null);
    const [gameEnd, setGameEnd] = useState(-1);
    const [notice, setNotice] = useState("");
    const [hint, setHint] = useState([]);
    const analytics = getAnalytics();
    const navigate = useNavigate();
    
    useBot(id, data, myPlayerID);

    const isMyTurn = (game) => myPlayerID === getCurrentPlayer(game);

    const canPlay = (row, col) => {

        if (board[row][col].corner) return false;

        // first play the card if it exists
        for (const card of data.currentCards[myPlayerID]) {
    
            if (card.number === "J") continue;
        
            if (((card.position[0][0] === row && card.position[0][1] === col)
                || (card.position[1][0] === row && card.position[1][1] === col))
                && board[row][col].team === -1) return card;
        }
    
        // check if jack exists
        for (const card of data.currentCards[myPlayerID]) {
            if (card.number === "J") {
                if (!isOneEyedJack(card) && board[row][col].team === -1) {
                    // valid two-eyed jack attempt
                    setModal({
                        row: row,
                        col: col,
                        card: card,
                        action: executePlay,
                        message: 'Are you sure you want to use Two-Eyed Jack?',
                        detail: `It places your chip on the ${squareName(row, col)}.`
                    })
                    setHint([[row, col]]);
                    setShowModal(true);
                } else if (isOneEyedJack(card) && board[row][col].team !== -1 && board[row][col].team !== data['currentTeam']) {
                    // one-eyed jack
                    if (data.scoreMatrix[row][col].scoreOfTeam !== -1) {
                        // counted in score. cannot remove this card
                        toast.error("This chip is part of a sequence and can't be removed");
                        return;
                    }
                    
                    setModal({
                        row: row,
                        col: col,
                        card: card,
                        action: executePlay,
                        message: 'Are you sure you want to use One-Eyed Jack?',
                        detail: `It removes Team ${TeamMappings[board[row][col].team]}'s chip from the ${squareName(row, col)}.`,
                        tone: 'remove'
                    })
                    setHint([[row, col]]);
                    setShowModal(true);
                }
            }
        }
        return false;
    }
    
    // Closing the popup also clears the square it highlighted
    const closeModal = (show) => {
        setShowModal(show);
        if (!show) setHint([]);
    }

    // e.g. "7 of hearts square"
    const squareName = (row, col) => {
        const square = board[row][col];
        const rank = square.number || (square.image && square.image.includes("king") ? "King" : "Queen");
        return `${rank} of ${square.suit}s square`;
    }

    // Outline the open squares for a card in the player's hand
    const showHint = (card) => {
        const squares = card && card.position ? Object.values(card.position) : [];
        setHint(squares.filter(([row, col]) => data.currentBoard[row][col] === -1));
    }

    const parseCurrentBoard = (currentBoard, lastCard) => {
        let localBoard = board;
        for (let row = 0; row < 10; row++) {
            for (let col = 0; col < 10; col++) {
                localBoard[row][col].team = currentBoard[row][col];
                localBoard[row][col].overlay = Boolean(lastCard) && lastCard.row === row && lastCard.col === col;
            }
        }
        setBoard(localBoard);
    }
    
    /**
     * Remove card and get another card...
     * */
    const discardCard = (card) => {
        if (!isMyTurn(data)) {
            toast.error("You can trade in this card on your turn");
            return;
        }
        setModal({
            card: card,
            action: discardCardConfirm,
            message: 'Are you sure you want to discard this card?',
            detail: 'Both of its squares are taken. You get a new card from the deck and keep your turn.'
        })
        setShowModal(true);
    }
    
    /**
     * Discard current card and pull another card to use...
     * */
    const discardCardConfirm = async (x, y, card) => {
        await updateGame(id, (game) => {
            const cardIndex = getCardIndex(card, game.currentCards[myPlayerID]);
            if (game.status !== 1 || !isMyTurn(game) || cardIndex === -1) return false;
            replaceCard(game, myPlayerID, cardIndex);
        });
    }
    
    /**
     * Utility method to check if current user
     * cards contain an already placed card
     * */
    const parseCurrentPlayerCards = (currentBoard, cards) => {
        for (const card of cards) {
            if (card.number !== "J") {
                card.discard = false;
                if (currentBoard[card.position[0][0]][card.position[0][1]] !== -1
                    && currentBoard[card.position[1][0]][card.position[1][1]] !== -1) {
                    card.discard = true;
                }
            }
        }
    }
    
    const endOfGame = (data) => {
        const [winnerTeam] = Object.entries(data.score).sort((a, b) => b[1] - a[1])[0];
        setGameEnd(parseInt(winnerTeam));
    }
    
    const reStartGame = async () => {
        const game = await resetGame(id);
        if (game) logEvent(analytics, `game_restart`);
    }
    
    /**
     * Main method to implement play action
     * @param row Row of card selected
     * @param col Column of card selected
     * @param card Contains the card to be played
     * */
    const executePlay = async (row, col, card) => {
        const move = {row, col, card};
        // Check against the saved game, which may have moved on since this page last updated
        const saved = await updateGame(id, (game) => {
            if (!isValidPlay(game, myPlayerID, move)) return false;
            playCard(game, myPlayerID, move);
        });
        if (!saved) toast.error("That move is no longer possible", {id: "invalid-move"});
    }
    
    /**
     * Starting point to implement play action
     * @param row Row of card selected
     * @param col Column of card selected
     * */
    const play = async (row, col) => {
    
        let card = canPlay(row, col);
        if (!card) return;
        
        await executePlay(row, col, card);
    }
    
    async function initialCheck(newData) {
        const playerID = window.localStorage.getItem(id);

        if (!newData) {
            setNotice("We couldn't find this game. Please check the link.");
            return;
        }
        if (newData.status === 0) {
            navigate(`/joinGame/${id}`);
            return;
        }
        if (!newData.currentCards[playerID]) {
            setNotice("This game has already started.");
            return;
        }

        setNotice("");
        setHint([]);
        await setData(newData);
        parseCurrentBoard(newData.currentBoard, newData.lastCardPlayed);
        setLastCard(newData.lastCardPlayed);
        
        parseCurrentPlayerCards(newData.currentBoard, newData.currentCards[playerID]);
        
        if (newData.status === 2) endOfGame(newData)
        else setGameEnd(-1);
    }
    
    useEffect(() => {
        const playerID = window.localStorage.getItem(id);
        setMyPlayerID(playerID);
        
        const unsubscribe = onSnapshot(doc(db, "games", id), (doc) => {
            initialCheck(doc.data()).then();
        });
        return () => unsubscribe()
    }, [])

    if (notice) return <Notice message={notice}/>;

    return (
        <div className={`main`}>
            <nav className={`game-bar`}>
                <Link to={appRoutes.home} className={`game-brand`}><img src={RedCoin} alt=""/> The Sequence Game</Link>
                <Link to={appRoutes.rules} target="_blank" rel="noopener">How to play</Link>
            </nav>
            {
                myPlayerID && data && data.currentCards ?
                    <div className={`game`}>
                        <GameBoard
                            board={board}
                            play={play}
                            hint={hint}
                            scoreMatrix={data.scoreMatrix}
                            canplay={isMyTurn(data)}
                            gameEnd={gameEnd}
                        />
                        <BoardControl
                            scores={data.score}
                            players={data.players}
                            cards={data.currentCards}
                            remainingCards={data.remainingCards.length}
                            player={myPlayerID}
                            currentTeam={data.currentTeam}
                            teams={data.teams}
                            currentPlayer={data.currentPlayer}
                            lastCard={lastCard}
                            canplay={isMyTurn(data)}
                            discardCard={discardCard}
                            showHint={showHint}
                            gameEnd={gameEnd}
                            skipTeam={data.skipTeam}
                            reset={reStartGame}
                        />
                        {gameEnd !== -1 &&
                            <Celebration team={gameEnd} won={data.teams[gameEnd].includes(myPlayerID)}/>}
                        <div className={`user-prompt`}>
                            {
                                showModal ? <Modal action={modal.action} modal={modal} setShowModal={closeModal} /> : null
                            }
                        </div>
                    </div>
                : <div className={`loading`} role="status">Loading game…</div>
            }
        </div>
    )
}

export default Game;