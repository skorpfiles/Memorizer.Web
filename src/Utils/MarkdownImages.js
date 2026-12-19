// Uploaded images are written in Markdown texts as ![alt](img:{imageId}). The API finds the references in the same way
// (see MarkdownImages.cs there): any img:{imageId} counts, but only in the fields that are Markdown.

export const maxImagesCountInLinksRequest = 100;

const guidPattern = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

/** The image ID if the URL is exactly img:{imageId}, otherwise null. */
export function getImageIdFromUrl(url) {
    const match = new RegExp(`^img:(${guidPattern})$`, 'i').exec(url ?? '');
    return match !== null ? match[1].toLowerCase() : null;
}

/** The distinct IDs of the images referenced in the text, in the order of their first appearance. */
export function findImageIds(text) {
    // The preceding character is matched rather than looked behind: older Safari versions don't support lookbehind.
    const referenceRegex = new RegExp(`(?:^|[^a-z0-9])img:(${guidPattern})(?![0-9a-f-])`, 'gi');
    return [...new Set(Array.from((text ?? '').matchAll(referenceRegex), match => match[1].toLowerCase()))];
}

/** The distinct IDs of the images of a question: the ones referenced in its fields that are Markdown. */
export function findQuestionImageIds(question) {
    return [...new Set([
        ...(question.textIsMarkdown ? findImageIds(question.text) : []),
        ...(question.untypedAnswerIsMarkdown ? findImageIds(question.untypedAnswer) : [])
    ])];
}

/** The links to uploaded images are temporary. */
export function isImageLinkExpired(image) {
    return image.expirationTime != null && new Date(image.expirationTime) <= new Date();
}

/** Whether the link to the image has to be requested: it is unknown, wasn't received the last time or has expired. */
export function isImageLinkNeeded(image) {
    return image === undefined || (!image.isLoading && (image.url == null || isImageLinkExpired(image)));
}
