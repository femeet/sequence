import newRound from "./newRound";
import playCard, {isValidPlay} from "./playCard";

const twoTeamGame = () => {
    const teams = {0: ["a"], 1: ["b"], 2: []};
    const game = {teams, ...newRound(teams)};
    game.currentCards.a = [];
    game.currentCards.b = [];
    return game;
}

const card = (number, suit, position) => ({number, suit, ...(position && {position})});
const sevenOfHearts = card("7", "heart", {0: [2, 3], 1: [6, 7]});
const twoEyedJack = card("J", "club");
const oneEyedJack = card("J", "spade");

describe("isValidPlay", () => {
    test("allows a card on one of its own open squares", () => {
        const game = twoTeamGame();
        game.currentCards.a = [sevenOfHearts];
        expect(isValidPlay(game, "a", {row: 6, col: 7, card: sevenOfHearts})).toBe(true);
        expect(isValidPlay(game, "a", {row: 5, col: 5, card: sevenOfHearts})).toBe(false);
    });

    test("refuses a play out of turn or with a card not in hand", () => {
        const game = twoTeamGame();
        game.currentCards.b = [sevenOfHearts];
        expect(isValidPlay(game, "b", {row: 2, col: 3, card: sevenOfHearts})).toBe(false);
        expect(isValidPlay(game, "a", {row: 2, col: 3, card: sevenOfHearts})).toBe(false);
    });

    test("refuses a square taken since the player chose it", () => {
        const game = twoTeamGame();
        game.currentCards.a = [sevenOfHearts, twoEyedJack];
        game.currentBoard[2][3] = 1;
        expect(isValidPlay(game, "a", {row: 2, col: 3, card: sevenOfHearts})).toBe(false);
        expect(isValidPlay(game, "a", {row: 2, col: 3, card: twoEyedJack})).toBe(false);
        expect(isValidPlay(game, "a", {row: 0, col: 0, card: twoEyedJack})).toBe(false);
    });

    test("one-eyed jacks remove only an opponent chip outside a sequence", () => {
        const game = twoTeamGame();
        game.currentCards.a = [oneEyedJack];
        game.currentBoard[4][4] = 1;
        game.currentBoard[5][5] = 0;
        game.currentBoard[6][6] = 1;
        game.scoreMatrix[6][6] = {scoreOfTeam: 1, direction: "horizontal"};
        expect(isValidPlay(game, "a", {row: 4, col: 4, card: oneEyedJack})).toBe(true);
        expect(isValidPlay(game, "a", {row: 5, col: 5, card: oneEyedJack})).toBe(false);
        expect(isValidPlay(game, "a", {row: 6, col: 6, card: oneEyedJack})).toBe(false);
        expect(isValidPlay(game, "a", {row: 3, col: 3, card: oneEyedJack})).toBe(false);
    });
});

describe("playCard", () => {
    test("places the chip, passes the turn and scores a five in a row", () => {
        const game = twoTeamGame();
        [1, 2, 3, 4].forEach(col => { game.currentBoard[5][col] = 0; });
        const fiveOfSpades = card("5", "spade", {0: [5, 5], 1: [8, 1]});
        game.currentCards.a = [fiveOfSpades];

        playCard(game, "a", {row: 5, col: 5, card: fiveOfSpades});

        expect(game.currentBoard[5][5]).toBe(0);
        expect(game.score[0]).toBe(1);
        expect(game.scoreMatrix[5][3]).toEqual({scoreOfTeam: 0, direction: "horizontal"});
        expect(game.currentTeam).toBe(1);
        expect(game.currentCards.a).toHaveLength(1);
        expect(game.currentCards.a[0]).not.toBe(fiveOfSpades);
    });
});
