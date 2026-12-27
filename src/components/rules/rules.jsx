import './rules.css'
import {Link} from "react-router-dom";
import appRoutes from "../../shared/appRoutes";
import {Board, Suits} from "../../shared/board";
import {face_cards_image} from "../../shared/remaining_cards";
import RedCoin from "../../assets/images/red-coin.png";
import BlueCoin from "../../assets/images/blue-coin.png";
import GreenCoin from "../../assets/images/green-coin.png";
import Delete from "../../assets/icons/delete.png";

const Coins = {red: RedCoin, blue: BlueCoin, green: GreenCoin};

const cardsDealt = [
    ["2, 3 or 4", 6],
    ["6", 5],
    ["8 or 9", 4],
    ["10 or 12", 3],
];

const patterns = [
    {name: "Across or down", chips: [10, 11, 12, 13, 14]},
    {name: "Diagonal", chips: [0, 6, 12, 18, 24]},
    {name: "Four and a corner", chips: [1, 2, 3, 4], corner: 0},
];

const Square = ({square, chip}) => (
    <div className="guide-square">
        {square.image ?
            <img className="guide-square-face" src={square.image} alt=""/>
            :
            <>
                <img className="guide-suit" src={Suits[square.suit]} alt=""/>
                <span className={square.suit}>{square.number}</span>
                <img className="guide-suit" src={Suits[square.suit]} alt=""/>
            </>
        }
        {chip && <img className="guide-chip" src={Coins[chip]} alt=""/>}
    </div>
);

const HandCard = ({number, suit, dead}) => (
    <div className="guide-card">
        {face_cards_image[number] ?
            <img className="guide-card-face" src={face_cards_image[number][suit]} alt=""/>
            :
            <>
                <span className={suit}>{number}</span>
                <img className="guide-suit" src={Suits[suit]} alt=""/>
            </>
        }
        {dead && <span className="guide-dead"><img src={Delete} alt=""/></span>}
    </div>
);

const Pattern = ({name, chips, corner}) => (
    <figure>
        <div className="guide-grid">
            {Array.from({length: 25}, (_, cell) => (
                <span key={cell} className={cell === corner ? "corner" : ""}>
                    {chips.includes(cell) && <img src={RedCoin} alt=""/>}
                    {cell === corner && "★"}
                </span>
            ))}
        </div>
        <figcaption>{name}</figcaption>
    </figure>
);

const Rules = () => (
    <div className="guide">
        <nav className="guide-nav">
            <Link to={appRoutes.home}>The Sequence Game</Link>
            <Link className="guide-button" to={appRoutes.home}>Play now</Link>
        </nav>

        <header className="guide-hero">
            <h1>How to play</h1>
            <p>Play a card, place a chip, and get five of your team's chips in a row before anyone else does.</p>
            <div className="guide-strip">
                {Board[5].slice(2, 7).map((square, index) => <Square key={index} square={square} chip="red"/>)}
            </div>
            <dl className="guide-facts">
                <div><dt>Players</dt><dd>2 to 12</dd></div>
                <div><dt>Teams</dt><dd>2 or 3</dd></div>
                <div><dt>Time</dt><dd>About 10 minutes</dd></div>
            </dl>
        </header>

        <section>
            <h2>Set up a game</h2>
            <ol className="guide-steps">
                <li><h3>Create it</h3><p>Enter your name on the home page and choose Create a Game.</p></li>
                <li><h3>Share the link</h3><p>Send the game link to your friends. They only need to type a name.</p></li>
                <li><h3>Pick teams</h3><p>Everyone joins Red, Blue or Green. Each team needs the same number of players.</p></li>
                <li><h3>Start</h3><p>The person who created the game starts it, and the cards are dealt for you.</p></li>
            </ol>
            <p className="guide-solo">On your own? Play a bot from the home page instead. Normal is relaxed and sometimes misses things. Sharp plans ahead and blocks well.</p>
            <table className="guide-table">
                <caption>Cards each player gets</caption>
                <thead><tr><th scope="col">Players</th><th scope="col">Cards each</th></tr></thead>
                <tbody>
                    {cardsDealt.map(([players, cards]) => <tr key={players}><td>{players}</td><td>{cards}</td></tr>)}
                </tbody>
            </table>
        </section>

        <section className="guide-split">
            <div>
                <h2>On your turn</h2>
                <p>Choose a square on the board that matches a card in your hand. Your chip goes there, and you get a new card automatically.</p>
                <p>Every card except the Jacks appears on the board twice, so you usually have two squares to choose from. Then it's the next team's turn.</p>
            </div>
            <div className="guide-picture">
                <HandCard number={7} suit="heart"/>
                <span className="guide-arrow">→</span>
                <div className="guide-pair">
                    <Square square={{number: 7, suit: "heart"}} chip="blue"/>
                    <Square square={{number: 7, suit: "heart"}}/>
                </div>
            </div>
        </section>

        <section>
            <h2>Make a sequence</h2>
            <p>A sequence is five chips of your color in a line, in any direction. The four corners are free and count for every team. Two sequences can cross and share a chip.</p>
            <div className="guide-patterns">
                {patterns.map(pattern => <Pattern key={pattern.name} {...pattern}/>)}
            </div>
        </section>

        <section>
            <h2>Use your Jacks</h2>
            <div className="guide-jacks">
                <div>
                    <div className="guide-hand"><HandCard number="J" suit="diamond"/><HandCard number="J" suit="club"/></div>
                    <h3>Two-eyed Jacks add a chip</h3>
                    <p>Diamonds and clubs are wild. Choose any open square to place a chip there.</p>
                </div>
                <div>
                    <div className="guide-hand"><HandCard number="J" suit="spade"/><HandCard number="J" suit="heart"/></div>
                    <h3>One-eyed Jacks remove a chip</h3>
                    <p>Spades and hearts take away an opponent's chip. Chips in a finished sequence are safe.</p>
                </div>
            </div>
            <p>The game asks you to confirm before it uses a Jack. If you also hold the matching card for an open square, that card is played first.</p>
        </section>

        <section className="guide-split">
            <div>
                <h2>Trade in a dead card</h2>
                <p>When both squares for a card are taken, you can't play it, and a red button appears on the card. On your turn, use the button to swap it for a new card, then play as usual.</p>
            </div>
            <div className="guide-picture">
                <HandCard number={9} suit="club" dead/>
                <span className="guide-arrow">→</span>
                <div className="guide-pair">
                    <Square square={{number: 9, suit: "club"}} chip="green"/>
                    <Square square={{number: 9, suit: "club"}} chip="red"/>
                </div>
            </div>
        </section>

        <section>
            <h2>Win the game</h2>
            <div className="guide-wins">
                <p><strong>2 sequences</strong> with two teams</p>
                <p><strong>1 sequence</strong> with three teams</p>
            </div>
            <p>The first team to get there wins. Choose Restart to play again with the same teams.</p>
        </section>

        <footer className="guide-footer">
            <h2>Ready to play?</h2>
            <Link className="guide-button" to={appRoutes.home}>Create a game</Link>
        </footer>
    </div>
);

export default Rules;
