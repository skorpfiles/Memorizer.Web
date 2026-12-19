import MultilineText from '../../Controls/MultilineText';
import MarkdownText from './MarkdownText';

/** The text of a question or an untyped answer: either Markdown with uploaded images or a plain text. */
function QAText(props) {
    return props.isMarkdown
        ? (<MarkdownText text={props.text} isCentered={props.isCentered} />)
        : (<MultilineText text={props.text} />);
}

export default QAText;
