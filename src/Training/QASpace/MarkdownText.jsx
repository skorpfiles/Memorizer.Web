import Markdown, { defaultUrlTransform } from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import { getImageIdFromUrl } from '../../Utils/MarkdownImages';
import UploadedImage from './UploadedImage';
import styles from './MarkdownText.module.css';

//single line breaks are kept, as in plain texts
const remarkPlugins = [remarkGfm, remarkBreaks];

//the same object on every render: otherwise React would create all the images and links anew
const components = { img: MarkdownImage, a: MarkdownLink };

function MarkdownText(props) {
    return (
        <div className={`${styles['container']} ${props.isCentered ? styles['centered'] : ''}`}>
            <Markdown remarkPlugins={remarkPlugins} urlTransform={transformUrl} components={components}>
                {props.text}
            </Markdown>
        </div>
    );
}

//the default transformation drops URLs with unknown schemes, including the "img:" one
function transformUrl(url, key) {
    return key === 'src' && getImageIdFromUrl(url) !== null ? url : defaultUrlTransform(url);
}

//the keys are set because the next question can have another image in the same place
function MarkdownImage({ src, alt, title }) {
    const imageId = getImageIdFromUrl(src);
    return imageId !== null
        ? (<UploadedImage key={imageId} imageId={imageId} alt={alt} title={title} />)
        : (<img key={src} src={src} alt={alt} title={title} />);
}

function MarkdownLink({ href, title, children }) {
    //Enter on a focused link only opens it: otherwise it would also press the main button of the training
    const handleKeyDown = event => {
        if (event.key === 'Enter') {
            event.stopPropagation();
        }
    };

    return (<a href={href} title={title} target='_blank' rel='noopener noreferrer' onKeyDown={handleKeyDown}>{children}</a>);
}

export default MarkdownText;
