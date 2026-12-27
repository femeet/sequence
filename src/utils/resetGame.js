import newRound from "./newRound";
import updateGame from "./updateGame";

const resetGame = (gameID) => updateGame(gameID, (game) => {
    if (game.status !== 2) return false;
    Object.assign(game, newRound(game.teams));
});

export default resetGame;
