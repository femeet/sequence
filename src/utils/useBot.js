import {useEffect, useState} from "react";
import {waitForPendingWrites} from "firebase/firestore";
import db from "../index";
import updateGame from "./updateGame";
import {isBot, takeBotTurn} from "./bot";
import {getCurrentPlayer} from "./playCard";

const THINKING_TIME = 2000;

const wait = (time) => new Promise(resolve => setTimeout(resolve, time));

/**
 * Play the bot's turns from the browser of the player who created the game
 * */
const useBot = (id, game, myPlayerID) => {
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!game || game.status !== 1 || game.gameCreator !== myPlayerID || !isBot(getCurrentPlayer(game))) return;

        let cancelled = false;

        const play = async () => {
            // The player's own move may still be on its way to the server
            await Promise.all([wait(THINKING_TIME), waitForPendingWrites(db)]);
            if (cancelled) return;
            const saved = await updateGame(id, takeBotTurn);
            if (!saved && !cancelled) setAttempt(attempt => attempt + 1);
        }
        play();

        return () => { cancelled = true; };
    }, [id, game, myPlayerID, attempt]);
}

export default useBot;
