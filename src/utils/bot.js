import {replaceCard} from "./deck";
import {sequencesToWin} from "./constants";
import playCard, {getCurrentPlayer, isOneEyedJack, passTurn} from "./playCard";

export const botLevels = {
    normal: {name: "Normal Bot", lines: [0, 2, 12, 60, 300], defence: 0.3, missedBlocks: 0.5, planning: 0, jackCost: 0, luck: 300},
    sharp: {name: "Sharp Bot", lines: [0, 1, 4, 16, 64], defence: 0.9, missedBlocks: 0, planning: 0.6, jackCost: 700, luck: 0},
};

export const isBot = (playerID) => Boolean(playerID) && playerID.startsWith("bot-");

const DIRECTIONS = [["horizontal", 0, 1], ["vertical", 1, 0], ["left-diagonal", 1, 1], ["right-diagonal", 1, -1]];
const WIN = 1000000;
const SEQUENCE = 6000;
const BLOCK_WIN = 50000;
const BLOCK_SEQUENCE = 4000;

const onBoard = (row, col) => row >= 0 && row < 10 && col >= 0 && col < 10;
const isCorner = (row, col) => (row === 0 || row === 9) && (col === 0 || col === 9);

// Every group of five squares in a line, listed under each square it contains
const linesThrough = Array.from({length: 10}, () => Array.from({length: 10}, () => []));
for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 10; col++) {
        DIRECTIONS.forEach(([direction, down, right]) => {
            const cells = [0, 1, 2, 3, 4].map(i => [row + i * down, col + i * right]);
            if (!cells.every(([r, c]) => onBoard(r, c))) return;
            cells.forEach(([r, c]) => linesThrough[r][c].push({direction, cells}));
        });
    }
}

// Chips a team has in a line, or -1 if the team can't complete it
const countChips = (game, {direction, cells}, team) => {
    let chips = 0;
    for (const [row, col] of cells) {
        const owner = game.currentBoard[row][col];
        if (isCorner(row, col)) chips++;
        else if (owner === team && game.scoreMatrix[row][col].direction !== direction) chips++;
        else if (owner !== -1) return -1;
    }
    return chips;
}

const isDead = (game, card) => card.number !== "J"
    && Object.values(card.position).every(([row, col]) => game.currentBoard[row][col] !== -1);

const getOpponents = (game) => [0, 1, 2].filter(team => team !== game.currentTeam && game.teams[team].length > 0);

const getMoves = (game, cards) => {
    const squares = [];
    for (let row = 0; row < 10; row++) {
        for (let col = 0; col < 10; col++) {
            if (!isCorner(row, col)) squares.push([row, col]);
        }
    }

    return cards.flatMap(card => {
        let targets;
        if (isOneEyedJack(card)) {
            targets = squares.filter(([row, col]) => ![-1, game.currentTeam].includes(game.currentBoard[row][col])
                && game.scoreMatrix[row][col].scoreOfTeam === -1);
        } else {
            targets = (card.number === "J" ? squares : Object.values(card.position))
                .filter(([row, col]) => game.currentBoard[row][col] === -1);
        }
        return targets.map(([row, col]) => ({card, row, col}));
    });
}

const rateThreat = (game, line, team, level, noticed) => {
    const chips = countChips(game, line, team);
    if (chips < 1) return 0;
    if (chips < 4) return level.lines[chips] * level.defence;
    if (!noticed) return 0;
    return game.score[team] + 1 >= sequencesToWin(game.numberOfTeams) ? BLOCK_WIN : BLOCK_SEQUENCE;
}

// How much of the rest of a line the bot can already fill from its hand
const rateHand = (game, {cells}, move, cards) => {
    const open = cells.filter(([row, col]) => !isCorner(row, col) && game.currentBoard[row][col] === -1
        && !(row === move.row && col === move.col));
    if (open.length === 0) return 0;
    const covered = open.filter(([row, col]) => cards.some(card => card !== move.card && card.number !== "J"
        && Object.values(card.position).some(([r, c]) => r === row && c === col)));
    return covered.length / open.length;
}

const rateMove = (game, move, cards, level, noticed) => {
    const team = game.currentTeam;
    const opponents = getOpponents(game);
    const lines = linesThrough[move.row][move.col];
    let rating = Math.random() * level.luck;

    if (isOneEyedJack(move.card)) {
        const owner = game.currentBoard[move.row][move.col];
        lines.forEach(line => { rating += rateThreat(game, line, owner, level, noticed); });
        return rating - level.jackCost;
    }

    const finished = new Set();
    lines.forEach(line => {
        const chips = countChips(game, line, team);
        if (chips === 4) finished.add(line.direction);
        else if (chips >= 0) {
            const gain = level.lines[chips + 1] - level.lines[chips];
            rating += gain * (1 + level.planning * rateHand(game, line, move, cards));
        }
        opponents.forEach(opponent => { rating += rateThreat(game, line, opponent, level, noticed); });
    });

    if (finished.size > 0) {
        rating += game.score[team] + finished.size >= sequencesToWin(game.numberOfTeams) ? WIN : SEQUENCE * finished.size;
    }
    return move.card.number === "J" ? rating - level.jackCost : rating;
}

export const chooseMove = (game, playerID, level) => {
    const cards = game.currentCards[playerID];
    const noticed = Math.random() >= level.missedBlocks;
    let best = null;
    getMoves(game, cards).forEach(move => {
        const rating = rateMove(game, move, cards, level, noticed);
        if (!best || rating > best.rating) best = {move, rating};
    });
    return best && best.move;
}

/**
 * Play the current bot's whole turn. It only looks at the board and its own hand.
 * */
export const takeBotTurn = (game) => {
    const playerID = getCurrentPlayer(game);
    if (game.status !== 1 || !isBot(playerID)) return false;

    const level = botLevels[playerID.split("-")[1]];
    const tradeDeadCard = () => {
        const deadCard = game.currentCards[playerID].findIndex(card => isDead(game, card));
        if (deadCard === -1) return false;
        replaceCard(game, playerID, deadCard);
        return true;
    }

    tradeDeadCard();
    let move = chooseMove(game, playerID, level);
    for (let trades = 0; !move && trades < 100 && tradeDeadCard(); trades++) {
        move = chooseMove(game, playerID, level);
    }

    if (move) playCard(game, playerID, move);
    else passTurn(game);
}
