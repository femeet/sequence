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

const isCorner = (row, col) => (row === 0 || row === 9) && (col === 0 || col === 9);

/**
 * Whether the player may play this card on this square in the game as saved:
 * it is their turn, the card is in their hand and the square suits the card.
 * */
export const isValidPlay = (game, playerID, {row, col, card}) => {
    if (game.status !== 1 || getCurrentPlayer(game) !== playerID || isCorner(row, col)) return false;
    if (getCardIndex(card, game.currentCards[playerID] || []) === -1) return false;

    const owner = game.currentBoard[row][col];
    if (isOneEyedJack(card)) {
        return owner !== -1 && owner !== game.currentTeam && game.scoreMatrix[row][col].scoreOfTeam === -1;
    }
    if (owner !== -1) return false;
    if (card.number === "J") return true;
    return Object.values(card.position).some(([r, c]) => r === row && c === col);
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
