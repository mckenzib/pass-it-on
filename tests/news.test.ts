import { expect, test } from 'vitest';
import { NEWS, newsFor } from '../src/news';
import { loadProgress, saveNews, saveResult } from '../src/progress';

const memory = (text: string | null = null): Storage => ({ getItem: () => text, setItem: (_: string, v: string) => { text = v; } }) as unknown as Storage;
const latest = NEWS.length;

test('someone who has played before sees the news once', () => {
  const store = memory('{"best":{"1":6},"layout":2}');
  expect(newsFor(loadProgress(store))).toEqual([...NEWS].reverse().slice(0, 3));
  saveNews(loadProgress(store), latest, store);
  expect(newsFor(loadProgress(store))).toEqual([]);
  saveResult(loadProgress(store), 2, 7, store);                // and later saves do not bring it back
  expect(newsFor(loadProgress(store))).toEqual([]);
});

test('someone part way through their first level has played before', () => {
  expect(newsFor({ ...loadProgress(null), resume: { level: 1, spot: 1, gen: 1, tick: 9, kept: [] } })).toEqual([...NEWS].reverse().slice(0, 3));
});

test('a long time away still makes a short list', () => {
  const items = ['a', 'b', 'c', 'd', 'e'].map(title => ({ title, text: '' }));
  expect(newsFor({ ...loadProgress(null), best: { 1: 6 } }, items).map(n => n.title)).toEqual(['e', 'd', 'c']);
});

test('nothing is new to a new player', () => { expect(newsFor(loadProgress(memory()))).toEqual([]); });

test('only what came since the last visit is shown, newest first', () => {
  const p = { ...loadProgress(null), best: { 1: 6 } }, items = ['a', 'b', 'c'].map(title => ({ title, text: '' }));
  expect(newsFor({ ...p, news: 1 }, items).map(n => n.title)).toEqual(['c', 'b']);
  expect(newsFor({ ...p, news: 9 }, items)).toEqual([]);
});

test('a nonsense count is as good as none', () => {
  for (const news of ['"x"', '-1', '1.5', 'null']) expect(loadProgress(memory(`{"best":{"1":6},"layout":2,"news":${news}}`)).news).toBeUndefined();
});
