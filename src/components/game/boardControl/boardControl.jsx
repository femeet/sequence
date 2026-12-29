import './boardControl.css';
import {face_cards_image} from "../../../shared/remaining_cards";
import {Suits} from "../../../shared/board";
import Deck from "../../../assets/images/deck.png";

import Delete from "../../../assets/icons/delete.png";
import {useEffect, useState} from "react";
import {TeamMappings} from "../../../utils/constants";

const TeamClass = ["red", "blue", "green"];

const cardName = (card) => {
    const names = {J: "Jack", Q: "Queen", K: "King", A: "Ace"};
    return `${names[card.number] || card.number} of ${card.suit}s`;
}

const suitSymbols = {heart: "♥", diamond: "♦", club: "♣", spade: "♠"};
const shortName = (card) => `${card.number}${suitSymbols[card.suit]}`;

export const Card = ({card, selected, onSelect, onPoint, onLeave, discard}) => {
    const face = card.image ?
        <img src={face_cards_image[card.number][card.suit]} className={`card-image`} alt=""/>
        :
        <div className={`content-wrapper`}>
            <span className={card.suit + ` number top-left`}>{card.number}</span>
            <span className={card.suit + ` number bottom-right`}>{card.number}</span>
            <img src={Suits[card.suit]} className={`suit top`} alt=""/>
            <img src={Suits[card.suit]} className={`suit bottom`} alt=""/>
        </div>;

    if (!onSelect) return <div className={`player-card`} aria-label={cardName(card)}>{face}</div>;

    return (
        <div className={`player-card-slot`}>
            <button type="button" className={`player-card ${selected ? "selected" : ""} ${card.discard ? "dead" : ""}`}
                    onClick={onSelect} onMouseEnter={onPoint} onMouseLeave={onLeave}
                    aria-pressed={selected} aria-label={cardName(card) + (card.discard ? ", no open squares" : "")}>
                {face}
            </button>
            {card.discard &&
                <button type="button" className={`discard-wrapper`} onClick={() => discard(card)}
                        aria-label={`Trade in the ${cardName(card)}`} title="No open squares: trade it in">
                    <img src={Delete} className={`delete`} alt=""/>
                </button>}
        </div>
    )
}

const BoardControl = (props) => {
    const [openTeam, setOpenTeam] = useState(null);
    const [selected, setSelected] = useState(null);

    const hand = props.cards[props.player];
    const handKey = hand.map(card => card.number + card.suit).join();
    const ended = props.gameEnd !== -1;
    const teams = [0, 1, 2].filter(team => team !== props.skipTeam);
    const currentName = props.players[props.teams[props.currentTeam][props.currentPlayer[props.currentTeam]]];

    // A new hand or a new turn clears the chosen card
    useEffect(() => setSelected(null), [handKey, props.canplay]);

    const select = (index) => {
        const next = selected === index ? null : index;
        setSelected(next);
        props.showHint(next === null ? null : hand[next]);
    }

    return (
        <aside className={`control-wrapper ${ended ? "ended" : ""}`}>

            <div className={`status-row`}>
                {ended ?
                    <p className={`turn over`}>Game Over</p> :
                    <p className={`turn ${TeamClass[props.currentTeam]} ${props.canplay ? 'can-play' : ''}`} aria-live="polite">
                        <span className={`dot`}/>
                        {props.canplay ? `Your Turn` : `${currentName}'s Turn`}
                    </p>}

                <div className={`score-wrapper`}>
                    {teams.map(team => (
                        <button type="button" key={team} className={`team team-${TeamClass[team]} ${openTeam === team ? "open" : ""}`}
                                onClick={() => setOpenTeam(openTeam === team ? null : team)}
                                aria-expanded={openTeam === team}
                                aria-label={`Team ${TeamMappings[team]}: ${props.scores[team]} sequences. Show players`}>
                            <span className={`team-name`}>Team {TeamMappings[team]}</span>
                            <span className={`score`}>{props.scores[team]}</span>
                        </button>
                    ))}
                </div>
            </div>

            {openTeam !== null &&
                <ul className={`players team-${TeamClass[openTeam]}`}>
                    {props.teams[openTeam].map(player => (
                        <li key={player}>{props.players[player]}{props.player === player ? ' (you)' : ""}</li>
                    ))}
                </ul>}

            {ended ?
                <div className={`end-wrapper`}>
                    <h3>{props.teams[props.gameEnd].includes(props.player) ? `You won!` : `Good game!`}</h3>
                    <p className={`message`}>
                        <span className={TeamMappings[props.gameEnd].toLowerCase()}>Team {TeamMappings[props.gameEnd]}</span> won the game.<br/>Would you like a rematch?
                    </p>
                    <button onClick={() => props.reset()} className={`restart`}>Restart</button>
                </div>
                :
                <>
                    <div className={`hand-heading`}>
                        <h2>Your hand</h2>
                        <span className={`hand-tip`}>{props.canplay ? "Tap a card to see where it goes" : "Waiting for your turn"}</span>
                        <span className={`table-mini`}>
                            Last played: <strong className={props.lastCard ? props.lastCard.suit : ""}>{props.lastCard ? shortName(props.lastCard) : "none"}</strong>
                            {" · "}Deck: <strong>{props.remainingCards}</strong>
                        </span>
                    </div>
                    <div className={`current-cards`}>
                        {hand.map((card, index) => (
                            <Card key={`${card.number}${card.suit}${index}`} card={card} discard={props.discardCard}
                                  selected={selected === index} onSelect={() => select(index)}
                                  onPoint={() => props.showHint(card)}
                                  onLeave={() => props.showHint(selected === null ? null : hand[selected])}/>
                        ))}
                    </div>

                    <div className={`deck-wrapper`}>
                        <div className={`pending`}>
                            <p className={`pending-cards`}>Remaining Cards in Deck</p>
                            <div className={`deck`}>
                                <img src={Deck} alt=""/>
                                <span className={`count`}>{props.remainingCards}</span>
                            </div>
                        </div>
                        <div className={`pending`}>
                            <p className={`pending-cards`}>Last Card Played</p>
                            {props.lastCard ? <Card card={props.lastCard}/> : <div className={`deck empty`}/>}
                        </div>
                    </div>
                </>
            }
        </aside>
    )
}

export default BoardControl;
