// Колода: 4 карты в руке, остальные в очереди. Сыгранная карта уходит в конец очереди.
export function makeDeck(cardIds, rng) {
  const ids = cardIds.slice();
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return { hand: ids.slice(0, 4), queue: ids.slice(4) };
}

// Возвращает новую колоду после розыгрыша карты из слота slot.
export function playFromHand(deck, slot) {
  const played = deck.hand[slot];
  if (played === undefined) throw new Error('empty slot');
  const next = deck.queue[0];
  const hand = deck.hand.slice();
  hand[slot] = next;
  const queue = deck.queue.slice(1).concat([played]);
  return { hand, queue };
}
