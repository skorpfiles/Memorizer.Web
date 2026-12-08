import ConfigureTrainingShell from '../../ConfigureTraining/ConfigureTrainingShell';
import { useState, useReducer, useEffect, useRef } from 'react';
import { callApi } from '../../Utils/GlobalUtils';
import SelectQuestionnairePage from './SelectQuestionnairePage';
import ReturnToPage from '../../ReturnToPage';
import { useForm, useWatch } from 'react-hook-form';
import { useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import LoadingPage from '../LoadingPage';

const questionnairesStatsInitialState = {
    stats: {
        questionsTotalCount: 0,
        newQuestionsCount: 0,
        recheckedQuestionsCount: 0,
        maxTimeToTrainMinutes: 0
    },
    isLoading: false,
    isFinished: false,
    isSuccessful: false,
    isError: false,
    errorMessage: null
};

function ConfigureTrainingPage() {

    //------- Shared objects --------//
    const accessToken = useSelector(state => state.user.accessToken);
    const defaultValues = {
        trainingLengthRadioGroup: 'questionsCountRadioButton',
        trainingName: 'My Training',
        newQuestionsFraction: 0.25,
        penaltyQuestionsFraction: 0.25,
        labels: [], //label names (strings)
        shouldBeAllLabelsInQuestion: false,
        labelsShouldBeAbsent: false,
        dontChangeRatings: false //not saved with the training: it is passed to the training page only for this run
    };
    const methods = useForm({ defaultValues });

    //------- Training Status -------//

    const [trainingStatus, setTrainingStatus] = useState({
        id: null,
        name: 'My Training',
        selectedQuestionnaires: [],
        trainingLengthAsQuestionsCount: true,
        newQuestionsFraction: 0.25,
        penaltyQuestionsFraction: 0.25
    });

    //------- Calculating Stats -------//

    const questionnairesStatsReducer = (state, action) => {
        switch (action.type) {
            case 'reset':
                return questionnairesStatsInitialState;
            case 'setIsLoading':
                return {
                    ...state,
                    isLoading: true,
                    isFinished: false,
                    isSuccessful: false,
                    isError: false,
                    errorMessage: null
                };
            case 'setSuccess':
                return {
                    stats: action.stats,
                    isLoading: false,
                    isFinished: true,
                    isSuccessful: true,
                    isError: false,
                    errorMessage: null
                };
            case 'setError':
                return {
                    ...state,
                    isLoading: false,
                    isFinished: true,
                    isSuccessful: false,
                    isError: true,
                    errorMessage: action.errorMessage
                };
            default:
                return { ...state };
        }
    }

    const [questionnairesStats, dispatchQuestionnairesStats] = useReducer(questionnairesStatsReducer, questionnairesStatsInitialState);

    //The stats depend on the selected questionnaires and on the labels filter, so they are requested again whenever any of them changes.
    const [watchedLabels, watchedShouldBeAllLabelsInQuestion, watchedLabelsShouldBeAbsent] = useWatch({
        control: methods.control,
        name: ['labels', 'shouldBeAllLabelsInQuestion', 'labelsShouldBeAbsent']
    });
    const hasSelectedQuestionnaires = trainingStatus.selectedQuestionnaires.length > 0;
    //Serialized so the effect below compares the request by its content rather than by array references.
    const questionsCountsRequestBody = JSON.stringify({
        questionnairesIds: trainingStatus.selectedQuestionnaires.map(questionnaire => questionnaire.id),
        labels: watchedLabels ?? [],
        shouldBeAllLabelsInQuestion: !!watchedShouldBeAllLabelsInQuestion,
        labelsShouldBeAbsent: !!watchedLabelsShouldBeAbsent
    });

    useEffect(() => {
        if (!hasSelectedQuestionnaires) {
            dispatchQuestionnairesStats({ type: 'reset' });
            return;
        }

        let isOutdated = false; //set when a newer request replaces this one, so a late response cannot overwrite the newer stats

        const loadQuestionsCounts = async () => {
            dispatchQuestionnairesStats({ type: 'setIsLoading' });
            try {
                const response = await callApi('/Repository/Questionnaires/QuestionsCounts', 'POST', accessToken, questionsCountsRequestBody);
                if (!response.ok) {
                    throw new Error(`Unable to get questions counts: ${response.status}.`);
                }
                const result = await response.json();
                if (isOutdated) {
                    return;
                }
                dispatchQuestionnairesStats({
                    type: 'setSuccess',
                    stats: {
                        questionsTotalCount: result.countsOfQuestions?.total ?? 0,
                        newQuestionsCount: result.countsOfQuestions?.new ?? 0,
                        recheckedQuestionsCount: result.countsOfQuestions?.rechecked ?? 0,
                        maxTimeToTrainMinutes: Math.max(1, Math.floor((result.totalTrainingTimeSeconds ?? 0) / 60))
                    }
                });
            }
            catch (error) {
                if (isOutdated) {
                    return;
                }
                console.log(error);
                dispatchQuestionnairesStats({ type: 'setError', errorMessage: error.message });
            }
        };
        loadQuestionsCounts();

        return () => {
            isOutdated = true;
        };
    }, [accessToken, hasSelectedQuestionnaires, questionsCountsRequestBody]);

    //------- Load Training By ID -------//

    const [searchParams,] = useSearchParams();

    const loadTrainingReducer = (state, action) => {
        switch (action.type) {
            case 'setIsLoading':
                return {
                    isLoading: true,
                    loadingFinished: false,
                    loadingSucceed: false,
                    loadingError: false,
                    loadingErrorMessage: null,
                };
            case 'setSuccess':
                return {
                    isLoading: false,
                    loadingFinished: true,
                    loadingSucceed: true,
                    loadingError: false,
                    loadingErrorMessage: null,
                };
            case 'setError':
                return {
                    isLoading: false,
                    loadingFinished: true,
                    loadingSucceed: false,
                    loadingError: true,
                    loadingErrorMessage: action.errorMessage,
                };
            default:
                return { ...state };
        }
    }

    const [loadTrainingState, dispatchLoadTrainingState] = useReducer(loadTrainingReducer, {
        isLoading: false,
        loadingFinished: false,
        loadingSucceed: false,
        loadingError: false,
        loadingErrorMessage: null,
    })

    useEffect(() => {
        const trainingId = searchParams.get('id');
        if (trainingId != null) {
            setSelectQuestionnairePageIsShown(false);
            dispatchLoadTrainingState('setIsLoading');
            try {
                const loadingTrainingFunc = async () => {
                    let url = '/Repository/Training/' + trainingId + '?calculateTime=true';
                    const response = await callApi(url, 'GET', accessToken);
                    if (response.ok) {
                        const result = await response.json();
                        const selectedQuestionnaires = result.questionnaires.map(item => {
                            return {
                                id: item.id,
                                name: item.name,
                                countsOfQuestions: item.countsOfQuestions
                            };
                        });
                        setTrainingStatus({
                            id: result.id,
                            name: result.name,
                            selectedQuestionnaires,
                            trainingLengthAsQuestionsCount: result.lengthType === 'questionsCount',
                            newQuestionsFraction: result.newQuestionsFraction,
                            penaltyQuestionsFraction: result.penaltyQuestionsFraction
                        });
                        methods.setValue('trainingName', result.name);
                        methods.setValue('questionsCount', result.questionsCount);
                        methods.setValue('time', result.timeMinutes);
                        methods.setValue('newQuestionsFraction', result.newQuestionsFraction);
                        methods.setValue('penaltyQuestionsFraction', result.penaltyQuestionsFraction);
                        methods.setValue('trainingLengthRadioGroup', result.lengthType === 'questionsCount' ? 'questionsCountRadioButton' : 'timeRadioButton');
                        methods.setValue('labels', result.labels ?? []);
                        methods.setValue('shouldBeAllLabelsInQuestion', !!result.shouldBeAllLabelsInQuestion);
                        methods.setValue('labelsShouldBeAbsent', !!result.labelsShouldBeAbsent);
                        dispatchLoadTrainingState('setSuccess');
                    }
                    else {
                        const result = await response.json();
                        dispatchLoadTrainingState({ type: 'setError', errorMessage: `${response.status} ${result.errorText}` });
                    }
                };
                loadingTrainingFunc().catch(console.error);
            }
            catch (error) {
                console.log(error);
                dispatchLoadTrainingState({ type: 'setError', errorMessage: 'Error: Unable to connect to the API.' });
            }
        }
    }, [accessToken, methods, searchParams]);

    //------- Configure Page / Select Questionnaire Toggling -------//

    const [selectQuestionnairePageIsShown, setSelectQuestionnairePageIsShown] = useState(true); //defines if the SelectQuestionnairePage component is shown in this moment instead of ConfigureTrainingShell.

    const [selectQuestionnairePageStatus, setSelectQuestionnairePageStatus] = useState({
        currentFilter: 'ownFilter',
        searchTerm: ''
    });

    //------- UI filling and handling -------//

    const handleAddingAnotherQuestionnaire = () => setSelectQuestionnairePageIsShown(true);
    //the stats are refreshed by the effect watching the selected questionnaires
    const handleDeleteQuestionnaire = (id) => {
        setTrainingStatus(prevState => ({
            ...prevState,
            selectedQuestionnaires: prevState.selectedQuestionnaires.filter(questionnaire => questionnaire.id !== id)
        }));
    };
    const handleConfirmingAddingQuestionnaire = (addedQuestionnaire) => {
        setTrainingStatus(prevState => ({
            ...prevState,
            selectedQuestionnaires: [
                ...prevState.selectedQuestionnaires,
                addedQuestionnaire
            ]
        }));
        setSelectQuestionnairePageIsShown(false);
    }
    const handleSettingTrainingLength = (value) => {
        setTrainingStatus(prevState => ({
            ...prevState,
            trainingLengthAsQuestionsCount: value ==='questionsCountRadioButton'
        }));
    }

    const handleSettingTrainingName = (value) => {
        setTrainingStatus(prevState => ({
            ...prevState,
            name: value
        }));
    }

    const handleSettingNewQuestionsFraction = (value) => {
        setTrainingStatus(prevState => ({
            ...prevState,
            newQuestionsFraction: value
        }));
    }

    const handleSettingPenaltyQuestionsFraction = (value) => {
        setTrainingStatus(prevState => ({
            ...prevState,
            penaltyQuestionsFraction: value
        }));
    }

    //------- Create a new Training -------//

    const saveTrainingReducer = (state, action) => {
        switch (action.type) {
            case 'setIsLoading':
                return {
                    readyForLoading: true,
                    isLoading: true,
                    loadingFinished: false,
                    loadingSucceed: false,
                    loadingError: false,
                    loadingErrorMessage: null,
                    resultTrainingId: null
                };
            case 'setSuccess':
                return {
                    readyForLoading: true,
                    isLoading: false,
                    loadingFinished: true,
                    loadingSucceed: true,
                    loadingError: false,
                    loadingErrorMessage: null,
                    resultTrainingId: action.resultTrainingId
                };
            case 'setError':
                return {
                    readyForLoading: true,
                    isLoading: false,
                    loadingFinished: true,
                    loadingSucceed: false,
                    loadingError: true,
                    loadingErrorMessage: action.errorMessage,
                    resultTrainingId: null
                };
            default:
                return { ...state };
        }
    }

    const [saveTrainingState, dispatchSaveTrainingState] = useReducer(saveTrainingReducer, {
        readyForLoading: false,
        isLoading: false,
        loadingFinished: false,
        loadingSucceed: false,
        resultTrainingId: null,
        loadingError: false,
        loadingErrorMessage: null
    });

    //------- Update Training -------//

    const processUpdateTraining = async (data, createNew) => {
        dispatchSaveTrainingState({ type: 'setIsLoading' });

        let body = {
            name: data.trainingName,
            lengthType: (data.trainingLengthRadioGroup === 'questionsCountRadioButton' ? 'questionsCount' : (data.trainingLengthRadioGroup === 'timeRadioButton' ? 'time' : null)),
            questionsCount: data.questionsCount ? parseInt(data.questionsCount, 10) : 0,
            timeMinutes: data.time ? parseInt(data.time, 10) : 0,
            newQuestionsFraction: parseFloat(data.newQuestionsFraction),
            penaltyQuestionsFraction: parseFloat(data.penaltyQuestionsFraction),
            questionnairesIds: trainingStatus.selectedQuestionnaires.map(q => q.id),
            labels: data.labels ?? [],
            shouldBeAllLabelsInQuestion: !!data.shouldBeAllLabelsInQuestion,
            labelsShouldBeAbsent: !!data.labelsShouldBeAbsent
        };

        if (!createNew) {
            body = {
                ...body,
                id: trainingStatus.id
            }
        };

        const response = await callApi(`/Repository/Training`, createNew ? 'PUT' : 'POST', accessToken, JSON.stringify(body));
        if (response.ok) {
            if (createNew) {
                const result = await response.json();
                dispatchSaveTrainingState({ type: 'setSuccess', resultTrainingId: result.id });
            }
            else {
                dispatchSaveTrainingState({ type: 'setSuccess', resultTrainingId: trainingStatus.id });
            }
        }
        else {
            const result = await response.json();
            dispatchSaveTrainingState({ type: 'setError', errorMessage: `${response.status} ${result.errorText}` });
        }
    }

    //------- Submit & Start Training -------//

    const navigate = useNavigate();

    //remembered at submit time, because the form is replaced by the loading page while the training is being saved
    const isUnratedTrainingRef = useRef(false);

    const handleStartTraining = (data) => {
        console.info(data);
        isUnratedTrainingRef.current = !!data.dontChangeRatings;
        try {
            processUpdateTraining(data, !trainingStatus.id).catch(console.error);
        }
        catch (error) {
            console.log(error);
            dispatchSaveTrainingState({ type: 'setError', errorMessage: 'Error: Unable to connect to the API.' });
        }
    }

    useEffect(() => {
        if (saveTrainingState.loadingSucceed) {
            //the unrated mode goes in the navigation state rather than in the URL, so a bookmarked training link always starts a rated training
            navigate(`/train?id=${saveTrainingState.resultTrainingId}`, { state: { isUnrated: isUnratedTrainingRef.current } });
        }
    }, [saveTrainingState.loadingSucceed, saveTrainingState.resultTrainingId, navigate]);

    //------- JSX -------//

    let result;

    if (saveTrainingState.readyForLoading && !saveTrainingState.loadingSucceed) {
        result = (
            <div className='route-element-with-return-button'>
                <ReturnToPage customClickHandler={() => setSelectQuestionnairePageIsShown(false)} text='Return to the training page' />
                <LoadingPage hasErrorResult={saveTrainingState.loadingError} />
            </div>
        );
    }
    else {
        result = selectQuestionnairePageIsShown ? (
            <div className='route-element-with-return-button'>
                <ReturnToPage customClickHandler={() => setSelectQuestionnairePageIsShown(false)} text='Return to the training page' />
                <SelectQuestionnairePage
                    alreadySelectedQuestionnaires={trainingStatus.selectedQuestionnaires}
                    handleConfirmingAddingQuestionnaire={handleConfirmingAddingQuestionnaire}
                    status={selectQuestionnairePageStatus}
                    setStatus={setSelectQuestionnairePageStatus}
                />
            </div>
        ) : (
            <div className='route-element-with-return-button'>
                <ReturnToPage path='/' text='Return to the main page' />
                <ConfigureTrainingShell
                    trainingStatus={trainingStatus}
                    handleAddingAnotherQuestionnaire={handleAddingAnotherQuestionnaire}
                    handleDeleteQuestionnaire={handleDeleteQuestionnaire}
                    handleSettingTrainingLength={handleSettingTrainingLength}
                    handleSettingNewQuestionsFraction={handleSettingNewQuestionsFraction}
                    handleSettingPenaltyQuestionsFraction={handleSettingPenaltyQuestionsFraction}
                    handleStartTraining={handleStartTraining}
                    setName={handleSettingTrainingName}
                    formMethods={methods}
                    questionnairesStats={questionnairesStats}
                />
            </div>
        );
    }

    return result;
}

export default ConfigureTrainingPage;