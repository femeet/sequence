import {remaining_cards} from "../shared/remaining_cards";

export const newDeck = () => JSON.parse(JSON.stringify([...remaining_cards, ...remaining_cards]));

const isSameCard = (a, b) => a.suit === b.suit && a.number === b.number;

const deckWithoutHands = (hands) => {
    const deck = newDeck();
    Object.values(hands).flat().forEach(card => {
        const index = deck.findIndex(deckCard => isSameCard(deckCard, card));
        if (index !== -1) deck.splice(index, 1);
    });
    return deck;
}

/**
 * Replace a card in the player's hand with a random one from the deck,
 * reshuffling every card not in a hand once the deck is empty.
 * */
export const replaceCard = (game, playerID, cardIndex) => {
    if (game.remainingCards.length === 0) {
        game.remainingCards = deckWithoutHands(game.currentCards);
    }
    const randomInt = Math.floor(Math.random() * game.remainingCards.length);
    game.currentCards[playerID][cardIndex] = game.remainingCards.splice(randomInt, 1)[0];
}
