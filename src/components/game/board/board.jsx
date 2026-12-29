import './board.css';
import RedCoin from "../../../assets/images/red-coin.png";
import BlueCoin from "../../../assets/images/blue-coin.png";
import GreenCoin from "../../../assets/images/green-coin.png";
import {Suits} from "../../../shared/board";

const Coins = [RedCoin, BlueCoin, GreenCoin];
const TeamClass = ["red", "blue", "green"];

const describe = (square) => {
    if (square.corner) return "Free corner";
    const name = square.number || (square.image && square.image.includes("king") ? "K" : "Q");
    return `${name} of ${square.suit}s`;
}

const GameBoard = (props) => {
    const isHint = (row, col) => props.hint.some(([x, y]) => x === row && y === col);

    return (
        <div className={`board-wrapper ${props.canplay ? `` : `no-play`} ${props.gameEnd !== -1 ? `end-game` : ``}`}>
            {props.board.map((row, r) => (
                <div key={r} className={`card-row`}>
                    {row.map((square, c) => {
                        const classes = [
                            "card",
                            square.corner && "corner",
                            isHint(r, c) && "hint",
                            props.scoreMatrix[r][c].scoreOfTeam !== -1 && "scored",
                            square.overlay && `last ${TeamClass[square.team] || "removed"}`,
                        ].filter(Boolean).join(" ");

                        return (
                            <button type="button" key={`${r}-${c}`} className={classes}
                                    onClick={() => props.play(r, c)} tabIndex={props.canplay ? 0 : -1}
                                    aria-label={describe(square) + (square.team !== -1 ? `, ${TeamClass[square.team]} chip` : "")}>
                                {square.image ?
                                    <img className={square.corner ? "corner-image" : "face-card"} src={square.image} alt=""/>
                                    :
                                    <span className={`rank ${square.suit}`}>
                                        <img className="pip" src={Suits[square.suit]} alt=""/>
                                        <span className="number">{square.number}</span>
                                        <img className="pip" src={Suits[square.suit]} alt=""/>
                                    </span>
                                }
                                {square.team !== -1 && <img className="coin" alt="" src={Coins[square.team]}/>}
                            </button>
                        );
                    })}
                </div>
            ))}
        </div>
    )
}

export default GameBoard;
