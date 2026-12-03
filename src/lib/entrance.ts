/** Seconds from page entry (performance navigation time zero) of the home entrance. */
export const entranceTiming = { firstSpin: 0, firstSpinDuration: 5.2, flowerSpeedRamp: .8, drainStart: .9, drain: 4, fillStart: 2.1, fill: 2.4, secondSpin: 6.9, secondSpinDuration: 1.6, dust: 7.2, dustDuration: 3, scrollDuration: 2.4, end: 10.2 } as const;
export const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
export function entranceAt(seconds: number) {
  const t = entranceTiming;
  return { drain: clamp01((seconds-t.drainStart)/t.drain), fill: clamp01((seconds-t.fillStart)/t.fill), dust: clamp01((seconds-t.dust)/t.dustDuration), scroll: clamp01((seconds-t.secondSpin)/t.scrollDuration), done: seconds>=t.end };
}


/** Translate paragraph liquid height into the local fill of a floating keyword. */
export function keywordFillPercent(fill: number, top: number, height: number, paragraphHeight: number) {
 return clamp01((fill*paragraphHeight-top)/Math.max(1,height))*100;
}
