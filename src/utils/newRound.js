import {newDeck} from "./deck";

const createGrid = (createCell) => {
    const grid = {};
    for (let i = 0; i < 10; i++) {
        grid[i] = Array.from({length: 10}, createCell);
    }
    return grid;
}

const findNumberOfCardsDealt = (players) => {
    if (players < 6) return 6;
    if (players === 6) return 5;
    if (players <= 9) return 4;
    return 3;
}

/**
 * Fresh board, deck, hands and scores for the players already on teams
 * */
const newRound = (teams) => {
    const playerIDs = [0, 1, 2].flatMap(team => teams[team]);
    const cardsPerPlayer = findNumberOfCardsDealt(playerIDs.length);

    const remainingCards = newDeck();
    const currentCards = {};
    playerIDs.forEach(playerID => {
        currentCards[playerID] = Array.from({length: cardsPerPlayer}, () => {
            const randomInt = Math.floor(Math.random() * remainingCards.length);
            return remainingCards.splice(randomInt, 1)[0];
        });
    });

    const skipTeam = [0, 1, 2].findIndex(team => teams[team].length === 0);

    return {
        currentBoard: createGrid(() => -1),
        scoreMatrix: createGrid(() => ({"scoreOfTeam": -1})),
        status: 1,
        remainingCards,
        currentCards,
        lastCardPlayed: null,
        score: {0: 0, 1: 0, 2: 0},
        currentTeam: skipTeam === 0 ? 1 : 0,
        currentPlayer: {0: 0, 1: 0, 2: 0},
        numberOfTeams: skipTeam === -1 ? 3 : 2,
        skipTeam
    };
}

export default newRound;
