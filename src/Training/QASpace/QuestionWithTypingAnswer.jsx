import TypingAnswerPanel from './TypingAnswerPanel';
import styles from './QuestionWithTypingAnswer.module.css';
import { useSelector } from 'react-redux';
import QAText from './QAText';

function QuestionWithTypingAnswer() {
    const questionText = useSelector(state => state.trainingState.questions[state.trainingState.currentQuestionIndex].text);
    const questionTextIsMarkdown = useSelector(state => state.trainingState.questions[state.trainingState.currentQuestionIndex].textIsMarkdown);

    return (
        <div className={`column ${styles['outer-container']}`}>
            <div className={`column ${styles['inner-container']}`}>
                <div className={`font--main-for-training-questions ${styles['question']}`}>
                    <QAText text={questionText} isMarkdown={questionTextIsMarkdown} isCentered={true} />
                </div>
                <div className='column full-width'>
                    <TypingAnswerPanel />
                </div>
            </div>
        </div>
    );
}

export default QuestionWithTypingAnswer;