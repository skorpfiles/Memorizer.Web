import styles from './MainText.module.css';
import { useSelector } from 'react-redux';
import QAText from './QAText';

function MainText() {
    const questionText = useSelector(state => state.trainingState.questions[state.trainingState.currentQuestionIndex].text);
    const questionTextIsMarkdown = useSelector(state => state.trainingState.questions[state.trainingState.currentQuestionIndex].textIsMarkdown);
    return (
        <div className={`column ${styles['container']}`}>
            <div className={`font--main-for-training-questions ${styles['text']}`}>
                <QAText text={questionText} isMarkdown={questionTextIsMarkdown} isCentered={true} />
            </div>
        </div>
    );
}

export default MainText;