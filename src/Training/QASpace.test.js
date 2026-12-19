import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { answerSendingStateReducer } from '../ReduxStore/answerSendingState';
import { trainingStateActions, trainingStateReducer } from '../ReduxStore/training';
import { userReducer } from '../ReduxStore/user';
import QASpace from './QASpace';

//react-markdown consists of ES modules, which Jest in react-scripts doesn't support
jest.mock('./QASpace/MarkdownText', () => function MarkdownText({ text }) {
    return <div data-testid='markdown'>{text}</div>;
});

function renderQuestion(question, { isNew = true, stepsCount = 0 } = {}) {
    const store = configureStore({ reducer: { user: userReducer, trainingState: trainingStateReducer, answerSendingState: answerSendingStateReducer } });
    store.dispatch(trainingStateActions.startTraining({
        trainingId: 'training',
        trainingName: 'Training',
        questions: [{ id: 'question', text: 'Question', untypedAnswer: 'Answer', typedAnswers: [{ id: 'typed', text: 'typed answer' }], myStatus: { isNew }, ...question }]
    }));
    for (let i = 0; i < stepsCount; i++) {
        store.dispatch(trainingStateActions.goNext({ gotAnswer: true, isAnswerCorrect: true, givenTypedAnswers: ['typed answer'] }));
    }
    render(<Provider store={store}><QASpace /></Provider>);
}

function getMarkdownTexts() {
    return screen.queryAllByTestId('markdown').map(element => element.textContent);
}

const bothMarkdown = { textIsMarkdown: true, untypedAnswerIsMarkdown: true };

test('shows plain texts without the flags', () => {
    renderQuestion({ type: 'untypedAnswer' });
    expect(screen.getByText('Question')).toBeInTheDocument();
    expect(screen.getByText('Answer')).toBeInTheDocument();
    expect(getMarkdownTexts()).toEqual([]);
});

test('applies the flag of the question text and the one of the untyped answer separately', () => {
    renderQuestion({ type: 'untypedAnswer', untypedAnswerIsMarkdown: true });
    expect(getMarkdownTexts()).toEqual(['Answer']);
});

test.each([
    ['task', 'learn', { isNew: true }, ['Question']],
    ['untypedAnswer', 'learn', { isNew: true }, ['Question', 'Answer']],
    ['untypedAnswer', 'train', { isNew: false }, ['Question']],
    ['untypedAnswer', 'check', { isNew: false, stepsCount: 1 }, ['Question', 'Answer']],
    ['typedAnswers', 'learn', { isNew: true }, ['Question']],
    ['typedAnswers', 'train', { isNew: false }, ['Question']],
    ['typedAnswers', 'check', { isNew: false, stepsCount: 1 }, ['Question']],
    ['untypedAndTypedAnswers', 'learn', { isNew: true }, ['Question', 'Answer']],
    ['untypedAndTypedAnswers', 'speak', { isNew: false }, ['Question']],
    ['untypedAndTypedAnswers', 'write', { isNew: false, stepsCount: 1 }, ['Question']],
    ['untypedAndTypedAnswers', 'check', { isNew: false, stepsCount: 2 }, ['Question', 'Answer']]
])('shows Markdown texts of the %s question on the %s stage', (type, stage, options, expectedTexts) => {
    renderQuestion({ type, ...bothMarkdown }, options);
    expect(getMarkdownTexts()).toEqual(expectedTexts);
});
