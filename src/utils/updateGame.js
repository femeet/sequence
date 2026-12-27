import {doc, runTransaction} from "firebase/firestore";
import toast from "react-hot-toast";
import db from "../index";

/**
 * Apply a change to the latest saved game, so players acting at the same time
 * don't overwrite each other. Returns null if `change` returns false.
 * */
const updateGame = async (gameID, change) => {
    const gameRef = doc(db, "games", gameID);
    try {
        return await runTransaction(db, async (transaction) => {
            const game = (await transaction.get(gameRef)).data();
            if (!game || change(game) === false) return null;
            transaction.set(gameRef, game);
            return game;
        });
    } catch (error) {
        console.error(error);
        toast.error("Something went wrong. Please try again.", {id: "update-failed"});
        return null;
    }
}

export default updateGame;
