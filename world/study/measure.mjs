export const game = "boxing";

export function measure({ exchanges }, { rows, tick, assert, number }) {
  return rows(exchanges).map(({ view, events }) => {
    const [tell, hit] = rows(events, 2);
    assert.equal(tell[2], "tell");
    assert.equal(typeof view, "string");
    let prior = 0;
    for (const event of events) {
      const [step, side, , points] = rows(event, 4, 4);
      prior = tick(step, prior);
      number(tick(side), 0, 1);
      tick(points);
    }
    const score = events.find(event => event[3] > 0);
    assert(score && score[0] >= hit[0], "Capture through the first score");
    const points = [0, 0];
    points[score[1]] = score[3];
    return { view, cueToContact: hit[0] - tell[0], contact: hit[2], contactToScore: score[0] - hit[0], points };
  });
}
