import { findImageIds, findQuestionImageIds, getImageIdFromUrl, isImageLinkNeeded } from './MarkdownImages';

const id1 = '11111111-1111-4111-8111-11111111111a';
const id2 = '22222222-2222-4222-8222-22222222222b';

test('finds distinct image IDs in the order of their appearance', () => {
    expect(findImageIds(`![a](img:${id2}) text ![b](img:${id1} "title") ![c](IMG:${id2.toUpperCase()})`)).toEqual([id2, id1]);
    expect(findImageIds(`img:${id1} img:${id2}`)).toEqual([id1, id2]);
});

test('finds only complete image references', () => {
    expect(findImageIds(null)).toEqual([]);
    expect(findImageIds('![a](https://example.com/a.png) img:1234')).toEqual([]);
    expect(findImageIds(`someimg:${id1} img:${id1}0 img:${id1}-1`)).toEqual([]);
});

test('finds images of a question only in its Markdown fields', () => {
    const question = { text: `![](img:${id1})`, untypedAnswer: `![](img:${id2})` };
    expect(findQuestionImageIds(question)).toEqual([]);
    expect(findQuestionImageIds({ ...question, textIsMarkdown: true })).toEqual([id1]);
    expect(findQuestionImageIds({ ...question, textIsMarkdown: true, untypedAnswerIsMarkdown: true })).toEqual([id1, id2]);
});

test('gets an image ID only from an image URL', () => {
    expect(getImageIdFromUrl(`img:${id1}`)).toBe(id1);
    expect(getImageIdFromUrl(`https://example.com/img:${id1}`)).toBeNull();
    expect(getImageIdFromUrl(undefined)).toBeNull();
});

test('requests a link only if there is no valid one and it is not being loaded', () => {
    const url = 'https://storage/1';
    const past = new Date(Date.now() - 1000).toISOString();
    const future = new Date(Date.now() + 3600000).toISOString();
    expect(isImageLinkNeeded(undefined)).toBe(true);
    expect(isImageLinkNeeded({ url: null })).toBe(true);
    expect(isImageLinkNeeded({ url, expirationTime: past })).toBe(true);
    expect(isImageLinkNeeded({ url, expirationTime: future })).toBe(false);
    expect(isImageLinkNeeded({ url, expirationTime: past, isLoading: true })).toBe(false);
});
