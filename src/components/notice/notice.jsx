import './notice.css';
import {Link, useNavigate} from "react-router-dom";
import appRoutes from "../../shared/appRoutes";
import RedCoin from "../../assets/images/red-coin.png";

/**
 * Full-page message, e.g. a game link that doesn't work
 * */
const Notice = ({message}) => {
    const navigate = useNavigate();

    return (
        <div className="notice-page">
            <nav className="notice-bar">
                <Link to={appRoutes.home} className="notice-brand"><img src={RedCoin} alt=""/> The Sequence Game</Link>
            </nav>
            <main className="notice-card">
                <img className="notice-chip" src={RedCoin} alt=""/>
                <h1>{message}</h1>
                <p>You can start a new game and share its link, or practise against a bot.</p>
                <button onClick={() => navigate("/")}>New Game</button>
            </main>
        </div>
    );
}

export default Notice;
