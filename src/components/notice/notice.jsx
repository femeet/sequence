import '../join/joinGame.css';
import {useNavigate} from "react-router-dom";
import background from "../../assets/images/home_background.png";

const Notice = ({message}) => {
    const navigate = useNavigate();

    return (
        <div className="jg-main" style={{ backgroundImage: `url(${background})`, backgroundSize: "cover"}}>
            <div className="jg-wrapper-div">
                <div className="second-player-name-div">
                    <div>{message}</div>
                    <button onClick={() => navigate("/")}>New Game</button>
                </div>
            </div>
        </div>
    );
}

export default Notice;
