import { useCallback } from 'react';
import { useStore } from 'react-redux';
import { trainingStateActions } from '../ReduxStore/training';
import { callApi } from '../Utils/GlobalUtils';
import { isImageLinkNeeded, maxImagesCountInLinksRequest } from '../Utils/MarkdownImages';

/**
 * Gets the links by which the browser can show the uploaded images, and puts them to the training state.
 * The links that are already known are not requested again until they expire.
 */
export const useLoadImageLinks = () => {
    const store = useStore();

    return useCallback(async (imageIds) => {
        const { user: { accessToken }, trainingState: { images } } = store.getState();
        const idsToLoad = [...new Set(imageIds)].filter(id => isImageLinkNeeded(images[id]));

        const requests = [];
        for (let i = 0; i < idsToLoad.length; i += maxImagesCountInLinksRequest) {
            requests.push(requestImageLinks(idsToLoad.slice(i, i + maxImagesCountInLinksRequest), accessToken, store.dispatch));
        }
        await Promise.all(requests);
    }, [store]);
}

async function requestImageLinks(imageIds, accessToken, dispatch) {
    dispatch(trainingStateActions.setImageLinksLoading({ imageIds }));

    let images = [];
    try {
        const response = await callApi('/Images/Links', 'POST', accessToken, JSON.stringify({ imageIds }));
        if (response.ok) {
            images = (await response.json()).images;
        }
        else {
            console.log(`Unable to get image links: ${response.status}`);
        }
    }
    catch (error) {
        console.log(error);
    }

    dispatch(trainingStateActions.setImageLinks({ imageIds, images }));
}
