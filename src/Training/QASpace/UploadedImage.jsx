import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useLoadImageLinks } from '../../hooks/useLoadImageLinks';
import styles from './UploadedImage.module.css';

/** Shows an uploaded image, and a skeleton in its place until the link to it is received and the file is loaded. */
function UploadedImage(props) {
    const image = useSelector(state => state.trainingState.images[props.imageId]);
    const loadImageLinks = useLoadImageLinks();

    const [isLoaded, setIsLoaded] = useState(false);
    const [failedUrl, setFailedUrl] = useState(null);

    //all the links are received when the training starts, but by now this one could expire
    useEffect(() => {
        loadImageLinks([props.imageId]);
    }, [props.imageId, loadImageLinks]);

    if (image?.url == null || image.url === failedUrl) {
        return image === undefined || image.isLoading
            ? (<span role='img' aria-label='Loading the image' className={`${styles['skeleton']} ${styles['unknown-size']}`} />)
            : (<span className={styles['unavailable']}>The image is not available{props.alt ? `: ${props.alt}` : ''}</span>);
    }

    //the width and height make the browser reserve the right place for the image before it is loaded
    return (
        <img
            className={isLoaded ? '' : styles['skeleton']}
            src={image.url}
            alt={props.alt}
            title={props.title}
            width={image.width}
            height={image.height}
            onLoad={() => setIsLoaded(true)}
            onError={() => setFailedUrl(image.url)}
        />
    );
}

export default UploadedImage;
