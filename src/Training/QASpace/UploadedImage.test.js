import { configureStore } from '@reduxjs/toolkit';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { trainingStateActions, trainingStateReducer } from '../../ReduxStore/training';
import { userReducer } from '../../ReduxStore/user';
import { callApi } from '../../Utils/GlobalUtils';
import UploadedImage from './UploadedImage';

jest.mock('../../Utils/GlobalUtils', () => ({ callApi: jest.fn() }));

const imageId = '11111111-1111-4111-8111-111111111111';

function createImage(url, lifetimeMilliseconds = 3600000) {
    return { id: imageId, url, width: 200, height: 100, expirationTime: new Date(Date.now() + lifetimeMilliseconds).toISOString() };
}

function mockLinksResponse(images) {
    callApi.mockResolvedValue({ ok: true, status: 200, json: async () => ({ images }) });
}

function renderImage(knownImage) {
    const store = configureStore({ reducer: { user: userReducer, trainingState: trainingStateReducer } });
    if (knownImage) {
        store.dispatch(trainingStateActions.setImageLinks({ imageIds: [imageId], images: [knownImage] }));
    }
    render(<Provider store={store}><UploadedImage imageId={imageId} alt='map' /></Provider>);
    return store;
}

test('shows a skeleton until the link is received and the file is loaded', async () => {
    mockLinksResponse([createImage('https://storage/1')]);
    renderImage();
    expect(screen.getByLabelText('Loading the image')).toHaveClass('skeleton');

    const element = await screen.findByAltText('map');
    expect(callApi).toHaveBeenCalledTimes(1);
    expect(callApi).toHaveBeenCalledWith('/Images/Links', 'POST', null, JSON.stringify({ imageIds: [imageId] }));
    expect(element).toHaveAttribute('src', 'https://storage/1');
    expect(element).toHaveAttribute('width', '200');
    expect(element).toHaveClass('skeleton');

    fireEvent.load(element);
    expect(element).not.toHaveClass('skeleton');
});

test('does not request a link that is already known', () => {
    renderImage(createImage('https://storage/1'));
    expect(screen.getByAltText('map')).toBeInTheDocument();
    expect(callApi).not.toHaveBeenCalled();
});

test('reports an image that is not available', async () => {
    mockLinksResponse([]);
    renderImage();
    expect(await screen.findByText('The image is not available: map')).toBeInTheDocument();
});

test('reports an image if its link cannot be requested', async () => {
    jest.spyOn(console, 'log').mockImplementation(() => { });
    callApi.mockRejectedValue(new Error('No connection'));
    renderImage();
    expect(await screen.findByText('The image is not available: map')).toBeInTheDocument();
});

test('reports an image whose file cannot be loaded', () => {
    renderImage(createImage('https://storage/1'));
    fireEvent.error(screen.getByAltText('map'));
    expect(screen.getByText('The image is not available: map')).toBeInTheDocument();
});

test('renews an expired link and shows a skeleton if the old one no longer works', async () => {
    let respond;
    callApi.mockReturnValue(new Promise(resolve => { respond = resolve; }));
    renderImage(createImage('https://storage/old', -1000));
    fireEvent.error(screen.getByAltText('map'));
    expect(screen.getByLabelText('Loading the image')).toBeInTheDocument();

    await act(async () => respond({ ok: true, status: 200, json: async () => ({ images: [createImage('https://storage/new')] }) }));
    await waitFor(() => expect(screen.getByAltText('map')).toHaveAttribute('src', 'https://storage/new'));
});
