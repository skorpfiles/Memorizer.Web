import { createSlice } from '@reduxjs/toolkit';
import { getNextStateInTrainingQuestion, checkIfAnswerIsCorrect, getCorrectAnswersPercent } from '../Utils/TrainingUtils.js';
import { maxTimeForLimitedStagesMilliseconds, maxTimeForAllStagesMilliseconds } from '../Utils/TrainingConstants.js';

const trainingStateSlice = createSlice({
    name: 'trainingStateSlice',
    initialState: {
        trainingId: null,
        trainingName: null,
        isUnrated: false, //when set, the answers are not sent to the backend, so the questions ratings and penalty points do not change
        questions: null,
        images: {}, //links to the uploaded images of the questions, by the images IDs; an image without a URL isn't available to the user
        questionsCount: null,
        currentQuestionIndex: null,
        trainingStage: null,
        trainingStageParameters: null,
        timerIsGoing: false,
        currentStageStartTime: null,
        currentStageTimeIsLimited: false,
        currentStageMaxTimeMilliseconds: maxTimeForAllStagesMilliseconds,
        correctAnswersPercent: 100,
        isTrainingResultReady: false
    },
    reducers: {
        setDefault(state) {
            state.trainingId = null;
            state.trainingName = null;
            state.isUnrated = false;
            state.questions = null;
            state.images = {};
            state.questionsCount = null;
            state.currentQuestionIndex = null;
            state.trainingStage = null;
            state.trainingStageParameters = null;
            state.timerIsGoing = false;
            state.currentStageStartTime = null;
            state.currentStageTimeIsLimited = false;
            state.currentStageMaxTimeMilliseconds = maxTimeForAllStagesMilliseconds;
            state.correctAnswersPercent = 0;
            state.isTrainingResultReady = false;
        },
        startTraining(state, action) {
            //set training info
            state.trainingId = action.payload.trainingId;
            state.trainingName = action.payload.trainingName;
            state.isUnrated = !!action.payload.isUnrated;

            //set new questions list
            state.questions = action.payload.questions;
            state.images = {};
            if (state.questions !== null) {
                state.questionsCount = action.payload.questions.length;
            }
            else {
                state.questionsCount = null;
            }

            //move to first question
            if (state.questionsCount > 0) {
                state.questions[state.currentQuestionIndex] = state.questions[0];
                state.currentQuestionIndex = 0;
            }

            //start training current question
            state.correctAnswersPercent = 0;

            //set training stage
            const nextState = getNextStateInTrainingQuestion(state.questions[state.currentQuestionIndex], null, null);
            state.trainingStage = nextState.trainingStage;
            state.trainingStageParameters = nextState.trainingStageParameters;

            state.questions[state.currentQuestionIndex].trainingStartTime = Date.now();
            state.questions[state.currentQuestionIndex].answerTimeMilliseconds = 0;

            state.currentStageTimeIsLimited = nextState.currentStageTimeIsLimited;
            state.currentStageMaxTimeMilliseconds = nextState.currentStageTimeIsLimited ? maxTimeForLimitedStagesMilliseconds : maxTimeForAllStagesMilliseconds;
            state.currentStageStartTime = Date.now();
            state.timerIsGoing = true;
        },
        refreshStageStartTime(state) {
            const stageResultTimeMilliseconds = Date.now() - state.currentStageStartTime;
            if (state.currentStageTimeIsLimited && stageResultTimeMilliseconds > state.currentStageMaxTimeMilliseconds)
                state.questions[state.currentQuestionIndex].answerTimeMilliseconds += state.currentStageMaxTimeMilliseconds;
            else
                state.questions[state.currentQuestionIndex].answerTimeMilliseconds += stageResultTimeMilliseconds;
        },
        goNext(state, action) {
            let nextState;
            if (action.payload.gotAnswer) {
                const newAnswerState = checkIfAnswerIsCorrect(state.trainingStage, state.questions[state.currentQuestionIndex], action.payload.givenTypedAnswers, action.payload.isAnswerCorrect);
                state.questions[state.currentQuestionIndex].gotAnswer = true;
                state.questions[state.currentQuestionIndex].givenTypedAnswers = newAnswerState.givenTypedAnswers;
                state.questions[state.currentQuestionIndex].isAnswerCorrect = state.questions[state.currentQuestionIndex].isAnswerCorrect !== false ? newAnswerState.isCorrect : false;
                state.questions[state.currentQuestionIndex].iDontKnow = action.payload.iDontKnow ?? false;
                nextState = getNextStateInTrainingQuestion(state.questions[state.currentQuestionIndex], {
                    trainingStage: state.trainingStage,
                    trainingStageParameters: [newAnswerState.isCorrect ? 'correct' : 'incorrect']
                });
            }
            else {
                nextState = getNextStateInTrainingQuestion(state.questions[state.currentQuestionIndex], {
                    trainingStage: state.trainingStage,
                    trainingStageParameters: state.trainingStageParameters
                });
            }

            const stageResultTimeMilliseconds = Date.now() - state.currentStageStartTime;
            if (state.currentStageTimeIsLimited && stageResultTimeMilliseconds > state.currentStageMaxTimeMilliseconds)
                state.questions[state.currentQuestionIndex].answerTimeMilliseconds += state.currentStageMaxTimeMilliseconds;
            else
                state.questions[state.currentQuestionIndex].answerTimeMilliseconds += stageResultTimeMilliseconds;

            if (nextState.switchToNextQuestion) {
                if (state.currentQuestionIndex + 1 < state.questionsCount) {
                    state.currentQuestionIndex++;
                    nextState = getNextStateInTrainingQuestion(state.questions[state.currentQuestionIndex], null, null);
                    state.trainingStage = nextState.trainingStage;
                    state.trainingStageParameters = nextState.trainingStageParameters;

                    state.questions[state.currentQuestionIndex].trainingStartTime = Date.now();
                    state.questions[state.currentQuestionIndex].answerTimeMilliseconds = 0;

                    state.currentStageTimeIsLimited = nextState.currentStageTimeIsLimited;
                    state.currentStageMaxTimeMilliseconds = nextState.currentStageTimeIsLimited ? maxTimeForLimitedStagesMilliseconds : maxTimeForAllStagesMilliseconds;
                    state.currentStageStartTime = Date.now();
                }
                else {
                    state.timerIsGoing = false;
                    state.isTrainingResultReady = true;
                }
            }
            else {
                state.trainingStage = nextState.trainingStage;
                state.trainingStageParameters = nextState.trainingStageParameters;

                state.currentStageTimeIsLimited = nextState.currentStageTimeIsLimited;
                state.currentStageMaxTimeMilliseconds = nextState.currentStageTimeIsLimited ? maxTimeForLimitedStagesMilliseconds : maxTimeForAllStagesMilliseconds;
                state.currentStageStartTime = Date.now();
            }
        },
        challengeIncorrectness(state) {
            state.questions[state.currentQuestionIndex].isAnswerCorrect = true;
            state.questions[state.currentQuestionIndex].challenged = true;
        },
        updateCorrectAnswersPercent(state) {
            state.correctAnswersPercent = getCorrectAnswersPercent(state.questions);
        },
        setTrainingResult(state) {
            state.isTrainingResultReady = true;
        },
        setImageLinksLoading(state, action) {
            //an expired link is kept until the new one is received
            action.payload.imageIds.forEach(id => { state.images[id] = { ...state.images[id], isLoading: true }; });
        },
        setImageLinks(state, action) {
            //the images that aren't available to the user are just absent in the response
            action.payload.imageIds.forEach(id => { state.images[id] = { url: null }; });
            action.payload.images.forEach(image => { state.images[image.id] = image; });
        }
    }
});

export const trainingStateReducer = trainingStateSlice.reducer;
export const trainingStateActions = trainingStateSlice.actions;