import checkForScore from "../gameLogic";
import {replaceCard} from "./deck";
import {sequencesToWin} from "./constants";

export const isOneEyedJack = (card) => card.number === "J" && (card.suit === "spade" || card.suit === "heart");

export const getCardIndex = (card, cards) => {
    return cards.findIndex(({suit, number}) => suit === card.suit && number === card.number);
}

export const getCurrentPlayer = (game) => game.teams[game.currentTeam][game.currentPlayer[game.currentTeam]];

export const passTurn = (game) => {
    const team = game.currentTeam;
    game.currentPlayer[team] = (game.currentPlayer[team] + 1) % game.teams[team].length;
    game.currentTeam = (team + 1) % 3;
    if (game.numberOfTeams === 2 && game.currentTeam === game.skipTeam) {
        game.currentTeam = (game.currentTeam + 1) % 3;
    }
}

/**
 * Play a card on a square: update the board, hand, scores and turn
 * */
const playCard = (game, playerID, {row, col, card}) => {
    const team = game.currentTeam;
    const oneEyed = isOneEyedJack(card);

    game.currentBoard[row][col] = oneEyed ? -1 : team;
    replaceCard(game, playerID, getCardIndex(card, game.currentCards[playerID]));
    game.lastCardPlayed = {...card, row, col};

    if (!oneEyed) {
        checkForScore(game, row, col, team).forEach(({indexes, direction}) => {
            [...indexes, {x: row, y: col}].forEach(({x, y}) => {
                game.scoreMatrix[x][y] = {"scoreOfTeam": team, "direction": direction};
            });
            game.score[team] = game.score[team] + 1;
        });
        if (game.score[team] >= sequencesToWin(game.numberOfTeams)) game.status = 2;
    }

    passTurn(game);
}

export default playCard;
